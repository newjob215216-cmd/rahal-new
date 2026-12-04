import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { GUARD_DECISION_REGISTER as register } from '../../../../../docs/authority/guardDecisionRegister.node.ts';
import { GUARD_DRAFTS } from './guardCatalog.node.ts';
import { V2_DESIGN_GUARD_SPECIFICATION } from './guardSpecification.node.ts';
import { OPERATIONAL_PROPOSAL_RECONCILIATION } from './operationalGuards.node.ts';
import { generateGuardOwnerReview } from '../../../../../scripts/p212/guard-owner-review.ts';

test('Guard review: live inventory is reconciled, every exact definition and stable ID retained', () => {
  assert.deepEqual(register.actualGrouping, register.expectedHistoricalGrouping);
  assert.equal(register.total, 76);
  const source = [...GUARD_DRAFTS, ...V2_DESIGN_GUARD_SPECIFICATION.definitions, ...OPERATIONAL_PROPOSAL_RECONCILIATION];
  assert.equal(register.entries.length, source.length);
  assert.equal(new Set(register.entries.map(e => e.stableGuardId)).size, source.length);
  const original = generateGuardOwnerReview();
  register.entries.forEach(entry => {
    const record = original.records.find(r => r.key === entry.stableGuardId)!;
    assert.ok(record);
    const d = record.definition;
    assert.equal(entry.candidateName, d.name); assert.equal(entry.exactSql, d.sql);
    assert.equal(entry.body, d.body); assert.equal(entry.targetTable, d.table);
    assert.equal(entry.timing, d.timing); assert.equal(entry.when, d.when);
    assert.equal(entry.definitionSHA256, createHash('sha256').update(d.sql).digest('hex'));
    assert.deepEqual(Object.entries(entry.eventCoverage).filter(([,covered]) => covered).map(([event]) => event), [d.event]);
    assert.ok(entry.currentSource.path && entry.currentSource.export && entry.rationale);
    assert.equal(entry.existingExactDefinitionApproval, null);
    assert.equal(entry.operationallyAccepted, false); assert.equal(entry.installedByThisRegister, false);
    assert.equal(entry.approvalStatus, 'PENDING_EXACT_DEFINITION_AND_DISPOSITION_APPROVAL');
    assert.equal(entry.proposal, record.proposedDisposition.toUpperCase());
    assert.deepEqual(entry.dispositionEvidence, record.dispositionEvidence);
    assert.equal(entry.currentSource.sha256, record.source.sha256);
  });
});
test('Guard review: missing originals and Permit DELETE conflict cannot be promoted by inventory presence', () => {
  assert.deepEqual(register.missingOriginalSources, ['A10 §6', 'A20 §13', 'A21 §§4–10']);
  assert.equal(register.unresolvedNameConflict.status, 'UNRESOLVED');
  const conflicted = register.entries.filter(e => register.unresolvedNameConflict.names.includes(e.candidateName));
  assert.ok(conflicted.length > 0 && conflicted.every(e => e.remainingConflict.startsWith('UNRESOLVED:')));
  assert.deepEqual(register.unresolvedNameConflict.namesPresentInLiveCandidateSet, ['permits_delete_guard']);
  assert.equal(register.installed, false); assert.equal(register.operationallyAccepted, false);
  assert.equal(register.U2, 'OPEN'); assert.equal(register.U3, 'INACTIVE'); assert.equal(register.U4, 'INACTIVE');
});
