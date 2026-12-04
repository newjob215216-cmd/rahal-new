/**
 * Frozen independently hand-computed specification; never imports/executes
 * a candidate, arithmetic helper, parameter default or candidate output.
 * These are algorithm expectations, NOT reference/1 physical values.
 */
import { freezeResearch, physicalDomains } from "../lib/candidateSemanticModels";
import { targetFamilies } from "../lib/healthTargetDefinitions";
import type { MathFamily } from "../lib/healthMathDefinitions";
import type { MathFixture, MathScenario } from "./healthMathFixtures";

const q = (numerator: string, denominator = "1") => ({ numerator, denominator });
// Columns: minimum, harmonic, arithmetic, product. No computed snapshots.
export const handComputedOracle = freezeResearch({
  asymmetric: [q("1", "2"), q("3", "5"), q("5", "8"), q("3", "8")],
  larger_intervals: [q("2", "3"), q("3", "4"), q("16", "21"), q("4", "7")],
  supported_zero: [q("0"), q("0"), q("2", "5"), q("0")],
  exact_duplicate: [q("1", "2"), q("3", "5"), q("5", "8"), q("3", "8")],
  changed_contributor: [q("3", "4"), q("21", "26"), q("13", "16"), q("21", "32")],
});
const columns: Record<MathFamily, number> = {
  conservative_evidence_aggregate: 0, domain_conditional_aggregate: 1,
  bounded_partial_aggregate: 2, abstention_first_aggregate: 3,
};
const inputFractions: Record<MathScenario, readonly [ReturnType<typeof q>, ReturnType<typeof q> | null]> = {
  asymmetric: [q("1", "2"), q("3", "4")], larger_intervals: [q("2", "3"), q("6", "7")],
  supported_zero: [q("0"), q("4", "5")], missing: [q("1", "2"), null],
  unknown: [q("1", "2"), null], unsupported: [q("1", "2"), null],
  conflict: [q("1", "2"), null], unknown_dependence: [q("1", "2"), null],
  exact_duplicate: [q("1", "2"), q("3", "4")], changed_contributor: [q("3", "4"), q("7", "8")],
};
const absenceReasons: Partial<Record<MathScenario, string[]>> = {
  missing: ["INTERVAL_MISSING"], unknown: ["INTERVAL_UNKNOWN"], unsupported: ["INTERVAL_UNSUPPORTED"],
  conflict: ["UNRESOLVED_CONFLICT"], unknown_dependence: ["NONINDEPENDENT_PRIMARY", "UNKNOWN_DEPENDENCE"],
};
export function expectedMathOutput(fixture: Pick<MathFixture, "scenario" | "domain">, family: MathFamily) {
  const kind = fixture.scenario;
  const numbers = kind in handComputedOracle ? handComputedOracle[kind as keyof typeof handComputedOracle] : null;
  const value = numbers ? numbers[columns[family]] : null;
  const partial = family === "bounded_partial_aggregate" && (kind === "missing" || kind === "unknown");
  const admittedReasons = (index: number) => index === 1 && ["conflict", "unknown_dependence"].includes(kind)
    ? absenceReasons[kind]! : ["METADATA_ADMITTED_NOT_CONDITION"];
  const contributionSummary = [0, 1].map((index) => ({
    explanationRef: `contribution:${index}`, target: "evidence_quality", domain: fixture.domain,
    targetVersion: "target/1", domainVersion: "domain/1", primaryAttributionRef: `contribution:${index}`,
    disposition: admittedReasons(index).includes("METADATA_ADMITTED_NOT_CONDITION") ? "primary_metadata" : "excluded",
    dependency: kind === "unknown_dependence" && index === 1 ? "unknown" : "independent",
    reasons: admittedReasons(index), physicalContribution: false, independenceBenefit: false,
  }));
  return {
    status: "research_only", candidateId: `research_math:${family}`, candidateVersion: "1.0.0",
    modelFamily: family, parameterVersion: "metadata-math-parameters/1",
    targetId: "synthetic_metadata:recorded_interval_functional", targetVersion: "metadata-functional/1",
    domains: physicalDomains.map((domain) => {
      const inScope = domain === fixture.domain;
      const point = inScope ? value : null;
      const coordinates = (["left", "right"] as const).map((name, index) => ({
        name, value: inScope ? inputFractions[kind][index] : null,
        reasons: !inScope ? ["MISSING_DECLARED_COORDINATE"] : index === 1 ? absenceReasons[kind] ?? [] : [],
        explanationRefs: inScope ? [`contribution:${index}`] : [],
        boundedAbsence: inScope && index === 1 && (kind === "missing" || kind === "unknown"),
      }));
      return {
        domain, domainVersion: "domain/1", semanticState: point ? "defined" : "abstained", abstained: !point,
        value: point, enclosure: point ? { lower: point, upper: point }
          : inScope && partial ? { lower: q("1", "4"), upper: q("3", "4") } : null,
        coordinates, reasons: [...new Set(["NOT_PHYSICAL_CONDITION", ...coordinates.flatMap((c) => c.reasons),
          ...(inScope && partial ? ["ALGEBRAIC_ENCLOSURE_NOT_ESTIMATE"] : [])])].sort(),
        uncertainty: "UNKNOWN_PHYSICAL_UNCERTAINTY", explanationRef: `metadata:${domain}`,
      };
    }),
    physicalTargets: targetFamilies.map((family) => ({
      targetId: `review_target:${family}`, targetVersion: "target/1", targetFamily: family, state: "abstained", value: null,
      reasons: [...new Set(["TARGET_NOT_VALIDATED", ...(family === "evidence_quality" ? contributionSummary.flatMap((c) => c.reasons) : [])])].sort(),
    })),
    physicalDomains: physicalDomains.map((domain) => ({ domain, domainVersion: "domain/1",
      value: null, state: "abstained", reason: "DOMAIN_MAPPING_AND_CONDITION_MODEL_NOT_ESTABLISHED" })),
    contributionSummary, physicalCondition: "NOT_ESTABLISHED",
    maintenanceCompliance: "SEPARATE_UNESTABLISHED_TARGET", evidenceQuality: "METADATA_ADMISSION_NOT_RATING",
    evidenceCoverage: "NO_APPROVED_PREREQUISITE_METRIC", independenceBenefit: false, selection: "NO_RANKING_OR_WINNER",
  };
}

/** Existing reference contract expected semantic assessment, specified separately
 * from candidate execution and independent of assessReference implementation. */
export function expectedReferenceCode(state: string) {
  switch (state) {
    case "adjudicated": return "SYNTHETIC_ADJUDICATION_NOT_AUTHORITY";
    case "conflicting": case "unresolved": return "UNRESOLVED_CONFLICT";
    case "rejected": return "REFERENCE_REJECTED";
    case "unavailable": return "REFERENCE_UNAVAILABLE";
    default: return "REFERENCE_AUTHORITY_NOT_ESTABLISHED";
  }
}