import { describe, it, expect } from 'vitest';
import { Readable } from 'node:stream';
import { createHash } from 'node:crypto';
import { createPostgresPort, postgresCapabilities, PortableDatabaseError } from '../../../../../lib/db/src/relationalPort';
import { currentObjectPort } from './objectPort';
import { requireB03Capabilities } from './blockVolumePort';
import type { ObjectStorageAdapter } from '../storage/types';
import { MIGRATION_PHASES, PortableMigration, migrationManifestHash,
  type MigrationManifest, type MigrationEvidence } from './migration';

describe('portable PostgreSQL protocol over injected existing connection', () => {
  it('refuses session/prepared/migration requirements before first connection effect', async () => {
    let effects = 0;
    const port = createPostgresPort({ async connect() { effects++; throw Error('must not acquire'); } }, 'TRANSACTION_POOLER');
    for (const requirements of [{ preparedStatements: true }, { sessionState: true }, { migrations: true }])
      await expect(port.transaction(async () => 1, requirements)).rejects.toThrow('UNSUPPORTED_CAPABILITY');
    expect(effects).toBe(0);
    expect(postgresCapabilities('DIRECT').preparedStatements).toBe(true);
    expect(postgresCapabilities('SESSION_POOLER').sessionState).toBe(true);
    expect(postgresCapabilities('UNKNOWN').sessionState).toBe(false);
    expect(port.capabilities.transportProvidesPooling).toBe(false);
  });
  it('uses a single connection, commits once and refuses captured facade after release', async () => {
    const calls: string[] = [], releases: boolean[] = [];
    let captured: { query(sql: string): Promise<unknown> } | undefined;
    const port = createPostgresPort({ async connect() {
      return { async query(sql: string) { calls.push(sql); return { rows: [], rowCount: 0, command: sql.split(' ')[0] }; },
        release(discard?: boolean) { releases.push(!!discard); } };
    } }, 'DIRECT');
    expect(await port.transaction(async c => { captured = c; await c.query('SELECT $1', ['safe']); return 4; })).toBe(4);
    expect(calls).toEqual(['BEGIN', 'SELECT $1', 'COMMIT']); expect(releases).toEqual([false]);
    await expect(captured!.query('SELECT 1')).rejects.toThrow('SCOPE');
  });
  it('rolls back failure without retry or duplicate callback; ambiguous COMMIT discards connection', async () => {
    for (const failure of ['QUERY', 'COMMIT', 'ROLLBACK']) {
      const calls: string[] = [], releases: boolean[] = [];
      let callbacks = 0;
      const port = createPostgresPort({ async connect() {
        return { async query(sql: string) {
          calls.push(sql);
          if (sql === failure || failure === 'QUERY' && sql.startsWith('SELECT')) throw { code: '40001' };
          return { rows: [], rowCount: 0 };
        }, release(discard?: boolean) { releases.push(!!discard); } };
      } }, 'DIRECT');
      let error: unknown;
      try { await port.transaction(async c => {
        callbacks++; if (failure === 'ROLLBACK') throw Error('failure');
        await c.query('SELECT $1', [1]);
      }); } catch (e) { error = e; }
      expect(error).toBeInstanceOf(PortableDatabaseError); expect(callbacks).toBe(1);
      expect(releases).toEqual([failure !== 'QUERY']);
      expect((error as PortableDatabaseError).outcome).toBe(failure === 'QUERY' ? 'NOT_COMMITTED' : 'UNKNOWN');
      expect(calls.filter(s => s === 'COMMIT')).toHaveLength(failure === 'COMMIT' ? 1 : 0);
    }
  });
  it('cannot publish success when a callback catches SQL failure or COMMIT reports ROLLBACK', async () => {
    for (const mode of ['CAUGHT_SQL_FAILURE', 'COMMIT_RETURNS_ROLLBACK']) {
      const calls: string[] = [];
      const port = createPostgresPort({ async connect() {
        return {
          async query(sql: string) {
            calls.push(sql);
            if (mode === 'CAUGHT_SQL_FAILURE' && sql.startsWith('SELECT')) throw { code: '23505' };
            return { rows: [], rowCount: 0, command: sql === 'COMMIT' ? 'ROLLBACK' : sql };
          }, release() {},
        };
      } }, 'DIRECT');
      await expect(port.transaction(async c => {
        try { await c.query('SELECT $1', [1]); } catch { /* simulate owned caller error handling */ }
        return 'must-not-be-published';
      })).rejects.toBeInstanceOf(PortableDatabaseError);
      expect(calls).toEqual(mode === 'CAUGHT_SQL_FAILURE'
        ? ['BEGIN', 'SELECT $1', 'ROLLBACK'] : ['BEGIN', 'SELECT $1', 'COMMIT']);
    }
  });
  it('preserves UNKNOWN when both COMMIT acknowledgement and release fail, without retry', async () => {
    const calls: string[] = []; let callbacks = 0;
    const port = createPostgresPort({ async connect() { return {
      async query(sql: string) {
        calls.push(sql);
        if (sql === 'COMMIT') throw { code: 'ECONNRESET' };
        return { rows: [], rowCount: 0, command: sql };
      },
      release(discard?: boolean) { expect(discard).toBe(true); throw Error('cleanup failed'); },
    }; } }, 'DIRECT');
    try {
      await port.transaction(async c => { callbacks++; await c.query('SELECT $1', [1]); });
      throw Error('must reject');
    } catch (error) {
      expect(error).toBeInstanceOf(PortableDatabaseError);
      expect((error as PortableDatabaseError).outcome).toBe('UNKNOWN');
    }
    expect(callbacks).toBe(1); expect(calls).toEqual(['BEGIN', 'SELECT $1', 'COMMIT']);
  });
  it('frames owned UPDATE/upsert and quoted values without permitting another transaction statement', async () => {
    const queries: string[] = [];
    const port = createPostgresPort({ async connect() { return {
      async query(sql: string) {
        queries.push(sql); return { rows: [], rowCount: 0, command: sql.split(' ')[0] };
      }, release() {},
    }; } }, 'DIRECT');
    const allowed = [
      'UPDATE owned_fixture SET value = $1 WHERE id = $2',
      'INSERT INTO owned_fixture VALUES ($1) ON CONFLICT (id) DO UPDATE SET value = $1',
      "SELECT 'SET; COMMIT', \"ROLLBACK\", $$BEGIN;$$, $tag$SET;$tag$",
      "/* prefix /* nested */ comment */ SELECT E'quoted\\\\value'; -- trailing comment",
    ];
    const refused = ['SET role = other', 'COMMIT', 'SELECT 1; COMMIT',
      "SELECT 'unterminated", 'SELECT 1 /* incomplete', "SELECT 'ambiguous\\quote'; COMMIT"];
    await port.transaction(async c => {
      for (const sql of allowed) await c.query(sql, [1, 2]);
      for (const sql of refused) await expect(c.query(sql)).rejects.toThrow('OUTSIDE_PORT_CONTRACT');
    });
    expect(queries).toEqual(['BEGIN', ...allowed, 'COMMIT']);
  });
});
const ref = { objectId: 'synthetic-object', aggregateId: 'rahal-bike-1', logicalPath: '/objects/uploads/synthetic-object' };
function objectAdapter(): ObjectStorageAdapter & { deletes: string[]; puts: string[] } {
  const deletes: string[] = [], puts: string[] = [];
  return { deletes, puts, scannerGenerationRequired: true,
    async uploadUrl() { throw Error('not part of portable fixture'); },
    async writeScannerObject(path, _bytes, _mime) { puts.push(path); return { generation: '1' }; },
    async deleteVersioned(_path, generation) { deletes.push(generation); },
    async delete() { throw Error('unconditional delete forbidden'); },
    async file() { return { async getMetadata() { return [{ size: 3, contentType: 'image/png', generation: '1' }]; },
      createReadStream() { return Readable.from([Buffer.from('abc')]); } }; },
  };
}
describe('actual current object-handle portable adapter', () => {
  it('connects create-only write, generation-pinned read and exact conditional deletion', async () => {
    const adapter = objectAdapter(), port = currentObjectPort(adapter);
    const written = await port.put(ref, Buffer.from('abc'), 'image/png', true, new AbortController().signal);
    expect(written.status).toBe('OK'); expect(adapter.puts).toEqual([ref.logicalPath]);
    const read = await port.get(ref);
    expect(read.status).toBe('OK');
    if (read.status !== 'OK' || written.status !== 'OK') throw Error('missing fixture result');
    expect(read.value.identity.logicalVersion).toBe(written.value.logicalVersion);
    expect(read.value.identity.logicalVersion).not.toBe('1');
    const chunks: Buffer[] = [];
    for await (const bytes of read.value.stream) chunks.push(bytes);
    expect(Buffer.concat(chunks).toString()).toBe('abc');
    expect(await port.delete(ref, 'wrong-version')).toEqual({ status: 'CONFLICT' });
    expect(adapter.deletes).toEqual([]);
    expect((await port.delete(ref, read.value.identity.logicalVersion!)).status).toBe('OK');
    expect(adapter.deletes).toEqual(['1']);
  });
  it('unsupported operations and invalid logical identity never produce effects', async () => {
    const adapter = objectAdapter(), port = currentObjectPort(adapter);
    for (const result of [await port.list('/'), await port.copy(ref, ref), await port.multipart(ref),
      await port.signedRead(ref), await port.put(ref, Buffer.from('abc'), 'text/plain', true, new AbortController().signal)])
      expect(result.status).toBe('UNSUPPORTED_CAPABILITY');
    await expect(port.head({ ...ref, logicalPath: '/objects/uploads/../outside' })).rejects.toThrow('LOGICAL_IDENTITY');
    expect(adapter.puts).toEqual([]); expect(adapter.deletes).toEqual([]);
    const noConditional = objectAdapter(); delete noConditional.deleteVersioned;
    expect((await currentObjectPort(noConditional).delete(ref, 'x')).status).toBe('UNSUPPORTED_CAPABILITY');
    expect(port.capabilities.objectLock).toBe(false); expect(port.capabilities.immutableRetention).toBe(false);
  });
  it('B03 refuses absent kernel identity, lookup or verified release capability', () => {
    const caps = { stableBackingIdentity: true, idempotentReserve: true, authenticatedLookup: true,
      leaseFencing: true, independentAudit: true, verifiedRelease: true, snapshot: false, kernelHolderWitness: true };
    expect(() => requireB03Capabilities(caps)).not.toThrow();
    for (const key of ['stableBackingIdentity', 'authenticatedLookup', 'verifiedRelease', 'kernelHolderWitness'])
      expect(() => requireB03Capabilities({ ...caps, [key]: false })).toThrow('UNPROVEN_CAPABILITY');
  });
});
function manifest(): MigrationManifest {
  return { format: 'RAHAL_PORTABLE_MIGRATION_V1', migrationId: 'fixture-migration',
    rollbackWindowEndsAt: '2099-01-01T00:00:00.000Z', items: [{
      logicalObjectId: 'rahal-owned-object', aggregateId: 'rahal-owned-bike',
      logicalPath: '/evidence/synthetic', sourceProvider: 'source-fixture', destinationProvider: 'destination-fixture',
      byteSize: '3', contentType: 'text/plain', sha256: createHash('sha256').update('abc').digest('hex'),
      encryption: { mode: 'PROVIDER_MANAGED', metadataReference: 'synthetic-encryption' },
      retention: { basisReference: null, expiresAt: null, legalHold: false },
      versionIdentity: 'logical-version-1', ownershipPrivacy: { ownerId: 'rahal-owner', classification: 'PRIVATE' },
      exportSequence: '1', migrationId: 'fixture-migration', verificationStatus: 'EXPORTED', consistency: 'OBJECT',
    }] };
}
describe('synthetic migration protocol, no real cutover or retirement', () => {
  it('exports/imports synthetic bytes with all ordered proof stages, lost ACK and idempotency', async () => {
    const m = manifest(), history: MigrationEvidence[] = [], hash = migrationManifestHash(m);
    const source = Buffer.from('abc'); let destination: Buffer | null = null;
    const controller = new PortableMigration(m, {
      async read() { return [...history]; },
      async append(expected, r) {
        expect(expected).toBe(history.at(-1)?.evidenceSHA256 ?? null);
        history.push(r); throw Error('lost synthetic acknowledgment');
      },
    }, { async verify(r) { return r.manifestSHA256 === hash; } }, 'SYNTHETIC_ONLY');
    for (let i = 0; i < MIGRATION_PHASES.length; i++) {
      if (MIGRATION_PHASES[i] === 'IMPORT') destination = Buffer.from(source);
      if (i >= 3) expect(destination).toEqual(source);
      const r: MigrationEvidence = { migrationId: m.migrationId, phase: MIGRATION_PHASES[i],
        manifestSHA256: hash, previousEvidenceSHA256: history.at(-1)?.evidenceSHA256 ?? null,
        evidenceSHA256: createHash('sha256').update('fixture-' + i).digest('hex'),
        parityVerified: i >= 3, restoreVerified: i >= 8, oldProviderAvailable: true, oldProviderReadOnly: i >= 7 };
      expect(await controller.record(r)).toBe('RECORDED_NONDESTRUCTIVE_EVIDENCE');
      expect(await controller.record(r)).toBe('ALREADY_RECORDED');
    }
    expect(source.toString()).toBe('abc'); expect(history).toHaveLength(10);
  });
  it('rejects skip, corruption, changed manifest, duplicate conflict and live SQLite object copying', async () => {
    const m = manifest(), records: MigrationEvidence[] = [], hash = migrationManifestHash(m);
    const c = new PortableMigration(m, { async read() { return records; },
      async append(_, r) { records.push(r); } }, { async verify() { return true; } }, 'SYNTHETIC_ONLY');
    const r: MigrationEvidence = { migrationId: m.migrationId, phase: 'EXPORT', manifestSHA256: hash,
      previousEvidenceSHA256: null, evidenceSHA256: 'a'.repeat(64), parityVerified: false,
      restoreVerified: false, oldProviderAvailable: true, oldProviderReadOnly: false };
    await expect(c.record({ ...r, phase: 'VERIFY' })).rejects.toThrow('INVALID_OR_UNVERIFIED');
    await expect(c.record({ ...r, manifestSHA256: 'b'.repeat(64) })).rejects.toThrow('INVALID_OR_UNVERIFIED');
    await c.record(r);
    await expect(c.record({ ...r, evidenceSHA256: 'b'.repeat(64) })).rejects.toThrow('INVALID_OR_UNVERIFIED');
    const sqlite = manifest(); sqlite.items[0].logicalPath = '/active/main.sqlite-wal';
    expect(() => migrationManifestHash(sqlite)).toThrow('INVALID_OR_UNVERIFIED');
    sqlite.items[0].consistency = 'SQLITE_NATIVE_BACKUP';
    expect(() => migrationManifestHash(sqlite)).not.toThrow();
    records[0] = { ...r, oldProviderAvailable: false };
    await expect(c.record(r)).rejects.toThrow('INVALID_OR_UNVERIFIED');
  });
});
