import { createHash } from "node:crypto";
import { assertData, canonicalJson } from "./canonicalHealthIdentityEncoding";
import { captureProofSchema, identitySchema, type AdmittedHealthIdentity, type IdentityCaptureProof } from "./canonicalHealthIdentitySchema";

export type { AdmittedHealthIdentity, IdentityCaptureProof, AdmittedMetadata } from "./canonicalHealthIdentitySchema";
export const IDENTITY_FORMAT = "health-v9-option-b-1" as const;
export const CALCULATION_VERSION = "9.0.0" as const;
export const DOMAIN = `RAHAL\0HEALTH-SNAPSHOT-IDENTITY\0${IDENTITY_FORMAT}\0`;

/** Non-activating seam. Consumes trusted admitted material, never raw metadata.
 * Throws on failure; there is deliberately no fallback digest or reuse path.
 * `wire` is server-produced, lossless typed-by-schema interchange for fixtures
 * and other runtimes, not an API admission/authorization certificate.
 */
export function canonicalHealthIdentity(material: AdmittedHealthIdentity, proof: IdentityCaptureProof) {
  assertData(proof);
  const capture = captureProofSchema.parse(proof);
  assertData(material, true);
  const wire = identitySchema.parse(material);
  if (capture.evidenceTimestampSources.length !== material.safeEvidence.length) throw new Error("Incomplete timestamp source proof");
  material.safeEvidence.forEach((e, i) => {
    const source = capture.evidenceTimestampSources[i];
    const present = Object.hasOwn(e, "recordedAt");
    if (source === "absent" ? present : !present ||
      (source === "decoded-date" ? !(e.recordedAt instanceof Date) : typeof e.recordedAt !== "string")) {
      throw new Error("Timestamp source boundary mismatch");
    }
  });
  // Structural coherence only, not a second selection or scheduling algorithm.
  const metadataByCompletion = new Map<string, string>();
  const completions = [
    ...(wire.maintenance.history ?? []),
    ...wire.maintenance.items.flatMap(i => i.lastCompletion ? [i.lastCompletion] : []),
    ...(wire.maintenance.nextMaintenance?.lastCompletion ? [wire.maintenance.nextMaintenance.lastCompletion] : []),
  ];
  for (const c of completions) {
    const encoded = canonicalJson(c.calculationMetadata).toString("utf8");
    const prior = metadataByCompletion.get(c.id);
    if (prior !== undefined && prior !== encoded) throw new Error("Contradictory admitted completion metadata");
    metadataByCompletion.set(c.id, encoded);
  }
  const bytes = canonicalJson(wire);
  const digest = createHash("sha256").update(DOMAIN, "utf8").update(bytes).digest("hex");
  return { wire, bytes, digest };
}