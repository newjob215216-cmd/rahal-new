/** Authored A21 regression source. Not executed during A21. */
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { test } from 'node:test';
import { INVOCATION_EVENTS } from './model.ts';
import { V2_FOREIGN_KEYS, V2_RETAINED_SCHEMA_SQL } from './sqlite.node.ts';
import { V2_DESIGN_GUARD_SPECIFICATION } from './guardSpecification.node.ts';
import { CORE_SQL_AUTHORITY_ABI } from './guardAuthority.node.ts';
import { compareOperationalGuards, compareOperationalInventory,
  OPERATIONAL_PROPOSAL_RECONCILIATION as definitions, U3_OPERATIONAL_GUARD_SPECIFICATION as spec } from './operationalGuards.node.ts';
import { EVENT_MUTATION_SCHEDULES, FK_STATEMENT_ORDER, INITIAL_ADMISSION_ORDER, NINE_TABLE_MUTATIONS,
  OPERATIONAL_ENFORCEMENT_CROSSWALK, RESOURCE_DIMENSIONS, requireSupportedOperationalPath } from './operationalMutationContract.node.ts';
import { exactSafeDelta } from './ordinaryFailurePlan.node.ts';

const expectedNames = [
  'v2_meta_insert_guard', 'v2_meta_update_guard', 'v2_meta_delete_guard',
  'v2_scopes_insert_guard', 'v2_scopes_update_guard', 'v2_scopes_delete_guard',
  'v2_sessions_insert_guard', 'v2_sessions_update_guard', 'v2_sessions_delete_guard',
  'v2_streams_insert_guard', 'v2_streams_update_guard', 'v2_streams_delete_guard',
  'v2_rides_insert_guard', 'v2_rides_update_guard', 'v2_rides_delete_guard',
  'permits_insert_guard', 'permits_update_guard', 'v2_permits_delete_guard',
  'v2_records_insert_guard', 'v2_records_update_guard', 'v2_records_delete_guard',
  'v2_invocations_insert_guard', 'v2_invocations_update_guard', 'v2_invocations_delete_guard',
  'v2_invocation_evidence_insert_guard', 'v2_invocation_evidence_update_guard', 'v2_invocation_evidence_delete_guard',
  'v2_invocation_evidence_apply_projection',
];
const rows = () => definitions.map(g => ({ name: g.name, tbl_name: g.table, sql: g.sql }));
test('a21: every restated proposal has a complete, byte-bound individual disposition, not assumed approval', () => {
  assert.deepEqual(definitions.map(g => g.name), expectedNames);
  for (const g of definitions) {
    assert.equal(createHash('sha256').update(g.sql).digest('hex'), g.sha256);
    assert.equal(g.sql, `CREATE TRIGGER ${g.name} ${g.timing} ${g.event} ON ${g.table} BEGIN ${g.body} END`);
    assert.equal(g.normalizedDefinition, g.sql);
    assert.ok(g.reason && g.oldNew && g.coreAuthority && g.foreignKeyDependencies && g.directSqlBypass);
    assert.ok(g.invariants.length && g.transactionDependencies.length && g.sources.length);
    assert.ok(['retain', 'replace', 'drop'].includes(g.disposition));
    assert.equal(g.acceptedFinalDefinition, false);
    assert.equal(g.installed, false);
  }
  assert.equal(definitions.filter(g => g.coverage === 'OPERATION_SPECIFIC_CONDITIONAL').length, 3);
  assert.equal(definitions.filter(g => g.coverage === 'PERMANENT_DENIAL').length, 10);
  assert.equal(definitions.filter(g => g.coverage === 'UNRESOLVED_SURFACE_DENIAL').length, 15);
});
test('a21: fallback is independently addressable and never installed as final operational catalog', () => {
  assert.equal(V2_DESIGN_GUARD_SPECIFICATION.classification, 'A20_FAIL_CLOSED_FALLBACK');
  assert.equal(V2_DESIGN_GUARD_SPECIFICATION.installableAsFinalU3, false);
  assert.equal(V2_DESIGN_GUARD_SPECIFICATION.operational, spec);
  assert.equal(spec.installable, false);
  assert.equal(spec.complete, false);
  assert.equal(spec.operationallyAccepted, false);
  assert.doesNotMatch(V2_RETAINED_SCHEMA_SQL, /CREATE TRIGGER/i);
  assert.ok(compareOperationalInventory(V2_DESIGN_GUARD_SPECIFICATION.definitions.map(g =>
    ({ name: g.name, tbl_name: g.table, sql: g.sql }))).differences.length);
});
test('a21: strict comparison rejects every omitted/extra/altered definition and metadata field', () => {
  assert.equal(compareOperationalGuards(definitions).status, 'EXACT_INCOMPLETE_OPERATIONAL_SPECIFICATION');
  assert.deepEqual(compareOperationalInventory(rows()).differences, []);
  for (let n = 0; n < definitions.length; n++) {
    const missing = rows(); missing.splice(n, 1);
    assert.ok(compareOperationalInventory(missing).differences.length);
    for (const field of Object.keys(definitions[n])) {
      const altered = structuredClone(definitions) as unknown as Record<string, unknown>[];
      delete altered[n][field];
      assert.equal(compareOperationalGuards(altered).status, 'INCOMPATIBLE');
    }
    for (const patch of [{ tbl_name: 'wrong' }, { sql: definitions[n].sql.replace(' BEGIN ', ' WHEN 1 BEGIN ') },
      { sql: definitions[n].sql.replace(' BEFORE ', ' AFTER ').replace(' AFTER INSERT ', ' BEFORE DELETE ') },
      { sql: definitions[n].sql.replace(definitions[n].body, 'SELECT 1;') }]) {
      const altered = rows(); altered[n] = { ...altered[n], ...patch };
      assert.ok(compareOperationalInventory(altered).differences.length);
    }
  }
  const dup = rows(); dup.push({ ...dup[0], name: dup[0].name.toUpperCase() });
  assert.ok(compareOperationalInventory(dup).differences.some(d => d.startsWith('GUARD_NAME_COLLISION:')));
  const accessor = structuredClone(definitions);
  Object.defineProperty(accessor[0], 'body', { enumerable: true, get() { assert.fail('accessor invoked'); } });
  assert.equal(compareOperationalGuards(accessor).status, 'INCOMPATIBLE');
});
test('a21: nine tables, fifteen events and all 39 unchanged timing edges have explicit dependencies', () => {
  assert.equal(NINE_TABLE_MUTATIONS.length, 9);
  assert.deepEqual(EVENT_MUTATION_SCHEDULES.map(e => e.event), INVOCATION_EVENTS);
  assert.equal(FK_STATEMENT_ORDER.length, 39);
  assert.deepEqual(FK_STATEMENT_ORDER.map(f => f.edge), V2_FOREIGN_KEYS);
  for (const e of EVENT_MUTATION_SCHEDULES) {
    assert.ok(e.oldImages && e.newImages && e.permitImages && e.unchanged && e.recordEffects);
    assert.ok(e.replay && e.ambiguousCommit && e.directSql && e.blocker);
    assert.equal(e.resourceEffects.length, RESOURCE_DIMENSIONS.length);
    assert.equal(e.activation, 'REFUSED');
    if (e.event === 'INVOCATION_FAILURE_OBSERVED') assert.doesNotThrow(() => requireSupportedOperationalPath(e.event));
    else assert.throws(() => requireSupportedOperationalPath(e.event), /UNRESOLVED_OPERATION/);
  }
  assert.equal(INITIAL_ADMISSION_ORDER.status, 'REFUSED');
  assert.match(INITIAL_ADMISSION_ORDER.missing, /initial allocation/);
  assert.equal(OPERATIONAL_ENFORCEMENT_CROSSWALK.length, 10);
  assert.ok(OPERATIONAL_ENFORCEMENT_CROSSWALK.every(g => !g.complete && g.sqlGuards.length));
});
test('a21: private authority remains a native-owner requirement, not an actor string or JS SQL callback', () => {
  assert.equal(CORE_SQL_AUTHORITY_ABI.trustedSchema, 'OFF');
  assert.equal(CORE_SQL_AUTHORITY_ABI.usableForApplicationWrites, false);
  assert.equal(CORE_SQL_AUTHORITY_ABI.registrationViaNodeFunction, 'REFUSED_MISSING_INNOCUOUS_FLAG');
  assert.ok(CORE_SQL_AUTHORITY_ABI.requiredNativeFunction.flags.includes('SQLITE_INNOCUOUS'));
  assert.ok(CORE_SQL_AUTHORITY_ABI.requiredNativeFunction.forbiddenFlags.includes('SQLITE_DIRECTONLY'));
  assert.match(definitions.find(g => g.name === 'v2_invocation_evidence_insert_guard')!.body, /rahal_v2_authorize_row/);
  assert.match(definitions.find(g => g.name === 'v2_invocations_update_guard')!.body, /rahal_v2_authorize_row/);
});
test('a21: exact safe arithmetic refuses missing, negative and overflowing resources', () => {
  assert.equal(exactSafeDelta(5, -3), 2);
  assert.equal(exactSafeDelta(Number.MAX_SAFE_INTEGER, -1), Number.MAX_SAFE_INTEGER - 1);
  assert.throws(() => exactSafeDelta(Number.MAX_SAFE_INTEGER, 1), /OVERFLOW/);
  assert.throws(() => exactSafeDelta(0, -1), /OVERFLOW/);
  for (const value of [NaN, Infinity, 0.5, -1]) assert.throws(() => exactSafeDelta(value, 0));
});
