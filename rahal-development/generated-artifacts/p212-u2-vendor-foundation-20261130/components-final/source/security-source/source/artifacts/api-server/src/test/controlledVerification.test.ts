import { describe, expect, it } from "vitest";
import { performance } from "node:perf_hooks";
import { createHash } from "node:crypto";
import { canonicalizeHealthInputs, decimal, instant, unavailable, valueCell } from "../lib/canonicalHealthInputManifest";
import { serializeResearch, verifyCandidateInput } from "../lib/candidateModelFramework";
import { mathDefinitions } from "../lib/healthMathDefinitions";
import { calculateMetadataFunctional, evaluateMath } from "../lib/healthMathEvaluation";
import { rational } from "../lib/healthMathRational";
import { targetDefinitions, domainDefinitions } from "../lib/healthTargetDefinitions";
import { evaluateTargetContributions } from "../lib/healthTargetContributions";
import type { ContributionDeclaration } from "../lib/healthTargetContributions";
import { generateMathFixtures } from "./healthMathFixtures";
import { runMathAssignments } from "../lib/healthMathGate";
import { referenceDataOnly } from "../lib/healthReferenceContract";
import {
  catalogSnapshot, catalogContentHash, controlledProtocol, controlledRawCase, controlledScenarios,
  generateControlledCases, generateControlledAssignments, runControlledAssignments, runControlledCohort, checkControlledCaptures,
} from "./controlledVerificationCohort";
import { controlledBatches, controlledGeneratedCases, verificationRegistry } from "./controlledVerificationRegistry";

describe("controlled catalog and physical-target boundary foundation", () => {
  it("pins authentic public catalog capture with unavailable generation/profile facts, not live private inputs", () => {
    expect(catalogSnapshot.payload.availability).toEqual({ configurations: 383, supported: 383, distinct_keys: 383,
      component_assignments: 0, knowledge_profiles: 0, empty_unavailable_specs: 383 });
    expect(catalogSnapshot.capture.queries).toBe(6);
    expect(createHash("sha256").update(JSON.stringify(catalogSnapshot.payload)).digest("hex")).toBe(catalogContentHash);
    expect(new Set(catalogSnapshot.payload.records.map((r) => r.id)).size).toBe(100);
    expect(catalogSnapshot.payload.sources.every((s) => s.status === "IMPORTED" && s.provider === "RAHAL")).toBe(true);
    const cases = generateControlledCases();
    expect(new Set(cases.map((c) => c.scenario))).toEqual(new Set(controlledScenarios));
    for (const fixture of cases) {
      expect(fixture.experiment.input.manifest.configuration.revision).toEqual({ state: "unavailable", reason: "not_recorded" });
      expect(fixture.experiment.input.manifest.components[0].fitment).toEqual({ state: "present", value: "UNCONFIRMED" });
      expect(fixture.physicalScenario.states).toHaveLength(70);
      expect(new Set(fixture.physicalScenario.states.map((s) => s.targetId))).toEqual(new Set(targetDefinitions.map((t) => t.targetId)));
      expect(new Set(fixture.physicalScenario.states.map((s) => s.domainId))).toEqual(new Set(domainDefinitions.map((d) => d.domainId)));
      expect(fixture.physicalScenario.markers).toEqual(["TEST_REFERENCE_ONLY", "NOT_REAL_WORLD_GROUND_TRUTH", "NOT_PRODUCTION_CALIBRATION"]);
      expect(verifyCandidateInput(fixture.experiment.input, fixture.experiment.generation)).toBeNull();
    }
  });

  it("executes two complete 100 × four captures, compares independent boundary expectations and exact repeat bytes", () => {
    const start = performance.now(); const cpu = process.cpuUsage(); const memoryBefore = process.memoryUsage();
    const first = runControlledCohort(); const second = runControlledCohort();
    expect(first.status).toBe("research_only"); expect(second.status).toBe("research_only");
    if (first.status !== "research_only" || second.status !== "research_only") throw new Error("COHORT_FAILED");
    expect(first.comparison).toMatchObject({ status: "PASS", firstDivergence: null, failures: [] });
    expect(second.comparison).toEqual(first.comparison);
    expect(serializeResearch(first.captures)).toBe(serializeResearch(second.captures));
    expect(first.candidateExecutions + second.candidateExecutions).toBe(800);
    expect(first.distinctConfigurations).toBe(100); expect(first.repeatedConfigurations).toBe(0);
    const corrupted = structuredClone(first.captures);
    // This checks diagnostics, not mutation-testing effectiveness.
    (corrupted[73].models[2].physicalTargets[0] as { value: unknown }).value = "UNAUTHORIZED";
    const failure = checkControlledCaptures(corrupted);
    expect(failure.status).toBe("FAIL");
    expect(failure.firstDivergence).toMatchObject({ ordinal: 73, candidate: mathDefinitions[2].candidateId,
      manifestHash: first.captures[73].manifestHash, field: "physicalTargets", category: "implementation" });
    expect(JSON.stringify(failure)).not.toContain("UNAUTHORIZED");
    const elapsedMs = performance.now() - start; const used = process.cpuUsage(cpu); const memoryAfter = process.memoryUsage();
    console.info("CONTROLLED_COHORT_OBSERVATION", JSON.stringify({ completeRuns: 2, cases: 100, candidateExecutions: 800,
      elapsedMs, executionsPerSecond: 800000 / elapsedMs, cpuUserMs: used.user / 1000, cpuSystemMs: used.system / 1000,
      memoryBefore, memoryAfter, maxRssKiB: process.resourceUsage().maxRSS, replayDatabaseQueries: 0,
      note: "MACHINE_OBSERVATION_NOT_DETERMINISTIC_OUTPUT; includes oracle/serialization/preflight and diagnostic regression" }));
  });

  it("preflights the whole set before execution; hash, generation, normalization, bytes, catalog and hidden input skew reject", () => {
    const original = generateControlledAssignments();
    const variations: ((a: typeof original) => void)[] = [
      (a) => { a[99].assignments[3].experiment.input.hash = "forged"; },
      (a) => { a[99].assignments[3].experiment.generation.version = "2"; },
      (a) => { a[99].assignments[3].experiment.input.manifest.normalization.version = 2; },
      (a) => { a[99].assignments[3].experiment.input.serialization += " "; },
      (a) => { a[99].fixture.catalogId = "invented"; },
      (a) => { a[99].assignments[3].definition = { ...a[99].assignments[3].definition, candidateVersion: "2" }; },
      (a) => { (a[99].assignments[3].experiment as any).aiExplanation = "private"; },
      (a) => { (a[99].fixture.physicalScenario.states[0] as any).expectedPhysicalValue = 100; },
    ];
    for (const edit of variations) {
      // JSON transport breaks aliases exactly as independent candidate assignments would.
      const changed = JSON.parse(JSON.stringify(original)); edit(changed);
      const result = runControlledAssignments(changed);
      expect(result).toMatchObject({ status: "research_error", candidateExecutions: 0,
        firstDivergence: { ordinal: 99, manifestHash: original[99].fixture.experiment.input.hash,
          category: "serialization", responsibleLayer: "controlled_preflight" } });
      expect(JSON.stringify(result)).not.toContain("private");
    }
    expect(runMathAssignments(original)).toMatchObject({ status: "research_error", candidateEvaluations: 0 });
    let accessed = false; const accessor: unknown[] = [];
    Object.defineProperty(accessor, "0", { enumerable: true, get() { accessed = true; return "private"; } });
    accessor.length = 100;
    expect(runControlledAssignments(accessor)).toMatchObject({ status: "research_error", candidateExecutions: 0 });
    expect(accessed).toBe(false);
  });

  it("maintains all 50 named verification levels and a bounded streaming scale interface without claiming future stress", () => {
    expect(verificationRegistry.map((r) => r[0])).toEqual(Array.from({ length: 50 }, (_, i) => i + 1));
    expect(verificationRegistry.every((r) => r[3] && r[4])).toBe(true);
    expect(verificationRegistry.find((r) => r[0] === 26)?.[2]).toBe("prepared");
    expect([...controlledGeneratedCases(19, 12)]).toEqual([...controlledGeneratedCases(19, 12)]);
    expect([...controlledBatches(19, 205)].map((b) => b.length)).toEqual([100, 100, 5]);
    expect(() => [...controlledBatches(19, 10, 0)]).toThrow();
    expect(() => [...controlledGeneratedCases(-1, 10)]).toThrow();
  });

  it("runs 1,000 deterministic property/fuzz/boundary cases in batches; validates real canonical/math entry points", () => {
    const start = performance.now(); let seen = 0; let malformedRejected = 0; let exactExecutions = 0;
    const absence = ["missing", "unknown", "null", "unsupported"] as const;
    for (const batch of controlledBatches(controlledProtocol.seed, 1000)) {
      for (const generated of batch) {
        const raw = controlledRawCase(generated.ordinal % 100);
        raw.motorcycle.id = `SEMANTIC_TEST_ONLY:generated:${generated.token}`;
        raw.components[0].installedAt = { state: absence[generated.boundary % absence.length] };
        const canonical = canonicalizeHealthInputs(raw);
        const { manifestVersion, normalization, replay, ...again } = JSON.parse(canonical.serialization);
        expect(canonicalizeHealthInputs(again)).toEqual(canonical);
        raw.components.push(structuredClone(raw.components[0])); raw.components.reverse();
        expect(canonicalizeHealthInputs(raw).hash).toBe(canonical.hash);
        const invalid = { ...raw, [(["ownerNarrative", "community", "gpsLocation", "aiExplanation"] as const)[generated.boundary % 4]]: "excluded" };
        expect(() => canonicalizeHealthInputs(invalid)).toThrow(); malformedRejected++;
        const a = rational(BigInt(generated.token % 997), 997n);
        const b = rational(BigInt((generated.token >>> 8) % 991), 991n);
        for (const definition of mathDefinitions) {
          const result = calculateMetadataFunctional(definition.modelFamily, a, b);
          expect(result).toEqual(calculateMetadataFunctional(definition.modelFamily, b, a));
          expect(BigInt(result.numerator) <= BigInt(result.denominator)).toBe(true);
          expect(calculateMetadataFunctional(definition.modelFamily, a, b)).toEqual(result);
          exactExecutions += 3;
        }
        seen++;
      }
    }
    expect(seen).toBe(1000); expect(malformedRejected).toBe(1000);
    expect(instant("2024-01-01T01:00:00+01:00")).toBe(instant("2024-01-01T00:00:00Z"));
    expect(instant("2023-12-31T23:59:59.999999Z")).toContain(".999999Z");
    expect(() => instant("2023-02-29T00:00:00Z")).toThrow();
    expect(() => instant("2024-01-01T00:00:00")).toThrow();
    expect(() => decimal("1e129")).toThrow();
    console.info("CONTROLLED_PROPERTY_OBSERVATION", JSON.stringify({ seed: controlledProtocol.seed, cases: seen,
      malformedRejected, exactFunctionalCalls: exactExecutions, batchSize: 100, elapsedMs: performance.now() - start }));
  });

  it("uses current contribution architecture for invoice/OCR/owner/event representations, transitive support and roles", () => {
    const fixture = generateMathFixtures(20260719)[0]; const base = fixture.experiment;
    const original = evaluateTargetContributions(base.input, base.request, base.generation);
    expect(original.contributions.filter((c) => c.disposition === "primary_metadata")).toHaveLength(2);
    for (const [role, classification] of [
      ["supporting", "corroborating"], ["supporting", "dependent"], ["derived_nonprimary", "derived"], ["duplicate", "duplicate"],
    ] as const) {
      const input = structuredClone(base);
      const primary = input.request.contributions[0];
      const representations = ["invoice", "ocr", "owner_report", "normalized_event"].map((label, i) => ({
        ...structuredClone(primary), contributionId: `${primary.contributionId}:${label}`, role,
        // Two different source labels linked by the same claim cannot become
        // separate physical observations. Source class remains truthfully component metadata.
        lineage: { sourceIdentity: i < 2 ? primary.lineage.sourceIdentity : `SEMANTIC_TEST_ONLY:derived:${i}`,
          claimIdentity: primary.lineage.claimIdentity },
      }));
      input.request.contributions = [...input.request.contributions, ...representations];
      input.request.dependencies = [...input.request.dependencies, ...representations.map((c) => ({
        contributionId: c.contributionId, classification, dependsOn: [primary.contributionId],
      }))];
      const result = evaluateTargetContributions(input.input, input.request, input.generation);
      expect(result.contributions.filter((c) => c.disposition === "primary_metadata")).toHaveLength(2);
      expect(result.contributions.every((c) => !c.physicalContribution && !c.independenceBenefit)).toBe(true);
      for (const definition of mathDefinitions) {
        const before = evaluateMath(base, definition); const after = evaluateMath(input, definition);
        if (before.status !== "research_only" || after.status !== "research_only") throw new Error("UNEXPECTED_RESEARCH_ERROR");
        expect(after.domains.map((d) => d.value)).toEqual(before.domains.map((d) => d.value));
      }
      const conflict = structuredClone(input);
      conflict.request.contributions = conflict.request.contributions.map((c, i) => i === 2 ? { ...c, assertion: "unknown" } : c);
      expect(evaluateTargetContributions(conflict.input, conflict.request, conflict.generation).contributions[0].disposition).toBe("excluded");
    }
    // OCR-derived semantic source cannot be substituted for a bound component.
    const forged = structuredClone(base);
    (forged.request.contributions[0].source as any).sourceClass = "ai_ocr_extraction";
    expect(evaluateTargetContributions(forged.input, forged.request, forged.generation).contributions
      .some((c) => c.disposition === "primary_metadata" && c.explanationRef === "contribution:0")).toBe(false);
    const shared = structuredClone(base);
    shared.request.contributions[1].lineage.sourceIdentity = shared.request.contributions[0].lineage.sourceIdentity;
    expect(evaluateTargetContributions(shared.input, shared.request, shared.generation).contributions.every((c) =>
      c.disposition === "excluded" && c.reasons.includes("PRIMARY_ATTRIBUTION_INVALID"))).toBe(true);
  });

  it("measures fixture, manifest, serialization and candidate costs separately outside pure deterministic captures", () => {
    const observe = <T>(work: () => T) => { const start = performance.now(); const result = work(); return { result, ms: performance.now() - start }; };
    const fixture = observe(() => Array.from({ length: 100 }, (_, i) => controlledRawCase(i)));
    const manifest = observe(() => fixture.result.map(canonicalizeHealthInputs));
    const serialization = observe(() => manifest.result.map((m) => serializeResearch(m)));
    const cases = generateControlledCases();
    const candidates = observe(() => cases.flatMap((c) => mathDefinitions.map((d) => evaluateMath(c.experiment, d))));
    expect(candidates.result.every((c) => c.status === "research_only")).toBe(true);
    expect(serialization.result).toHaveLength(100); expect(referenceDataOnly(cases)).toBe(true);
    console.info("CONTROLLED_COST_OBSERVATION", JSON.stringify({ fixtureGenerationMs: fixture.ms,
      manifestGenerationMs: manifest.ms, serializationMs: serialization.ms, candidateExecutionMs: candidates.ms,
      candidateExecutions: 400, replayDatabaseQueries: 0, catalogCaptureQueries: catalogSnapshot.capture.queries,
      serializedBytes: serialization.result.reduce((n, s) => n + Buffer.byteLength(s), 0) }));
  });

  it("binds an invoice, owner history and normalized maintenance event to actual manifest collections; OCR is not authority", () => {
    const base = generateMathFixtures(20260719)[0].experiment;
    const { manifestVersion, normalization, replay, ...raw } = structuredClone(base.input.manifest);
    const prefix = "SEMANTIC_TEST_ONLY:invoice-chain";
    raw.evidence = [{
      id: `${prefix}:invoice`, kind: "document", provenance: valueCell("DOCUMENT_PROVIDED"),
      createdAt: raw.effectiveAt, availability: "authorized_row_only", authority: "not_established", contents: unavailable("privacy_excluded"),
    }];
    raw.history = [{
      id: `${prefix}:owner-report`, eventType: valueCell("MAINTENANCE"), effectiveAt: raw.effectiveAt,
      mileage: valueCell("100"), provenance: valueCell("OWNER_REPORTED"), revision: valueCell("1"),
      details: unavailable("privacy_excluded"),
    }];
    raw.maintenance = [{
      id: `${prefix}:normalized-event`, ruleId: valueCell(`${prefix}:rule`), scheduleId: valueCell(`${prefix}:schedule`),
      completedMileage: valueCell("100"), completedAt: raw.effectiveAt, provenance: valueCell("OWNER_REPORTED"),
      evidenceTier: valueCell("SELF_REPORTED"), verification: valueCell("owner_recorded"),
      ownershipEpoch: raw.scope.epoch, sourceVersion: valueCell(`${prefix}:version`),
      privateWork: unavailable("privacy_excluded"), measurement: raw.components[0].measurement, eligibility: raw.eligibility,
    }];
    const input = canonicalizeHealthInputs(raw); const m = input.manifest;
    const sources = [
      { collection: "evidence", recordId: m.evidence[0].id, sourceClass: "document_metadata" },
      { collection: "history", recordId: m.history[0].id, sourceClass: "history_report" },
      { collection: "maintenance", recordId: m.maintenance[0].id, sourceClass: "maintenance_record" },
    ] as const;
    const declarations: ContributionDeclaration[] = sources.map((source, index) => ({
      ...structuredClone(base.request.contributions[0]), contributionId: `${prefix}:${index}`,
      manifestIdentity: { hash: input.hash, manifestVersion }, source,
      context: { motorcycleId: m.motorcycle.id, configuration: m.configuration, scope: m.scope, effectiveAt: m.effectiveAt },
      evidenceMeasurementState: { evidenceAuthority: "not_established",
        measurement: index === 2 ? m.maintenance[0].measurement : "not_available" },
      eligibilityDecision: m.eligibility, role: index === 0 ? "primary" : index === 1 ? "supporting" : "derived_nonprimary",
      primaryAttribution: `${prefix}:0`,
      // Transitive A(source1,claim1)-B(source1,claim2)-C(source2,claim2).
      lineage: { sourceIdentity: `${prefix}:source:${index === 2 ? 2 : 1}`, claimIdentity: `${prefix}:claim:${index === 0 ? 1 : 2}` },
    }));
    const request = { ...base.request, contributions: declarations, dependencies: declarations.map((c, index) => ({
      contributionId: c.contributionId, classification: (["independent", "dependent", "derived"] as const)[index],
      dependsOn: index === 0 ? [] : [`${prefix}:${index - 1}`],
    })) };
    const baseline = evaluateTargetContributions(input, request, m.generation);
    expect(baseline.status).toBe("research_only");
    expect(baseline.contributions.map((c) => c.disposition)).toEqual(["primary_metadata", "supporting", "derived_nonprimary"]);
    expect(baseline.targets.every((t) => t.value === null)).toBe(true);
    const ocr: ContributionDeclaration = {
      ...structuredClone(declarations[0]), contributionId: `${prefix}:3`, role: "derived_nonprimary",
      source: { ...sources[0], sourceClass: "ai_ocr_extraction" },
    };
    const withOcr = { ...request, contributions: [...declarations, ocr], dependencies: [
      ...request.dependencies, { contributionId: ocr.contributionId, classification: "derived" as const, dependsOn: [`${prefix}:0`] },
    ] };
    const excluded = evaluateTargetContributions(input, withOcr, m.generation);
    expect(excluded.contributions.every((c) => c.disposition === "excluded")).toBe(true);
    expect(excluded.contributions.flatMap((c) => c.reasons)).toContain("SOURCE_CLASS_MISMATCH");
    const crossTarget = structuredClone(request);
    crossTarget.contributions[2].targetId = "review_target:maintenance_compliance";
    expect(evaluateTargetContributions(input, crossTarget, m.generation).contributions.every((c) => c.disposition === "excluded")).toBe(true);
    const competing = structuredClone(request);
    competing.contributions[2].role = "primary";
    competing.contributions[2].primaryAttribution = competing.contributions[2].contributionId;
    competing.dependencies[2] = { contributionId: competing.contributions[2].contributionId, classification: "independent", dependsOn: [] };
    expect(evaluateTargetContributions(input, competing, m.generation).contributions.every((c) =>
      c.disposition === "excluded" && c.reasons.includes("PRIMARY_ATTRIBUTION_INVALID"))).toBe(true);
  });
});