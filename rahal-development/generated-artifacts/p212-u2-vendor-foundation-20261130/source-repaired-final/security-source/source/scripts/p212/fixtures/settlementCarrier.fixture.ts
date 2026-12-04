/** DEVELOPMENT ONLY. Never import from production source. This private local
 * file is neither independent evidence authority nor a positive R39 supplier. */
import {
  constants, closeSync, fstatSync, fsyncSync, lstatSync, mkdirSync, mkdtempSync,
  openSync, readFileSync, unlinkSync, writeSync,
} from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import {
  decodeSettlement, settlementHash, requireSettlement, type SettlementPhase,
} from '../../../artifacts/rahal/lib/rawEvidence/persistence/rootSettlementCodec.node.ts';
import type {
  SettlementCarrier, SettlementHead,
} from '../../../artifacts/rahal/lib/rawEvidence/persistence/rootSettlementRecovery.node.ts';

export const FIXTURE_HEAD: SettlementHead = Object.freeze({
  hash: '0'.repeat(64), sequence: '0', fenceId: 'fixture-fence',
  fenceEpoch: '1', authorityId: 'fixture-authority',
});
export class FileSettlementFixture implements SettlementCarrier {
  readonly mode = 'DEVELOPMENT_ONLY' as const;
  readonly directory: string;
  private readonly identity: { dev: number; ino: number };
  loseNextAcknowledgment = false;
  static create() {
    return new FileSettlementFixture(mkdtempSync(join(tmpdir(), 'rahal-settlement-fixture-')));
  }
  /** Reopen only an originally owned fixture directory. Test harness retains
   * its custody; a path alone never becomes a production carrier grant. */
  constructor(directory: string) {
    const st = lstatSync(directory);
    requireSettlement(st.isDirectory() && !st.isSymbolicLink() &&
      (st.mode & 0o077) === 0 && directory.includes('rahal-settlement-fixture-'), 'FIXTURE_DIRECTORY');
    this.directory = directory; this.identity = { dev: st.dev, ino: st.ino };
  }
  private check() {
    const st = lstatSync(this.directory);
    requireSettlement(st.isDirectory() && !st.isSymbolicLink() &&
      st.dev === this.identity.dev && st.ino === this.identity.ino, 'FIXTURE_REPLACED');
  }
  private records(): Uint8Array[] {
    this.check();
    const path = join(this.directory, 'records');
    let fd: number;
    try { fd = openSync(path, constants.O_RDONLY | constants.O_NOFOLLOW); }
    catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') return [];
      throw error;
    }
    try {
      const st = fstatSync(fd);
      requireSettlement(st.isFile() && st.nlink === 1 && st.size <= 4 * (65_536 + 1), 'FIXTURE_LOG_BOUND');
      const bytes = readFileSync(fd);
      requireSettlement(bytes.length === 0 || bytes[bytes.length - 1] === 10, 'TRUNCATED_QUARANTINE');
      const lines = bytes.toString('ascii').split('\n').slice(0, -1);
      requireSettlement(lines.length <= 4 && bytes.every(n => n < 128), 'FIXTURE_LOG_BOUND');
      let head = FIXTURE_HEAD.hash;
      const records = lines.map((line, i) => {
        const original = Buffer.from(line, 'ascii'), r = decodeSettlement(original);
        requireSettlement(r.sequence === String(i + 1) && r.head.expectedHeadHash === head &&
          r.head.previousHeadHash === head, 'FIXTURE_SEQUENCE');
        head = settlementHash(original); return original;
      });
      return records;
    } finally { closeSync(fd); }
  }
  async readHead() {
    const records = this.records();
    return { ...FIXTURE_HEAD, hash: records.length ? settlementHash(records[records.length - 1]) : FIXTURE_HEAD.hash,
      sequence: String(records.length) };
  }
  async original(hash: string) {
    return this.records().find(bytes => settlementHash(bytes) === hash) ?? null;
  }
  async lookup(operationId: string, phase: SettlementPhase) {
    return this.records().find(bytes => {
      const r = decodeSettlement(bytes); return r.operationId === operationId && r.phase === phase;
    }) ?? null;
  }
  async append(expected: SettlementHead, bytes: Uint8Array) {
    this.check();
    const lock = join(this.directory, 'append.lock');
    const lockFd = openSync(lock, constants.O_CREAT | constants.O_EXCL | constants.O_WRONLY | constants.O_NOFOLLOW, 0o600);
    try {
      const actual = await this.readHead();
      requireSettlement(JSON.stringify(actual) === JSON.stringify(expected), 'FIXTURE_CAS_CONFLICT');
      const record = decodeSettlement(bytes);
      requireSettlement(actual.sequence !== '4' &&
        record.sequence === String(BigInt(actual.sequence) + 1n) &&
        record.head.expectedHeadHash === actual.hash, 'FIXTURE_APPEND');
      const path = join(this.directory, 'records');
      const fd = openSync(path, constants.O_WRONLY | constants.O_APPEND |
        constants.O_CREAT | constants.O_NOFOLLOW, 0o600);
      try {
        requireSettlement(fstatSync(fd).nlink === 1, 'FIXTURE_LOG_ALIAS');
        const frame = Buffer.concat([bytes, Buffer.from('\n')]);
        let offset = 0;
        while (offset < frame.length) {
          const written = writeSync(fd, frame, offset);
          requireSettlement(written > 0, 'FIXTURE_SHORT_WRITE'); offset += written;
        }
        fsyncSync(fd);
      } finally { closeSync(fd); }
      const directory = openSync(this.directory, constants.O_RDONLY | constants.O_DIRECTORY | constants.O_NOFOLLOW);
      try { fsyncSync(directory); } finally { closeSync(directory); }
      if (this.loseNextAcknowledgment) {
        this.loseNextAcknowledgment = false; throw Error('FIXTURE_LOST_ACK_AFTER_FSYNC');
      }
    } finally { closeSync(lockFd); unlinkSync(lock); }
  }
}
