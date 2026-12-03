import assert from 'node:assert/strict';
import { test } from 'node:test';
import { compareV2CatalogStage, V2_CATALOG_STAGES } from './catalogStage.node.ts';
import { V2_DESIGN_GUARD_SPECIFICATION } from './guardSpecification.node.ts';
import { U3_OPERATIONAL_GUARD_SPECIFICATION } from './operationalGuards.node.ts';
import {
  V2_AUTOINDEXES, V2_COLUMNS, V2_DECLARATIONS, V2_FOREIGN_KEYS, V2_INDEXES, V2_INDEX_SQL,
  V2_METADATA, V2_RETAINED_SCHEMA_SQL, V2_TABLE_SQL, type V2PhysicalObservation,
} from './sqlite.node.ts';

// A structural test vector, not an observation from SQLite or an opening credential.
function fixture(): V2PhysicalObservation {
  const indexes = [...V2_INDEXES, ...V2_AUTOINDEXES];
  return {
    schema: [
      ...Object.entries(V2_TABLE_SQL).map(([name, sql]) => ({ type: 'table', name, tbl_name: name, sql })),
      ...V2_INDEXES.map((i, n) => ({ type: 'index', name: i.name, tbl_name: i.table, sql: V2_INDEX_SQL[n] })),
      ...V2_AUTOINDEXES.map(i => ({ type: 'index', name: i.name, tbl_name: i.table, sql: null })),
    ],
    tables: (Object.keys(V2_COLUMNS) as (keyof typeof V2_COLUMNS)[]).map(name => ({
      name,
      columns: V2_DECLARATIONS[name].map((d, cid) => {
        const constraint = d.split(' GENERATED ALWAYS')[0];
        const [column, type] = constraint.split(' '), pk = constraint.includes('PRIMARY KEY') ? 1 : 0;
        return { cid, name: column, type, notnull: constraint.includes('NOT NULL') || (pk === 1 && type !== 'INTEGER') ? 1 : 0,
          dflt_value: null, pk, hidden: d.includes('GENERATED ALWAYS') ? 3 : 0 };
      }),
      foreignKeys: V2_FOREIGN_KEYS.filter(f => f.table === name).flatMap((f, id) =>
        f.columns.map((from, seq) => ({ id, seq, table: f.parent, from, to: f.parentColumns[seq],
          on_update: f.onUpdate, on_delete: f.onDelete, match: 'NONE' }))),
      indexes: indexes.filter(i => i.table === name).map((i, seq) => ({ seq, name: i.name, unique: i.unique ? 1 : 0,
        origin: i.name.startsWith('sqlite_autoindex_') ? 'pk' : 'c', partial: i.where === null ? 0 : 1 })),
    })),
    indexes: indexes.map(i => ({ name: i.name, keys: [
      ...i.columns.map((name, seqno) => ({ seqno, cid: (V2_COLUMNS[i.table] as readonly string[]).indexOf(name),
        name, desc: 0, coll: 'BINARY', key: 1 })),
      { seqno: i.columns.length, cid: -1, name: null, desc: 0, coll: 'BINARY', key: 0 },
    ] })),
    metadata: [{ id: 1, version: V2_METADATA.version, schema_identity: V2_METADATA.schema_identity,
      incarnation: 'u2-a4-test-vector', policy: '{}', next_namespace: 1, next_publication: 1 }],
    applicationId: V2_METADATA.application_id, userVersion: V2_METADATA.user_version,
  };
}

const u2 = 'U2_PRE_ENFORCEMENT', u3 = 'U3_ENFORCEMENT';
const compareU2 = (observation: unknown) => compareV2CatalogStage(u2, { stage: u2, observation });
const compareU3 = (observation: unknown) => compareV2CatalogStage(u3, { stage: u3, observation });

test('catalog: generated CASE predicates do not imply NOT NULL or permit a changed expression', () => {
  const actual = fixture();
  const journal = actual.tables.find(t => t.name === 'invocation_evidence')!;
  const marker = journal.columns.find(c => c.name === 'purged_discovery_marker')!;
  assert.equal(marker.notnull, 0);
  assert.equal(marker.hidden, 3);
  assert.equal(compareU2(actual).status, 'BASELINE_MATCH');
  marker.notnull = 1;
  assert.deepEqual(compareU2(actual).differences, ['COLUMN_ATTRIBUTES:invocation_evidence']);
  marker.notnull = 0;
  const schema = actual.schema.find(r => r.name === 'invocation_evidence' && r.type === 'table')!;
  const original = schema.sql!;
  assert.match(original, /IS NOT NULL/);
  schema.sql = original.replace('IS NOT NULL', 'IS NULL');
  assert.deepEqual(compareU2(actual).differences, ['SCHEMA_SQL:invocation_evidence']);
});

test('u2-a4: trigger-free DDL can match only the pre-enforcement baseline', () => {
  const actual = fixture();
  assert.equal(actual.schema.length, 63);
  assert.equal(V2_INDEXES.length, 46);
  assert.equal(V2_AUTOINDEXES.length, 8);
  assert.equal(V2_FOREIGN_KEYS.length, 39);
  assert.doesNotMatch(V2_RETAINED_SCHEMA_SQL, /\bCREATE\s+(?:(?:TEMP|TEMPORARY)\s+)?TRIGGER\b/i);
  assert.deepEqual(V2_CATALOG_STAGES[u2].guards, []);
  assert.ok(Object.isFrozen(V2_CATALOG_STAGES[u2].guards));
  assert.ok(V2_CATALOG_STAGES[u3].guards.length > 0);
  const result = compareU2(actual);
  assert.equal(result.status, 'BASELINE_MATCH');
  assert.equal(result.expectedSpecificationStatus, 'INCOMPLETE');
  assert.deepEqual(result.differences, []);
  assert.equal(result.operationallyAccepted, false);
  assert.deepEqual(result.unresolved, ['FINAL_GUARD_NAMES_BODIES_AND_RETAIN_REPLACE_DROP_DISPOSITION']);
  assert.ok(result.operationalBlockers.includes('TRUSTED_QUIESCENCE_PROVIDER_AND_WRITABLE_HANDOFF_IMPLEMENTATION'));
});

test('u2-a4: missing, accessor-backed or crossed stage tags refuse without inference', () => {
  const observation = fixture();
  assert.throws(() => compareV2CatalogStage(u2, { observation }), /MISSING_V2_CATALOG_STAGE_EVIDENCE/);
  assert.throws(() => compareV2CatalogStage(u2, { stage: u2 }), /MISSING_V2_CATALOG_STAGE_EVIDENCE/);
  assert.throws(() => compareV2CatalogStage(u2, {
    get stage() { return assert.fail('do not evaluate a stage accessor'); }, observation,
  }), /MISSING_V2_CATALOG_STAGE_EVIDENCE/);
  assert.throws(() => compareV2CatalogStage(u2, { stage: u3, observation }), /V2_CATALOG_STAGE_MISMATCH/);
  assert.throws(() => compareV2CatalogStage(u3, { stage: u2, observation }), /V2_CATALOG_STAGE_MISMATCH/);
  assert.throws(() => compareV2CatalogStage('unknown' as typeof u2, { stage: u2, observation }), /UNKNOWN_V2_CATALOG_STAGE/);
  assert.throws(() => compareV2CatalogStage(u2, { stage: 'unknown', observation }), /MISSING_V2_CATALOG_STAGE_EVIDENCE/);
});

test('u2-a4: missing catalog rows and altered retained definitions do not match either stage', () => {
  const actual = fixture();
  const { schema: _, ...missing } = actual;
  assert.throws(() => compareU2(missing), /MALFORMED_PHYSICAL_CATALOG/);
  assert.throws(() => compareU3(missing), /MALFORMED_PHYSICAL_CATALOG/);
  const incomplete = { ...actual, schema: actual.schema.filter(row => row.name !== 'records') };
  assert.deepEqual(compareU2(incomplete).differences, ['SCHEMA_SQL:records']);
  assert.equal(compareU2(incomplete).status, 'INCOMPATIBLE');
  assert.equal(compareU3(incomplete).status, 'INCOMPATIBLE');
  assert.equal(compareU2(incomplete).operationallyAccepted, false);
  assert.equal(compareU3(incomplete).operationallyAccepted, false);
  const altered = { ...actual, schema: actual.schema.map(row => row.name === 'records'
    ? { ...row, sql: String(row.sql).replace('STRICT;', ';') } : row) };
  assert.deepEqual(compareU2(altered).differences, ['SCHEMA_SQL:records']);
  assert.ok(compareU3(altered).differences.includes('SCHEMA_SQL:records'));
});

test('u2-a20: missing denial guards and extra historical or candidate guards are incompatible in U3', () => {
  const actual = fixture();
  const unresolved = compareU3(actual);
  assert.equal(unresolved.status, 'INCOMPATIBLE');
  assert.ok(unresolved.differences.every(d => d.startsWith('MISSING_GUARD:')));
  assert.equal(unresolved.operationallyAccepted, false);
  assert.ok(unresolved.unresolved.includes('FINAL_GUARD_NAMES_BODIES_AND_RETAIN_REPLACE_DROP_DISPOSITION'));
  for (const name of ['permits_insert_guard', 'permits_update_guard', 'candidate_only']) {
    const candidate = { type: 'trigger', name, tbl_name: 'permits',
      sql: `CREATE TRIGGER ${name} BEFORE DELETE ON permits BEGIN SELECT 1; END` };
    const withTrigger = { ...actual, schema: [...actual.schema, candidate] };
    const preliminary = compareU2(withTrigger), eventual = compareU3(withTrigger);
    assert.equal(preliminary.status, 'INCOMPATIBLE');
    assert.deepEqual(preliminary.differences, [`UNEXPECTED_PRE_ENFORCEMENT_TRIGGER:${name}`]);
    assert.equal(eventual.status, 'INCOMPATIBLE');
    assert.ok(eventual.differences.includes(`EXTRA_GUARD:${name}`));
    assert.deepEqual(eventual.unresolvedGuards, [candidate]);
    assert.equal(eventual.operationallyAccepted, false);
  }
});

test('u2-a21: A20 fallback cannot satisfy the distinct operational specification', () => {
  const actual = fixture();
  actual.schema = [...actual.schema, ...V2_DESIGN_GUARD_SPECIFICATION.definitions.map(g => ({
    type: 'trigger', name: g.name, tbl_name: g.table, sql: g.normalizedDefinition,
  }))];
  const stage = 'U3_ENFORCED';
  const result = compareV2CatalogStage(stage, { stage, observation: actual });
  assert.equal(result.status, 'INCOMPATIBLE');
  assert.ok(result.differences.length > 0);
  assert.equal(result.expectedSpecificationStatus, 'INCOMPLETE');
  assert.equal(result.operationallyAccepted, false);
  assert.equal(compareU2(actual).status, 'INCOMPATIBLE');
  assert.throws(() => compareV2CatalogStage(stage, { stage: u2, observation: actual }), /V2_CATALOG_STAGE_MISMATCH/);
  for (const patch of [{ tbl_name: 'permits' }, { sql: 'SELECT 1' }]) {
    const altered = fixture();
    altered.schema = [...altered.schema, ...actual.schema.filter(r => r.type === 'trigger')]
      .map((row, n) => n === 63 ? { ...row, ...patch } : row);
    assert.equal(compareV2CatalogStage(stage, { stage, observation: altered }).status, 'INCOMPATIBLE');
  }
});

test('a21: exact operational design inventory remains unresolved, never installed or operationally accepted', () => {
  const actual = fixture();
  actual.schema = [...actual.schema, ...U3_OPERATIONAL_GUARD_SPECIFICATION.definitions.map(g => ({
    type: 'trigger', name: g.name, tbl_name: g.table, sql: g.sql,
  }))];
  const stage = 'U3_OPERATIONAL_GUARD_SPECIFICATION';
  const result = compareV2CatalogStage(stage, { stage, observation: actual });
  assert.equal(result.status, 'ENFORCEMENT_UNRESOLVED');
  assert.deepEqual(result.differences, []);
  assert.equal(result.operationallyAccepted, false);
  assert.equal(compareU2(actual).status, 'INCOMPATIBLE');
});

test('u2-a8: malformed trigger leaves refuse in either stage before candidate policy', () => {
  // Independently authored row; never installed or executed.
  const trigger = { type: 'trigger', name: 'specimen', tbl_name: 'records',
    sql: 'CREATE TRIGGER specimen AFTER INSERT ON records BEGIN SELECT 1; END' };
  const actual = fixture();
  for (const key of Object.keys(trigger)) {
    for (const record of [
      Object.fromEntries(Object.entries(trigger).filter(([k]) => k !== key)),
      { ...trigger, [key]: null },
    ]) {
      const observation = { ...actual, schema: [...actual.schema, record] };
      assert.throws(() => compareU2(observation), /MALFORMED_PHYSICAL_CATALOG/);
      assert.throws(() => compareU3(observation), /MALFORMED_PHYSICAL_CATALOG/);
    }
  }
  const collision = { ...actual, schema: [...actual.schema, { ...trigger, name: 'records' }] };
  assert.ok(compareU3(collision).differences.includes('SCHEMA_SQL:records'));
  assert.equal(compareU3(collision).status, 'INCOMPATIBLE');
  assert.equal(compareU2(collision).status, 'INCOMPATIBLE');
});

test('A30 missing nullable fields are not explicit NULL catalog evidence',()=>{
  const actual=fixture();
  assert.equal(compareU2(actual).status,'BASELINE_MATCH');
  const index=actual.schema.find(row=>row.sql===null)!;
  assert.ok(index);
  const {sql:_sql,...missingSql}=index;
  assert.throws(()=>compareU2({...actual,schema:actual.schema.map(row=>row===index?missingSql:row)}),
    /MALFORMED_PHYSICAL_CATALOG/);
  const table=actual.tables[0],column=table.columns[0];
  assert.equal(column.dflt_value,null);
  const {dflt_value:_default,...missingDefault}=column;
  assert.throws(()=>compareU2({...actual,tables:actual.tables.map(t=>t===table?
    {...t,columns:t.columns.map(c=>c===column?missingDefault:c)}:t)}),/MALFORMED_PHYSICAL_CATALOG/);
});

test('A30 missing nonnullable row fields refuse without inference',()=>{
  const actual=fixture(),row=actual.schema[0],{name:_name,...missing}=row;
  assert.throws(()=>compareU2({...actual,schema:[missing,...actual.schema.slice(1)]}),/MALFORMED_PHYSICAL_CATALOG/);
});

test('u2-a9r: whitespace-only definitions refuse and SQLite case collisions remain incompatible', () => {
  const actual = fixture();
  const candidate = { type: 'trigger', name: 'ReCoRdS', tbl_name: 'permits',
    sql: 'CREATE TRIGGER ReCoRdS BEFORE DELETE ON permits BEGIN SELECT 1; END' };
  const collision = { ...actual, schema: [...actual.schema, candidate] };
  assert.equal(compareU2(collision).status, 'INCOMPATIBLE');
  assert.ok(compareU3(collision).differences.includes('SCHEMA_SQL:records'));
  assert.equal(compareU3(collision).status, 'INCOMPATIBLE');
  const blank = { ...actual, schema: [...actual.schema, { ...candidate, name: 'blank', sql: ' \t\n' }] };
  for (const compare of [compareU2, compareU3]) assert.throws(() => compare(blank), /MALFORMED_PHYSICAL_CATALOG/);
});

test('u2-a8: the old A4 fixture projection without index_list.seq now refuses', () => {
  const observation = fixture();
  const old = { ...observation, tables: observation.tables.map(t => ({
    ...t, indexes: t.indexes.map(({ seq: _seq, ...row }) => row),
  })) };
  assert.throws(() => compareU2(old), /MALFORMED_PHYSICAL_CATALOG/);
  assert.equal(compareU2(fixture()).status, 'BASELINE_MATCH');
});

test('u2-a8: a full positive observation satisfies an independent projection cross-check', () => {
  const observation = fixture();
  // Independently asserted inventory and relational checks, not another call
  // into the comparator. The fixture is still synthetic, not native evidence.
  assert.deepEqual(observation.tables.map(t => t.name).sort(), [
    'invocation_evidence', 'invocations', 'meta', 'permits', 'records', 'rides', 'scopes', 'sessions', 'streams',
  ]);
  assert.equal(observation.applicationId, 0x52414532);
  assert.equal(observation.userVersion, 2);
  assert.deepEqual(observation.metadata, [{ id: 1, version: 2, schema_identity: 'RAHAL_RAW_EVIDENCE_SQLITE_V2',
    incarnation: 'u2-a4-test-vector', policy: '{}', next_namespace: 1, next_publication: 1 }]);
  assert.equal(observation.indexes.length, 54);
  const allIndexNames: string[] = [];
  let foreignKeyCount = 0, autoindexCount = 0;
  for (const table of observation.tables) {
    const ddl = observation.schema.find(row => row.type === 'table' && row.name === table.name)!;
    assert.equal(ddl.tbl_name, table.name);
    const declarations = String(ddl.sql).split('\n').slice(1, 1 + table.columns.length);
    assert.deepEqual(declarations.map(line => line.trim().split(' ')[0]), table.columns.map(c => c.name));
    assert.ok(table.columns.every((c, n) => c.cid === n && Object.hasOwn(c, 'dflt_value') && c.dflt_value === null));
    const groups = new Set(table.foreignKeys.map(fk => fk.id));
    assert.equal((String(ddl.sql).match(/\bFOREIGN KEY \(/g) ?? []).length, groups.size);
    for (const fk of table.foreignKeys) {
      assert.ok(table.columns.some(c => c.name === fk.from));
      assert.ok(observation.tables.some(t => t.name === fk.table && t.columns.some(c => c.name === fk.to)));
    }
    foreignKeyCount += groups.size;
    for (const [seq, index] of table.indexes.entries()) {
      assert.equal(index.seq, seq);
      allIndexNames.push(index.name);
      const definition = observation.schema.find(r => r.type === 'index' && r.name === index.name)!;
      assert.equal(definition.tbl_name, table.name);
      const keys = observation.indexes.find(i => i.name === index.name)!.keys;
      const expectedKeys = index.origin === 'pk'
        ? table.columns.filter(c => c.pk).map(c => c.name)
        : String(definition.sql).match(/ ON \w+ \(([^)]+)\)/)![1].split(', ');
      if (index.origin === 'pk') { assert.equal(definition.sql, null); autoindexCount++; }
      assert.deepEqual(keys.slice(0, -1).map(k => k.name), expectedKeys);
      assert.ok(keys.slice(0, -1).every((k, n) => k.seqno === n && k.key === 1 && table.columns[k.cid].name === k.name));
      assert.deepEqual(keys.at(-1), { seqno: keys.length - 1, cid: -1, name: null, desc: 0, coll: 'BINARY', key: 0 });
    }
  }
  assert.equal(foreignKeyCount, 39);
  assert.equal(autoindexCount, 8);
  assert.equal(new Set(allIndexNames).size, 54);
  assert.deepEqual([...allIndexNames].sort(), observation.indexes.map(i => i.name).sort());
  const result = compareU2(observation);
  assert.equal(result.status, 'BASELINE_MATCH');
  assert.equal(result.operationallyAccepted, false);
});
