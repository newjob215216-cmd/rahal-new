/**
 * Synthetic fixture preparation ONLY: TEST_ONLY / NOT_CALIBRATED / NOT_PRODUCTION.
 * No model, score, ground truth, source-authority promotion or real-world
 * representativeness. No DB, network, filesystem, clock or raw-input interface.
 *
 * Version 1 is ten semantic strata x ten fictional catalog configurations.
 * Each catalog case occurs once per stratum, before that stratum's explicit
 * missing/unsupported cells are applied. This is deliberately limited
 * stratification, NOT exhaustive factorial coverage or a population sample.
 * Case IDs are SEMANTIC_TEST_ONLY:<caller seed>:case:<zero-based 000..099>.
 * The explicit seed namespaces identities, not random draws or private records.
 */
import {
  canonicalizeHealthInputs, manifestInputSchema, manifestMeasurementSchema,
  missing, unavailable, valueCell, type ManifestInput,
} from "../lib/canonicalHealthInputManifest";
import {
  evaluateHealthEligibility, type EligibilityEvaluation, type EligibilityInput, type EligibilityScope,
} from "../lib/healthEligibility";
import { measurementAdjudication } from "../lib/measurementAdjudication";
import { syntheticManifestInput } from "./canonicalManifestFixture";

const strata = [
  "sparse", "missing", "conflict", "unsupported", "duplicate_evidence",
  "configuration_variation", "profile_version_variation", "mileage_variation",
  "ownership_scope_variation", "eligibility_variation",
] as const;
type Stratum = typeof strata[number];
type EligibilityCase = "undecided" | "eligible" | "missing" | "conflict" |
  "unsupported_configuration" | "unsupported_component" | "insufficient_evidence" |
  "unauthorized_scope" | "unknown_scope" | "contradictory" | "stale" | "not_applicable";
type CanonicalResult = ReturnType<typeof canonicalizeHealthInputs>;

export type CandidateManifestFixture = {
  fixtureVersion: 1;
  stableSeed: number;
  index: number;
  scenario: {
    caseId: string;
    stratum: Stratum;
    syntheticCatalogCaseIndex: number;
    status: "TEST_ONLY/NOT_CALIBRATED/NOT_PRODUCTION";
    eligibilityCase: EligibilityCase;
    eligibilityContract: "SEMANTIC_TEST_ONLY" | "not_established";
  };
  canonicalManifest: CanonicalResult["manifest"];
  manifestHash: CanonicalResult["hash"];
  manifestSerialization: CanonicalResult["serialization"];
  expectedSemanticEligibility: CanonicalResult["manifest"]["eligibility"];
  calculationGeneration: CanonicalResult["manifest"]["generation"];
  motorcycleIdentity: CanonicalResult["manifest"]["motorcycle"]["id"];
  configurationIdentity: CanonicalResult["manifest"]["configuration"]["id"];
};

/**
 * A fictional prerequisite contract, never inferred from provenance or physical
 * measurements. Only the explicit eligible test case supplies a fictional
 * established fact. Every other case leaves evidence authority unknown.
 * These contract/fact identities stay local and contain no private identifiers.
 */
function semanticEligibility(mode: EligibilityCase, scope: EligibilityScope) {
  const rule = "SEMANTIC_TEST_ONLY";
  const fact: EligibilityInput = {
    key: rule, presence: "present", authorization: "authorized", ownershipScope: "authorized",
    evidence: [{ identity: rule, authority: mode === "eligible" ? "established" : "unknown" }],
    authorityRule: rule, sufficiencyRule: rule, freshnessRule: rule,
    sufficiency: "sufficient", freshness: "not_required", assessedAsOf: null,
    coherence: "coherent", coherenceBasis: null, conflict: "none", conflictBasis: null,
  };
  const evaluation: EligibilityEvaluation = {
    scope,
    contract: {
      definition: "explicit_semantic_contract", reference: rule,
      requirements: [{
        key: rule, authorityRule: rule, sufficiencyRule: rule, freshnessRule: rule,
        freshnessRequirement: mode === "stale" ? "required" : "not_required",
      }],
    },
    applicability: "applicable", configuration: "supported", component: "supported",
    // These are fictional contract coordinates, not historical pins/authority.
    configurationRevision: rule, mileageContext: rule, calculationGeneration: rule,
    asOf: "2024-01-01T00:00:00Z", inputs: [fact],
  };
  switch (mode) {
    case "missing": fact.presence = "missing"; break;
    case "conflict": fact.conflict = "unresolved"; fact.conflictBasis = "SEMANTIC_TEST_ONLY:proposal_value_disagreement"; break;
    case "unsupported_configuration": evaluation.configuration = "unsupported"; break;
    case "unsupported_component": evaluation.component = "unsupported"; break;
    case "insufficient_evidence": fact.evidence = []; fact.sufficiency = "insufficient"; break;
    case "unauthorized_scope": fact.ownershipScope = "unauthorized"; break;
    case "unknown_scope": fact.ownershipScope = "unknown"; break;
    case "contradictory": fact.coherence = "contradictory"; fact.coherenceBasis = rule; break;
    case "stale": fact.freshness = "stale"; fact.assessedAsOf = evaluation.asOf; break;
    case "not_applicable": evaluation.applicability = "not_applicable"; break;
    case "undecided": evaluation.contract = null; break;
    case "eligible": break;
  }
  return manifestInputSchema.shape.eligibility.parse(evaluateHealthEligibility(evaluation));
}

function syntheticEvidence(prefix: string): ManifestInput["evidence"][number] {
  return {
    id: `${prefix}:evidence`, kind: "evidence", provenance: valueCell("OWNER_REPORTED"),
    createdAt: missing(), availability: "authorized_row_only",
    authority: "not_established", contents: unavailable("privacy_excluded"),
  };
}

function syntheticObservation(prefix: string, epoch: ManifestInput["scope"]["epoch"],
  variant: number): ManifestInput["observations"][number] {
  const previousMileage = "1000";
  const correctedMileage = String(700 + variant);
  return {
    id: `${prefix}:correction`, kind: "mileage_correction", value: valueCell(correctedMileage),
    previousValue: valueCell(previousMileage), source: valueCell("MANUAL_ENTRY"),
    provenance: valueCell("OWNER_REPORTED"), recordedAt: valueCell("2024-01-01T00:00:00Z"),
    effectiveAt: missing(), ownershipEpoch: epoch, evidenceId: missing(),
    measurement: manifestMeasurementSchema.parse(measurementAdjudication({
      previousMileage, correctedMileage, status: "PENDING",
    }, "mileage_correction")),
    eligibility: semanticEligibility("conflict", "input"),
  };
}

/** Only an explicit nonnegative safe integer seed can enter this API. */
export function generateCandidateManifestFixtures(stableSeed: number): CandidateManifestFixture[] {
  if (!Number.isSafeInteger(stableSeed) || stableSeed < 0) {
    throw new Error("Candidate synthetic fixtures require an explicit nonnegative safe integer seed");
  }
  return Array.from({ length: 100 }, (_, index) => {
    const variant = index % 10;
    const stratum = strata[Math.floor(index / 10)];
    const prefix = `SEMANTIC_TEST_ONLY:${stableSeed}:case:${String(index).padStart(3, "0")}`;
    const input = syntheticManifestInput(stableSeed);
    input.motorcycle.id = `${prefix}:motorcycle`;
    input.configuration = {
      ...input.configuration,
      id: valueCell(`${prefix}:configuration`),
      manufacturer: valueCell(`SYNTHETIC_MAKER_${variant % 2}`),
      model: valueCell(`SEMANTIC_TEST_ONLY_MODEL_${Math.floor(variant / 2)}`),
      modelYear: valueCell(2000 + variant % 2),
      engineSize: valueCell(`SEMANTIC_TEST_ONLY_ENGINE_${variant % 2}`),
      market: valueCell(`SEMANTIC_TEST_ONLY_MARKET_${variant % 2}`),
      variant: valueCell(`SEMANTIC_TEST_ONLY_VARIANT_${Math.floor(variant / 2)}`),
      language: valueCell(`SEMANTIC_TEST_ONLY_LANGUAGE_${variant % 2}`),
    };
    input.scope.epoch = valueCell(`${prefix}:epoch`);
    input.components[0] = {
      ...input.components[0], id: `${prefix}:component`,
      configurationId: input.configuration.id,
      typeId: valueCell(`${prefix}:type`), profileId: valueCell(`${prefix}:profile`),
    };
    const component = input.components[0];
    let eligibilityCase: EligibilityCase = "undecided";
    let eligibilityContract: CandidateManifestFixture["scenario"]["eligibilityContract"] = "not_established";

    switch (stratum) {
      case "sparse":
        input.components = [];
        input.mileage.value = { state: "unknown" };
        break;
      case "missing":
        input.mileage.value = missing();
        input.configuration.engineSize = missing();
        component.profileId = missing();
        component.immutableProfileVersion = missing();
        eligibilityCase = "missing";
        break;
      case "conflict": {
        const correction = syntheticObservation(prefix, input.scope.epoch, variant);
        // Same-ID adverse variants are retained, not latest-wins or resolved.
        input.observations = [correction, { ...correction, value: valueCell(String(800 + variant)) }];
        eligibilityCase = "conflict";
        break;
      }
      case "unsupported":
        input.configuration.support = valueCell("unsupported");
        component.typeId = { state: "unsupported" };
        component.immutableProfileVersion = { state: "unsupported" };
        eligibilityCase = variant % 2 === 0 ? "unsupported_configuration" : "unsupported_component";
        break;
      case "duplicate_evidence": {
        const evidence = syntheticEvidence(prefix);
        const adverse: ManifestInput["evidence"][number] = { ...evidence, provenance: { state: "unknown" } };
        input.evidence = [evidence, structuredClone(evidence), adverse, structuredClone(adverse)];
        const link = { componentId: component.id, evidenceId: evidence.id, createdAt: missing() };
        input.evidenceLinks = [link, structuredClone(link)];
        input.maintenance = [{
          id: `${prefix}:maintenance`, ruleId: missing(), scheduleId: missing(),
          completedMileage: valueCell(0), completedAt: missing(), verification: valueCell("owner_recorded"),
          provenance: valueCell("OWNER_REPORTED"), evidenceTier: valueCell("SELF_REPORTED"),
          ownershipEpoch: input.scope.epoch, sourceVersion: missing(), privateWork: unavailable("privacy_excluded"),
          measurement: manifestMeasurementSchema.parse(measurementAdjudication({}, "maintenance_record")),
          eligibility: semanticEligibility("insufficient_evidence", "input"),
        }];
        eligibilityCase = "insufficient_evidence";
        break;
      }
      case "configuration_variation":
        input.configuration.revision = variant % 2 === 0
          ? valueCell(`${prefix}:synthetic-revision-${variant}`) : unavailable("not_recorded");
        input.configuration.support = variant % 2 === 0 ? valueCell("supported") : { state: "unknown" };
        component.configurationId = variant % 2 === 0 ? input.configuration.id : missing();
        break;
      case "profile_version_variation":
        component.immutableProfileVersion = valueCell(variant);
        // Fictional immutable versions; never fetch/replace a mutable profile.
        input.components.push({ ...structuredClone(component), immutableProfileVersion: valueCell(variant + 1) });
        break;
      case "mileage_variation": {
        const mileageCells: ManifestInput["mileage"]["value"][] = [
          valueCell(0), { state: "unknown" }, missing(), { state: "null" }, { state: "unsupported" },
          unavailable("deleted"), unavailable("redacted"), unavailable("not_recorded"),
          valueCell("125.500"), valueCell("9007199254740993.0100"),
        ];
        input.mileage.value = mileageCells[variant];
        break;
      }
      case "ownership_scope_variation":
        // Current authorized minimized rows ONLY. Unknown/prior scope cannot
        // manufacture actor IDs, grant authorization, or historical selection.
        input.scope.epoch = variant % 2 === 0 ? { state: "unknown" } : unavailable("not_selected");
        input.scope.startedAt = missing();
        input.history = [{
          id: `${prefix}:transfer`, eventType: valueCell("OWNERSHIP_TRANSFER"),
          effectiveAt: missing(), mileage: missing(), provenance: valueCell("OWNER_REPORTED"),
          revision: missing(), details: unavailable("privacy_excluded"),
        }];
        eligibilityCase = variant % 2 === 0 ? "unknown_scope" : "unauthorized_scope";
        break;
      case "eligibility_variation": {
        const cases: EligibilityCase[] = [
          "eligible", "undecided", "missing", "insufficient_evidence", "unknown_scope",
          "unauthorized_scope", "contradictory", "stale", "not_applicable", "conflict",
        ];
        eligibilityCase = cases[variant];
        component.eligibility = semanticEligibility(eligibilityCase, "component");
        break;
      }
    }
    if (eligibilityCase !== "undecided") {
      eligibilityContract = "SEMANTIC_TEST_ONLY";
      input.eligibility = semanticEligibility(eligibilityCase, "motorcycle");
    }
    const result = canonicalizeHealthInputs(input);
    return {
      fixtureVersion: 1, stableSeed, index,
      scenario: {
        caseId: prefix, stratum, syntheticCatalogCaseIndex: variant,
        status: "TEST_ONLY/NOT_CALIBRATED/NOT_PRODUCTION", eligibilityCase, eligibilityContract,
      },
      canonicalManifest: result.manifest, manifestHash: result.hash, manifestSerialization: result.serialization,
      expectedSemanticEligibility: result.manifest.eligibility, calculationGeneration: result.manifest.generation,
      motorcycleIdentity: result.manifest.motorcycle.id, configurationIdentity: result.manifest.configuration.id,
    };
  });
}

/** Deterministic JSON only; deliberately no file export or arbitrary input. */
export function exportCandidateManifestFixtures(stableSeed: number): string {
  return JSON.stringify(generateCandidateManifestFixtures(stableSeed), null, 2);
}