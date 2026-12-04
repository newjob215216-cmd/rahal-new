import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { compareGuardDefinitions } from '../../artifacts/rahal/lib/rawEvidence/persistence/guardCatalog.node.ts';
import { canonicalReview, generateGuardOwnerReview, hashReviewBytes } from './guard-owner-review.ts';
import { generateGuardTestTrace, renderGuardTestTrace, traceAnchor, validateGuardTestTrace } from './guard-test-trace.node.ts';

const reference = generateGuardOwnerReview();
const trace = generateGuardTestTrace();
for (const record of reference.records) {
  test(`trace candidate ${record.key}`, () => {
    const row = trace.records.find(r => r.key === record.key)!;
    assert.ok(row);
    assert.deepEqual(row.exactDefinition, record.definition);
    assert.equal(hashReviewBytes(record.definition.sql), row.definitionHash);
    assert.equal(hashReviewBytes(readFileSync(row.source.path)), row.source.sha256);
    assert.equal(compareGuardDefinitions([record.definition], [row.exactDefinition]).status, 'EXACT');
    assert.ok(compareGuardDefinitions([record.definition], []).differences.includes(`MISSING:${record.definition.name}`));
    assert.notEqual(compareGuardDefinitions([record.definition], [record.definition, record.definition]).status, 'EXACT');
    // All fields for every candidate, not a records[0] mutation extrapolated to 76.
    for (const field of Object.keys(record.definition)) {
      const missing: Record<string, unknown> = { ...record.definition };
      delete missing[field];
      assert.notEqual(compareGuardDefinitions([record.definition], [missing]).status, 'EXACT', field);
      const value = missing[field] = record.definition[field as keyof typeof record.definition];
      const altered = { ...record.definition, [field]: value === null ? '1=1' : `${value} altered` };
      assert.equal(compareGuardDefinitions([record.definition], [altered]).status === 'EXACT', false, field);
    }
    assert.equal(row.candidateComparison.testName, `trace candidate ${record.key}`);
    assert.equal(row.selector.name, record.definition.name);
    assert.equal(row.decisionRequest.status, 'UNSIGNED_REQUEST_NOT_APPROVAL');
    assert.equal(row.decisionRequest.decision, null);
    assert.equal(row.decisionRequest.signature, null);
    assert.ok(row.missingEvidence.length && row.untested.length);
  });
}
test('trace: complete unique 76-record inventory retains history, missing approvals and the conflict', () => {
  assert.deepEqual(trace.counts, { total: 76, sqlDrafts: 21, fallbackDenials: 27,
    operationalProposals: 28, missingApprovalStatus: 75, conflictingEvidenceStatus: 1, authenticatedApprovals: 0 });
  assert.equal(new Set(trace.records.map(r => r.key)).size, 76);
  assert.deepEqual(trace.records.map(r => r.key), reference.records.map(r => r.key));
  assert.equal(trace.historicalEditions.length, 3);
  for (const h of trace.historicalEditions) {
    assert.equal(h.sourceVerified, true);
    assert.equal(hashReviewBytes(h.rawDefinition!), h.definitionHash);
  }
  assert.equal(trace.sourceConflicts.length, 1);
  assert.equal(trace.sourceConflicts[0].sourceName, 'permits_delete_guard');
  assert.equal(trace.sourceConflicts[0].expectedName, 'v2_permits_delete_guard');
  assert.equal(trace.R3, 'OPEN'); assert.equal(trace.U2, 'OPEN');
  assert.equal(trace.U3, 'INACTIVE'); assert.equal(trace.U4, 'INACTIVE');
  assert.equal(trace.operationallyAccepted, false);
});
test('trace: source links bind exact assertions and controls, never an import-only mapping', () => {
  for (const r of trace.records) {
    for (const group of [r.packetHashAssertions, r.candidateComparison, r.existingFamilyComparison, r.physicalSql]) {
      for (const link of group.links) {
        const text = readFileSync(link.path, 'utf8');
        assert.equal(hashReviewBytes(text), link.sha256);
        assert.equal(text.split('\n').slice(link.first - 1, link.last).join('\n'), link.exactText);
        assert.doesNotMatch(link.exactText, /^\s*import\b/);
      }
    }
    assert.match(r.packetHashAssertions.limitation, /records\[0\]/);
    if (r.family !== 'SQL_DRAFT') {
      assert.equal(r.physicalSql.status, 'NO_CANDIDATE_SPECIFIC_PHYSICAL_ASSERTION_MAPPED');
      assert.deepEqual(r.physicalSql.links, []);
    } else assert.equal(r.physicalSql.status, 'AUTHORED_FIXTURE_SOURCE_ONLY_NOT_RUN_THIS_TASK');
  }
  assert.throws(() => traceAnchor(process.cwd(), 'scripts/p212/guard-test-trace.node.ts', 'NOT_AN_ASSERTION_PRESENT_HERE_987'), /TRACE_ANCHOR_NOT_UNIQUE/);
});
test('trace: deterministic data and Markdown bind final current inputs', () => {
  const second = generateGuardTestTrace();
  assert.equal(canonicalReview(trace), canonicalReview(second));
  assert.equal(renderGuardTestTrace(trace), renderGuardTestTrace(second));
  assert.equal(validateGuardTestTrace(trace).integrityValid, true);
});
test('trace: incomplete, duplicate, forged mappings and manufactured approval cannot validate', () => {
  const mutations: ((p: any) => void)[] = [
    p => p.records.pop(),
    p => p.records.push(structuredClone(p.records[0])),
    p => p.records[0].definitionHash = '0'.repeat(64),
    p => p.records[0].source.sha256 = '0'.repeat(64),
    p => p.records[0].candidateComparison.testName = 'unrelated imported test',
    p => p.records[0].candidateComparison.links[0].first = 1,
    p => p.records[0].physicalSql.status = 'PASS',
    p => p.records[0].missingEvidence = [],
    p => p.records[0].untested = [],
    p => p.records[0].decisionRequest.decision = 'retain',
    p => p.records[0].decisionRequest.signature = 'fixture-issued',
    p => p.sourceConflicts = [],
    p => p.historicalEditions.pop(),
    p => p.operationallyAccepted = true,
  ];
  for (const mutate of mutations) {
    const data = JSON.parse(canonicalReview(trace));
    mutate(data);
    assert.equal(validateGuardTestTrace(data).integrityValid, false);
  }
  let invoked = false;
  const accessor = Object.defineProperty({}, 'records', { enumerable: true, get() { invoked = true; return []; } });
  assert.equal(validateGuardTestTrace(accessor).integrityValid, false);
  assert.equal(invoked, false);
});
