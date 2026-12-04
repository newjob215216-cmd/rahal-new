/**
 * Classification only. No registry, clock, IO, scoring or operation authority.
 * Dates are explicit ISO calendar dates, not inferred timestamps. Definition
 * versions are caller-owned immutable identifiers: canonical content is returned
 * so a caller can detect version reuse; a stateless evaluator cannot police it.
 * VERIFIED is supplied evidence metadata, never authentication by this module.
 */
export const FAMILY_EVALUATOR_VERSION = "2.0.0";
export const FAMILY_DIMENSIONS = [
  "displacement", "cylinderCount", "cylinderArrangement", "motorcycleCategory",
  "engineArchitecture", "coolingSystem", "fuelSystem", "strokeCycle",
  "powertrain", "modelYear",
] as const;
export type FamilyDimension = typeof FAMILY_DIMENSIONS[number];
export type FamilyFacet = Exclude<FamilyDimension, "powertrain" | "modelYear">;
export type Powertrain = "COMBUSTION" | "ELECTRIC" | "HYBRID";
export type FamilyStatus = "FULL" | "PARTIAL" | "UNKNOWN" | "AMBIGUOUS" | "CONFLICTING" | "INVALID";
export type ClaimProvenance = Readonly<{
  sourceId: string;
  evidenceType: "MANUFACTURER_DOCUMENT" | "TECHNICAL_DOCUMENT" | "WORKSHOP_OBSERVATION"
    | "OWNER_REPORTED" | "CATALOG_LABEL" | "UNKNOWN";
  verificationStatus: "VERIFIED" | "UNVERIFIED" | "UNKNOWN";
  effectiveDate?: string;
  applicableYears?: YearRange;
}>;
export type YearRange = Readonly<{ from: number; to: number }>;
/** Tokens are explicit, case-sensitive technical codes, not free-form labels.
 * UNKNOWN/OTHER do not establish a facet. Counts/years have no unit; displacement
 * requires cc, cm3 or L. Normalized displacement is cc, without fuzzy tolerance.
 */
export type TechnicalClaim = Readonly<{
  dimension: FamilyDimension; value: number | string; unit?: "cc" | "cm3" | "L";
  provenance: ClaimProvenance;
}>;
export type FamilyConstraint = Readonly<{
  dimension: FamilyFacet;
  values?: readonly (number | string)[];
  /** Inclusive bounds. Displacement definition bounds/values are canonical cc. */
  range?: Readonly<{ min: number; max: number }>;
}>;
export type ComputationalFamilyDefinition = Readonly<{
  familyId: string; version: string; status: "ACTIVE" | "DRAFT" | "RETIRED";
  years: YearRange; powertrain: Powertrain;
  /** At least two explicit required facets; displacement alone is insufficient. */
  required: readonly FamilyConstraint[];
  optional: readonly FamilyConstraint[];
}>;
export type FamilyEvaluationInput = Readonly<{
  asOfDate: string;
  identity?: Readonly<{ motorcycleId?: string; configurationId?: string }>;
  claims: readonly TechnicalClaim[];
  definitionSet: Readonly<{ version: string; definitions: readonly ComputationalFamilyDefinition[] }>;
}>;
export type FamilyReason =
  | "INVALID_INPUT" | "INVALID_DATE" | "INVALID_CLAIM" | "UNSUPPORTED_DIMENSION"
  | "INVALID_VALUE" | "INVALID_UNIT" | "INVALID_PROVENANCE" | "INVALID_DEFINITION"
  | "DUPLICATE_DEFINITION" | "CLAIM_NOT_EFFECTIVE" | "CLAIM_OUTSIDE_YEAR_RANGE"
  | "CLAIM_APPLICABILITY_UNKNOWN" | "INSUFFICIENT_SUPPORT" | "CONTRADICTORY_CLAIMS"
  | "NO_ACTIVE_DEFINITIONS" | "NO_MATCH" | "MISSING_REQUIRED_DIMENSION"
  | "FULL_MATCH" | "PARTIAL_MATCH" | "MULTIPLE_FULL_MATCHES" | "INSUFFICIENT_EVIDENCE"
  | "POWERTRAIN_EVIDENCE_CONFLICT" | "CONSISTENCY_UNASSESSED";
export type CandidateReason = "FAMILY_REQUIREMENTS_SATISFIED"
  | "MISSING_REQUIRED_DIMENSION" | "CONSISTENCY_UNASSESSED";
export type SupportedFacet = Readonly<{
  dimension: FamilyDimension; value: number | string; unit?: "cc";
  provenance: readonly ClaimProvenance[];
}>;
export type FamilyCandidate = Readonly<{
  familyId: string; definitionVersion: string;
  reasonCodes: readonly CandidateReason[];
  matchedDimensions: readonly FamilyDimension[];
  missingRequiredDimensions: readonly FamilyDimension[];
  unassessedDimensions: readonly FamilyDimension[];
}>;
export type FamilyEvaluation = Readonly<{
  evaluatorVersion: string; status: FamilyStatus; reasonCodes: readonly FamilyReason[];
  evidenceReasonCodes: readonly FamilyReason[];
  asOfDate: string | null;
  definitionSetVersion: string | null; definitionSetCanonical: string | null;
  assignment: Readonly<{ familyId: string; definitionVersion: string }> | null;
  candidates: readonly FamilyCandidate[]; supportedFacets: readonly SupportedFacet[];
  conflictingDimensions: readonly FamilyDimension[];
  /** Always empty. No operation-authorization input is accepted. */
  capabilities: readonly never[];
  limitations: readonly string[];
}>;

type Row = Record<string, unknown>;
const own = (value: unknown): value is Row =>
  value !== null && typeof value === "object" && !Array.isArray(value)
  && (Object.getPrototypeOf(value) === Object.prototype || Object.getPrototypeOf(value) === null);
const keys = (row: Row, allowed: readonly string[]) =>
  Object.keys(row).every((key) => allowed.includes(key));
const text = (value: unknown): value is string =>
  typeof value === "string" && value.length > 0 && value.length <= 200
  && value.trim() === value && !/[\u0000-\u001f\u007f]/.test(value);
const token = (value: unknown): value is string =>
  typeof value === "string" && /^[A-Z][A-Z0-9_]{0,63}$/.test(value);
const integer = (value: unknown): value is number =>
  typeof value === "number" && Number.isSafeInteger(value) && value > 0;
const year = (value: unknown): value is number => integer(value) && value <= 9999;
const years = (value: unknown): value is YearRange =>
  own(value) && keys(value, ["from", "to"]) && year(value.from) && year(value.to) && value.from <= value.to;
const powertrain = (value: unknown): value is Powertrain =>
  value === "COMBUSTION" || value === "ELECTRIC" || value === "HYBRID";
function date(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [y, m, d] = value.split("-").map(Number);
  const leap = y % 4 === 0 && (y % 100 !== 0 || y % 400 === 0);
  return year(y) && m >= 1 && m <= 12 && d >= 1
    && d <= [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m - 1];
}
function canonical(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonical).join(",")}]`;
  if (own(value)) return `{${Object.keys(value).filter((k) => value[k] !== undefined).sort().map((k) => `${JSON.stringify(k)}:${canonical(value[k])}`).join(",")}}`;
  return JSON.stringify(value) as string;
}
const ordered = <T extends string>(values: Iterable<T>): T[] => [...new Set(values)].sort();
// These are existing claim dimensions, not component identifiers or a taxonomy.
const componentDimensions: readonly FamilyDimension[] = [
  "displacement", "cylinderCount", "cylinderArrangement", "engineArchitecture",
  "coolingSystem", "fuelSystem", "strokeCycle",
];
const numeric = (dimension: FamilyDimension) =>
  dimension === "displacement" || dimension === "cylinderCount" || dimension === "modelYear";
function validValue(dimension: FamilyDimension, value: unknown): boolean {
  if (dimension === "powertrain") return powertrain(value);
  if (dimension === "modelYear") return year(value);
  if (dimension === "cylinderCount") return integer(value);
  if (dimension === "displacement") return typeof value === "number" && Number.isFinite(value) && value > 0;
  return token(value);
}
function validProvenance(value: unknown): value is ClaimProvenance {
  return own(value) && keys(value, ["sourceId", "evidenceType", "verificationStatus", "effectiveDate", "applicableYears"])
    && text(value.sourceId)
    && typeof value.evidenceType === "string"
    && ["MANUFACTURER_DOCUMENT", "TECHNICAL_DOCUMENT", "WORKSHOP_OBSERVATION", "OWNER_REPORTED", "CATALOG_LABEL", "UNKNOWN"].includes(value.evidenceType)
    && typeof value.verificationStatus === "string"
    && ["VERIFIED", "UNVERIFIED", "UNKNOWN"].includes(value.verificationStatus)
    && (value.effectiveDate === undefined || date(value.effectiveDate))
    && (value.applicableYears === undefined || years(value.applicableYears));
}
function sufficientlySupported(claim: TechnicalClaim): boolean {
  return claim.provenance.verificationStatus === "VERIFIED"
    && ["MANUFACTURER_DOCUMENT", "TECHNICAL_DOCUMENT", "WORKSHOP_OBSERVATION"].includes(claim.provenance.evidenceType)
    && claim.value !== "UNKNOWN" && claim.value !== "OTHER";
}
function normalized(claim: TechnicalClaim): number | string {
  if (claim.dimension !== "displacement" || claim.unit !== "L") return claim.value;
  // Decimal exponent shift avoids 0.3333 L becoming 333.29999999999995 cc.
  const [coefficient, exponent = "0"] = String(claim.value).split("e");
  return Number(`${coefficient}e${Number(exponent) + 3}`);
}
function validConstraint(value: unknown): value is FamilyConstraint {
  if (!own(value) || !keys(value, ["dimension", "values", "range"])) return false;
  if (!FAMILY_DIMENSIONS.includes(value.dimension as FamilyDimension)
    || value.dimension === "powertrain" || value.dimension === "modelYear") return false;
  const dimension = value.dimension as FamilyFacet;
  if ((value.values === undefined) === (value.range === undefined)) return false;
  if (value.values !== undefined) return Array.isArray(value.values) && value.values.length > 0
    && Array.from(value.values).every((v) => validValue(dimension, v) && v !== "UNKNOWN" && v !== "OTHER")
    && new Set(value.values).size === value.values.length;
  return numeric(dimension) && own(value.range) && keys(value.range, ["min", "max"])
    && validValue(dimension, value.range.min) && validValue(dimension, value.range.max)
    && (value.range.min as number) <= (value.range.max as number);
}
function validDefinition(value: unknown): value is ComputationalFamilyDefinition {
  if (!own(value) || !keys(value, ["familyId", "version", "status", "years", "powertrain", "required", "optional"])
    || !text(value.familyId) || !text(value.version) || !years(value.years) || !powertrain(value.powertrain)
    || typeof value.status !== "string" || !["ACTIVE", "DRAFT", "RETIRED"].includes(value.status)
    || !Array.isArray(value.required) || value.required.length < 2 || !Array.isArray(value.optional)
    || ![...value.required, ...value.optional].every(validConstraint)) return false;
  const constraints = [...value.required, ...value.optional] as FamilyConstraint[];
  return new Set(constraints.map((r) => r.dimension)).size === constraints.length;
}
function matches(rule: FamilyConstraint, value: number | string): boolean {
  return rule.values !== undefined ? rule.values.includes(value)
    : typeof value === "number" && value >= rule.range!.min && value <= rule.range!.max;
}

/**
 * All current, comparable contradictory claims block classification, including
 * lower-quality claims: no source ranking silently erases a disagreement.
 * Flat HYBRID claims cannot establish whether differing component facts refer
 * to the same component. Preserve that uncertainty without choosing or summing.
 * PARTIAL lists every still-possible candidate with a supported explicit facet;
 * date/powertrain metadata alone does not earn PARTIAL or select a family.
 */
export function evaluateComputationalFamilies(input: unknown): FamilyEvaluation {
  const reasons = new Set<FamilyReason>();
  const evidenceReasons = new Set<FamilyReason>();
  let setVersion: string | null = null, setCanonical: string | null = null;
  let asOfDate: string | null = null;
  const facets: SupportedFacet[] = [], conflicts: FamilyDimension[] = [];
  const result = (status: FamilyStatus, candidates: FamilyCandidate[] = []): FamilyEvaluation => ({
    evaluatorVersion: FAMILY_EVALUATOR_VERSION, status, reasonCodes: ordered(reasons),
    evidenceReasonCodes: ordered(evidenceReasons), asOfDate,
    definitionSetVersion: setVersion, definitionSetCanonical: setCanonical,
    assignment: status === "FULL" ? { familyId: candidates[0].familyId, definitionVersion: candidates[0].definitionVersion } : null,
    candidates, supportedFacets: facets, conflictingDimensions: ordered(conflicts), capabilities: [],
    limitations: ["CLASSIFICATION_ONLY", "SOURCE_AUTHORITY_NOT_AUTHENTICATED",
      "DEFINITION_VERSION_IMMUTABILITY_REQUIRES_CALLER", "NO_OPERATION_AUTHORIZATION"],
  });
  if (!own(input) || !keys(input, ["asOfDate", "identity", "claims", "definitionSet"])
    || !Array.isArray(input.claims) || !own(input.definitionSet)
    || !keys(input.definitionSet, ["version", "definitions"]) || !text(input.definitionSet.version)
    || !Array.isArray(input.definitionSet.definitions)
    || (input.identity !== undefined && (!own(input.identity)
      || !keys(input.identity, ["motorcycleId", "configurationId"])
      || Object.values(input.identity).some((v) => !text(v))))) {
    reasons.add("INVALID_INPUT"); return result("INVALID");
  }
  if (!date(input.asOfDate)) { reasons.add("INVALID_DATE"); return result("INVALID"); }
  asOfDate = input.asOfDate;
  const evaluationDate = input.asOfDate;
  for (const claim of input.claims) {
    if (!own(claim) || !keys(claim, ["dimension", "value", "unit", "provenance"])) reasons.add("INVALID_CLAIM");
    else if (!FAMILY_DIMENSIONS.includes(claim.dimension as FamilyDimension)) reasons.add("UNSUPPORTED_DIMENSION");
    else {
      const dimension = claim.dimension as FamilyDimension;
      if (!validValue(dimension, claim.value)) reasons.add("INVALID_VALUE");
      if (dimension === "displacement"
        ? typeof claim.unit !== "string" || !["cc", "cm3", "L"].includes(claim.unit)
        : claim.unit !== undefined) reasons.add("INVALID_UNIT");
      if (!validProvenance(claim.provenance)) reasons.add("INVALID_PROVENANCE");
      if (validValue(dimension, claim.value) && dimension === "displacement"
        && !validValue(dimension, normalized(claim as unknown as TechnicalClaim))) reasons.add("INVALID_VALUE");
    }
  }
  for (const definition of input.definitionSet.definitions) {
    if (!validDefinition(definition)) reasons.add("INVALID_DEFINITION");
  }
  if (reasons.size) return result("INVALID");
  const definitions = [...input.definitionSet.definitions] as ComputationalFamilyDefinition[];
  const ids = definitions.map((d) => canonical([d.familyId, d.version]));
  if (new Set(ids).size !== ids.length) { reasons.add("DUPLICATE_DEFINITION"); return result("INVALID"); }
  definitions.sort((a, b) => {
    const x = canonical([a.familyId, a.version]), y = canonical([b.familyId, b.version]);
    return x < y ? -1 : x > y ? 1 : 0;
  });
  setVersion = input.definitionSet.version;
  setCanonical = canonical({ version: setVersion, definitions: definitions.map((d) => ({
    ...d, required: [...d.required].sort((a, b) => a.dimension < b.dimension ? -1 : 1),
    optional: [...d.optional].sort((a, b) => a.dimension < b.dimension ? -1 : 1),
  })) });
  const claims = (input.claims as TechnicalClaim[]).filter((claim) => {
    if (claim.provenance.effectiveDate && claim.provenance.effectiveDate > evaluationDate) {
      evidenceReasons.add("CLAIM_NOT_EFFECTIVE"); return false;
    }
    return true;
  });
  const resolved = new Map<FamilyDimension, number | string>();
  const asserted = new Map<FamilyDimension, number | string>();
  const available = new Set<FamilyDimension>();
  const uncertain = new Set<FamilyDimension>();
  // Year determines applicability; powertrain determines whether flat component
  // assertions have comparable scope. Neither is inferred from a family.
  const dimensions: FamilyDimension[] = ["modelYear", "powertrain",
    ...FAMILY_DIMENSIONS.filter((d) => d !== "modelYear" && d !== "powertrain")];
  for (const dimension of dimensions) {
    const applicable = claims.filter((claim) => {
      if (claim.dimension !== dimension) return false;
      const range = claim.provenance.applicableYears;
      if (!range) return true;
      const targetYear = dimension === "modelYear" ? claim.value : resolved.get("modelYear");
      if (typeof targetYear !== "number") {
        evidenceReasons.add("CLAIM_APPLICABILITY_UNKNOWN");
        available.add(dimension); uncertain.add(dimension); return false;
      }
      if (targetYear < range.from || targetYear > range.to) {
        evidenceReasons.add("CLAIM_OUTSIDE_YEAR_RANGE"); return false;
      }
      return true;
    });
    if (applicable.length) available.add(dimension);
    const assertions = applicable.filter((c) => c.value !== "UNKNOWN" && c.value !== "OTHER");
    if (new Set(assertions.map((c) => normalized(c))).size > 1) {
      if (asserted.get("powertrain") === "HYBRID" && componentDimensions.includes(dimension)) {
        uncertain.add(dimension); continue;
      }
      conflicts.push(dimension); reasons.add("CONTRADICTORY_CLAIMS"); continue;
    }
    if (assertions.length) asserted.set(dimension, normalized(assertions[0]));
    const supported = applicable.filter(sufficientlySupported);
    if (applicable.length !== supported.length) evidenceReasons.add("INSUFFICIENT_SUPPORT");
    if (!supported.length) {
      if (assertions.length && componentDimensions.includes(dimension)) uncertain.add(dimension);
      continue;
    }
    const value = normalized(supported[0]);
    resolved.set(dimension, value);
    const provenance = [...new Map(supported.map((c) => [canonical(c.provenance), c.provenance])).entries()]
      .sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0)
      .map(([, p]) => ({
        sourceId: p.sourceId, evidenceType: p.evidenceType, verificationStatus: p.verificationStatus,
        ...(p.effectiveDate !== undefined ? { effectiveDate: p.effectiveDate } : {}),
        ...(p.applicableYears ? { applicableYears: { ...p.applicableYears } } : {}),
      }));
    facets.push({ dimension, value, ...(dimension === "displacement" ? { unit: "cc" as const } : {}), provenance });
  }
  if (conflicts.length) return result("CONFLICTING");
  // These are explicit incompatible assertions, not inferred engine defaults.
  // A pure-electric assertion cannot simultaneously describe positive combustion
  // displacement/cylinders; hybrid is a separate supplied powertrain.
  if (asserted.get("powertrain") === "ELECTRIC") {
    const incompatible: FamilyDimension[] = (["displacement", "cylinderCount"] as const).filter((d) => asserted.has(d));
    const piston = asserted.get("engineArchitecture") === "PISTON";
    const fourStroke = asserted.get("strokeCycle") === "FOUR_STROKE";
    if (piston && fourStroke) incompatible.push("engineArchitecture", "strokeCycle");
    if (incompatible.length) {
      conflicts.push(...ordered<FamilyDimension>(["powertrain", ...incompatible]));
      reasons.add("POWERTRAIN_EVIDENCE_CONFLICT");
      return result("CONFLICTING");
    }
    // Only the conjunction above is established as a contradiction. A lone
    // facet is not evidence of its missing counterpart or of compatibility.
    if (piston) uncertain.add("engineArchitecture");
    if (fourStroke) uncertain.add("strokeCycle");
  }
  const full: FamilyCandidate[] = [], partial: FamilyCandidate[] = [];
  const active = definitions.filter((d) => d.status === "ACTIVE");
  if (!active.length) { reasons.add("NO_ACTIVE_DEFINITIONS"); return result("UNKNOWN"); }
  for (const definition of active) {
    const y = resolved.get("modelYear"), p = resolved.get("powertrain");
    if (p !== undefined && p !== definition.powertrain
      || typeof y === "number" && (y < definition.years.from || y > definition.years.to)) continue;
    const required = definition.required, all = [...required, ...definition.optional];
    if (all.some((rule) => resolved.has(rule.dimension) && !matches(rule, resolved.get(rule.dimension)!))) continue;
    const matched = all.filter((r) => resolved.has(r.dimension)).map((r) => r.dimension);
    const needed: FamilyDimension[] = [...required.map((r) => r.dimension), "powertrain", "modelYear"];
    const missing = needed.filter((d) => !resolved.has(d) && !available.has(d));
    const unassessed = new Set<FamilyDimension>([
      ...needed.filter((d) => !resolved.has(d) && available.has(d)),
      ...[...uncertain].filter((d) => needed.includes(d) || componentDimensions.includes(d)),
    ]);
    // A definition may explicitly admit a physical value, but omission is not
    // permission to silently certify its compatibility. No extra absent facet
    // becomes required. The established electric-motor case remains admissible.
    for (const dimension of componentDimensions) {
      if (!resolved.has(dimension) || all.some((r) => r.dimension === dimension)) continue;
      if (p === "ELECTRIC" && dimension === "engineArchitecture"
        && resolved.get(dimension) === "ELECTRIC_MOTOR") continue;
      unassessed.add(dimension);
    }
    const candidateReasons: CandidateReason[] = [];
    if (missing.length) candidateReasons.push("MISSING_REQUIRED_DIMENSION");
    if (unassessed.size) candidateReasons.push("CONSISTENCY_UNASSESSED");
    if (!candidateReasons.length) candidateReasons.push("FAMILY_REQUIREMENTS_SATISFIED");
    const candidate = { familyId: definition.familyId, definitionVersion: definition.version,
      reasonCodes: ordered(candidateReasons), matchedDimensions: ordered(matched),
      missingRequiredDimensions: ordered(missing), unassessedDimensions: ordered(unassessed) };
    if (!missing.length && !unassessed.size) full.push(candidate);
    else if (matched.length) partial.push(candidate);
  }
  if (full.length > 1) { reasons.add("MULTIPLE_FULL_MATCHES"); return result("AMBIGUOUS", full); }
  if (full.length === 1) { reasons.add("FULL_MATCH"); return result("FULL", full); }
  if (partial.length) {
    reasons.add("PARTIAL_MATCH");
    if (partial.some((c) => c.unassessedDimensions.length)) reasons.add("CONSISTENCY_UNASSESSED");
    return result("PARTIAL", partial);
  }
  reasons.add(resolved.size ? "NO_MATCH" : "INSUFFICIENT_EVIDENCE");
  return result("UNKNOWN");
}
