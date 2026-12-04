/** Owner-authorized internal read ONLY. No public route or grant permission. */
import { loadCanonicalHealthInputManifest } from "./canonicalHealthInputLoader";
import { projectComponentProfiles } from "./componentProfileProjection";
import { evaluateSparseEligibility } from "./sparseEvidenceEligibility";
import type { CausalRuleRegistry } from "./incidentCausalBoundary";

export async function loadSparseEvidenceEligibility(
  database: Parameters<typeof loadCanonicalHealthInputManifest>[0], ownerId: string, motorcycleId: string,
  context: Parameters<typeof loadCanonicalHealthInputManifest>[3],
  declaration?: { request: unknown; graph: unknown; rules: CausalRuleRegistry },
) {
  const current = await loadCanonicalHealthInputManifest(database, ownerId, motorcycleId, context);
  if (!current) return null;
  return {
    schemaVersion: "health-eligibility-d05/1", manifestHash: current.hash,
    componentProfiles: projectComponentProfiles(current.manifest),
    assessment: declaration ? evaluateSparseEligibility(current, declaration.request, declaration.graph, declaration.rules) : null,
    productionEligibility: "NOT_ESTABLISHED", overallPhysicalPolicy: "NOT_ESTABLISHED", physicalValue: null,
    reasons: ["RESEARCH_ONLY", "SAVED_REQUIREMENT_SEMANTIC_PINS_NOT_PERSISTED"],
  };
}