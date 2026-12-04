import { createHash } from "node:crypto";
import { isDeepStrictEqual } from "node:util";

export type Outcome = "AMBIGUOUS" | "CONFLICT" | "EXACT_MISMATCH" |
  "DERIVATION_UNPROVEN" | "DERIVATION_MISMATCH" | "ORDER_MISMATCH";
export const OWNERSHIP_AUDIT_NAMESPACE = "ownership-transfer-audit";
export interface ProofContext {
  scenario: string;
  originalRawScenarioResult: string;
  // Only original captured bytes. Never rebuilt from today's state or canonical IDs.
  preimages?: Record<string, { control?: string; query?: string; evidenceReference: string }>;
  sourceEvidence?: { path: string; sha256: string }[];
  sourceCodeDigests?: Record<string, string>;
}
export class CorrespondenceFailure extends Error {
  readonly name = "AssertionError"; // Existing execution gate treats this as contract failure.
  constructor(readonly proof: ProofManifest) {
    super(`${proof.outcomes[0]?.outcome}: ${proof.outcomes[0]?.path}: ${proof.outcomes[0]?.reason}`);
  }
}
export interface ProofManifest {
  header: { modelIdentifier: string; scenario: string; originalRawScenarioResult: string; gate: string;
    exactContractVersion: string; sourceArtifactPathsAndSHA256: { path: string; sha256: string }[];
    sourceCodeDigests: Record<string, string>; controlLeg: string; queryLeg: string; captureCompleteness: string };
  matchedRecordPairs: any[];
  unmatchedRecords: any[];
  conflictingCandidates: any[];
  ambiguousCandidates: any[];
  digestProofs: any[];
  orderedResponseProofs: any[];
  exactImmutableFieldChecks: any[];
  generatedMetadataObservations: any[];
  outcomes: { outcome: Outcome; path: string; reason: string }[];
  summary: { complete: boolean; literalMismatches: number; gate: string; result: Outcome | "NO_DEVIATION_OBSERVED" };
}
export class ProofLedger {
  readonly manifest: ProofManifest;
  private forward = new Map<string, string>();
  private reverse = new Map<string, string>();
  constructor(readonly context: ProofContext) {
    if (!context.scenario || !context.originalRawScenarioResult) throw new Error("Explicit proof scope/raw result required");
    this.manifest = {
      header: { modelIdentifier: "test-correspondence-1+ownership-transfer-audit-1", scenario: context.scenario,
        originalRawScenarioResult: context.originalRawScenarioResult, gate: "NOT PASS",
        exactContractVersion: "Existing ordered-history and literal-digest contract; no derived-equivalence allowance",
        sourceArtifactPathsAndSHA256: context.sourceEvidence ?? [], sourceCodeDigests: context.sourceCodeDigests ?? {},
        controlLeg: "control", queryLeg: "query", captureCompleteness: "NOT_YET_CHECKED" },
      matchedRecordPairs: [], unmatchedRecords: [], conflictingCandidates: [], ambiguousCandidates: [],
      digestProofs: [], orderedResponseProofs: [], outcomes: [],
      exactImmutableFieldChecks: [],
      generatedMetadataObservations: [],
      summary: { complete: false, literalMismatches: 0, gate: "NOT PASS", result: "NO_DEVIATION_OBSERVED" },
    };
  }
  issue(outcome: Outcome, path: string, reason: string, candidates?: any) {
    this.manifest.outcomes.push({ outcome, path, reason });
    if (outcome === "AMBIGUOUS") this.manifest.ambiguousCandidates.push({ path, reason, candidates });
    if (outcome === "CONFLICT") this.manifest.conflictingCandidates.push({ path, reason, candidates });
  }
  exact(path: string, control: any, query: any, pair?: any) {
    const equalityResult = isDeepStrictEqual(control, query);
    this.manifest.exactImmutableFieldChecks.push({ path, originalControlValue: control,
      originalQueryValue: query, equalityResult });
    pair?.exactImmutableFieldsCompared.push({ path, originalControlValue: control,
      originalQueryValue: query, equalityResult });
    if (!equalityResult) this.issue("EXACT_MISMATCH", path, "Original immutable fields differ");
    return equalityResult;
  }
  private key(namespace: string, id: string) { return JSON.stringify([this.context.scenario, namespace, id]); }
  related(namespace: string, control: string, query: string) {
    return this.forward.get(this.key(namespace, control)) === query &&
      this.reverse.get(this.key(namespace, query)) === control;
  }
  canonical(namespace: string, id: string, query: boolean) {
    return query ? this.reverse.get(this.key(namespace, id)) ?? id : id;
  }
  bind(namespace: string, control: string, query: string, reason: string, evidence: any[], fields: any,
    generatedField?: { path: string; originalControlValue: string; originalQueryValue: string }) {
    // A caller must first supply a unique candidate and checked causal evidence.
    if (!reason || !evidence.length || Object.keys(fields).length === 0) {
      this.issue("AMBIGUOUS", namespace, "Missing primary/secondary evidence"); return false;
    }
    if ((this.forward.has(this.key(namespace, control)) && !this.related(namespace, control, query)) ||
        (this.reverse.has(this.key(namespace, query)) && !this.related(namespace, control, query))) {
      this.issue("CONFLICT", namespace, "Non-bijective allocation relation", { control, query }); return false;
    }
    const pair = { namespace, scope: this.context.scenario, control: { rawRecordIdentity: control },
      query: { rawRecordIdentity: query }, matchingReason: reason, secondaryEvidence: evidence,
      primaryKeyComponents: fields, exactImmutableFieldsCompared: [] as any[],
      generatedFieldsAllowedToDiffer: [] as any[], uniquenessProof: true, reverseUniquenessProof: true,
      reusedObservationReferences: [] as string[], unresolvedObligations: [] as string[] };
    // Validate every supplied primary/secondary scalar before any relation is bound.
    let valid = true;
    for (const [path, values] of Object.entries(fields)) {
      const [a, b] = values as any[];
      if (!this.exact(`${namespace}.${path}`, a, b, pair)) valid = false;
    }
    if (!valid) {
      this.manifest.conflictingCandidates.push({ control, query, namespace, attemptedFields: pair.exactImmutableFieldsCompared });
      return false;
    }
    if (this.related(namespace, control, query)) return true;
    this.forward.set(this.key(namespace, control), query); this.reverse.set(this.key(namespace, query), control);
    if (["credential", "epoch", "snapshot", "category", "receipt", OWNERSHIP_AUDIT_NAMESPACE].includes(namespace) || namespace.startsWith("passport:"))
      pair.generatedFieldsAllowedToDiffer.push({ ...(generatedField ?? {
        path: namespace.startsWith("passport:") ? "rahalMotorcycleId" : "id",
        originalControlValue: control, originalQueryValue: query }),
        allocationEvidence: evidence, ruleReference: namespace, consistencyResult: true });
    this.manifest.matchedRecordPairs.push(pair);
    return true;
  }
  unique<T>(namespace: string, candidates: T[], identity: any): T | undefined {
    if (candidates.length !== 1) {
      this.issue("AMBIGUOUS", namespace, `Expected one candidate, found ${candidates.length}`, { identity, candidates });
      return undefined;
    }
    return candidates[0];
  }
  digest(path: string, control: string, query: string, dependencies: any[] = []) {
    const originals = this.context.preimages?.[path];
    const verify = (side: "control" | "query", digest: string) => {
      const bytes = originals?.[side];
      return bytes === undefined ? null : createHash("sha256").update(bytes).digest("hex") === digest;
    };
    const a = verify("control", control), b = verify("query", query);
    const proof = { path, originalControlDigest: control, originalQueryDigest: query,
      literalDigestEqual: control === query, serializerEvidenceReference: originals?.evidenceReference ?? null,
      eachLegDigestValid: { control: a, query: b }, dependencyDifferences: dependencies,
      dependencyDifferenceProofComplete: false,
      result: a === false || b === false ? "DERIVATION_MISMATCH" :
        a === null || b === null ? "DERIVATION_UNPROVEN" : "OWN_PREIMAGES_VALID" };
    this.manifest.digestProofs.push(proof);
    // Digest verification is independent of, and never overrides, exact equality.
    if (control !== query) {
      this.issue("EXACT_MISMATCH", path, "Original digests remain literally unequal");
      if (proof.result === "DERIVATION_UNPROVEN") this.issue("DERIVATION_UNPROVEN", path, "Original preimage bytes unavailable");
    }
    if (proof.result === "DERIVATION_MISMATCH") this.issue("DERIVATION_MISMATCH", path, "Digest does not hash its own captured bytes");
    return proof;
  }
  finish() {
    const result = (["ORDER_MISMATCH", "DERIVATION_MISMATCH", "CONFLICT", "EXACT_MISMATCH", "AMBIGUOUS",
      "DERIVATION_UNPROVEN"] as Outcome[]).find(kind => this.manifest.outcomes.some(x => x.outcome === kind)) ??
      (this.manifest.unmatchedRecords.length ? "AMBIGUOUS" : "NO_DEVIATION_OBSERVED");
    this.manifest.summary = { complete: this.manifest.outcomes.length === 0 && this.manifest.unmatchedRecords.length === 0 &&
      this.manifest.matchedRecordPairs.every(p => p.unresolvedObligations.length === 0),
      literalMismatches: this.manifest.outcomes.filter(x => x.outcome === "EXACT_MISMATCH").length, gate: "NOT PASS", result };
    return this.manifest;
  }
}

export function parseTransferReceipt(value: string) {
  const match = /^ownership-transfer:([0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}):([\s\S]+)$/i.exec(value);
  if (!match || !match[2] || `ownership-transfer:${match[1]}:${match[2]}` !== value) return null;
  return { namespace: "ownership-transfer", credentialId: match[1], operationId: match[2] };
}