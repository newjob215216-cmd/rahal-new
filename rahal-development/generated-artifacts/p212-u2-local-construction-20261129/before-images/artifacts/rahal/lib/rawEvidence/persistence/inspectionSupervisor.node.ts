/** Dedicated runtime qualification only. No source path, lease, or catalog
 * reader is accepted. A result from this process cannot authorize inspection. */
import { execFile } from 'node:child_process';
import { childEnvironment } from './childEnvironment.node.ts';
import { createHash } from 'node:crypto';
import { closeSync, createReadStream, openSync } from 'node:fs';
import { dirname } from 'node:path';
import * as sqlite from 'node:sqlite';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { insist, validatePolicy, type Policy } from './model.ts';
import { withV2ScratchDirectory } from './sqlite.node.ts';

const support = '/nix/store/55byk2fn6548ni8ibgd2dyzpmk4z180w-gcc-12.2.0-lib/lib/libatomic.so.1';
const sourceId = '2026-10-09 15:46:58 be8d059e9a49089ab2dce5ed26dd87aaf598fdc5fbe0b107c0dd758464bcd5e3';
const optionsDigest = '152c89a47848df7dab9621b7a710ab1ae84319aac5fb1060ccc53b07b60ed139';
const digest = async (path: string, chunkSize: number) => {
  const hash = createHash('sha256');
  for await (const chunk of createReadStream(path, { highWaterMark: chunkSize })) hash.update(chunk);
  return hash.digest('hex');
};
// This build wave deliberately tests a single small fixture allocation even
// if SQLite fails to enforce the limit. It is not a policy value or default.
const fixtureCeiling = 1_048_576;
type ProbeReceipt = Readonly<{
  requested: number;
  previous: number;
  effective: number;
  compileOptionsSha256: string;
  memoryAccountingDefault: 'disabled';
  version: string;
  sourceId: string;
  overflow: 'ALLOCATED_ABOVE_LIMIT' | 'SQLITE_NOMEM';
  admission: 'REFUSED';
}>;

export async function probeV2HeapFixture(policy: Policy, requested: number): Promise<ProbeReceipt> {
  validatePolicy(policy);
  insist(requested === fixtureCeiling, 'V2_HEAP_PROBE_FIXTURE_BUDGET');
  insist(process.version === 'v26.13.0' && process.platform === 'linux' && process.arch === 'x64',
    'REFERENCE_RUNTIME_MISMATCH');
  const chunk = Math.min(policy.inspectionCopyChunkBytes, 64 * 1024);
  insist(await digest(process.execPath, chunk) === '0adde40d1b7dfa57c8bc83cbc319758c3ec6ebba21363bb2fa752ea6b267ad1b',
    'REFERENCE_EXECUTABLE_MISMATCH');
  insist(await digest(support, chunk) === '39ee6c3b4cc4ad39b797c561df097360dd4e45b6dfb78fe252910710b810e621',
    'REFERENCE_SUPPORT_LIBRARY_MISMATCH');
  return withV2ScratchDirectory(async path => {
    // execFile waits for child exit and pipe close, including after timeout or
    // output overflow. Scratch ownership and cleanup stay with the parent.
    const { stdout } = await promisify(execFile)(process.execPath, [
      '--experimental-strip-types', fileURLToPath(import.meta.url), String(requested),
    ], {
      cwd: dirname(path), env: childEnvironment({ LD_LIBRARY_PATH: dirname(support) }),
      timeout: policy.inspectionBudgetMs, killSignal: 'SIGKILL',
      maxBuffer: Math.min(policy.maxInspectionOutputBytes, policy.maxInspectionBufferBytes),
      encoding: 'utf8',
    });
    const receipt = JSON.parse(stdout) as ProbeReceipt;
    insist(receipt.requested === requested && receipt.effective === requested && receipt.previous === 0 &&
      receipt.compileOptionsSha256 === optionsDigest && receipt.version === '3.54.0' && receipt.sourceId === sourceId &&
      receipt.memoryAccountingDefault === 'disabled' && receipt.admission === 'REFUSED' &&
      ['ALLOCATED_ABOVE_LIMIT', 'SQLITE_NOMEM'].includes(receipt.overflow), 'V2_HEAP_PROBE_INVALID_RECEIPT');
    return Object.freeze(receipt);
  });
}

function runFixture(requested: number): ProbeReceipt {
  insist(requested === fixtureCeiling, 'V2_HEAP_PROBE_FIXTURE_BUDGET');
  type Row = Record<string, unknown>;
  const { Database } = sqlite as unknown as {
    Database: new (path: string, options: object) => {
      close(): void;
      exec(sql: string): void;
      limits: { length: number };
      prepare(sql: string): { get(...args: number[]): Row | undefined; all(): Row[]; close(): void };
    };
  };
  // Exclusive create; never adopt an existing file, even under direct CLI use.
  closeSync(openSync('catalog.sqlite', 'wx', 0o600));
  const db = new Database('catalog.sqlite', { allowExtension: false, defensive: true });
  const get = (sql: string, ...args: number[]) => {
    const stmt = db.prepare(sql);
    try { return stmt.get(...args); } finally { stmt.close(); }
  };
  try {
    const id = get('SELECT sqlite_version() AS version, sqlite_source_id() AS sourceId');
    insist(process.version === 'v26.13.0' && id?.version === '3.54.0' && id.sourceId === sourceId,
      'V2_HEAP_PROBE_RUNTIME_MISMATCH');
    const compile = db.prepare('PRAGMA compile_options');
    const options = (() => {
      try { return compile.all().map(row => row.compile_options).sort(); } finally { compile.close(); }
    })();
    const compileOptionsSha256 = createHash('sha256').update(JSON.stringify(options)).digest('hex');
    insist(compileOptionsSha256 === optionsDigest && options.includes('DEFAULT_MEMSTATUS=0') &&
      options.includes('SYSTEM_MALLOC'), 'V2_HEAP_PROBE_COMPILE_OPTIONS_MISMATCH');
    const previous = get('PRAGMA hard_heap_limit')?.hard_heap_limit;
    insist(previous === 0, 'V2_HEAP_PROBE_EXISTING_LIMIT');
    insist(get(`PRAGMA hard_heap_limit=${requested}`)?.hard_heap_limit === requested,
      'V2_HEAP_PROBE_HEAP_LIMIT_APPLY_MISMATCH');
    const effective = get('PRAGMA hard_heap_limit')?.hard_heap_limit;
    insist(effective === requested, 'V2_HEAP_PROBE_HEAP_LIMIT_READBACK_MISMATCH');
    db.exec('PRAGMA trusted_schema=OFF; CREATE TABLE heap_fixture (n INTEGER NOT NULL) STRICT;');
    const scalar = 'SELECT length(zeroblob(?)) AS bytes FROM heap_fixture';
    db.exec('INSERT INTO heap_fixture VALUES(1)');
    db.limits.length = requested + 1;
    insist(db.limits.length === requested + 1 && get(scalar, 64)?.bytes === 64, 'V2_HEAP_PROBE_CONTROL_FAILED');
    let overflow: ProbeReceipt['overflow'];
    try {
      insist(get(scalar, requested + 1)?.bytes === requested + 1, 'V2_HEAP_PROBE_INVALID_OVERFLOW_RESULT');
      overflow = 'ALLOCATED_ABOVE_LIMIT';
    } catch (error) {
      if ((error as { errcode?: number }).errcode !== 7) throw error; // SQLITE_NOMEM only
      overflow = 'SQLITE_NOMEM';
    }
    return { requested, previous, effective, compileOptionsSha256, memoryAccountingDefault: 'disabled',
      version: id.version, sourceId, overflow, admission: 'REFUSED' };
  } finally { db.close(); }
}

if ((import.meta as ImportMeta & { main?: boolean }).main) {
  // Nothing is emitted until the connection and all statements close.
  process.stdout.write(JSON.stringify(runFixture(Number(process.argv[2]))));
}
