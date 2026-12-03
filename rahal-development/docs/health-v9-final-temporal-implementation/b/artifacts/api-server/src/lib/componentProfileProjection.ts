/** Read-only current authorized loader integration; never reconstruct lost profile semantics. */
import { loadCanonicalHealthInputManifest } from "./canonicalHealthInputLoader";
import type { CanonicalManifest } from "./candidateSemanticModels";

export function projectComponentProfiles(manifest: CanonicalManifest) {
  return {
    configurationId: manifest.configuration.id,
    configurationRevision: manifest.configuration.revision,
    components: manifest.components.map((c) => ({
      instanceId: c.id,
      componentTypeId: c.typeId,
      savedProfileId: c.profileId,
      savedProfileVersion: c.immutableProfileVersion,
      lifecycleState: c.state,
      installation: c.state.state === "present" && c.state.value === "CURRENT" ? "CLAIM_ONLY" : "NOT_CURRENT",
      verifiedInstallation: false,
      profile: { state: "UNAVAILABLE" as const },
      profileReason: "SEMANTIC_CONTENT_PIN_NOT_RECORDED",
      physicalValue: null,
      decision: "ABSTAIN",
      reasons: [
        "REVIEW_MAPPING_NOT_APPROVED", "PROFILE_SEMANTICS_UNAVAILABLE", "MEASUREMENT_AUTHORITY_NOT_ESTABLISHED",
        ...(manifest.configuration.revision.state !== "present" ? ["CONFIGURATION_REVISION_UNAVAILABLE"] : []),
        ...(c.fitment.state !== "present" || c.fitment.value !== "CONFIRMED" ? ["FITMENT_NOT_ESTABLISHED"] : []),
        ...(c.configurationId.state !== "present" || manifest.configuration.id.state !== "present" ||
          c.configurationId.value !== manifest.configuration.id.value ? ["CONFIGURATION_MISMATCH"] : []),
      ],
    })),
    decision: "ABSTAIN",
    physicalValue: null,
  };
}
export async function loadComponentProfileProjection(...args: Parameters<typeof loadCanonicalHealthInputManifest>) {
  const current = await loadCanonicalHealthInputManifest(...args);
  return current ? projectComponentProfiles(current.manifest) : null;
}