import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { compareV2DesignGuardInventory, compareV2DesignGuardSpecification, GUARDED_TABLES,
  requireV2OperationalGuardSpecification, V2_DESIGN_GUARD_SPECIFICATION as spec } from './guardSpecification.node.ts';
import { G1_G10_RESPONSIBILITIES, HISTORICAL_CANDIDATE_REGISTER, HISTORICAL_GUARD_BODY_EVIDENCE } from './guardResponsibilities.node.ts';
import { GUARD_DRAFTS, NON_TRIGGER_DDL_EVIDENCE, RECONCILED_GUARD_DRAFTS } from './guardCatalog.node.ts';
import { V2_COLUMNS, V2_EXPECTED_PHYSICAL_CATALOG, V2_RETAINED_SCHEMA_SQL } from './sqlite.node.ts';

const hash = (value: string | Buffer) => createHash('sha256').update(value).digest('hex');
const inventory = (): { type: string; name: string; tbl_name: string; sql: string }[] =>
  spec.definitions.map(g => ({ type: 'trigger', name: g.name, tbl_name: g.table, sql: g.sql }));

test('a20: non-null immutable denial design is not a completed or installed operational oracle', () => {
  assert.equal(V2_EXPECTED_PHYSICAL_CATALOG.guards, spec);
  assert.equal(spec.complete, false);
  assert.equal(spec.installed, false);
  assert.equal(spec.operationallyAccepted, false);
  assert.equal(compareV2DesignGuardSpecification(spec).status, 'EXACT_INCOMPLETE_SPECIFICATION');
  assert.ok(Object.isFrozen(spec));
  assert.ok(Object.isFrozen(spec.definitions));
  assert.doesNotMatch(V2_RETAINED_SCHEMA_SQL, /\bCREATE TRIGGER\b/i);
  assert.deepEqual([...GUARDED_TABLES].sort(), Object.keys(V2_COLUMNS).sort());
  assert.equal(spec.definitions.length, GUARDED_TABLES.length * 3);
  for (const g of spec.definitions) {
    assert.ok(Object.isFrozen(g) && Object.isFrozen(g.invariants));
    assert.equal(g.sha256, hash(g.sql));
    assert.equal(g.normalizedDefinition, g.sql);
    assert.equal(g.sql, `CREATE TRIGGER ${g.name} ${g.timing} ${g.event} ON ${g.table} BEGIN ${g.body} END`);
    assert.equal(g.when, null);
    assert.equal(g.body, "SELECT RAISE(ABORT, 'V2_OPERATIONAL_GUARD_SPECIFICATION_INCOMPLETE');");
    assert.equal(g.enforcementStage, 'U3_ENFORCED');
    assert.equal(g.operationalTransition, false);
    assert.ok(g.sources.length && g.dependencies.length && g.invariants.length);
  }
});

test('a20: every actual table event is denied; G1-G10 crosswalk preserves missing successful semantics', () => {
  assert.deepEqual(G1_G10_RESPONSIBILITIES.map(r => r.id), Array.from({ length: 10 }, (_, n) => `G${n + 1}`));
  for (const table of GUARDED_TABLES) for (const event of ['INSERT', 'UPDATE', 'DELETE']) {
    assert.equal(spec.definitions.filter(g => g.table === table && g.event === event).length, 1);
  }
  for (const r of G1_G10_RESPONSIBILITIES) {
    assert.equal(r.completion, 'DENIAL_ONLY_INCOMPLETE');
    assert.ok(r.missing && r.core && r.loader && r.transaction && r.bypass && r.u3);
    assert.ok(r.tables.length && r.declarativeEvidence.length === r.tables.length);
    assert.ok(spec.definitions.some(g => g.invariants.includes(r.id)));
    for (const m of r.mutations) {
      assert.deepEqual(m.events, ['INSERT', 'UPDATE', 'DELETE']);
      assert.ok(m.aliases.includes('REPLACE') && m.aliases.includes('UPSERT') && m.aliases.includes('explicit rowid'));
    }
  }
  for (const row of NON_TRIGGER_DDL_EVIDENCE) {
    assert.ok(row.mutationSurface && row.mechanism && row.evidence && row.reasonNoSeparateTrigger);
    assert.ok(row.directSqlBypass && row.u3Responsibility && row.definitions.length);
    for (const d of row.definitions) assert.equal(hash(d.ddl), d.sha256);
  }
  assert.throws(requireV2OperationalGuardSpecification, /SPECIFICATION_INCOMPLETE/);
  for (const _operation of spec.deferred) assert.throws(requireV2OperationalGuardSpecification, /SPECIFICATION_INCOMPLETE/);
});

test('a20: all 21 original draft bytes and individual dispositions remain independently inspectable', () => {
  assert.equal(GUARD_DRAFTS.length, 21);
  assert.equal(RECONCILED_GUARD_DRAFTS.length, 21);
  assert.equal(new Set(RECONCILED_GUARD_DRAFTS.map(d => d.draft.name)).size, 21);
  for (const r of RECONCILED_GUARD_DRAFTS) {
    assert.equal(hash(r.draft.sql), r.sourceSha256);
    assert.ok(['retain', 'replace', 'drop'].includes(r.decision));
    assert.ok(r.reason && r.dependencies.length);
    assert.equal(r.acceptedForOperationalUse, false);
  }
  assert.equal(HISTORICAL_CANDIDATE_REGISTER.declaredCount, 28);
  assert.equal(HISTORICAL_CANDIDATE_REGISTER.recovery, 'OWNER_RESTATED_A21_SECTION_4');
  assert.equal(new Set(HISTORICAL_CANDIDATE_REGISTER.recoveredNames).size, 28);
});

test('a20: all three historical Permit editions have recoverable exact raw bytes and DROP decisions', () => {
  const e = HISTORICAL_GUARD_BODY_EVIDENCE;
  const root = new URL('../../../../../', import.meta.url);
  const source = readFileSync(fileURLToPath(new URL(e.source, root)));
  assert.equal(hash(source), e.sourceSha256);
  const lines = source.toString('utf8').match(/.*(?:\n|$)/g)!;
  assert.equal(e.editions.length, 3);
  for (const edition of e.editions) {
    const raw = lines.slice(edition.first - 1, edition.last).join('');
    assert.equal(Buffer.byteLength(raw), edition.bytes);
    assert.equal(hash(raw), edition.sha256);
    assert.match(raw, new RegExp(`CREATE TRIGGER ${edition.name}`));
    assert.equal(edition.disposition, 'drop');
    assert.equal(edition.installed, false);
  }
});

test('a20: exact stage inventory rejects missing, extra, altered, colliding and mistimed definitions', () => {
  assert.deepEqual(compareV2DesignGuardInventory('U2_PRE_ENFORCEMENT', []).differences, []);
  assert.deepEqual(compareV2DesignGuardInventory('U3_ENFORCEMENT', inventory()).differences, []);
  assert.equal(compareV2DesignGuardInventory('U3_ENFORCEMENT', []).differences.length, spec.definitions.length);
  assert.equal(compareV2DesignGuardInventory('U2_PRE_ENFORCEMENT', inventory()).differences.length, spec.definitions.length);
  for (let n = 0; n < spec.definitions.length; n++) {
    const missing = inventory(); missing.splice(n, 1);
    assert.ok(compareV2DesignGuardInventory('U3_ENFORCEMENT', missing).differences.some(d => d.startsWith('MISSING_GUARD:')));
    for (const patch of [
      { tbl_name: 'other' }, { sql: spec.definitions[n].sql.replace(' BEFORE ', ' AFTER ') },
      { sql: spec.definitions[n].sql.replace(' BEGIN ', ' WHEN 1 BEGIN ') },
      // Replace only the event token. The old chained replacement turned a
      // DELETE definition back into DELETE, so it asserted rejection of an
      // unchanged, valid row rather than testing an altered event.
      { sql: spec.definitions[n].sql.replace(`BEFORE ${spec.definitions[n].event} ON`,
        `BEFORE ${spec.definitions[n].event === 'INSERT' ? 'UPDATE' : 'INSERT'} ON`) },
      { sql: spec.definitions[n].sql.replace(spec.definitions[n].body, 'SELECT 1;') },
    ]) {
      const altered = inventory(); altered[n] = { ...altered[n], ...patch };
      assert.notDeepEqual(altered[n], inventory()[n], `mutation must alter ${spec.definitions[n].name}`);
      assert.ok(compareV2DesignGuardInventory('U3_ENFORCEMENT', altered).differences.length);
    }
  }
  const duplicate = inventory(); duplicate.push({ ...duplicate[0], name: duplicate[0].name.toUpperCase() });
  assert.ok(compareV2DesignGuardInventory('U3_ENFORCEMENT', duplicate).differences.some(d => d.startsWith('GUARD_NAME_COLLISION:')));
});

test('a20: wrong hashes, evidence, dispositions, completeness or stages never match the design', () => {
  for (const field of ['sha256', 'disposition', 'enforcementStage', 'body', 'when', 'dependencies', 'sources']) {
    const observed = structuredClone(spec) as unknown as { definitions: Record<string, unknown>[] };
    delete observed.definitions[0][field];
    assert.equal(compareV2DesignGuardSpecification(observed).status, 'INCOMPATIBLE');
  }
  for (const [field, value] of [
    ['sha256', '0'.repeat(64)], ['disposition', 'drop'], ['enforcementStage', 'U2_PRE_ENFORCEMENT'],
    ['dependencies', []], ['sources', []], ['invariants', []],
  ] as const) {
    const observed = structuredClone(spec) as unknown as { definitions: Record<string, unknown>[] };
    observed.definitions[0][field] = value;
    assert.equal(compareV2DesignGuardSpecification(observed).status, 'INCOMPATIBLE');
  }
  for (const patch of [{ complete: true }, { status: 'COMPLETE' }, { definitions: [] }, { installed: true }]) {
    assert.equal(compareV2DesignGuardSpecification({ ...spec, ...patch }).status, 'INCOMPATIBLE');
  }
  const bad = inventory();
  Object.defineProperty(bad[0], 'sql', { get() { assert.fail('must not invoke accessor'); }, enumerable: true });
  assert.throws(() => compareV2DesignGuardInventory('U3_ENFORCEMENT', bad), /MALFORMED_GUARD_INVENTORY/);
});
