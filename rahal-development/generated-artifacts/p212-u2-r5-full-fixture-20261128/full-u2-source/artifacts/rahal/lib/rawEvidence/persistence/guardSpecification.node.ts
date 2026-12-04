/** Design-time data only. No installer, connection, UDF, or write authority.
 * A20 §13 explicitly permits a supported fail-closed boundary when a legal
 * transition cannot be derived. These definitions DENY work; they do not
 * implement the missing successful G1–G10 transition calculus. */
import { createHash } from 'node:crypto';
import { freezeData } from '../serialization.ts';
import { insist } from './model.ts';
import { U3_OPERATIONAL_GUARD_SPECIFICATION } from './operationalGuards.node.ts';

export const GUARDED_TABLES = [
  'meta', 'scopes', 'sessions', 'streams', 'rides', 'permits', 'records', 'invocations', 'invocation_evidence',
] as const;
export type GuardedTable = typeof GUARDED_TABLES[number];
export type InvariantId = `G${1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10}`;
export const TABLE_INVARIANTS: Readonly<Record<GuardedTable, readonly InvariantId[]>> = freezeData({
  meta: ['G6', 'G7', 'G9'], scopes: ['G1', 'G3', 'G7', 'G10'],
  sessions: ['G1', 'G7', 'G10'], streams: ['G1', 'G4', 'G8', 'G10'],
  rides: ['G6', 'G7', 'G9'], permits: ['G1', 'G4', 'G5', 'G6', 'G9', 'G10'],
  records: ['G1', 'G4', 'G5', 'G6', 'G9', 'G10'],
  invocations: ['G1', 'G2', 'G3', 'G4', 'G6', 'G8', 'G9', 'G10'],
  invocation_evidence: ['G1', 'G2', 'G3', 'G4', 'G5', 'G6', 'G8', 'G9', 'G10'],
});
const source = 'A20 §§9,12,13; authoritative loader contract §§4.3,11; retained V2 opening refusal';
export type DesignGuard = Readonly<{
  id: string; name: string; table: GuardedTable; timing: 'BEFORE';
  event: 'INSERT' | 'UPDATE' | 'DELETE'; when: null; body: string; sql: string;
  normalizedDefinition: string; sha256: string; invariants: readonly InvariantId[];
  sources: readonly string[]; dependencies: readonly string[];
  disposition: 'retain'; enforcementStage: 'U3_ENFORCED';
  purpose: 'FAIL_CLOSED_ONLY'; operationalTransition: false;
}>;
const hash = (sql: string) => createHash('sha256').update(sql, 'utf8').digest('hex');

// One denial per actual SQLite table/event surface. This count is not a new
// claim about the 28 historical proposed names or the final enabling oracle.
const definitions: readonly DesignGuard[] = freezeData(GUARDED_TABLES.flatMap(table =>
  (['INSERT', 'UPDATE', 'DELETE'] as const).map(event => {
    const name = `v2_blocked_${table}_${event.toLowerCase()}`;
    const body = "SELECT RAISE(ABORT, 'V2_OPERATIONAL_GUARD_SPECIFICATION_INCOMPLETE');";
    const sql = `CREATE TRIGGER ${name} BEFORE ${event} ON ${table} BEGIN ${body} END`;
    return { id: `v2.fail-closed.${table}.${event.toLowerCase()}`, name, table, timing: 'BEFORE' as const,
      event, when: null, body, sql, normalizedDefinition: sql, sha256: hash(sql),
      invariants: TABLE_INVARIANTS[table], sources: [source],
      dependencies: ['U3 trusted schema/connection ownership', 'Exact installed-body verification before operations'],
      disposition: 'retain' as const, enforcementStage: 'U3_ENFORCED' as const,
      purpose: 'FAIL_CLOSED_ONLY' as const, operationalTransition: false as const };
  })));

export const V2_DESIGN_GUARD_SPECIFICATION = freezeData({
  id: 'RAHAL_V2_DESIGN_GUARDS_FAIL_CLOSED',
  classification: 'A20_FAIL_CLOSED_FALLBACK',
  installableAsFinalU3: false,
  operational: U3_OPERATIONAL_GUARD_SPECIFICATION,
  status: 'INCOMPLETE_FAIL_CLOSED',
  complete: false,
  definitions,
  installed: false,
  operationallyAccepted: false,
  // Never use these denials as the final successful-transition specification.
  missing: [
    'Independent typed SQL reduction and accounting for all supported events',
    'Event-first initial allocation and exact atomic Ledger/Permit application schedule',
    'Live private Core-to-SQL authority and exact accepted trigger chain',
    'Restoration, first publication, Cut, release and finalization proof bindings',
    'Successful-operation replacement for every still-denied mutation surface',
  ],
  deferred: ['D9A', 'SEQUENCE_POLICY_A_OR_B', 'UNSUPPORTED_CLOSE', 'SURVIVOR_NUMBERING'],
  // This is a physical baseline fact, not the successful-operation oracle.
  u2PhysicalTriggers: [] as readonly never[],
} as const);

/** Do not accept caller data, an actor label or a matching Journal image as
 * permission to use a partially specified write operation. No override flag. */
export function requireV2OperationalGuardSpecification(): never {
  throw new Error('V2_OPERATIONAL_GUARD_SPECIFICATION_INCOMPLETE');
}

/** Exact ordinary-data comparison, including evidence and dispositions.
 * Does not invoke accessors; hostile Proxy traps are outside this data ABI.
 * The trusted reference bounds traversal. No supplied reference is accepted. */
export function compareV2DesignGuardSpecification(observed: unknown) {
  const differences: string[] = [];
  const compare = (expected: unknown, actual: unknown, path: string) => {
    if (expected === null || typeof expected !== 'object') {
      if (expected !== actual) differences.push(`VALUE:${path}`);
      return;
    }
    const array = Array.isArray(expected);
    if (actual === null || typeof actual !== 'object' || Array.isArray(actual) !== array ||
      !(array ? Object.getPrototypeOf(actual) === Array.prototype :
        [Object.prototype, null].includes(Object.getPrototypeOf(actual)))) {
      differences.push(`SHAPE:${path}`); return;
    }
    const keys = Reflect.ownKeys(expected);
    if (Reflect.ownKeys(actual).some(key => !keys.includes(key))) differences.push(`EXTRA:${path}`);
    for (const key of keys) {
      const e = Object.getOwnPropertyDescriptor(expected, key)!;
      const a = Object.getOwnPropertyDescriptor(actual, key);
      if (!a || !('value' in a) || a.enumerable !== e.enumerable) {
        differences.push(`DESCRIPTOR:${path}.${String(key)}`); continue;
      }
      compare(e.value, a.value, `${path}.${String(key)}`);
    }
  };
  compare(V2_DESIGN_GUARD_SPECIFICATION, observed, 'specification');
  return freezeData({ status: differences.length ? 'INCOMPATIBLE' : 'EXACT_INCOMPLETE_SPECIFICATION',
    differences, complete: false, operationallyAccepted: false } as const);
}

/** Already-captured physical rows only. No SQL is executed or normalized
 * permissively; canonical body bytes, names and owner tables must match. */
export function compareV2DesignGuardInventory(stage: 'U2_PRE_ENFORCEMENT' | 'U3_ENFORCED' | 'U3_ENFORCEMENT', observed: unknown) {
  insist(stage === 'U2_PRE_ENFORCEMENT' || stage === 'U3_ENFORCED' || stage === 'U3_ENFORCEMENT', 'UNKNOWN_V2_CATALOG_STAGE');
  insist(Array.isArray(observed) && Object.getPrototypeOf(observed) === Array.prototype, 'MALFORMED_GUARD_INVENTORY');
  const expected = stage === 'U2_PRE_ENFORCEMENT' ? [] : definitions;
  const differences: string[] = [];
  const seen = new Set<string>();
  const actual = new Map<string, { name: string; tbl_name: string; sql: string }>();
  insist(Reflect.ownKeys(observed).length === observed.length + 1, 'MALFORMED_GUARD_INVENTORY');
  for (let index = 0; index < observed.length; index++) {
    const entry = Object.getOwnPropertyDescriptor(observed, String(index));
    insist(entry && 'value' in entry, 'MALFORMED_GUARD_INVENTORY');
    const row = entry.value;
    insist(row && typeof row === 'object' && !Array.isArray(row) &&
      [Object.prototype, null].includes(Object.getPrototypeOf(row)), 'MALFORMED_GUARD_INVENTORY');
    const fields = ['type', 'name', 'tbl_name', 'sql'];
    insist(Reflect.ownKeys(row).length === fields.length, 'MALFORMED_GUARD_INVENTORY');
    const data: Record<string, string> = Object.create(null);
    for (const field of fields) {
      const d = Object.getOwnPropertyDescriptor(row, field);
      insist(d && 'value' in d && d.enumerable && typeof d.value === 'string' && d.value.length > 0,
        'MALFORMED_GUARD_INVENTORY');
      data[field] = d.value;
    }
    insist(data.type === 'trigger', 'MALFORMED_GUARD_INVENTORY');
    const key = data.name.replace(/[A-Z]/g, c => c.toLowerCase());
    if (seen.has(key)) differences.push(`GUARD_NAME_COLLISION:${data.name}`);
    seen.add(key);
    actual.set(data.name, { name: data.name, tbl_name: data.tbl_name, sql: data.sql });
    if (!expected.some(g => g.name === data.name)) differences.push(stage === 'U2_PRE_ENFORCEMENT'
      ? `UNEXPECTED_PRE_ENFORCEMENT_TRIGGER:${data.name}` : `EXTRA_GUARD:${data.name}`);
  }
  for (const g of expected) {
    const row = actual.get(g.name);
    if (!row) differences.push(`MISSING_GUARD:${g.name}`);
    else if (row.tbl_name !== g.table || row.sql !== g.normalizedDefinition || hash(row.sql) !== g.sha256) {
      differences.push(`GUARD_DEFINITION:${g.name}`);
    }
  }
  return freezeData({ differences, complete: false, operationallyAccepted: false } as const);
}
