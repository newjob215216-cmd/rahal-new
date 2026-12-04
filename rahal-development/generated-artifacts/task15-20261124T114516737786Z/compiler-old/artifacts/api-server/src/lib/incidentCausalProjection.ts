/** The only DB entry point: existing owner-authorized repeatable-read loader.
 * No grant is treated as current-owner Health authorization, no history replay,
 * private document content, or saved semantic-pin reconstruction. */
import { loadCanonicalHealthInputManifest } from "./canonicalHealthInputLoader";
import { projectComponentProfiles } from "./componentProfileProjection";
import { evaluateCausalGraph, type CausalRuleRegistry } from "./incidentCausalBoundary";
import type { CandidateInput } from "./candidateModelFramework";

export async function loadCausalBoundary(
  database: Parameters<typeof loadCanonicalHealthInputManifest>[0],
  ownerId: string, motorcycleId: string,
  context: Parameters<typeof loadCanonicalHealthInputManifest>[3],
  declaration?: { graph: unknown; rules: CausalRuleRegistry },
) {
  const current = await loadCanonicalHealthInputManifest(database, ownerId, motorcycleId, context);
  if (!current) return null;
  // Empty really means no incident semantics recorded, not no physical problems.
  return {
    version: "d04-projection/1", manifestHash: current.hash,
    componentProfiles: projectComponentProfiles(current.manifest),
    assessment: declaration ? evaluateCausalGraph(current as CandidateInput, declaration.graph, declaration.rules) : null,
    decision: "ABSTAIN", physicalValue: null, safety: "NOT_ESTABLISHED",
    reasons: ["INCIDENT_SEMANTIC_PINS_NOT_PERSISTED", "CAUSAL_AUTHORITY_NOT_ESTABLISHED"],
  };
}