/** Synthetic test-only D09 input. No copied invoices, IDs or production data. */
import { createClosureSimulation, type ClosureManifest, type ReplayObservation, type WorkerJob,
  copyDomains, type DeletionState } from "../lib/healthManifestClosure";

export const now = "2025-01-01T00:00:00.000000Z";
export const earlier = "2024-12-01T00:00:00.000000Z";
export const later = "2026-01-01T00:00:00.000000Z";
export const pin = (id: string) => ({ id, version: "1", contentIdentity: `content_${id}` });
export function fixture() {
  const scope = { owner: "owner_A", motorcycle: "bike_A", epoch: "epoch_A" };
  const manifest: ClosureManifest = {
    contract: "d09-closure-contract/1", environment: "SYNTHETIC_INTERNAL_ONLY",
    scope, ownershipStartedAt: earlier, asOf: now,
    calculation: pin("calculation"), candidate: pin("candidate"), parameters: pin("parameters"),
    normalization: "1", transform: "1", deduplication: "1", eligibility: "1",
    target: "service", domain: "engine", contributionSchema: "1",
    configuration: pin("configuration"), profile: pin("profile"), catalog: pin("catalog"),
    ruleSelection: pin("rule"), component: { id: "component", generation: 1, slot: "slot",
      transition: "transition", overrideRepresentation: pin("override") },
    odometer: { authorityDecision: "owner_asserted", authorityVersion: "1", value: "1234",
      anchor: "anchor", effectiveAt: earlier, recordedAt: earlier },
    decisions: { eligibility: "undecided", conflict: "none", selection: "selected" },
    fields: [{ field: "minimal_representation", disposition: "PINNABLE", representation: pin("minimal") }],
    sources: ["source_A", "source_B"].map(id => ({
      ...pin(id), sourceClass: "EVIDENCE", scope: { ...scope },
      effectiveAt: earlier, recordedAt: earlier, disposition: "PROTECTED_VALUE", availability: "AVAILABLE",
      calculationRequired: true, causalGroup: "same_receipt", correction: "NONE",
      verification: { decision: "unverified", version: "1", verifierReference: "verifier",
        authority: "NOT_ESTABLISHED" },
    })),
    contributions: ["contribution_A", "contribution_B"].map((id, i) => ({
      id, sourceId: `source_${i ? "B" : "A"}`, evidenceReferences: ["source_A", "source_B"],
      target: "service", domain: "engine", scope: { ...scope },
      component: "component", generation: 1, slot: "slot", configuration: "configuration",
      effectiveAt: earlier, recordedAt: earlier, transform: "1", verificationDecision: "unverified",
      privacyScope: "PROTECTED", inclusion: "UNDECIDED", reason: "no_scientific_authority",
      dependsOn: i ? ["contribution_A"] : [], independence: i ? "DEPENDENT" : "UNKNOWN",
    })),
    canonicalSet: ["selected", "synthetic"],
  };
  const simulation = createClosureSimulation();
  const request = { scope: { ...scope }, requester: "owner_A", purpose: "REPLAY" as const,
    protectedScope: ["source_A", "source_B"], disclosure: "INTERNAL_PROTECTED" as const };
  const grant = { ...structuredClone(request), approvedForSimulation: true as const, expiresAt: later,
    allowStoredDisplay: true, approveRedactedRepresentation: false };
  const observation: ReplayObservation = {
    actualManifest: structuredClone(manifest), storedResultExists: true, resultPurged: false,
    sourceStatus: manifest.sources.map(s => ({ id: s.id, version: s.version,
      contentIdentity: s.contentIdentity, availability: s.availability })),
    algorithmAvailable: true, redacted: false, calculationRepresentationSufficient: true,
    outputMatches: true, origin: "PINNED",
  };
  const mh = simulation.register(manifest), gh = simulation.issue(grant);
  const run = () => simulation.replay(mh, gh, request, observation, now);
  const job: WorkerJob = { id: "job", scope: { ...scope }, objectReference: "opaque_object",
    purpose: "ERASURE_SIMULATION", operation: "DELETE", lease: "lease", leaseExpiresAt: later,
    entityDeleted: true, liveReference: false, providerKnown: true };
  const copies = Object.fromEntries(copyDomains.map(k => [k, "UNKNOWN"])) as DeletionState;
  return { manifest, simulation, request, grant, observation, mh, gh, run, job, copies };
}

/** Exact numbering/text correspondence to governing audit §15; these are
 * synthetic acceptance candidates, not operational guarantees. */
export const auditScenarios = [
  "B requests A manifest", "B current history excludes A epoch", "transfer clears component links",
  "retained maintenance does not expose invoice", "prior-owner stale cache", "document deleted cleanup queued",
  "unlinked evidence not fresh verification", "deleted evidence not claim false", "bike purge unavailable",
  "account ownership history blocks deletion", "database and provider separate", "cleanup terminal not erasure",
  "live reference blocks cleanup", "expired lease and replacement", "AI cleanup pending after bike deletion",
  "external source unavailable", "manufacturer version changed", "profile revised",
  "catalog changed", "odometer authority changed", "epoch mismatch same digest",
  "redaction removes calculation override", "no cache or backup restoration", "mixed V9 future history",
  "Passport future version", "AI future version", "Sale service proxy not condition",
  "guessed snapshot or digest", "compromised worker object path", "same digest unequal manifest",
  "semantic equality independent of digest", "public source and reason minimization",
  "QR PNG GPX survives purge", "backup survives purge cannot replay",
] as const;
