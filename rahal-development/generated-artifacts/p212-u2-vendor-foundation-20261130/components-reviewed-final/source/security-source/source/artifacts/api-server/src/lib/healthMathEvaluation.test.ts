import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { generateMathFixtures, type MathFixture } from "../test/healthMathFixtures";
import { expectedMathOutput, handComputedOracle } from "../test/healthMathOracle";
import { mathDefinitions, mathParameters, mathTarget } from "./healthMathDefinitions";
import { calculateMetadataFunctional, evaluateMath, type MathInput, type MathOutput } from "./healthMathEvaluation";
import { parseRational, rational } from "./healthMathRational";
import { canonicalizeHealthInputs, valueCell, type ManifestInput } from "./canonicalHealthInputManifest";
import { serializeResearch } from "./candidateModelFramework";
import { freezeResearch } from "./candidateSemanticModels";

const fixtures = generateMathFixtures(20260719);
function run(experiment = fixtures[0].experiment, model = 0): MathOutput {
  const output = evaluateMath(experiment, mathDefinitions[model]);
  expect(output.status).toBe("research_only");
  if (output.status !== "research_only") throw new Error("EXPECTED_RESEARCH_OUTPUT");
  return output;
}
function active(fixture: MathFixture, model = 0) {
  return run(fixture.experiment, model).domains.find((d) => d.domain === fixture.domain)!;
}
/** Normalize upstream; then pin the new identity for every declaration. A
 * changed manifest is a separate comparison, never a same-input substitution. */
function transform(experiment: MathInput, edit: (raw: ManifestInput) => void) {
  const copy = structuredClone(experiment);
  const { manifestVersion, normalization, replay, ...raw } = copy.input.manifest;
  edit(raw);
  copy.input = canonicalizeHealthInputs(raw);
  copy.request.contributions = copy.request.contributions.map((d) => {
    const row = copy.input.manifest.components.find((r) => r.id === d.source.recordId);
    return { ...d, manifestIdentity: { hash: copy.input.hash, manifestVersion },
      context: { motorcycleId: copy.input.manifest.motorcycle.id, configuration: copy.input.manifest.configuration,
        scope: copy.input.manifest.scope, effectiveAt: copy.input.manifest.effectiveAt },
      eligibilityDecision: row?.eligibility ?? d.eligibilityDecision,
      evidenceMeasurementState: { ...d.evidenceMeasurementState, measurement: row?.measurement ?? "not_available" } };
  });
  return copy;
}

describe("mathematics brief checks 1–7 and 11–13", () => {
  it("1 hand-computed unequal exact rational cases distinguish four mathematical families", () => {
    const cases = [
      [rational(1n, 2n), rational(3n, 4n), handComputedOracle.asymmetric],
      [rational(2n, 3n), rational(6n, 7n), handComputedOracle.larger_intervals],
      [rational(0n), rational(4n, 5n), handComputedOracle.supported_zero],
      [rational(3n, 4n), rational(7n, 8n), handComputedOracle.changed_contributor],
    ] as const;
    for (const [a, b, expected] of cases) mathDefinitions.forEach((d, index) =>
      expect(calculateMetadataFunctional(d.modelFamily, a, b)).toEqual(expected[index]));
    expect(new Set(handComputedOracle.asymmetric.map(serializeResearch)).size).toBe(4);
    for (const index of [0, 10, 20, 90]) mathDefinitions.forEach((d) =>
      expect(evaluateMath(fixtures[index].experiment, d)).toEqual(expectedMathOutput(fixtures[index], d.modelFamily)));
  });
  it("2 parameter/version contracts are frozen, explicit and reject altered defaults or definitions", () => {
    expect(Object.isFrozen(mathParameters.entries[0])).toBe(true);
    expect(mathParameters.entries.every((p) => p.status.join("/") === "TEST_ONLY/NOT_CALIBRATED/NOT_PRODUCTION")).toBe(true);
    expect(mathTarget.targetId).not.toMatch(/^review_target:/);
    for (const edit of [
      (d: any) => { d.parameterVersion = "unknown"; },
      (d: any) => { d.parameters.entries[0].default = "1"; },
      (d: any) => { d.mathematicalDefinition.equation = "changed"; },
      (d: any) => { d.target.meaning = "physical"; },
      (d: any) => { d.candidateVersion = "2.0.0"; },
    ]) {
      const d = structuredClone(mathDefinitions[0]); edit(d);
      expect(evaluateMath(fixtures[0].experiment, d).status).toBe("research_error");
    }
  });
  it("3 formula determinism, frozen isolated inputs and no mutation", () => {
    const input = freezeResearch(structuredClone(fixtures[0].experiment));
    const before = JSON.stringify(input);
    for (const d of mathDefinitions) expect(serializeResearch(evaluateMath(input, d))).toBe(serializeResearch(evaluateMath(input, d)));
    expect(JSON.stringify(input)).toBe(before);
    expect(Object.isFrozen(run(input).domains[0].coordinates)).toBe(true);
  });
  it("4 missing and unknown are not zero; partial enclosure is not a point estimate", () => {
    for (const index of [30, 40]) mathDefinitions.forEach((_, model) => {
      const output = active(fixtures[index], model);
      expect(output.value).toBeNull(); expect(output.abstained).toBe(true);
      expect(output.coordinates[1].value).toBeNull();
      expect(output.enclosure).toEqual(model === 2 ? { lower: rational(1n, 4n), upper: rational(3n, 4n) } : null);
    });
    expect(active(fixtures[20]).value).toEqual(rational(0n));
    expect(active(fixtures[40]).reasons).toContain("INTERVAL_UNKNOWN");
    expect(active(fixtures[50]).reasons).toContain("INTERVAL_UNSUPPORTED");
    expect(active(fixtures[50], 2).enclosure).toBeNull();
  });
  it("5 unresolved conflict has no hidden winner, even when one coordinate is valid", () => {
    mathDefinitions.forEach((_, model) => {
      const d = active(fixtures[60], model);
      expect(d.value).toBeNull(); expect(d.enclosure).toBeNull();
      expect(d.reasons).toContain("UNRESOLVED_CONFLICT");
    });
  });
  it("6 dependency/derived/duplicate conservation consumes existing graph, never an independence bonus", () => {
    const base = fixtures[0].experiment;
    for (const [role, classification] of [
      ["supporting", "dependent"], ["derived_nonprimary", "derived"], ["duplicate", "duplicate"],
    ] as const) {
      const changed = structuredClone(base);
      const d = changed.request.contributions[0];
      const copy = { ...structuredClone(d), contributionId: `${d.contributionId}:secondary`, role };
      changed.request.contributions = [...changed.request.contributions, copy];
      changed.request.dependencies = [...changed.request.dependencies,
        { contributionId: copy.contributionId, classification, dependsOn: [d.contributionId] }];
      mathDefinitions.forEach((_, model) => {
        // Explanation refs may renumber; value and missingness cannot improve.
        expect(run(changed, model).domains.map((d) => d.value)).toEqual(run(base, model).domains.map((d) => d.value));
        expect(run(changed, model).contributionSummary.every((c) => !c.independenceBenefit)).toBe(true);
      });
    }
    expect(active(fixtures[70]).value).toBeNull();
    expect(active(fixtures[70]).reasons).toContain("UNKNOWN_DEPENDENCE");
  });
  it("7 metamorphic ordering normalized upstream and exact duplicate/irrelevant input invariance", () => {
    const base = fixtures[0].experiment;
    const reordered = transform(base, (raw) => raw.components.reverse());
    const duplicate = transform(base, (raw) => raw.components.push(structuredClone(raw.components[0])));
    const irrelevant = transform(base, (raw) => raw.evidence.push({
      id: "SEMANTIC_TEST_ONLY:irrelevant", kind: "document", provenance: valueCell("OWNER_REPORTED"),
      createdAt: valueCell("2024-01-01T00:00:00Z"), availability: "authorized_row_only",
      authority: "not_established", contents: { state: "unavailable", reason: "privacy_excluded" },
    }));
    const duplicateEvidence = transform(irrelevant, (raw) => raw.evidence.push(structuredClone(raw.evidence[0])));
    expect(reordered.input.hash).toBe(base.input.hash);
    expect(duplicate.input.hash).toBe(base.input.hash);
    expect(irrelevant.input.hash).not.toBe(base.input.hash);
    mathDefinitions.forEach((_, model) => {
      expect(run(reordered, model)).toEqual(run(base, model));
      expect(run(duplicate, model)).toEqual(run(base, model));
      expect(run(irrelevant, model)).toEqual(run(base, model));
      expect(run(duplicateEvidence, model)).toEqual(run(irrelevant, model));
    });
  });
  it("11 root-cause regression: supported zero denominator special case, exact microseconds, future dates abstain", () => {
    const same = transform(fixtures[0].experiment, (raw) => {
      raw.components.forEach((c) => { c.installedAt = raw.effectiveAt; });
    });
    mathDefinitions.forEach((_, model) => expect(run(same, model).domains[0].value).toEqual(rational(0n)));
    const micro = transform(fixtures[0].experiment, (raw) => {
      raw.components[0].installedAt = valueCell("2023-12-31T23:59:59.999999Z");
    });
    expect(run(micro).domains[0].coordinates[0].value).toEqual(rational(1n, 86400000001n));
    const future = transform(fixtures[0].experiment, (raw) => {
      raw.components[0].installedAt = valueCell("2024-01-02T00:00:00Z");
    });
    mathDefinitions.forEach((_, model) => {
      expect(run(future, model).domains[0].value).toBeNull();
      expect(run(future, model).domains[0].reasons).toContain("NEGATIVE_RECORDED_INTERVAL");
    });
  });
  it("12 candidate comparison regression: actual contributor changes affect every formula nonvacuously", () => {
    const changed = transform(fixtures[0].experiment, (raw) => {
      raw.components[0].installedAt = valueCell("2023-12-29T00:00:00Z");
      raw.components[1].installedAt = valueCell("2023-12-25T00:00:00Z");
    });
    mathDefinitions.forEach((_, model) => {
      expect(run(changed, model).domains[0].value).toEqual(handComputedOracle.changed_contributor[model]);
      expect(run(changed, model).domains[0].value).not.toEqual(run(fixtures[0].experiment, model).domains[0].value);
    });
  });
  it("13 all five V9 files match portable pre-existing SHA-256 constants, with no /tmp dependency", () => {
    const hashes = {
      "artifacts/api-server/src/lib/healthEngine.ts": "38f65673e54cd06d4bcb0fe8b2d5211910a5bb59bcb2e35b5a45015dd029524b",
      "artifacts/api-server/src/lib/healthEngine.test.ts": "ca5aad70582caed842ec89c0fd514c792de65ac68253d4d65e25b7b82bfc78a2",
      "artifacts/api-server/src/routes/healthIntelligence.ts": "d9d8f2f9b78e904310dd256ffa3cb01ed82aeb92ff6799111363ea317595b026",
      "artifacts/rahal/context/HealthContext.tsx": "0d3c932d0ed64d247317ce5bffa291a68367f1919db754fbdf5b8a94c1d446ab",
      "artifacts/rahal/lib/healthPhase9.ts": "1234e5730b4e48103e607d5057df61bf229d70a1884f4d166c8da60c490530b1",
    };
    for (const [file, hash] of Object.entries(hashes))
      expect(createHash("sha256").update(readFileSync(resolve("../..", file))).digest("hex")).toBe(hash);
  });
});

describe("fail-closed mathematical boundary adversaries", () => {
  it("rejects executable, cyclic, hidden, non-JSON and extra private input without invoking accessors", () => {
    let accessed = false;
    const accessor = structuredClone(fixtures[0].experiment);
    Object.defineProperty(accessor, "actor", { enumerable: true, get() { accessed = true; return "PRIVATE"; } });
    const cyclic: any = structuredClone(fixtures[0].experiment); cyclic.self = cyclic;
    const hidden = structuredClone(fixtures[0].experiment);
    Object.defineProperty(hidden, "private", { value: "PRIVATE" });
    for (const bad of [accessor, cyclic, hidden, { ...fixtures[0].experiment, callback: () => 1 },
      { ...fixtures[0].experiment, actorId: "PRIVATE" }, { ...fixtures[0].experiment, omitted: undefined }]) {
      const result = evaluateMath(bad as MathInput, mathDefinitions[0]);
      expect(result.status).toBe("research_error"); expect(JSON.stringify(result)).not.toContain("PRIVATE");
    }
    expect(accessed).toBe(false);
  });
  it("rejects generation mismatch and unsupported normalization without repairing identity", () => {
    const generation = structuredClone(fixtures[0].experiment); generation.generation.version = "different";
    const normalization = structuredClone(fixtures[0].experiment); normalization.input.manifest.normalization.version = 2;
    for (const value of [generation, normalization]) expect(evaluateMath(value, mathDefinitions[0]).status).toBe("research_error");
  });
  it("rejects reused bindings, unknown domains, absent references and competing source primaries", () => {
    const base = fixtures[0].experiment;
    const duplicate = structuredClone(base); duplicate.bindings[1].contributionId = duplicate.bindings[0].contributionId;
    const absent = structuredClone(base); absent.bindings[1].contributionId = "absent";
    const domain = structuredClone(base); (domain.bindings[0] as any).domain = "unknown";
    for (const input of [duplicate, absent, domain]) expect(evaluateMath(input, mathDefinitions[0]).status).toBe("research_error");
    const shared = structuredClone(base);
    (shared.request.contributions[1].lineage).sourceIdentity = shared.request.contributions[0].lineage.sourceIdentity;
    expect(run(shared).domains[0].value).toBeNull();
    expect(run(shared).domains[0].reasons).toContain("PRIMARY_ATTRIBUTION_INVALID");
  });
  it("all global/row eligibility blockers, required context, domain and source mismatches prevent points", () => {
    const variations = [
      transform(fixtures[0].experiment, (r) => { r.configuration.support = valueCell("unsupported"); }),
      transform(fixtures[0].experiment, (r) => { r.components[0].eligibility.states.stale_input = true; }),
      transform(fixtures[0].experiment, (r) => { r.eligibility.requirementPolicy.authority = "not_established"; }),
      transform(fixtures[0].experiment, (r) => { r.components[0].profileId = { state: "missing" }; }),
      transform(fixtures[0].experiment, (r) => { r.components[0].configurationId = valueCell("SEMANTIC_TEST_ONLY:wrong"); }),
    ];
    for (const input of variations) mathDefinitions.forEach((_, model) => {
      expect(run(input, model).domains[0].value).toBeNull();
      expect(run(input, model).domains[0].enclosure).toBeNull();
    });
  });
  it("exact rational parser rejects unbounded, unreduced, negative, zero denominator and lossy representations", () => {
    for (const [numerator, denominator] of [["1", "0"], ["-1", "1"], ["01", "1"], ["1.0", "1"], ["2", "4"],
      ["1".repeat(257), "1"], ["NaN", "1"], ["1e2", "1"]])
      expect(() => parseRational({ numerator, denominator })).toThrow();
    expect(parseRational({ numerator: "9007199254740993", denominator: "9007199254740994" }))
      .toEqual({ numerator: "9007199254740993", denominator: "9007199254740994" });
    expect(() => calculateMetadataFunctional(mathDefinitions[0].modelFamily, rational(2n), rational(1n))).toThrow();
    expect(() => calculateMetadataFunctional("plugin" as any, rational(1n), rational(1n))).toThrow();
  });
  it("unknown dependencies, cycles and missing ancestors cannot yield independent support", () => {
    for (const mode of ["missing", "cycle", "unknown"] as const) {
      const input = structuredClone(fixtures[0].experiment);
      input.request.dependencies = input.request.dependencies.map((d, index) => ({
        ...d, classification: mode === "unknown" ? "unknown" : "dependent",
        dependsOn: mode === "unknown" ? [] : [mode === "missing" ? "SEMANTIC_TEST_ONLY:absent"
          : input.request.contributions[1 - index].contributionId],
      }));
      mathDefinitions.forEach((_, model) => {
        const output = run(input, model);
        expect(output.domains[0].value).toBeNull();
        expect(output.domains[0].enclosure).toBeNull();
        expect(output.contributionSummary.every((c) => !c.independenceBenefit)).toBe(true);
      });
    }
  });
  it("every eligibility state and requirement policy participates; favorable variants cannot hide adverse ones", () => {
    const base = fixtures[0].experiment;
    for (const key of Object.keys(base.input.manifest.eligibility.states) as (keyof typeof base.input.manifest.eligibility.states)[]) {
      const changed = transform(base, (raw) => { raw.eligibility.states[key] = key !== "eligible"; });
      expect(run(changed).domains[0].value).toBeNull();
      const unknown = transform(base, (raw) => { raw.components[0].eligibility.states[key] = null; });
      expect(run(unknown).domains[0].value).toBeNull();
    }
    for (const key of Object.keys(base.input.manifest.eligibility.requirementPolicy) as (keyof typeof base.input.manifest.eligibility.requirementPolicy)[]) {
      const changed = transform(base, (raw) => { raw.eligibility.requirementPolicy[key] = "not_established"; });
      expect(run(changed).domains[0].value).toBeNull();
    }
    const variant = transform(base, (raw) => raw.components.push({
      ...structuredClone(raw.components[0]), installedAt: { state: "unknown" },
    }));
    expect(run(variant).domains[0].value).toBeNull();
    expect(run(variant).domains[0].reasons).toContain("SOURCE_VARIANTS_UNRESOLVED");
  });
  it("physical targets, maintenance, quality, coverage and safety stay distinct and nonnumeric", () => {
    for (const fixture of fixtures) mathDefinitions.forEach((_, model) => {
      const result = run(fixture.experiment, model);
      expect(result.physicalTargets.every((t) => t.value === null && t.state === "abstained")).toBe(true);
      expect(result.physicalCondition).toBe("NOT_ESTABLISHED");
      expect(JSON.stringify(result)).not.toMatch(/sha256:|SEMANTIC_TEST_ONLY:|TEST_REFERENCE_ONLY:|actorId|location/);
    });
  });
});