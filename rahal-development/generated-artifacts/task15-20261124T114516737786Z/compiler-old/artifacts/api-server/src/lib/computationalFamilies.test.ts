import { describe, expect, it } from "vitest";
import {
  evaluateComputationalFamilies, type ComputationalFamilyDefinition,
  type FamilyEvaluationInput, type TechnicalClaim,
} from "./computationalFamilies";

// Synthetic policy only; no real catalog rows, OEM thresholds or database.
const definition = (): ComputationalFamilyDefinition => ({
  familyId: "synthetic-parallel", version: "fixture-1", status: "ACTIVE",
  years: { from: 2020, to: 2027 }, powertrain: "COMBUSTION",
  required: [
    { dimension: "displacement", range: { min: 300, max: 400 } },
    { dimension: "cylinderCount", values: [2] },
    { dimension: "cylinderArrangement", values: ["PARALLEL"] },
  ],
  optional: [
    { dimension: "coolingSystem", values: ["LIQUID"] },
    { dimension: "motorcycleCategory", values: ["STANDARD"] },
    { dimension: "engineArchitecture", values: ["PISTON"] },
    { dimension: "fuelSystem", values: ["FUEL_INJECTION"] },
    { dimension: "strokeCycle", values: ["FOUR_STROKE"] },
  ],
});
function claim(dimension: TechnicalClaim["dimension"], value: number | string): TechnicalClaim {
  return {
    dimension, value, ...(dimension === "displacement" ? { unit: "cc" as const } : {}),
    provenance: { sourceId: `synthetic-${dimension}`, evidenceType: "TECHNICAL_DOCUMENT", verificationStatus: "VERIFIED" },
  };
}
const input = (): FamilyEvaluationInput => ({
  asOfDate: "2026-10-31",
  identity: { motorcycleId: "synthetic-bike", configurationId: "synthetic-configuration" },
  definitionSet: { version: "fixture-set-1", definitions: [definition()] },
  claims: [
    claim("displacement", 350), claim("cylinderCount", 2), claim("cylinderArrangement", "PARALLEL"),
    claim("powertrain", "COMBUSTION"), claim("modelYear", 2024),
  ],
});
function without(dimension: TechnicalClaim["dimension"]) {
  const value = input();
  return { ...value, claims: value.claims.filter((c) => c.dimension !== dimension) };
}
function frozen<T>(value: T): T {
  if (value && typeof value === "object") {
    Object.values(value).forEach(frozen);
    Object.freeze(value);
  }
  return value;
}

describe("isolated versioned computational family classification", () => {
  it("assigns exactly one complete synthetic family and retains supplied versions", () => {
    const result = evaluateComputationalFamilies(input());
    expect(result.status).toBe("FULL");
    expect(result.assignment).toEqual({ familyId: "synthetic-parallel", definitionVersion: "fixture-1" });
    expect(result.definitionSetVersion).toBe("fixture-set-1");
    expect(result.reasonCodes).toContain("FULL_MATCH");
  });

  it("reports partial facets without pretending an assignment exists", () => {
    const value = input();
    const result = evaluateComputationalFamilies({ ...value, claims: value.claims.filter((c) => c.dimension !== "cylinderCount") });
    expect(result.status).toBe("PARTIAL");
    expect(result.assignment).toBeNull();
    expect(result.candidates[0].missingRequiredDimensions).toContain("cylinderCount");
  });

  it.each(["displacement", "cylinderArrangement", "modelYear", "powertrain"] as const)(
    "never makes a full assignment with missing %s", (dimension) => {
      const result = evaluateComputationalFamilies(without(dimension));
      expect(result.status).toBe("PARTIAL");
      expect(result.candidates[0].missingRequiredDimensions).toContain(dimension);
      expect(result.assignment).toBeNull();
    },
  );

  it("returns UNKNOWN with no evidence or only applicability metadata", () => {
    expect(evaluateComputationalFamilies({ ...input(), claims: [] }).status).toBe("UNKNOWN");
    expect(evaluateComputationalFamilies({
      ...input(), claims: [claim("modelYear", 2024), claim("powertrain", "COMBUSTION")],
    }).status).toBe("UNKNOWN");
  });

  it("retains contradictory displacement evidence, including weaker sources", () => {
    const opposite = claim("displacement", 360);
    const result = evaluateComputationalFamilies({
      ...input(), claims: [...input().claims, { ...opposite, provenance: {
        ...opposite.provenance, evidenceType: "OWNER_REPORTED", verificationStatus: "UNVERIFIED",
      } }],
    });
    expect(result.status).toBe("CONFLICTING");
    expect(result.conflictingDimensions).toEqual(["displacement"]);
    expect(result.reasonCodes).toContain("CONTRADICTORY_CLAIMS");
    expect(result.assignment).toBeNull();
  });

  it("keeps arrangement distinct from cylinder count", () => {
    const value = input();
    expect(evaluateComputationalFamilies({
      ...value, claims: [...value.claims, claim("cylinderArrangement", "V")],
    }).status).toBe("CONFLICTING");
    expect(evaluateComputationalFamilies({
      ...value, claims: value.claims.map((c) => c.dimension === "cylinderArrangement" ? { ...c, value: "V" } : c),
    }).status).toBe("UNKNOWN");
  });

  it.each(["hp", "CC", "", undefined])("rejects invalid displacement unit %s", (unit) => {
    expect(evaluateComputationalFamilies({
      ...input(), claims: input().claims.map((c) => c.dimension === "displacement" ? { ...c, unit } : c),
    })).toMatchObject({ status: "INVALID", reasonCodes: expect.arrayContaining(["INVALID_UNIT"]) });
  });

  it("normalizes explicit cc/cm3/L units without rounding contradictory evidence away", () => {
    const value = input();
    const result = evaluateComputationalFamilies({
      ...value, claims: [...value.claims,
        { ...claim("displacement", 0.35), unit: "L" },
        { ...claim("displacement", 350), unit: "cm3" }],
    });
    expect(result.status).toBe("FULL");
    expect(result.supportedFacets.find((f) => f.dimension === "displacement")?.value).toBe(350);
    expect(evaluateComputationalFamilies({
      ...value, claims: value.claims.map((c) => c.dimension === "displacement" ? { ...c, value: 0.3333, unit: "L" } : c)
        .concat(claim("displacement", 333.3)),
    }).status).toBe("FULL");
    expect(evaluateComputationalFamilies({
      ...value, claims: [...value.claims, claim("displacement", 350.00000000000006)],
    }).status).toBe("CONFLICTING");
  });

  it("returns AMBIGUOUS for overlapping definitions, without ranking by version or ID", () => {
    const a = definition(), b = { ...definition(), familyId: "synthetic-overlap", version: "fixture-99" };
    const value = { ...input(), definitionSet: { version: "overlap", definitions: [a, b] } };
    const result = evaluateComputationalFamilies(value);
    expect(result.status).toBe("AMBIGUOUS");
    expect(result.assignment).toBeNull();
    expect(result.candidates).toHaveLength(2);
    expect(evaluateComputationalFamilies({ ...value, definitionSet: { ...value.definitionSet, definitions: [b, a] } })).toEqual(result);
  });

  it("never treats electric or hybrid applicability as combustion equivalence", () => {
    for (const power of ["ELECTRIC", "HYBRID"]) {
      expect(evaluateComputationalFamilies({
        ...input(), claims: input().claims.map((c) => c.dimension === "powertrain" ? { ...c, value: power } : c),
      }).status).toBe(power === "ELECTRIC" ? "CONFLICTING" : "UNKNOWN");
    }
    const electric: ComputationalFamilyDefinition = {
      familyId: "synthetic-electric", version: "fixture-1", status: "ACTIVE",
      years: { from: 2020, to: 2027 }, powertrain: "ELECTRIC",
      required: [{ dimension: "engineArchitecture", values: ["ELECTRIC_MOTOR"] },
        { dimension: "coolingSystem", values: ["AIR"] }], optional: [],
    };
    expect(evaluateComputationalFamilies({
      ...input(), definitionSet: { version: "electric-fixture", definitions: [electric] },
      claims: [claim("powertrain", "ELECTRIC"), claim("modelYear", 2024),
        claim("engineArchitecture", "ELECTRIC_MOTOR"), claim("coolingSystem", "AIR")],
    }).status).toBe("FULL");
  });

  it.each([[2019, "UNKNOWN"], [2020, "FULL"], [2027, "FULL"], [2028, "UNKNOWN"]])(
    "honors inclusive model year %s", (value, expected) => {
      expect(evaluateComputationalFamilies({
        ...input(), claims: input().claims.map((c) => c.dimension === "modelYear" ? { ...c, value } : c),
      }).status).toBe(expected);
    },
  );

  it("rejects unsupported technical claims instead of silently ignoring them", () => {
    expect(evaluateComputationalFamilies({
      ...input(), claims: [...input().claims, { ...claim("coolingSystem", "AIR"), dimension: "oilCapacity" }],
    })).toMatchObject({ status: "INVALID", reasonCodes: ["UNSUPPORTED_DIMENSION"] });
  });

  it.each(["OWNER_REPORTED", "CATALOG_LABEL", "UNKNOWN"])(
    "does not promote %s even when its supplied verification flag says VERIFIED", (evidenceType) => {
      const result = evaluateComputationalFamilies({
        ...input(), claims: input().claims.map((c) => ({ ...c, provenance: { ...c.provenance, evidenceType } })),
      });
      expect(result.status).toBe("UNKNOWN");
      expect(result.supportedFacets).toEqual([]);
      expect(result.evidenceReasonCodes).toContain("INSUFFICIENT_SUPPORT");
    },
  );

  it("does not equate source type with verification and does not infer missing units", () => {
    const result = evaluateComputationalFamilies({
      ...input(), claims: input().claims.map((c) => ({ ...c, provenance: { ...c.provenance, verificationStatus: "UNVERIFIED" } })),
    });
    expect(result.status).toBe("UNKNOWN");
    expect(evaluateComputationalFamilies({
      ...input(), claims: [{ ...claim("displacement", 350), unit: undefined }],
    }).status).toBe("INVALID");
  });

  it("is deterministic across repeated executions and claim order", () => {
    const value = input(), expected = evaluateComputationalFamilies(value);
    for (let i = 0; i < 30; i++) expect(evaluateComputationalFamilies(value)).toEqual(expected);
    expect(evaluateComputationalFamilies({ ...value, claims: [...value.claims].reverse() })).toEqual(expected);
  });

  it("binds exact versions/content and does not select a latest active revision", () => {
    const original = definition();
    const revised = { ...definition(), version: "fixture-2" };
    const oldResult = evaluateComputationalFamilies(input());
    const newResult = evaluateComputationalFamilies({ ...input(), definitionSet: { version: "set-2", definitions: [revised] } });
    expect(newResult.assignment?.definitionVersion).toBe("fixture-2");
    expect(newResult.definitionSetCanonical).not.toBe(oldResult.definitionSetCanonical);
    expect(evaluateComputationalFamilies({
      ...input(), definitionSet: { version: "both-active", definitions: [original, revised] },
    }).status).toBe("AMBIGUOUS");
    const reusedVersion = { ...original, years: { from: 2020, to: 2026 } };
    expect(evaluateComputationalFamilies({
      ...input(), definitionSet: { version: "fixture-set-1", definitions: [reusedVersion] },
    }).definitionSetCanonical).not.toBe(oldResult.definitionSetCanonical);
  });

  it("does not mutate canonical identity, claims, definitions or nested provenance", () => {
    const value = frozen(input()), before = JSON.stringify(value);
    const result = evaluateComputationalFamilies(value);
    expect(JSON.stringify(value)).toBe(before);
    expect(value.identity).toEqual({ motorcycleId: "synthetic-bike", configurationId: "synthetic-configuration" });
    expect(result).not.toHaveProperty("identity");
    expect(result.supportedFacets[0].provenance[0]).not.toBe(value.claims.find((c) => c.dimension === "modelYear")?.provenance);
  });

  it("returns classification only: no OEM defaults, Health/BHI output or operation grants", () => {
    const result = evaluateComputationalFamilies(input());
    expect(result.capabilities).toEqual([]);
    expect(Object.keys(result).sort()).toEqual([
      "asOfDate", "assignment", "candidates", "capabilities", "conflictingDimensions", "definitionSetCanonical",
      "definitionSetVersion", "evaluatorVersion", "evidenceReasonCodes", "limitations", "reasonCodes", "status", "supportedFacets",
    ]);
    expect(result.limitations).toContain("NO_OPERATION_AUTHORIZATION");
    expect(result.limitations).toContain("SOURCE_AUTHORITY_NOT_AUTHENTICATED");
    for (const field of ["oilCapacity", "oilType", "tirePressure", "torque", "serviceInterval", "fitment",
      "brakeWear", "remainingLife", "mechanicalCondition", "healthScore", "bhiScore", "overallScore"]) {
      expect(result).not.toHaveProperty(field);
    }
    expect(evaluateComputationalFamilies({ ...input(), capabilities: ["calculateHealth"] }).status).toBe("INVALID");
  });

  it("requires explicit dates, respects effective dates/year scopes and preserves unknown applicability", () => {
    const value = input();
    const future = value.claims.map((c) => ({ ...c, provenance: { ...c.provenance, effectiveDate: "2026-11-01" } }));
    expect(evaluateComputationalFamilies({ ...value, claims: future })).toMatchObject({
      status: "UNKNOWN", evidenceReasonCodes: expect.arrayContaining(["CLAIM_NOT_EFFECTIVE"]),
    });
    expect(evaluateComputationalFamilies({ ...value, claims: future, asOfDate: "2026-11-01" }).status).toBe("FULL");
    const scoped = value.claims.map((c) => c.dimension === "displacement" ? {
      ...c, provenance: { ...c.provenance, applicableYears: { from: 2025, to: 2027 } },
    } : c);
    expect(evaluateComputationalFamilies({ ...value, claims: scoped })).toMatchObject({
      status: "PARTIAL", evidenceReasonCodes: expect.arrayContaining(["CLAIM_OUTSIDE_YEAR_RANGE"]),
    });
    expect(evaluateComputationalFamilies({
      ...value, claims: scoped.filter((c) => c.dimension !== "modelYear"),
    }).evidenceReasonCodes).toContain("CLAIM_APPLICABILITY_UNKNOWN");
    expect(evaluateComputationalFamilies({ ...value, asOfDate: "2026-02-29" }).status).toBe("INVALID");
    expect(evaluateComputationalFamilies({ ...value, asOfDate: "2024-02-29" }).status).toBe("FULL");
  });

  it("rejects duplicate identities and malformed/insufficient definitions", () => {
    const value = input(), d = definition();
    expect(evaluateComputationalFamilies({
      ...value, definitionSet: { version: "duplicate", definitions: [d, d] },
    }).reasonCodes).toContain("DUPLICATE_DEFINITION");
    for (const invalid of [
      { ...d, required: [d.required[0]] },
      { ...d, required: [...d.required, d.required[0]] },
      { ...d, years: { from: 2027, to: 2020 } },
      { ...d, optional: [{ dimension: "displacement", range: { min: 1, max: 2 }, values: [1] }] },
      { ...d, capabilities: ["calculateHealth"] },
    ]) {
      expect(evaluateComputationalFamilies({
        ...value, definitionSet: { version: "invalid", definitions: [invalid] },
      }).status).toBe("INVALID");
    }
  });

  it("does not activate drafts/retired definitions or invent a default registry", () => {
    expect(evaluateComputationalFamilies({
      ...input(), definitionSet: { version: "empty", definitions: [] },
    })).toMatchObject({ status: "UNKNOWN", reasonCodes: expect.arrayContaining(["NO_ACTIVE_DEFINITIONS"]) });
    for (const status of ["DRAFT", "RETIRED"]) {
      expect(evaluateComputationalFamilies({
        ...input(), definitionSet: { version: "inactive", definitions: [{ ...definition(), status }] },
      }).status).toBe("UNKNOWN");
    }
  });

  it("treats optional absence as optional but does not ignore an evidenced mismatch", () => {
    expect(evaluateComputationalFamilies(input()).status).toBe("FULL");
    expect(evaluateComputationalFamilies({
      ...input(), claims: [...input().claims, claim("coolingSystem", "AIR")],
    }).status).toBe("UNKNOWN");
  });

  it.each([null, [], {}, { ...input(), asOfDate: undefined }])("rejects malformed top-level input %#", (value) => {
    expect(evaluateComputationalFamilies(value).status).toBe("INVALID");
  });

  it.each([NaN, Infinity, -1, 0, "350cc"])("rejects malformed displacement %s", (value) => {
    expect(evaluateComputationalFamilies({
      ...input(), claims: [{ ...claim("displacement", 350), value }],
    }).status).toBe("INVALID");
  });

  it("rejects overflow, fractional counts, missing provenance and unknown units on unitless dimensions", () => {
    for (const invalid of [
      { ...claim("displacement", Number.MAX_VALUE), unit: "L" },
      claim("cylinderCount", 1.5),
      { ...claim("modelYear", 2024), unit: "year" },
      { ...claim("fuelSystem", "FUEL_INJECTION"), provenance: null },
      { ...claim("fuelSystem", "FUEL_INJECTION"), provenance: { ...claim("fuelSystem", "FUEL_INJECTION").provenance, applicableYears: { from: 2027, to: 2020 } } },
    ]) expect(evaluateComputationalFamilies({ ...input(), claims: [invalid] }).status).toBe("INVALID");
  });

  it("rejects coercible units, statuses and provenance rather than invoking conversions", () => {
    const coercible = { toString() { throw new Error("must not coerce"); } };
    for (const invalid of [
      { ...claim("displacement", 350), unit: ["cc"] },
      { ...claim("displacement", 350), unit: coercible },
      { ...claim("displacement", 350), provenance: { ...claim("displacement", 350).provenance, evidenceType: coercible } },
      { ...claim("displacement", 350), provenance: { ...claim("displacement", 350).provenance, verificationStatus: coercible } },
    ]) expect(evaluateComputationalFamilies({ ...input(), claims: [invalid] }).status).toBe("INVALID");
    expect(evaluateComputationalFamilies({
      ...input(), definitionSet: { version: "bad-status", definitions: [{ ...definition(), status: coercible }] },
    }).status).toBe("INVALID");
  });

  it("returns a parseable, order-stable content receipt and caller-owned immutability limitation", () => {
    const value = input();
    const result = evaluateComputationalFamilies(value);
    expect(result.asOfDate).toBe(value.asOfDate);
    expect(JSON.parse(result.definitionSetCanonical!)).toHaveProperty("version", "fixture-set-1");
    expect(result.limitations).toContain("DEFINITION_VERSION_IMMUTABILITY_REQUIRES_CALLER");
    const d = definition();
    expect(evaluateComputationalFamilies({
      ...value, definitionSet: { version: "fixture-set-1", definitions: [{
        ...d, required: [...d.required].reverse(), optional: [...d.optional].reverse(),
      }] },
    })).toEqual(result);
  });

  it("does not grant a FULL assignment from displacement alone or promote UNKNOWN placeholders", () => {
    const result = evaluateComputationalFamilies({ ...input(), claims: [claim("displacement", 350)] });
    expect(result.status).toBe("PARTIAL");
    expect(result.assignment).toBeNull();
    expect(result.capabilities).toEqual([]);
    expect(evaluateComputationalFamilies({
      ...input(), claims: input().claims.map((c) => c.dimension === "cylinderArrangement" ? { ...c, value: "UNKNOWN" } : c),
    }).status).toBe("PARTIAL");
  });

  it("rejects sparse rule values and retains electric/combustion contradictions", () => {
    const d = definition();
    expect(evaluateComputationalFamilies({
      ...input(), definitionSet: { version: "sparse", definitions: [{
        ...d, required: [{ dimension: "displacement", values: new Array(1) }, d.required[1]],
      }] },
    }).status).toBe("INVALID");
    expect(evaluateComputationalFamilies({
      ...input(), claims: input().claims.map((c) => c.dimension === "powertrain" ? { ...c, value: "ELECTRIC" } : c),
    })).toMatchObject({ status: "CONFLICTING", reasonCodes: ["POWERTRAIN_EVIDENCE_CONFLICT"] });
  });
});

describe("2.0.0 consistency and diagnostic boundaries", () => {
  const electricDefinition = (): ComputationalFamilyDefinition => ({
    familyId: "synthetic-electric-neutral", version: "fixture-electric-1", status: "ACTIVE",
    years: { from: 2020, to: 2027 }, powertrain: "ELECTRIC",
    required: [
      { dimension: "motorcycleCategory", values: ["STANDARD"] },
      { dimension: "coolingSystem", values: ["AIR"] },
    ], optional: [],
  });
  const electricInput = (): FamilyEvaluationInput => ({
    ...input(), definitionSet: { version: "synthetic-hardening-1", definitions: [electricDefinition()] },
    claims: [
      claim("powertrain", "ELECTRIC"), claim("modelYear", 2024),
      claim("motorcycleCategory", "STANDARD"), claim("coolingSystem", "AIR"),
    ],
  });
  const combustionFacets = () => [
    claim("engineArchitecture", "PISTON"), claim("strokeCycle", "FOUR_STROKE"),
  ];
  const hybridInput = (): FamilyEvaluationInput => ({
    ...input(), definitionSet: { version: "synthetic-hybrid-1", definitions: [{
      ...definition(), familyId: "synthetic-hybrid", powertrain: "HYBRID",
    }] },
    claims: [...input().claims.filter((c) => c.dimension !== "powertrain"),
      claim("powertrain", "HYBRID"), ...combustionFacets()],
  });

  it.each(["omitted", "optional", "required"] as const)(
    "detects the electric/piston/four-stroke contradiction with facets %s by the definition", (placement) => {
      const value = electricInput(), d = electricDefinition();
      const constraints = [
        { dimension: "engineArchitecture" as const, values: ["PISTON"] },
        { dimension: "strokeCycle" as const, values: ["FOUR_STROKE"] },
      ];
      const result = evaluateComputationalFamilies({
        ...value, claims: [...value.claims, ...combustionFacets()],
        definitionSet: { ...value.definitionSet, definitions: [{
          ...d, required: placement === "required" ? [...d.required, ...constraints] : d.required,
          optional: placement === "optional" ? constraints : [],
        }] },
      });
      expect(result).toMatchObject({
        evaluatorVersion: "2.0.0", status: "CONFLICTING", assignment: null,
        reasonCodes: ["POWERTRAIN_EVIDENCE_CONFLICT"],
        conflictingDimensions: ["engineArchitecture", "powertrain", "strokeCycle"],
        candidates: [], capabilities: [],
      });
      expect(result.supportedFacets.some((f) => f.dimension === "displacement" || f.dimension === "cylinderCount")).toBe(false);
    },
  );

  it.each([
    ["engineArchitecture", "PISTON"], ["strokeCycle", "FOUR_STROKE"],
  ] as const)("withholds FULL, not an invented contradiction, for electric plus %s alone", (dimension, value) => {
    const v = electricInput();
    const result = evaluateComputationalFamilies({ ...v, claims: [...v.claims, claim(dimension, value)] });
    expect(result).toMatchObject({
      status: "PARTIAL", assignment: null, conflictingDimensions: [],
      reasonCodes: ["CONSISTENCY_UNASSESSED", "PARTIAL_MATCH"],
    });
    expect(result.candidates[0]).toMatchObject({
      reasonCodes: ["CONSISTENCY_UNASSESSED"], missingRequiredDimensions: [],
      unassessedDimensions: [dimension],
    });
  });

  it("does not let an optional rule certify the incomplete explicit electric combination", () => {
    const v = electricInput(), d = electricDefinition();
    expect(evaluateComputationalFamilies({
      ...v, claims: [...v.claims, claim("engineArchitecture", "PISTON")],
      definitionSet: { ...v.definitionSet, definitions: [{
        ...d, optional: [{ dimension: "engineArchitecture", values: ["PISTON"] }],
      }] },
    })).toMatchObject({ status: "PARTIAL", reasonCodes: ["CONSISTENCY_UNASSESSED", "PARTIAL_MATCH"] });
  });

  it("matches consistent electric and combustion candidates without making every physical facet required", () => {
    expect(evaluateComputationalFamilies(electricInput())).toMatchObject({
      evaluatorVersion: "2.0.0", status: "FULL", reasonCodes: ["FULL_MATCH"],
      evidenceReasonCodes: [], candidates: [{
        familyId: "synthetic-electric-neutral", definitionVersion: "fixture-electric-1",
        reasonCodes: ["FAMILY_REQUIREMENTS_SATISFIED"],
        missingRequiredDimensions: [], unassessedDimensions: [],
      }],
    });
    expect(evaluateComputationalFamilies(input()).status).toBe("FULL");
    const v = electricInput();
    expect(evaluateComputationalFamilies({
      ...v, claims: [...v.claims, claim("engineArchitecture", "ELECTRIC_MOTOR")],
    }).status).toBe("FULL");
  });

  it.each([["displacement", 350], ["cylinderCount", 2]] as const)(
    "retains the existing electric plus positive %s contradiction independently", (dimension, value) => {
      const v = electricInput();
      expect(evaluateComputationalFamilies({ ...v, claims: [...v.claims, claim(dimension, value)] })).toMatchObject({
        status: "CONFLICTING", assignment: null, reasonCodes: ["POWERTRAIN_EVIDENCE_CONFLICT"],
        conflictingDimensions: [dimension, "powertrain"], capabilities: [],
      });
    },
  );

  it("accepts hybrid combustion evidence without requiring or inventing motor specifications", () => {
    const result = evaluateComputationalFamilies(hybridInput());
    expect(result.status).toBe("FULL");
    expect(result.supportedFacets.find((f) => f.dimension === "displacement")?.value).toBe(350);
    expect(result.supportedFacets.find((f) => f.dimension === "cylinderCount")?.value).toBe(2);
    expect(result.assignment?.familyId).toBe("synthetic-hybrid");
  });

  it.each([
    ["engineArchitecture", "ELECTRIC_MOTOR"], ["displacement", 360], ["cylinderCount", 3],
  ] as const)("preserves unresolved hybrid component scope for %s without choosing or summing", (dimension, value) => {
    const v = frozen(hybridInput()), before = JSON.stringify(v);
    const result = evaluateComputationalFamilies({ ...v, claims: [...v.claims, claim(dimension, value)] });
    expect(result).toMatchObject({
      status: "PARTIAL", assignment: null, reasonCodes: ["CONSISTENCY_UNASSESSED", "PARTIAL_MATCH"],
      conflictingDimensions: [], capabilities: [],
    });
    expect(result.candidates[0].unassessedDimensions).toContain(dimension);
    expect(result.candidates[0].missingRequiredDimensions).not.toContain(dimension);
    expect(result.supportedFacets.some((f) => f.dimension === dimension)).toBe(false);
    expect(JSON.stringify(v)).toBe(before);
  });

  it.each([["modelYear", 2025], ["powertrain", "COMBUSTION"], ["motorcycleCategory", "TOURING"]] as const)(
    "preserves genuine whole-motorcycle same-scope contradictions in hybrid %s", (dimension, value) => {
      const v = hybridInput();
      const claims = dimension === "motorcycleCategory"
        ? [...v.claims, claim(dimension, "STANDARD"), claim(dimension, value)]
        : [...v.claims, claim(dimension, value)];
      expect(evaluateComputationalFamilies({ ...v, claims })).toMatchObject({
        status: "CONFLICTING", reasonCodes: ["CONTRADICTORY_CLAIMS"], conflictingDimensions: [dimension],
      });
    },
  );

  it.each(["future", "outside-year"] as const)("filters %s facets before testing the explicit contradiction", (scope) => {
    const v = electricInput();
    const scoped = combustionFacets().map((c) => ({ ...c, provenance: {
      ...c.provenance, ...(scope === "future" ? { effectiveDate: "2026-11-01" }
        : { applicableYears: { from: 2025, to: 2027 } }),
    } }));
    const result = evaluateComputationalFamilies({ ...v, claims: [...v.claims, ...scoped] });
    expect(result).toMatchObject({
      status: "FULL", reasonCodes: ["FULL_MATCH"], conflictingDimensions: [],
      evidenceReasonCodes: [scope === "future" ? "CLAIM_NOT_EFFECTIVE" : "CLAIM_OUTSIDE_YEAR_RANGE"],
    });
    if (scope === "future") expect(evaluateComputationalFamilies({
      ...v, asOfDate: "2026-11-01", claims: [...v.claims, ...scoped],
    }).status).toBe("CONFLICTING");
  });

  it("does not use an excluded counterpart to turn a lone current facet into a contradiction", () => {
    const v = electricInput();
    expect(evaluateComputationalFamilies({
      ...v, claims: [...v.claims, claim("engineArchitecture", "PISTON"),
        { ...claim("strokeCycle", "FOUR_STROKE"), provenance: {
          ...claim("strokeCycle", "FOUR_STROKE").provenance, effectiveDate: "2026-11-01",
        } }],
    })).toMatchObject({
      status: "PARTIAL", reasonCodes: ["CONSISTENCY_UNASSESSED", "PARTIAL_MATCH"],
      evidenceReasonCodes: ["CLAIM_NOT_EFFECTIVE"], conflictingDimensions: [],
    });
  });

  it("keeps unknown applicability distinct from absent facts and does not invent a current conflict", () => {
    const v = electricInput();
    const result = evaluateComputationalFamilies({
      ...v, claims: [...v.claims.filter((c) => c.dimension !== "modelYear"),
        ...combustionFacets().map((c) => ({ ...c, provenance: {
          ...c.provenance, applicableYears: { from: 2020, to: 2027 },
        } }))],
    });
    expect(result).toMatchObject({
      status: "PARTIAL", assignment: null, conflictingDimensions: [],
      evidenceReasonCodes: ["CLAIM_APPLICABILITY_UNKNOWN"],
    });
    expect(result.candidates[0].missingRequiredDimensions).toEqual(["modelYear"]);
    expect(result.candidates[0].unassessedDimensions).toEqual(["engineArchitecture", "strokeCycle"]);
  });

  it("does not rank weaker cross-dimension contradictions away or promote their support", () => {
    const v = electricInput();
    const result = evaluateComputationalFamilies({
      ...v, claims: [...v.claims, ...combustionFacets().map((c) => ({
        ...c, provenance: { ...c.provenance, evidenceType: "OWNER_REPORTED", verificationStatus: "UNVERIFIED" },
      }))],
    });
    expect(result).toMatchObject({
      status: "CONFLICTING", reasonCodes: ["POWERTRAIN_EVIDENCE_CONFLICT"],
      evidenceReasonCodes: ["INSUFFICIENT_SUPPORT"],
    });
    expect(result.supportedFacets.some((f) => f.dimension === "engineArchitecture" || f.dimension === "strokeCycle")).toBe(false);
  });

  it("does not invent mechanical meaning for unassessed physical tokens or infer powertrain from them", () => {
    const v = electricInput();
    const claims = [...v.claims, claim("fuelSystem", "SYNTHETIC_UNMAPPED")];
    const result = evaluateComputationalFamilies({ ...v, claims });
    expect(result).toMatchObject({
      status: "PARTIAL", conflictingDimensions: [],
      reasonCodes: ["CONSISTENCY_UNASSESSED", "PARTIAL_MATCH"],
    });
    expect(result.candidates[0].missingRequiredDimensions).toEqual([]);
    expect(result.candidates[0].unassessedDimensions).toEqual(["fuelSystem"]);
    expect(evaluateComputationalFamilies({
      ...v, claims: claims.filter((c) => c.dimension !== "powertrain"),
    }).assignment).toBeNull();
  });

  it("does not mistake a supplied unknown required value for an absent dimension", () => {
    const v = input();
    const result = evaluateComputationalFamilies({
      ...v, claims: v.claims.map((c) => c.dimension === "cylinderArrangement" ? { ...c, value: "UNKNOWN" } : c),
    });
    expect(result.candidates[0]).toMatchObject({
      missingRequiredDimensions: [], unassessedDimensions: ["cylinderArrangement"],
      reasonCodes: ["CONSISTENCY_UNASSESSED"],
    });
  });

  it.each(["incomplete", "rejected"] as const)("does not leak a %s alternative's reasons into FULL", (kind) => {
    const d = definition();
    const alternative: ComputationalFamilyDefinition = kind === "incomplete" ? {
      ...d, familyId: "synthetic-incomplete", required: [...d.required, d.optional[0]], optional: d.optional.slice(1),
    } : {
      ...d, familyId: "synthetic-rejected", required: d.required.map((r) => r.dimension === "displacement"
        ? { dimension: "displacement", range: { min: 500, max: 600 } } : r),
    };
    const result = evaluateComputationalFamilies({
      ...input(), definitionSet: { version: "synthetic-alternatives", definitions: [alternative, d] },
    });
    expect(result).toMatchObject({
      status: "FULL", reasonCodes: ["FULL_MATCH"], evidenceReasonCodes: [],
      candidates: [{ familyId: d.familyId, reasonCodes: ["FAMILY_REQUIREMENTS_SATISFIED"],
        missingRequiredDimensions: [], unassessedDimensions: [] }],
    });
    expect(result.candidates).toHaveLength(1);
  });

  it("returns all complete competing versions without selecting an assignment or leaking partial diagnostics", () => {
    const d = definition();
    const result = evaluateComputationalFamilies({
      ...input(), definitionSet: { version: "synthetic-ambiguous", definitions: [d, { ...d, version: "fixture-2" }] },
    });
    expect(result).toMatchObject({ status: "AMBIGUOUS", assignment: null, reasonCodes: ["MULTIPLE_FULL_MATCHES"] });
    expect(result.candidates.map((c) => c.definitionVersion)).toEqual(["fixture-1", "fixture-2"]);
    expect(result.candidates.every((c) => c.reasonCodes.join() === "FAMILY_REQUIREMENTS_SATISFIED")).toBe(true);
  });

  it("keeps multiple PARTIAL candidates' missing and unassessed diagnostics separate", () => {
    const a: ComputationalFamilyDefinition = {
      ...definition(), familyId: "synthetic-a", required: [
        { dimension: "displacement", range: { min: 300, max: 400 } },
        { dimension: "cylinderCount", values: [2] },
      ], optional: [],
    };
    const b: ComputationalFamilyDefinition = {
      ...a, familyId: "synthetic-b", required: [a.required[0], { dimension: "coolingSystem", values: ["LIQUID"] }],
    };
    const result = evaluateComputationalFamilies({
      ...input(), claims: [claim("modelYear", 2024), claim("powertrain", "COMBUSTION"),
        claim("displacement", 350), claim("coolingSystem", "UNKNOWN")],
      definitionSet: { version: "synthetic-partials", definitions: [b, a] },
    });
    expect(result).toMatchObject({ status: "PARTIAL", assignment: null, reasonCodes: ["CONSISTENCY_UNASSESSED", "PARTIAL_MATCH"] });
    expect(result.candidates).toMatchObject([
      { familyId: "synthetic-a", reasonCodes: ["MISSING_REQUIRED_DIMENSION"],
        missingRequiredDimensions: ["cylinderCount"], unassessedDimensions: [] },
      { familyId: "synthetic-b", reasonCodes: ["CONSISTENCY_UNASSESSED"],
        missingRequiredDimensions: [], unassessedDimensions: ["coolingSystem"] },
    ]);
    expect(result.reasonCodes).not.toContain("FULL_MATCH");
    expect(result.reasonCodes).not.toContain("MISSING_REQUIRED_DIMENSION");
  });

  it("produces identical, sorted and deduplicated diagnostics across permutations", () => {
    const v = hybridInput(), d = v.definitionSet.definitions[0];
    const value = { ...v, claims: [...v.claims, claim("engineArchitecture", "ELECTRIC_MOTOR"),
      claim("engineArchitecture", "ELECTRIC_MOTOR")],
      definitionSet: { version: "synthetic-permutations", definitions: [d, { ...d, familyId: "synthetic-second" }] },
    };
    const expected = evaluateComputationalFamilies(value);
    expect(expected.status).toBe("PARTIAL");
    for (const reverseClaims of [false, true]) for (const reverseDefinitions of [false, true]) {
      const actual = evaluateComputationalFamilies({
        ...value, claims: reverseClaims ? [...value.claims].reverse() : value.claims,
        definitionSet: { ...value.definitionSet,
          definitions: reverseDefinitions ? [...value.definitionSet.definitions].reverse() : value.definitionSet.definitions },
      });
      expect(actual).toEqual(expected);
      for (const list of [actual.reasonCodes, actual.evidenceReasonCodes, actual.conflictingDimensions,
        ...actual.candidates.flatMap((c) => [c.reasonCodes, c.matchedDimensions, c.missingRequiredDimensions, c.unassessedDimensions])]) {
        expect(list).toEqual([...new Set(list)].sort());
      }
    }
  });

  it("retains empty capabilities and no OEM, mechanical, Health or BHI outputs in every outcome", () => {
    const v = electricInput(), d = electricDefinition();
    const outcomes = [
      evaluateComputationalFamilies(v),
      evaluateComputationalFamilies({ ...v, claims: [...v.claims, claim("engineArchitecture", "PISTON")] }),
      evaluateComputationalFamilies({ ...v, claims: [] }),
      evaluateComputationalFamilies({ ...v, definitionSet: { version: "overlap", definitions: [d, { ...d, familyId: "second" }] } }),
      evaluateComputationalFamilies({ ...v, claims: [...v.claims, ...combustionFacets()] }),
      evaluateComputationalFamilies(null),
    ];
    expect(outcomes.map((r) => r.status)).toEqual(["FULL", "PARTIAL", "UNKNOWN", "AMBIGUOUS", "CONFLICTING", "INVALID"]);
    for (const result of outcomes) {
      expect(result.evaluatorVersion).toBe("2.0.0");
      expect(result.capabilities).toEqual([]);
      if (result.status !== "FULL") expect(result.assignment).toBeNull();
      for (const field of ["oilCapacity", "oilType", "tirePressure", "torque", "serviceInterval",
        "fitment", "brakeWear", "remainingLife", "mechanicalCondition", "healthScore", "bhiScore", "overallScore"]) {
        expect(result).not.toHaveProperty(field);
      }
    }
  });
});
