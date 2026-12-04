import { describe, expect, it } from "vitest";
import { eligibilityStates, evaluateHealthEligibility, hasForbiddenHealthEligibilityInput,
  healthEligibilityForResponse, type EligibilityEvaluation, type EligibilityInput } from "./healthEligibility";
import { withMeasurementAdjudication } from "./measurementAdjudication";
import { assertOdometerAuthorityInput } from "./odometerAuthority";
import { GetMotorcycleResponse, AppendMileageEventResponse, AppendMileageCorrectionResponse,
  GetMotorcycleComponentResponse, GetMotorcycleHistoryEventResponse } from "@workspace/api-zod";

// Explicit semantic fixture ONLY. This is not approved production Health V2
// authority, a calibrated physical input contract, or a D05 gate closure.
function fixture(): EligibilityEvaluation {
  const fact: EligibilityInput = {
    key: "scoped_observation", presence: "present", authorization: "authorized", ownershipScope: "authorized",
    evidence: [{ identity: "private-fixture-proof", authority: "established" }],
    authorityRule: "fixture-scoped-authority", sufficiencyRule: "fixture-complete-observation",
    freshnessRule: "fixture-no-temporal-estimate", sufficiency: "sufficient", freshness: "not_required",
    assessedAsOf: null, coherence: "coherent", coherenceBasis: null, conflict: "none", conflictBasis: null,
  };
  return {
    scope: "component", contract: { definition: "explicit_semantic_contract", reference: "SEMANTIC_TEST_ONLY",
      requirements: [{ key: fact.key, authorityRule: fact.authorityRule,
        sufficiencyRule: fact.sufficiencyRule, freshnessRule: fact.freshnessRule, freshnessRequirement: "not_required" }] },
    applicability: "applicable", configuration: "supported", component: "supported",
    configurationRevision: "fixture-revision", mileageContext: "explicitly-not-required-by-fixture",
    calculationGeneration: "fixture-generation", asOf: "2024-01-01T00:00:00Z", inputs: [fact],
  };
}
const changed = (change: Partial<EligibilityInput>) => {
  const input = fixture();
  return { ...input, inputs: [{ ...input.inputs[0], ...change }] };
};

describe("semantic eligibility, not a production formula or authority", () => {
  it("fully sufficient explicit semantic fixture supports each future scope; production never claims eligibility", () => {
    for (const scope of ["motorcycle", "component", "category"] as const) {
      const result = evaluateHealthEligibility({ ...fixture(), scope });
      expect(result.decision).toBe("eligible");
      expect(result.states.eligible).toBe(true);
      expect(Object.keys(result.states)).toEqual(eligibilityStates);
      expect(result.productionFormula).toBe("not_established");
      expect(healthEligibilityForResponse(scope)).toMatchObject({
        decision: "undecided", states: { eligible: false, insufficient_evidence: null },
        requirementPolicy: { requiredInputs: "not_established", authority: "not_established", sufficiency: "not_established", freshness: "not_established" },
      });
    }
  });
  it("missing required input never becomes healthy or zero, including mileage/dimensions/profile/history prerequisites", () => {
    for (const key of ["mileage", "configuration_dimensions", "component_profile", "maintenance_history"]) {
      const input = fixture();
      input.contract = { ...input.contract!, requirements: [{ ...input.contract!.requirements[0], key }] };
      expect(evaluateHealthEligibility(input)).toMatchObject({
        decision: "ineligible", states: { missing_required_input: true, eligible: false },
      });
    }
    expect(evaluateHealthEligibility(changed({ presence: "unknown" })).states.missing_required_input).toBeNull();
  });
  it("zero, one weak and several weak sources stay insufficient; no strong legacy/OCR/commercial label gives authority", () => {
    for (const evidence of [[], [{ identity: "owner", authority: "unverified" as const }],
      ["owner", "OCR", "AI", "GPS", "WORKSHOP_VERIFIED", "MANUFACTURER_VERIFIED", "partner"].map((identity) => ({ identity, authority: "unverified" as const }))]) {
      expect(evaluateHealthEligibility(changed({ evidence }))).toMatchObject({
        decision: "ineligible", states: { insufficient_evidence: true, eligible: false },
      });
    }
    for (const source of ["OWNER_REPORTED", "OCR", "AI", "GPS", "WORKSHOP_VERIFIED", "MANUFACTURER_VERIFIED", "partner"]) {
      expect(withMeasurementAdjudication({ source, isVerified: true, mileage: 0 }, "maintenance_record").healthEligibility)
        .toEqual(healthEligibilityForResponse("input"));
    }
  });
  it("blocks only a required materially disputed claim under explicit semantics, never chooses a winner", () => {
    const input = changed({ conflict: "unresolved", conflictBasis: "proposal_value_disagreement" });
    expect(evaluateHealthEligibility(input).states.unresolved_conflict).toBe(true);
    expect(evaluateHealthEligibility(changed({ conflict: "unresolved", conflictBasis: null })))
      .toMatchObject({ decision: "undecided", states: { unresolved_conflict: null } });
    const optional = { ...input.inputs[0], key: "not_required" };
    expect(evaluateHealthEligibility({ ...fixture(), inputs: [...fixture().inputs, optional] }).decision).toBe("eligible");
    const projection = withMeasurementAdjudication({ previousMileage: "1000", correctedMileage: "700", status: "PENDING" }, "mileage_correction").healthEligibility;
    expect(projection).toMatchObject({ decision: "undecided", states: { unresolved_conflict: true }, blockingStates: [] });
    expect(JSON.stringify(projection)).not.toMatch(/1000|700|PENDING/);
    expect(withMeasurementAdjudication({ previousMileage: null, correctedMileage: 0 }, "mileage_correction").healthEligibility.states.unresolved_conflict).toBeNull();
  });
  it.each(["configuration", "component"] as const)("distinguishes unsupported %s from unknown and missing profile", (key) => {
    const state = key === "configuration" ? "unsupported_configuration" : "unsupported_component";
    expect(evaluateHealthEligibility({ ...fixture(), [key]: "unsupported" }).states[state]).toBe(true);
    expect(evaluateHealthEligibility({ ...fixture(), [key]: "unknown" }))
      .toMatchObject({ decision: "undecided", states: { [state]: null } });
  });
  it("retains explicit freshness assessments and as-of without inventing time or a threshold", () => {
    const stale = changed({ freshness: "stale", assessedAsOf: fixture().asOf });
    stale.contract = { ...stale.contract!, requirements: stale.contract!.requirements.map((r) => ({ ...r, freshnessRequirement: "required" })) };
    const copy = structuredClone(stale);
    expect(evaluateHealthEligibility(stale).states.stale_input).toBe(true);
    expect(stale).toEqual(copy);
    expect(evaluateHealthEligibility({ ...stale, asOf: null })).toMatchObject({ decision: "undecided", states: { stale_input: null } });
    expect(evaluateHealthEligibility({ ...stale, inputs: [{ ...stale.inputs[0], freshness: "unknown" }] }).states.stale_input).toBeNull();
    expect(evaluateHealthEligibility({ ...stale, inputs: [{ ...stale.inputs[0], freshness: "not_required" }] }).decision).toBe("undecided");
    expect(evaluateHealthEligibility(changed({ freshness: "stale" })).decision).toBe("eligible"); // Explicitly irrelevant in this fixture.
    for (const freshnessRule of [null, "different-rule"]) {
      expect(evaluateHealthEligibility({ ...stale, inputs: [{ ...stale.inputs[0], freshnessRule }] }))
        .toMatchObject({ decision: "undecided", states: { stale_input: null } });
    }
  });
  it("separates explicit contradictory input from unresolved inter-input disagreement", () => {
    expect(evaluateHealthEligibility(changed({ coherence: "contradictory", coherenceBasis: "fixture-mutually-exclusive-subject-identity" })))
      .toMatchObject({ decision: "ineligible", states: { contradictory_input: true, unresolved_conflict: false } });
    expect(evaluateHealthEligibility(changed({ coherence: "contradictory", coherenceBasis: null })).states.contradictory_input).toBeNull();
  });
  it("deduplicates without inflation, private IDs, choosing favorable duplicate variants or mutation", () => {
    const input = fixture();
    const duplicated = { ...input, inputs: [...input.inputs, input.inputs[0]],
      };
    expect(evaluateHealthEligibility(duplicated)).toEqual(evaluateHealthEligibility(input));
    const evidence = input.inputs[0].evidence;
    expect(evaluateHealthEligibility(changed({ evidence: [...evidence, ...evidence] }))).toEqual(evaluateHealthEligibility(input));
    const adverse = { identity: evidence[0].identity, authority: "unverified" as const };
    for (const items of [[...evidence, adverse], [adverse, ...evidence]]) {
      expect(evaluateHealthEligibility(changed({ evidence: items })).states.insufficient_evidence).toBe(true);
    }
    expect(JSON.stringify(evaluateHealthEligibility(input))).not.toContain("private-fixture-proof");
  });
  it("deleted/redacted evidence is unavailable, not reconstructed even if the caller still holds old claims", () => {
    for (const presence of ["deleted", "redacted"] as const) {
      expect(evaluateHealthEligibility(changed({ presence })))
        .toMatchObject({ decision: "ineligible", states: { missing_required_input: true, insufficient_evidence: null } });
    }
  });
  it("ownership transfer never grants prior-owner proof; unknown epochs remain unknown", () => {
    expect(evaluateHealthEligibility(changed({ ownershipScope: "unauthorized" })))
      .toMatchObject({ decision: "ineligible", states: { unauthorized_input: true, contradictory_input: null } });
    expect(evaluateHealthEligibility(changed({ ownershipScope: "unknown" })))
      .toMatchObject({ decision: "undecided", states: { unauthorized_input: null, insufficient_evidence: null } });
  });
  it("abstains if required-input, freshness, authority or sufficiency definitions are unset or mismatched", () => {
    const input = fixture();
    for (const key of ["authorityRule", "sufficiencyRule", "freshnessRule"] as const) {
      const contract = { ...input.contract!, requirements: [{ ...input.contract!.requirements[0], [key]: null }] };
      expect(evaluateHealthEligibility({ ...input, contract }).decision).toBe("undecided");
      expect(evaluateHealthEligibility(changed({ [key]: "unrelated-rule" })).decision).toBe("undecided");
    }
    for (const contract of [null, { ...input.contract!, requirements: [] },
      { ...input.contract!, requirements: [...input.contract!.requirements, ...input.contract!.requirements] }]) {
      expect(evaluateHealthEligibility({ ...input, contract }).decision).toBe("undecided");
    }
  });
  it("not-applicable is explicit, not absence or unsupported, and not an eligibility promotion", () => {
    expect(evaluateHealthEligibility({ ...fixture(), applicability: "not_applicable", inputs: [] }))
      .toMatchObject({ decision: "not_applicable", states: { eligible: false, not_applicable: true }, blockingStates: [] });
  });
  it("repeated/permuted authorized inputs, evidence, revision, mileage and generation are deterministic", () => {
    const base = fixture();
    const second = { ...base.inputs[0], key: "second" };
    const input = { ...base, contract: { ...base.contract!, requirements: [...base.contract!.requirements, { ...base.contract!.requirements[0], key: "second" }] },
      inputs: [...base.inputs, second] };
    const before = structuredClone(input);
    for (let i = 0; i < 20; i++) {
      expect(evaluateHealthEligibility({ ...input, inputs: [...input.inputs].reverse(),
        contract: { ...input.contract, requirements: [...input.contract.requirements].reverse() } })).toEqual(evaluateHealthEligibility(input));
    }
    expect(input).toEqual(before);
  });
  it.each(["healthEligibility", "eligibilityState", "eligibility_override", "healthAuthority",
    "adjudicationOutcome", "sufficientEvidenceApproval", "conflictResolution"])("denies explicit %s in known envelopes, not opaque text", (field) => {
    for (const value of [false, null, "APPROVED"]) {
      for (const envelope of ["data", "component", "initialService", "ride"]) {
        expect(hasForbiddenHealthEligibilityInput({ [envelope]: { [field]: value } })).toBe(true);
        expect(() => assertOdometerAuthorityInput({ [envelope]: { [field]: value } })).toThrow();
      }
    }
    expect(hasForbiddenHealthEligibilityInput({ notes: { [field]: true }, parameters: { [field]: true }, source: field, ocrData: { [field]: true } })).toBe(false);
  });
  it("generated validators preserve tri-state values and optional backward compatibility on distinct DTOs", () => {
    const value = healthEligibilityForResponse("component", true);
    for (const response of [GetMotorcycleResponse, AppendMileageEventResponse, AppendMileageCorrectionResponse,
      GetMotorcycleComponentResponse, GetMotorcycleHistoryEventResponse]) {
      expect(response.shape.healthEligibility.parse(value)).toEqual(value);
      expect(response.shape.healthEligibility.parse(undefined)).toBeUndefined();
    }
  });
});