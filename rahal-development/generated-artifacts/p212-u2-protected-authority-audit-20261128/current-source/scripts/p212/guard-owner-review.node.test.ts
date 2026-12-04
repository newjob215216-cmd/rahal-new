import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  generateGuardOwnerReview, validateGuardOwnerReview, canonicalReview,
  hashReviewBytes, renderGuardOwnerReview,
} from './guard-owner-review.ts';
import { GUARD_DRAFTS, compareV2ReviewedGuardSpecification } from '../../artifacts/rahal/lib/rawEvidence/persistence/guardCatalog.node.ts';

const reference = generateGuardOwnerReview();
const copy = (): any => JSON.parse(canonicalReview(reference));
function rejects(name: string, mutate: (p: any) => void, issue: string) {
  test(`owner packet: ${name}`, () => {
    const packet = copy(); mutate(packet);
    const result = validateGuardOwnerReview(packet);
    assert.equal(result.integrityValid, false);
    assert.equal(result.operationalApprovalReady, false);
    assert.equal(result.operationallyAccepted, false);
    assert.ok(result.issues.some(i => i.includes(issue)), result.issues.slice(0, 5).join('\n'));
  });
}
test('owner packet: existing source inventory is exact review data, never approved SQL', () => {
  assert.equal(reference.records.length, 76);
  assert.deepEqual(reference.physicalContext.counts,
    { tables: 9, explicitIndexes: 46, autoindexes: 8, foreignKeys: 39, deferredRelationships: 6 });
  assert.equal(reference.records.filter(r => r.family === 'SQL_DRAFT').length, GUARD_DRAFTS.length);
  assert.equal(reference.records.filter(r => r.family === 'FALLBACK_DENIAL').length, 27);
  assert.equal(reference.records.filter(r => r.family === 'OPERATIONAL_PROPOSAL').length, 28);
  for (const r of reference.records) {
    assert.equal(hashReviewBytes(r.definition.sql), r.definitionHash);
    assert.equal(hashReviewBytes(readFileSync(r.source.path)), r.source.sha256);
    assert.equal(r.operationallyAccepted, false);
    assert.equal(r.acceptanceStatus, r.sourceConflictIds.length ? 'CONFLICTING_EVIDENCE' : 'MISSING_APPROVAL');
    assert.deepEqual(r.currentOwnerEvidence, []);
  }
  const result = validateGuardOwnerReview(reference);
  assert.equal(result.integrityValid, true);
  assert.equal(result.status, 'REVIEW_REQUIRED');
  assert.equal(result.issues.filter(i => i.startsWith('MISSING_APPROVAL:')).length, 76);
  assert.equal(result.operationalApprovalReady, false);
  assert.equal(compareV2ReviewedGuardSpecification(reference).status, 'ORACLE_UNRESOLVED');
});
test('owner packet: generation and Markdown rendering are deterministic', () => {
  const second = generateGuardOwnerReview();
  assert.equal(canonicalReview(reference), canonicalReview(second));
  assert.equal(renderGuardOwnerReview(reference), renderGuardOwnerReview(second));
  assert.match(renderGuardOwnerReview(reference), /No candidate or historical disposition/);
});
test('owner packet: same-name historical editions remain separate byte-bound evidence', () => {
  assert.equal(reference.historicalEditions.length, 3);
  assert.equal(new Set(reference.historicalEditions.map(e => e.id)).size, 3);
  for (const h of reference.historicalEditions) {
    assert.equal(h.sourceVerified, true);
    assert.equal(hashReviewBytes(h.rawDefinition!), h.definitionHash);
    assert.equal(h.acceptanceStatus, 'MISSING_APPROVAL');
  }
  assert.equal(reference.historicalEditions.filter(e => e.name === 'permits_update_guard').length, 2);
});
test('owner packet: existing proposal name conflict is exposed without choosing or approving a name', () => {
  assert.equal(reference.sourceConflicts.length, 1);
  const conflict = reference.sourceConflicts[0];
  assert.equal(conflict.sourceName, 'permits_delete_guard');
  assert.equal(conflict.expectedName, 'v2_permits_delete_guard');
  const record = reference.records.find(r => r.key === 'OPERATIONAL_PROPOSAL:permits_delete_guard')!;
  assert.equal(record.acceptanceStatus, 'CONFLICTING_EVIDENCE');
  assert.deepEqual(record.sourceConflictIds, [conflict.id]);
  assert.deepEqual(record.currentOwnerEvidence, []);
  assert.equal(hashReviewBytes(readFileSync(conflict.expectedEvidence.path)), conflict.expectedEvidence.sha256);
  assert.ok(validateGuardOwnerReview(reference).issues.includes(`CONFLICTING_SOURCE_EVIDENCE:${conflict.id}`));
});
rejects('missing Guard definition', p => p.records.shift(), 'MISSING_GUARD:');
rejects('unexpected extra Guard', p => { const r = structuredClone(p.records[0]); r.key = 'EXTRA:other'; p.records.push(r); }, 'EXTRA_GUARD:');
rejects('wrong target table', p => p.records[0].definition.table = 'other', 'GUARD_DEFINITION:');
rejects('wrong timing', p => p.records[0].definition.timing = 'AFTER', 'GUARD_DEFINITION:');
rejects('missing event', p => p.records[0].events = [], 'EVENT_SET:');
rejects('unexpected event', p => p.records[0].events.push('UNSUPPORTED'), 'EVENT_SET:');
rejects('altered WHEN condition', p => p.records[0].definition.when = '1=1', 'GUARD_DEFINITION:');
rejects('altered SQL body', p => p.records[0].definition.body = 'SELECT 1;', 'GUARD_DEFINITION:');
rejects('definition hash mismatch', p => p.records[0].definitionHash = '0'.repeat(64), 'DEFINITION_HASH:');
rejects('duplicate Guard identity', p => p.records.push(structuredClone(p.records[0])), 'DUPLICATE_OR_AMBIGUOUS_GUARD:');
rejects('case-ambiguous Guard identity', p => {
  const r = structuredClone(p.records[0]); r.key += '_other'; r.definition.name = r.definition.name.toUpperCase(); p.records.push(r);
}, 'DUPLICATE_OR_AMBIGUOUS_GUARD:');
rejects('missing retain/replace/drop disposition', p => delete p.records[0].proposedDisposition, 'MISSING_DISPOSITION:');
rejects('disposition without supporting evidence', p => p.records[0].dispositionEvidence = null, 'DISPOSITION_WITHOUT_EVIDENCE:');
rejects('missing Owner approval cannot be relabelled as approved', p => p.records[0].acceptanceStatus = 'APPROVED_RETAIN', 'PACKET_CONTENT_MISMATCH');
rejects('unsupported purported Owner approval', p => p.records[0].currentOwnerEvidence = [
  { reference: 'unverified-test-only', disposition: 'retain', definitionHash: p.records[0].definitionHash },
], 'UNSUPPORTED_APPROVAL_EVIDENCE:');
rejects('conflicting approval evidence', p => p.records[0].currentOwnerEvidence = [
  { reference: 'negative-test-only-a', disposition: 'retain', definitionHash: p.records[0].definitionHash },
  { reference: 'negative-test-only-b', disposition: 'drop', definitionHash: p.records[0].definitionHash },
], 'CONFLICTING_EVIDENCE:');
rejects('source hash mismatch', p => p.records[0].source.sha256 = '0'.repeat(64), 'SOURCE_HASH:');
rejects('generation source hash mismatch', p => p.sourceHashes[Object.keys(p.sourceHashes)[0]] = '0'.repeat(64), 'SOURCE_HASH_MISMATCH');
rejects('stale packet HEAD', p => p.identity.head = '0'.repeat(40), 'STALE_SOURCE_IDENTITY');
rejects('stale packet committed tree', p => p.identity.tree = '0'.repeat(40), 'STALE_SOURCE_IDENTITY');
rejects('stale packet working-source binding', p => p.identity.relevantWorkingSourceSHA256 = '0'.repeat(64), 'STALE_SOURCE_IDENTITY');
rejects('matching SQL draft cannot set operational acceptance', p => p.operationallyAccepted = true, 'PACKET_CONTENT_MISMATCH');
rejects('altered historical raw bytes', p => p.historicalEditions[0].rawDefinition += ' ', 'PACKET_CONTENT_MISMATCH');
test('owner packet: malformed data and accessors fail closed without invocation', () => {
  let invoked = false;
  const packet = Object.defineProperty({}, 'records', { enumerable: true, get() { invoked = true; return reference.records; } });
  assert.equal(validateGuardOwnerReview(packet).integrityValid, false);
  assert.equal(invoked, false);
  assert.equal(validateGuardOwnerReview(null).integrityValid, false);
});
