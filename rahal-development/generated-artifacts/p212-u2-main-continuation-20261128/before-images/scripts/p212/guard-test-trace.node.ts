/** R3 review-only trace. No SQL execution, approvals, installer or gate changes.
 * Source assertions are references, not receipts that their tests passed.
 * An import alone is never used to establish a candidate/test relationship. */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  canonicalReview, generateGuardOwnerReview, hashReviewBytes,
  type GuardReviewRecord,
} from './guard-owner-review.ts';
import {
  JOURNAL_DENIAL_DRAFTS, JOURNAL_CONFLICT_DRAFTS, RETAINED_MUTATION_DRAFTS,
  EVENT_FIRST_BINDING_DRAFTS, ORDINARY_FAILURE_DRAFTS, HISTORICAL_FACT_DRAFTS,
} from '../../artifacts/rahal/lib/rawEvidence/persistence/guardCatalog.node.ts';

const prefix = 'artifacts/rahal/lib/rawEvidence/persistence/';
const traceTest = 'scripts/p212/guard-test-trace.node.test.ts';
const packetTest = 'scripts/p212/guard-owner-review.node.test.ts';
const catalogTest = prefix + 'guardCatalog.node.test.ts';
const fallbackTest = prefix + 'guardSpecification.node.test.ts';
const operationalTest = prefix + 'operationalGuards.node.test.ts';
export const TRACE_LIMITS = [
  'Source links are authored assertions, not current execution or physical acceptance receipts.',
  'New candidate tests prove exact data comparison and hash bindings, not SQL execution.',
  'No U3 runtime enforcement, private native authority, trusted connection or production file is tested.',
  'No exact-definition Owner decision is authenticated by source/test equality.',
] as const;

/** Exact, unique source anchors fail closed on drift; ranges are computed from
 * current bytes. Multiple anchors describe the selector, assertion and control,
 * rather than implying that the entire imported module is covered. */
export function traceAnchor(root: string, path: string, text: string) {
  const source = readFileSync(join(root, path), 'utf8');
  const offset = source.indexOf(text);
  if (offset < 0 || source.indexOf(text, offset + 1) >= 0) throw Error(`TRACE_ANCHOR_NOT_UNIQUE:${path}:${text}`);
  const first = source.slice(0, offset).split('\n').length;
  const last = first + text.split('\n').length - 1;
  return { path, sha256: hashReviewBytes(source), first, last, anchorText: text,
    exactText: source.split('\n').slice(first - 1, last).join('\n') };
}
function authoredPhysicalTrace(root: string, r: GuardReviewRecord) {
  if (r.family !== 'SQL_DRAFT') return {
    status: 'NO_CANDIDATE_SPECIFIC_PHYSICAL_ASSERTION_MAPPED',
    links: [], uncovered: ['Physical SQL compile, trigger firing, rollback and success boundaries are not established by this trace.'],
  };
  const contains = (group: readonly { name: string }[]) => group.some(g => g.name === r.definition.name);
  let testName: string, selector: string, assertion: string, negative: string, boundary: string;
  if (contains(JOURNAL_DENIAL_DRAFTS)) {
    testName = 'u2-a9r: independent fixture SQL and direct Journal denial drafts execute only in memory';
    selector = 'for (const draft of JOURNAL_DENIAL_DRAFTS) db.exec(draft.sql);';
    const update = r.definition.event === 'UPDATE';
    assertion = update
      ? "assert.throws(() => db.exec('UPDATE invocation_evidence SET payload=payload WHERE id=1'), /V2_JOURNAL_UPDATE_FORBIDDEN/);"
      : "assert.throws(() => db.exec('DELETE FROM invocation_evidence WHERE id=1'), /V2_JOURNAL_DELETE_FORBIDDEN/);";
    negative = "db.exec(\"INSERT INTO invocation_evidence VALUES(1, 'retained')\");";
    boundary = 'In-memory reduced Journal projection only; insert is a non-denied control, not authorized production work.';
  } else if (contains(JOURNAL_CONFLICT_DRAFTS)) {
    testName = 'u2-a10: Journal conflict protection with recursive_triggers=${recursive}';
    selector = 'for (const draft of [...JOURNAL_DENIAL_DRAFTS, ...JOURNAL_CONFLICT_DRAFTS]) db.exec(draft.sql);';
    assertion = r.definition.name.includes('rowid_domain')
      ? "assert.throws(() => writeJournal(db, 'INSERT OR REPLACE INTO', { ...append, rowid }), /V2_JOURNAL_ROWID_NONPOSITIVE/);"
      : 'assert.throws(() => writeJournal(db, verb, row), /V2_JOURNAL_INSERT_COLLISION/, verb);';
    negative = "writeJournal(db, 'INSERT INTO', append); // no explicit rowid";
    boundary = 'Reduced in-memory unique-key/rowid fixture; recursive_triggers=0 and 1 authored, not executed here.';
  } else if (contains(RETAINED_MUTATION_DRAFTS)) {
    testName = 'u2-a10: each determinate OLD/NEW denial draft compiles and rejects only its fixture mutation';
    selector = 'const db = new DatabaseSync(\':memory:\'), draft = RETAINED_MUTATION_DRAFTS[i];';
    assertion = 'assert.throws(() => db.exec(forbidden), { message: error });';
    negative = 'db.exec(outsideDraft);';
    boundary = `Positional cases[${RETAINED_MUTATION_DRAFTS.findIndex(g => g.name === r.definition.name)}] in reduced OLD/NEW fixture; only listed mutations, not every invariant field.`;
  } else if (contains(HISTORICAL_FACT_DRAFTS)) {
    testName = 'u2-a12: bound Candidate, Record source and settlement denials with recursive_triggers=${recursive}';
    selector = 'for (const draft of HISTORICAL_FACT_DRAFTS) db.exec(draft.sql);';
    assertion = r.definition.table === 'permits'
      ? 'assert.throws(() => db.exec(`UPDATE OR REPLACE permits SET ${field}=NULL`), /V2_PERMIT_CANDIDATE_IMMUTABLE/);'
      : r.definition.table === 'records'
        ? 'assert.throws(() => db.exec(`UPDATE OR REPLACE records SET ${field}=\'different\'`), /V2_RECORD_SOURCE_EVENTS_IMMUTABLE/);'
        : "assert.throws(() => db.exec('UPDATE OR REPLACE invocations SET settled=0'), /V2_LEDGER_SETTLEMENT_STICKY/);";
    negative = "assert.equal(db.prepare('SELECT settled FROM invocations').get()?.settled, 1);";
    boundary = 'Reduced in-memory fixture; first binding/outside-denial updates and retained facts are controls, not operational authorization.';
  } else if (contains(EVENT_FIRST_BINDING_DRAFTS) || contains(ORDINARY_FAILURE_DRAFTS)) {
    const failure = contains(ORDINARY_FAILURE_DRAFTS);
    testName = failure
      ? 'u2-a11: ordinary-failure Core/SQL vector and atomic event apply with recursive_triggers=${recursive}'
      : 'u2-a11: retained schema binding and conflict cases with recursive_triggers=${recursive}';
    selector = 'for (const draft of GUARD_DRAFTS) {\n      db.exec(draft.sql);';
    const bindingAssertions: Record<string, string> = {
      v2_journal_contiguous_head_guard: 'assert.throws(() => journal(invalid), /V2_JOURNAL_HEAD_MISMATCH/);',
      v2_ledger_insert_collision_guard: 'assert.throws(() => ledger(image, verb), /V2_LEDGER_INSERT_COLLISION/);',
      v2_ledger_initial_head_guard: 'assert.throws(() => ledger(one.image), /V2_LEDGER_INITIAL_HEAD_MISMATCH|FOREIGN KEY/);',
      v2_ledger_advance_guard: 'assert.throws(() => db.exec(`UPDATE OR REPLACE invocations SET ${changes} WHERE invocation_no=2`),\n          /V2_LEDGER_ADVANCE_MISMATCH/);',
      v2_ledger_result_head_guard: "assert.throws(() => db.exec('UPDATE invocations SET head_event_no=2'), /V2_LEDGER_RESULT_HEAD_MISMATCH|FOREIGN KEY/);",
      v2_journal_ordinary_failure_image_guard: 'assert.throws(() => insert(event), /V2_JOURNAL_HEAD_MISMATCH|V2_ORDINARY_FAILURE_IMAGE_MISMATCH/);',
      v2_journal_apply_ordinary_failure: 'assert.equal(ledger(), v.event.result_projection);',
    };
    assertion = bindingAssertions[r.definition.name];
    if (!assertion) throw Error(`TRACE_BINDING_ASSERTION_MISSING:${r.key}`);
    negative = failure ? 'assert.throws(() => insert(v.event), /FIXTURE_APPLY_FAILURE/);'
      : "assert.throws(() => db.exec('COMMIT'), /FOREIGN KEY/);";
    boundary = 'Retained-schema in-memory suite installs all drafts. Catalog equality is per candidate; behavior assertions compose multiple guards/FKs and do NOT isolate this candidate.';
  } else throw Error(`TRACE_UNMAPPED_DRAFT:${r.key}`);
  return {
    status: 'AUTHORED_FIXTURE_SOURCE_ONLY_NOT_RUN_THIS_TASK',
    testName, candidateSelector: r.definition.name, boundary,
    links: [traceAnchor(root, catalogTest, selector), traceAnchor(root, catalogTest, assertion),
      traceAnchor(root, catalogTest, negative)],
    uncovered: ['Not a current test receipt; no file-backed or production enforcement result.',
      'Not exhaustive field/NULL/conflict/transaction/authority/adversarial coverage.'],
  };
}
export function generateGuardTestTrace(root = process.cwd()) {
  const packet = generateGuardOwnerReview(root);
  const anchor = (path: string, text: string) => traceAnchor(root, path, text);
  const records = packet.records.map(r => {
    if (hashReviewBytes(r.definition.sql) !== r.definitionHash ||
        hashReviewBytes(readFileSync(join(root, r.source.path))) !== r.source.sha256)
      throw Error(`TRACE_SOURCE_OR_SQL_HASH:${r.key}`);
    const familyTrace = r.family === 'SQL_DRAFT' ? {
      testName: 'u2-a12: every draft is byte-bound; no incomplete evidence can masquerade as an approved catalog',
      scope: 'Each draft selected explicitly by GUARD_DRAFTS iteration; missing/duplicate/SQL hash controls.',
      links: [anchor(catalogTest, 'for (const draft of GUARD_DRAFTS) {\n    assert.ok(compareGuardDefinitions'),
        anchor(catalogTest, '.differences.includes(`MISSING:${draft.name}`));'),
        anchor(catalogTest, '.differences.includes(`OBSERVED:DUPLICATE:${draft.name}`));')],
    } : r.family === 'FALLBACK_DENIAL' ? {
      testName: 'a20: exact stage inventory rejects missing, extra, altered, colliding and mistimed definitions',
      scope: 'Each fallback index n; missing row and altered target/timing/WHEN/event/body controls are exact data comparisons, no SQL run.',
      links: [anchor(fallbackTest, 'for (let n = 0; n < spec.definitions.length; n++) {'),
        anchor(fallbackTest, "assert.ok(compareV2DesignGuardInventory('U3_ENFORCEMENT', missing).differences.some(d => d.startsWith('MISSING_GUARD:')));"),
        anchor(fallbackTest, "assert.ok(compareV2DesignGuardInventory('U3_ENFORCEMENT', altered).differences.length);")],
    } : {
      testName: 'a21: strict comparison rejects every omitted/extra/altered definition and metadata field',
      scope: 'Each operational index n and every own metadata key deleted; inventory target/SQL controls. No execution of candidate SQL.',
      links: [anchor(operationalTest, 'for (let n = 0; n < definitions.length; n++) {'),
        anchor(operationalTest, 'delete altered[n][field];'),
        anchor(operationalTest, "assert.equal(compareOperationalGuards(altered).status, 'INCOMPATIBLE');")],
    };
    return {
      key: r.key, family: r.family, source: r.source,
      selector: { symbol: r.source.symbol, name: r.definition.name },
      exactDefinition: r.definition, definitionHash: r.definitionHash,
      acceptanceStatus: r.acceptanceStatus, sourceConflictIds: r.sourceConflictIds,
      missingEvidence: r.missingEvidence,
      packetHashAssertions: {
        testName: 'owner packet: existing source inventory is exact review data, never approved SQL',
        selector: 'for (const r of reference.records)',
        links: [anchor(packetTest, 'for (const r of reference.records) {'),
          anchor(packetTest, 'assert.equal(hashReviewBytes(r.definition.sql), r.definitionHash);'),
          anchor(packetTest, 'assert.equal(hashReviewBytes(readFileSync(r.source.path)), r.source.sha256);')],
        limitation: 'Existing packet mutation controls mostly target records[0]; not attributed to every candidate.',
      },
      candidateComparison: {
        testName: `trace candidate ${r.key}`,
        selector: 'reference.records loop, exact record.key',
        links: [anchor(traceTest, 'for (const record of reference.records) {'),
          anchor(traceTest, 'test(`trace candidate ${record.key}`, () => {'),
          anchor(traceTest, 'assert.equal(compareGuardDefinitions([record.definition], [altered]).status === \'EXACT\', false, field);')],
        proves: 'Every definition field changed or omitted; exact hash binding; missing/duplicate controls. Serialization/comparison only.',
      },
      existingFamilyComparison: familyTrace,
      physicalSql: authoredPhysicalTrace(root, r),
      untested: [
        'Current execution of maintained physical Guard suites is NOT RUN (outside this task test allowlist).',
        'Exact Owner authority, installation, live native helper and accepted successful-transition semantics are unproven.',
        'Packet/metadata comparison does not prove the SQL implements its stated invariant.',
        'Missing original authority sources A10 §6, A20 §13 and A21 §§4–10 remain MISSING_SOURCE.',
      ],
      decisionRequest: {
        key: r.key, definitionHash: r.definitionHash, source: r.source,
        proposedDisposition: r.proposedDisposition, allowedDecisions: ['retain', 'replace', 'drop'],
        decision: null, rationale: null, coverageEvidence: null, replacementDefinition: null,
        supersessionAndConflictResolution: null, ownerIdentity: null, signature: null, approvalReference: null,
        status: 'UNSIGNED_REQUEST_NOT_APPROVAL',
      },
    };
  });
  const sourceHashes: Record<string, string> = { ...packet.sourceHashes };
  for (const path of [traceTest, 'scripts/p212/guard-test-trace.node.ts', packetTest, catalogTest,
    fallbackTest, operationalTest, 'docs/authority/guardDecisionRegister.node.ts',
    'docs/authority/RAHAL_P2_12_OWNER_AUTHORITY_SUCCESSOR_v1.0.md'])
    sourceHashes[path] = hashReviewBytes(readFileSync(join(root, path)));
  return {
    format: 'RAHAL_R3_GUARD_TEST_TRACE_V1', identity: packet.identity,
    sourceHashes, limits: TRACE_LIMITS, records,
    counts: { total: records.length, sqlDrafts: records.filter(r => r.family === 'SQL_DRAFT').length,
      fallbackDenials: records.filter(r => r.family === 'FALLBACK_DENIAL').length,
      operationalProposals: records.filter(r => r.family === 'OPERATIONAL_PROPOSAL').length,
      missingApprovalStatus: records.filter(r => r.acceptanceStatus === 'MISSING_APPROVAL').length,
      conflictingEvidenceStatus: records.filter(r => r.acceptanceStatus === 'CONFLICTING_EVIDENCE').length,
      authenticatedApprovals: 0 },
    historicalEditions: packet.historicalEditions, sourceConflicts: packet.sourceConflicts,
    operationallyAccepted: false, R3: 'OPEN', U2: 'OPEN', U3: 'INACTIVE', U4: 'INACTIVE',
  } as const;
}
export type GuardTestTrace = ReturnType<typeof generateGuardTestTrace>;
export function validateGuardTestTrace(observed: unknown, root = process.cwd()) {
  try {
    if (canonicalReview(observed) !== canonicalReview(generateGuardTestTrace(root)))
      return { integrityValid: false, issue: 'TRACE_CONTENT_MISMATCH', operationallyAccepted: false };
    return { integrityValid: true, issue: null, operationallyAccepted: false };
  } catch {
    return { integrityValid: false, issue: 'TRACE_MALFORMED_OR_UNBOUND', operationallyAccepted: false };
  }
}
export function renderGuardTestTrace(trace: GuardTestTrace) {
  const lines = ['# R3 candidate test trace and unsigned decision requests', '',
    'Review only. R3/U2 OPEN; U3/U4 INACTIVE. No test source link is a passing execution receipt.',
    JSON.stringify(trace.counts), ...trace.limits.map(x => `- ${x}`), ''];
  for (const r of trace.records) {
    lines.push(`## ${r.key}`, `Status: ${r.acceptanceStatus}`,
      `Source: ${r.source.path} :: ${r.source.symbol} :: ${r.source.sha256}`,
      `Exact SQL SHA-256: ${r.definitionHash}`, '');
    for (const [kind, group] of Object.entries({
      packetHashes: r.packetHashAssertions, candidateComparison: r.candidateComparison,
      familyComparison: r.existingFamilyComparison, physicalSql: r.physicalSql,
    })) {
      lines.push(`### ${kind}`, canonicalReview(group), '');
    }
    lines.push('### Missing and untested', ...[...r.missingEvidence, ...r.untested].map(x => `- ${x}`),
      '### Unsigned Owner decision request', canonicalReview(r.decisionRequest), '');
  }
  lines.push('## Historical editions (raw bytes retained in owner packet and trace JSON)',
    ...trace.historicalEditions.map(h => `${h.id}: ${h.definitionHash}; sourceVerified=${h.sourceVerified}; NOT APPROVED`),
    '## Preserved source conflicts', canonicalReview(trace.sourceConflicts));
  return lines.join('\n') + '\n';
}
