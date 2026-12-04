/**
 * Canonical view of the EXISTING review generator, not a second SQL oracle,
 * disposition engine, approval ledger or installation API.
 * JSON serialization is included in the delivery evidence.
 */
import { generateGuardOwnerReview } from '../../scripts/p212/guard-owner-review.ts';
import { freezeData } from '../../artifacts/rahal/lib/rawEvidence/serialization.ts';

const packet = generateGuardOwnerReview();
const family = (name: string) => name === 'SQL_DRAFT' ? 'SQL_DEFINITION_DRAFT' : name;
const entries = packet.records.map(record => {
  const definition = record.definition;
  const conflict = record.sourceConflictIds.length > 0;
  return {
    stableGuardId: record.key, family: family(record.family),
    candidateName: definition.name, targetTable: definition.table,
    timing: definition.timing, event: definition.event,
    eventCoverage: { INSERT: definition.event === 'INSERT', UPDATE: definition.event === 'UPDATE',
      DELETE: definition.event === 'DELETE' },
    when: definition.when, body: definition.body, exactSql: definition.sql,
    definitionSHA256: record.definitionHash,
    definitionHashEncoding: 'SHA-256 of exact UTF-8 SQL, no added newline',
    protectedInvariant: definition.invariant, invariantIds: record.requirements,
    currentSource: { ...record.source, export: record.source.symbol, selector: definition.name },
    historicalProvenance: { references: [definition.source],
      classification: 'SOURCE_RECORDED_REFERENCE_NOT_INDEPENDENT_APPROVAL',
      disposition: record.historicalDisposition },
    existingExactDefinitionApproval: record.currentOwnerEvidence.length ? record.currentOwnerEvidence : null,
    proposal: record.proposedDisposition.toUpperCase(),
    proposalScope: 'Existing source-bound review disposition only; not operational installation or final acceptance',
    dispositionEvidence: record.dispositionEvidence,
    rationale: definition.cooperation,
    evidence: { currentSourceDefinitionSHA256: record.definitionHash,
      sourceFileSHA256: record.source.sha256, presentInSource: true,
      physicallyObserved: false, mandatoryGuardAcceptance: 'NOT_RUN' },
    approvalStatus: 'PENDING_EXACT_DEFINITION_AND_DISPOSITION_APPROVAL',
    sourceReviewStatus: record.acceptanceStatus,
    installedByThisRegister: false, operationallyAccepted: false,
    remainingConflict: conflict ?
      'UNRESOLVED: permits_delete_guard versus v2_permits_delete_guard; no exact approval or silent alias allowed' :
      record.missingEvidence.join(' '),
    sourceConflictIds: record.sourceConflictIds,
  };
});
export const GUARD_DECISION_REGISTER = freezeData({
  format: 'rahal-guard-decision-review-v1', version: '1.0', effectiveDate: '2026-11-28',
  status: 'CONSOLIDATED_OWNER_REVIEW_DATA_NOT_OPERATIONAL_APPROVAL',
  authority: 'Current Owner authorization §4 permits construction and review; it does not accept individual SQL definitions',
  generator: packet.generator, identity: packet.identity, sourceHashes: packet.sourceHashes,
  sourceConflicts: packet.sourceConflicts, historicalEditions: packet.historicalEditions,
  preservedG1G10SourceResponsibilities: packet.ownerDecisions,
  responsibilityClassification: 'Preserved source-grounded requirements and gaps, not a newly approved enabling SQL oracle',
  expectedHistoricalGrouping: { SQL_DEFINITION_DRAFT: 21, FALLBACK_DENIAL: 27, OPERATIONAL_PROPOSAL: 28 },
  actualGrouping: Object.fromEntries(['SQL_DEFINITION_DRAFT', 'FALLBACK_DENIAL', 'OPERATIONAL_PROPOSAL']
    .map(name => [name, entries.filter(e => e.family === name).length])),
  total: entries.length, entries,
  unresolvedNameConflict: {
    names: ['permits_delete_guard', 'v2_permits_delete_guard'], status: 'UNRESOLVED',
    namesPresentInLiveCandidateSet: ['permits_delete_guard', 'v2_permits_delete_guard']
      .filter(name => entries.some(e => e.candidateName === name)),
    rule: 'Record actual names; never invent or silently alias the missing conflicting spelling',
  },
  missingOriginalSources: ['A10 §6', 'A20 §13', 'A21 §§4–10'],
  installed: false, operationallyAccepted: false, U2: 'OPEN', U3: 'INACTIVE', U4: 'INACTIVE',
});
