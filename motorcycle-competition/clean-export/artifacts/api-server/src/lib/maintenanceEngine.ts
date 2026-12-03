export const MAINTENANCE_WARNING_THRESHOLDS = [500, 250, 125, 50] as const;
export const maintenanceActions = ["inspect", "check", "adjust", "clean", "lubricate", "replace", "tighten", "drain", "refill", "test"] as const;
const MAX_OCCURRENCE = 999999;

export type MaintenanceApplicability = {
  manufacturer: string; model: string; modelYear: number; engineSize: string;
  variant: string; market: string; language: string;
};
export type MaintenanceAction = typeof maintenanceActions[number];
export type MaintenanceRule = {
  schemaVersion: 1; kind: "maintenance_rule";
  ruleKey: string;
  item: { key: string; label: string }; action: MaintenanceAction;
  interval: { mileageKm?: number; months?: number; semantics?: "mileage" | "time" | "mileage_or_time"; oneTime?: boolean; breakIn?: boolean; resetPolicy?: "completion" | "theoretical_schedule"; anchorDate?: string };
  serviceGroup?: string;
  severeUseAdjustment?: { conditions: string[]; mileageKm?: number; months?: number };
};
export type MaintenanceStatus = "NOT_APPLICABLE" | "UPCOMING" | "APPROACHING" | "DUE" | "OVERDUE" | "COMPLETED" | "INSUFFICIENT_EVIDENCE" | "CONFLICTING_EVIDENCE";

export type MaintenanceFact = {
  id: string;
  sourceId: string;
  sourceVersionId: string;
  sourceChunkId?: string | null;
  factType: string;
  applicability: MaintenanceApplicability;
  valueJson?: unknown;
  verificationState: string;
  source: { title: string; manufacturer: string; model: string; modelYear: number | null; variant?: string | null; market?: string | null; language?: string | null };
  versionNumber?: number;
};
export type MaintenanceCompletion = {
  id: string;
  ruleId?: string | null;
  ruleKey?: string | null;
  eventKey?: string | null;
  completedMileage: number;
  completedAt: Date | string;
  performedWork?: string | null;
  /** Provenance of the completion record, never the manufacturer rule. */
  verification?: string | null;
  provenance?: string | null;
  /** Evidence tier for the rider's maintenance record, separate from manufacturer knowledge status. */
  evidenceTier?: "VERIFIED_OCR" | "SELF_REPORTED" | null;
  calculationMetadata?: { interval?: { dueMileage?: number | null; dueDate?: string | null }; resetPolicy?: string | null } | null;
  occurrenceSummary?: {
    legacyCount: number;
    numericCount: number;
    numericDistinct: number;
    numericMin?: number;
    numericMax?: number;
    malformedCount: number;
    duplicateCount: number;
  };
};

export type MaintenanceCalculationInput = {
  context: MaintenanceApplicability;
  currentMileage: number;
  asOf: Date;
  facts: MaintenanceFact[];
  conflicts?: Array<{ conflictId: string; factId: string; conflictingFactId: string; conflictType: string; status: string }>;
  history?: MaintenanceCompletion[];
  severeUseConditions?: readonly string[];
  warningThresholds?: readonly number[];
  timeWarningThresholdDays?: readonly number[];
};
export type MaintenanceProvenance = {
  factId: string;
  sourceId: string;
  sourceVersionId: string;
  sourceChunkId?: string | null;
  sourceTitle: string;
  verificationState: string;
  applicability: MaintenanceApplicability;
};
export type MaintenanceItem = {
  ruleId: string;
  ruleKey: string;
  eventKey: string;
  item: MaintenanceRule["item"];
  action: MaintenanceAction;
  serviceGroup?: string;
  status: MaintenanceStatus;
  dueMileage?: number;
  dueDate?: string;
  remainingKm?: number;
  remainingDays?: number;
  warningThreshold?: number;
  timeWarningThresholdDays?: number;
  dueBasis?: "mileage" | "time" | "mileage_or_time";
  nextBy: "MILEAGE" | "TIME" | "EITHER";
  breakIn: boolean;
  oneTime: boolean;
  severeUseApplied: boolean;
  supportedSevereUseConditions: string[];
  provenance: MaintenanceProvenance;
  lastCompletion?: MaintenanceCompletion;
};
export type MaintenanceCalculation = {
  status: MaintenanceStatus;
  knowledgeStatus: "MANUFACTURER_VERIFIED" | "MANUFACTURER_SUPPORTED" | "INSUFFICIENT_EVIDENCE" | "CONFLICTING_EVIDENCE";
  items: MaintenanceItem[];
  nextMaintenance?: MaintenanceItem;
  breakIn: { active: boolean; endpointMileage?: number; eventKey?: string };
  warningThresholds: number[];
  asOf: string;
  currentMileage: number;
  history?: MaintenanceCompletion[];
  conflicts?: Array<{ conflictId: string; factId: string; conflictingFactId: string; conflictType: string; status: string }>;
  discrepancies?: Array<{ ruleKey: string; factId: string; conflictingFactId: string; sourceId: string; conflictingSourceId: string; sourceVersionId: string; conflictingSourceVersionId: string; type: string }>;
};

const maintenanceStatusRank: Record<MaintenanceStatus, number> = { OVERDUE: 0, DUE: 1, APPROACHING: 2, UPCOMING: 3, COMPLETED: 4, INSUFFICIENT_EVIDENCE: 5, NOT_APPLICABLE: 6, CONFLICTING_EVIDENCE: 7 };

/** Presentation comparator only: it never converts mileage into calendar time. */
export function compareMaintenanceItems(a: MaintenanceItem, b: MaintenanceItem): number {
  const condition = (item: MaintenanceItem) => {
    const mileage = item.remainingKm != null && item.remainingKm >= 0 ? item.remainingKm : Number.MAX_SAFE_INTEGER;
    const days = item.remainingDays != null && item.remainingDays >= 0 ? item.remainingDays : Number.MAX_SAFE_INTEGER;
    const basisRank = item.nextBy === "MILEAGE" ? 0 : item.nextBy === "TIME" ? 1 : 2;
    const nearest = item.nextBy === "MILEAGE" ? mileage : item.nextBy === "TIME" ? days : 0;
    const warningBand = item.status === "APPROACHING" ? 0 : 1;
    return [maintenanceStatusRank[item.status], warningBand, basisRank, nearest, item.ruleKey, item.eventKey] as const;
  };
  const left = condition(a); const right = condition(b);
  for (let index = 0; index < left.length; index += 1) {
    if (left[index] < right[index]) return -1;
    if (left[index] > right[index]) return 1;
  }
  return 0;
}

export function orderMaintenanceItems(items: MaintenanceItem[]): MaintenanceItem[] {
  return [...items].sort(compareMaintenanceItems);
}

function unknownContext(context: MaintenanceApplicability) {
  // Variant, market, and language may all be explicit UNKNOWN under the
  // frozen Phase 5 matching contract. Engine size remains required.
  return [context.manufacturer, context.model, context.modelYear, context.engineSize]
    .some((value) => value === "UNKNOWN" || value === "" || value == null);
}
function dateValue(value: Date | string) { return value instanceof Date ? value : new Date(value); }
function addMonths(date: Date, months: number): Date {
  const result = new Date(date.getTime());
  const originalDay = result.getUTCDate();
  result.setUTCDate(1);
  result.setUTCMonth(result.getUTCMonth() + months);
  const end = new Date(Date.UTC(result.getUTCFullYear(), result.getUTCMonth() + 1, 0)).getUTCDate();
  result.setUTCDate(Math.min(originalDay, end));
  return result;
}
function daysBetween(later: Date, earlier: Date) {
  return Math.floor((Date.UTC(later.getUTCFullYear(), later.getUTCMonth(), later.getUTCDate()) - Date.UTC(earlier.getUTCFullYear(), earlier.getUTCMonth(), earlier.getUTCDate())) / 86_400_000);
}
function contextMatches(fact: MaintenanceFact, context: MaintenanceApplicability) {
  return (Object.keys(context) as Array<keyof MaintenanceApplicability>).every((key) => fact.applicability[key] === context[key]);
}
function parseRule(fact: MaintenanceFact): MaintenanceRule | null {
  const value = fact.valueJson;
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const candidate = value as Record<string, any>;
  if (candidate.schemaVersion !== 1 || candidate.kind !== "maintenance_rule" || typeof candidate.ruleKey !== "string" || !/^[a-z][a-z0-9_.:-]{0,119}$/.test(candidate.ruleKey)) return null;
  const allowed = new Set(["schemaVersion", "kind", "ruleKey", "item", "action", "interval", "serviceGroup", "severeUseAdjustment"]);
  if (Object.keys(candidate).some((key) => !allowed.has(key))) return null;
  const item = candidate.item;
  const interval = candidate.interval;
  if (!item || typeof item !== "object" || Object.keys(item).some((key) => !["key", "label"].includes(key))) return null;
  if (!item || typeof item.key !== "string" || !item.key || item.key.length > 120 || typeof item.label !== "string" || !item.label || item.label.length > 240) return null;
  if (!maintenanceActions.includes(candidate.action)) return null;
  if (!interval || typeof interval !== "object" || Array.isArray(interval)) return null;
  if (Object.keys(interval).some((key) => !["mileageKm", "months", "semantics", "oneTime", "breakIn", "resetPolicy", "anchorDate"].includes(key))) return null;
  const positiveInt = (n: unknown) => Number.isInteger(n) && Number(n) > 0;
  if (interval.mileageKm !== undefined && !positiveInt(interval.mileageKm)) return null;
  if (interval.months !== undefined && !positiveInt(interval.months)) return null;
  if (interval.mileageKm === undefined && interval.months === undefined) return null;
  if (interval.semantics !== undefined && !["mileage", "time", "mileage_or_time"].includes(interval.semantics)) return null;
  if (interval.semantics === "mileage_or_time" && (interval.mileageKm === undefined || interval.months === undefined)) return null;
  if (interval.oneTime !== undefined && typeof interval.oneTime !== "boolean") return null;
  if (interval.breakIn !== undefined && typeof interval.breakIn !== "boolean") return null;
  if (interval.resetPolicy !== undefined && !["completion", "theoretical_schedule"].includes(interval.resetPolicy)) return null;
  if (interval.anchorDate !== undefined && (typeof interval.anchorDate !== "string" || Number.isNaN(Date.parse(interval.anchorDate)))) return null;
  if (candidate.serviceGroup !== undefined && (typeof candidate.serviceGroup !== "string" || candidate.serviceGroup.length > 120)) return null;
  const severe = candidate.severeUseAdjustment;
  if (severe !== undefined) {
    if (!severe || typeof severe !== "object" || Object.keys(severe).some((key) => !["conditions", "mileageKm", "months"].includes(key))) return null;
    const severeConditionPattern = /^[a-z][a-z0-9_.:-]{0,63}$/;
    if (!severe || !Array.isArray(severe.conditions) || severe.conditions.length < 1 || severe.conditions.length > 10 || severe.conditions.some((condition: unknown) => typeof condition !== "string" || !severeConditionPattern.test(condition))) return null;
    if (severe.mileageKm === undefined && severe.months === undefined) return null;
    if (severe.mileageKm !== undefined && !positiveInt(severe.mileageKm)) return null;
    if (severe.months !== undefined && !positiveInt(severe.months)) return null;
  }
  return {
    schemaVersion: 1, kind: "maintenance_rule", ruleKey: candidate.ruleKey, item: { key: item.key, label: item.label }, action: candidate.action,
    interval: { mileageKm: interval.mileageKm, months: interval.months, semantics: interval.semantics, oneTime: interval.oneTime, breakIn: interval.breakIn, resetPolicy: interval.resetPolicy ?? "completion", anchorDate: interval.anchorDate },
    ...(candidate.serviceGroup === undefined ? {} : { serviceGroup: candidate.serviceGroup }),
    ...(severe === undefined ? {} : { severeUseAdjustment: { ...severe, conditions: [...new Set(severe.conditions)].sort() } }),
  };
}
function provenance(fact: MaintenanceFact): MaintenanceProvenance {
  return { factId: fact.id, sourceId: fact.sourceId, sourceVersionId: fact.sourceVersionId, sourceChunkId: fact.sourceChunkId, sourceTitle: fact.source.title, verificationState: fact.verificationState, applicability: fact.applicability };
}

/**
 * Pure, deterministic schedule calculation. Facts that cannot be validated are
 * deliberately ignored; if no valid exact evidence remains the result fails closed.
 */
export function calculateMaintenance(input: MaintenanceCalculationInput): MaintenanceCalculation {
  const thresholds = [...(input.warningThresholds ?? MAINTENANCE_WARNING_THRESHOLDS)].filter((n) => Number.isInteger(n) && n > 0).sort((a, b) => b - a);
  const warningOrder = [...thresholds].sort((a, b) => a - b);
  const base: MaintenanceCalculation = {
    status: "INSUFFICIENT_EVIDENCE", knowledgeStatus: "INSUFFICIENT_EVIDENCE", items: [],
    breakIn: { active: false }, warningThresholds: thresholds, asOf: input.asOf.toISOString(), currentMileage: input.currentMileage,
    ...(input.conflicts?.length ? { conflicts: input.conflicts } : {}),
    // Maintenance records remain visible even when manufacturer schedule facts
    // are unavailable. Their rider evidence must not be conflated with the
    // separate manufacturer knowledgeStatus shown by the schedule.
    ...(input.history?.length ? { history: input.history } : {}),
  };
  if (!Number.isInteger(input.currentMileage) || input.currentMileage < 0 || unknownContext(input.context)) return base;
  const triple = [input.context.variant, input.context.market, input.context.language];
  if (triple.some((value) => value === "") || (triple.some((value) => value !== "UNKNOWN") && triple.some((value) => value === "UNKNOWN"))) return base;
  const facts = input.facts.filter((fact) => contextMatches(fact, input.context));
  const parsed = facts.map((fact) => ({ fact, rule: parseRule(fact) })).filter((entry): entry is { fact: MaintenanceFact; rule: MaintenanceRule } => Boolean(entry.rule));
  const conflictFacts = new Set((input.conflicts ?? []).flatMap((conflict) => [conflict.factId, conflict.conflictingFactId]));
  // Conflicts are evaluated against every applicable candidate before
  // precedence/selection, so a superseded fact cannot hide contradictory
  // evidence.
  if (parsed.some(({ fact }) => conflictFacts.has(fact.id))) {
    return { ...base, status: "CONFLICTING_EVIDENCE", knowledgeStatus: "CONFLICTING_EVIDENCE" };
  }
  const byRule = new Map<string, Array<{ fact: MaintenanceFact; rule: MaintenanceRule }>>();
  for (const entry of parsed) byRule.set(entry.rule.ruleKey, [...(byRule.get(entry.rule.ruleKey) ?? []), entry]);
  const valid: Array<{ fact: MaintenanceFact; rule: MaintenanceRule }> = [];
  for (const candidates of byRule.values()) {
    // Version precedence is source-lineage local. Independent sources cannot
    // use their local version numbers to silently supersede one another.
    const latestBySource = new Map<string, { fact: MaintenanceFact; rule: MaintenanceRule }>();
    for (const entry of candidates) {
      const prior = latestBySource.get(entry.fact.sourceId);
      if (!prior || (entry.fact.versionNumber ?? 0) > (prior.fact.versionNumber ?? 0) || ((entry.fact.versionNumber ?? 0) === (prior.fact.versionNumber ?? 0) && entry.fact.id < prior.fact.id)) latestBySource.set(entry.fact.sourceId, entry);
    }
    const selected = [...latestBySource.values()].sort((a, b) => a.fact.sourceId.localeCompare(b.fact.sourceId));
    const signature = (rule: MaintenanceRule) => JSON.stringify(rule);
    if (selected.length > 1 && selected.some(({ rule }) => signature(rule) !== signature(selected[0].rule))) {
      const disagreement = selected.slice(1).find(({ rule }) => signature(rule) !== signature(selected[0].rule)) ?? selected[1];
      return {
        ...base,
        status: "CONFLICTING_EVIDENCE",
        knowledgeStatus: "CONFLICTING_EVIDENCE",
        discrepancies: [{
          ruleKey: selected[0].rule.ruleKey,
          factId: selected[0].fact.id,
          conflictingFactId: disagreement.fact.id,
          sourceId: selected[0].fact.sourceId,
          conflictingSourceId: disagreement.fact.sourceId,
          sourceVersionId: selected[0].fact.sourceVersionId,
          conflictingSourceVersionId: disagreement.fact.sourceVersionId,
          type: "INDEPENDENT_SOURCE_SEMANTIC_DISAGREEMENT",
        }],
      };
    }
    if (selected[0]) valid.push(selected[0]);
  }
  if (!valid.length) return base;
  const history = (input.history ?? []).filter((row) => Number.isFinite(row.completedMileage) && row.completedMileage >= 0 && !Number.isNaN(dateValue(row.completedAt).getTime()));
  const items: MaintenanceItem[] = [];
  for (const { fact, rule } of valid.sort((a, b) => a.fact.id.localeCompare(b.fact.id))) {
    const matchingHistory = history.filter((row) => row.ruleKey === rule.ruleKey || row.ruleId === fact.id || row.eventKey?.startsWith(`${rule.ruleKey}:`)).sort((a, b) => {
      const aTime = dateValue(a.completedAt).getTime(); const bTime = dateValue(b.completedAt).getTime();
      const timeOrder = (Number.isFinite(bTime) ? bTime : Number.NEGATIVE_INFINITY) - (Number.isFinite(aTime) ? aTime : Number.NEGATIVE_INFINITY);
      return timeOrder || String(b.id).localeCompare(String(a.id));
    });
    const occurrencePrefix = `${rule.ruleKey}:occurrence:`;
    const aggregate = matchingHistory.find((row) => row.occurrenceSummary)?.occurrenceSummary;
    const occurrenceRows = matchingHistory.map((row) => {
      const suffix = row.eventKey?.match(new RegExp(`^${rule.ruleKey.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}:occurrence:([1-9][0-9]{0,5})$`))?.[1];
      return { row, occurrence: suffix ? Number(suffix) : 1, numeric: Boolean(suffix), invalid: Boolean(row.eventKey?.startsWith(occurrencePrefix) && !suffix) };
    });
    let conflictingOccurrence = false;
    let maxOccurrence = 0;
    let priorEntry: (typeof occurrenceRows)[number] | undefined;
    if (aggregate) {
      const numericEnd = (aggregate.legacyCount || 0) + (aggregate.numericCount || 0);
      const numericStart = aggregate.legacyCount ? aggregate.legacyCount + 1 : 1;
      const numericValid = aggregate.malformedCount === 0 && aggregate.duplicateCount === 0
        && aggregate.numericCount === aggregate.numericDistinct
        && (aggregate.numericCount === 0 || (aggregate.numericMin === numericStart && aggregate.numericMax === numericEnd));
      conflictingOccurrence = !numericValid;
      maxOccurrence = aggregate.numericCount ? (aggregate.numericMax ?? 0) : aggregate.legacyCount;
      priorEntry = aggregate.numericCount
        ? occurrenceRows.find((entry) => entry.occurrence === maxOccurrence)
        : occurrenceRows[0];
    } else {
      const numericRows = occurrenceRows.filter((entry) => entry.numeric);
      const legacyRows = occurrenceRows.filter((entry) => !entry.numeric && !entry.invalid);
      const occurrenceGroups = new Map<number, typeof numericRows>();
      for (const entry of numericRows) occurrenceGroups.set(entry.occurrence, [...(occurrenceGroups.get(entry.occurrence) ?? []), entry]);
      const duplicateNumeric = [...occurrenceGroups.values()].some((group) => group.length > 1);
      const numericMin = numericRows.reduce((minimum, entry) => Math.min(minimum, entry.occurrence), Number.MAX_SAFE_INTEGER);
      const numericMax = numericRows.reduce((maximum, entry) => Math.max(maximum, entry.occurrence), 0);
      const expectedStart = legacyRows.length + 1;
      const numericContiguous = numericRows.length === 0
        || (numericRows.length === occurrenceGroups.size && numericMin === expectedStart && numericMax === legacyRows.length + numericRows.length);
      conflictingOccurrence = duplicateNumeric || !numericContiguous;
      maxOccurrence = numericRows.length ? numericMax : legacyRows.length;
      priorEntry = numericRows.length ? occurrenceRows.find((entry) => entry.occurrence === maxOccurrence) : legacyRows[0];
    }
    const prior = priorEntry?.row;
    if (conflictingOccurrence || (!aggregate && occurrenceRows.some((entry) => entry.invalid)) || maxOccurrence >= MAX_OCCURRENCE) {
      items.push({ ruleId: fact.id, ruleKey: rule.ruleKey, eventKey: `${rule.ruleKey}:insufficient`, item: rule.item, action: rule.action, ...(rule.serviceGroup ? { serviceGroup: rule.serviceGroup } : {}), status: "INSUFFICIENT_EVIDENCE", nextBy: rule.interval.mileageKm != null && rule.interval.months != null ? "EITHER" : rule.interval.mileageKm != null ? "MILEAGE" : "TIME", breakIn: Boolean(rule.interval.breakIn), oneTime: Boolean(rule.interval.oneTime), severeUseApplied: false, supportedSevereUseConditions: rule.severeUseAdjustment?.conditions ?? [], provenance: provenance(fact) });
      continue;
    }
    const requestedSevere = new Set(input.severeUseConditions ?? []);
    const severe = Boolean(rule.severeUseAdjustment && rule.severeUseAdjustment.conditions.every((condition) => requestedSevere.has(condition)));
    const intervalKm = severe ? (rule.severeUseAdjustment?.mileageKm ?? rule.interval.mileageKm) : rule.interval.mileageKm;
    const intervalMonths = severe ? (rule.severeUseAdjustment?.months ?? rule.interval.months) : rule.interval.months;
    const reset = rule.interval.resetPolicy;
    const theoreticalInterval = prior?.calculationMetadata?.interval;
    const missingTheoreticalMileage = intervalKm != null && (!theoreticalInterval || !Number.isInteger(theoreticalInterval.dueMileage));
    const missingTheoreticalDate = intervalMonths != null && (!theoreticalInterval || !theoreticalInterval.dueDate || Number.isNaN(Date.parse(theoreticalInterval.dueDate)));
    if (reset === "theoretical_schedule" && prior && (missingTheoreticalMileage || missingTheoreticalDate)) {
      items.push({ ruleId: fact.id, ruleKey: rule.ruleKey, eventKey: `${rule.ruleKey}:insufficient`, item: rule.item, action: rule.action, ...(rule.serviceGroup ? { serviceGroup: rule.serviceGroup } : {}), status: "INSUFFICIENT_EVIDENCE", nextBy: intervalKm != null && intervalMonths != null ? "EITHER" : intervalKm != null ? "MILEAGE" : "TIME", breakIn: Boolean(rule.interval.breakIn), oneTime: Boolean(rule.interval.oneTime), severeUseApplied: severe, supportedSevereUseConditions: rule.severeUseAdjustment?.conditions ?? [], provenance: provenance(fact), lastCompletion: prior });
      continue;
    }
    const startMileage = prior && reset === "completion" ? prior.completedMileage : 0;
    const anchorDate = rule.interval.anchorDate ? dateValue(rule.interval.anchorDate) : undefined;
    const startDate = prior && reset === "completion" ? dateValue(prior.completedAt) : anchorDate;
    let dueMileage = intervalKm == null ? undefined : reset === "completion"
      ? (prior ? startMileage + intervalKm : intervalKm)
      : (prior ? (Math.floor(prior.completedMileage / intervalKm) + 1) * intervalKm : intervalKm);
    if (reset === "theoretical_schedule" && intervalKm != null && prior) {
      const priorDue = prior.calculationMetadata?.interval?.dueMileage;
      dueMileage = (priorDue as number) + intervalKm;
    }
    let computedDate = intervalMonths == null || !startDate ? undefined : addMonths(startDate, intervalMonths);
    if (reset === "theoretical_schedule" && intervalMonths != null && anchorDate && computedDate && prior) {
      const priorDueDate = prior.calculationMetadata?.interval?.dueDate;
      computedDate = addMonths(dateValue(priorDueDate as string), intervalMonths);
    }
    if (intervalMonths != null && !startDate) {
      items.push({ ruleId: fact.id, ruleKey: rule.ruleKey, eventKey: `${rule.ruleKey}:insufficient`, item: rule.item, action: rule.action, ...(rule.serviceGroup ? { serviceGroup: rule.serviceGroup } : {}), status: "INSUFFICIENT_EVIDENCE", nextBy: intervalKm != null && intervalMonths != null ? "EITHER" : intervalKm != null ? "MILEAGE" : "TIME", breakIn: Boolean(rule.interval.breakIn), oneTime: Boolean(rule.interval.oneTime), severeUseApplied: severe, supportedSevereUseConditions: rule.severeUseAdjustment?.conditions ?? [], provenance: provenance(fact), ...(prior ? { lastCompletion: prior } : {}) });
      continue;
    }
    const mileageRemaining = dueMileage == null ? undefined : dueMileage - input.currentMileage;
    const daysRemaining = computedDate == null ? undefined : daysBetween(computedDate, input.asOf);
    const mileageDue = mileageRemaining != null && mileageRemaining <= 0;
    const timeDue = daysRemaining != null && daysRemaining <= 0;
    const semantics = rule.interval.semantics ?? (intervalKm != null && intervalMonths != null ? "mileage_or_time" : intervalKm != null ? "mileage" : "time");
    const due = semantics === "mileage" ? mileageDue : semantics === "time" ? timeDue : mileageDue || timeDue;
    const timeThreshold = [...(input.timeWarningThresholdDays ?? [])].find((threshold) => Number.isInteger(threshold) && threshold > 0 && daysRemaining != null && daysRemaining <= threshold && daysRemaining >= 0);
    const approaching = !due && ((mileageRemaining != null && thresholds.some((threshold) => mileageRemaining <= threshold)) || timeThreshold != null);
    const status: MaintenanceStatus = rule.interval.oneTime && prior ? "COMPLETED" : due ? (mileageRemaining != null && mileageRemaining < 0 ? "OVERDUE" : timeDue && daysRemaining != null && daysRemaining < 0 ? "OVERDUE" : "DUE") : approaching ? "APPROACHING" : "UPCOMING";
    const warningThreshold = mileageRemaining == null ? undefined : warningOrder.find((threshold) => mileageRemaining <= threshold && mileageRemaining >= 0);
    const occurrence = String(maxOccurrence + 1);
    const eventKey = rule.interval.oneTime && prior?.eventKey ? prior.eventKey : `${rule.ruleKey}:occurrence:${occurrence}`;
    const nextBy = semantics === "mileage" ? "MILEAGE" : semantics === "time" ? "TIME"
      : mileageDue && !timeDue ? "MILEAGE" : timeDue && !mileageDue ? "TIME" : "EITHER";
    const item: MaintenanceItem = {
      ruleId: fact.id, ruleKey: rule.ruleKey, eventKey, item: rule.item, action: rule.action, ...(rule.serviceGroup ? { serviceGroup: rule.serviceGroup } : {}),
      status, ...(dueMileage == null ? {} : { dueMileage }), ...(computedDate ? { dueDate: computedDate.toISOString() } : {}),
      ...(mileageRemaining == null ? {} : { remainingKm: mileageRemaining }), ...(daysRemaining == null ? {} : { remainingDays: daysRemaining }),
       ...(warningThreshold == null ? {} : { warningThreshold }), ...(timeThreshold == null ? {} : { timeWarningThresholdDays: timeThreshold }), dueBasis: semantics, nextBy, breakIn: Boolean(rule.interval.breakIn), oneTime: Boolean(rule.interval.oneTime),
       severeUseApplied: severe, supportedSevereUseConditions: rule.severeUseAdjustment?.conditions ?? [], provenance: provenance(fact), ...(prior ? { lastCompletion: prior } : {}),
    };
    items.push(item);
  }
  const breakIn = items.find((item) => item.breakIn);
  const verified = items.some((item) => ["OFFICIAL_SOURCE", "MANUALLY_VERIFIED", "VERIFIED"].includes(item.provenance.verificationState));
  const ordered = orderMaintenanceItems(items);
  const aggregateStatus = items.every((item) => item.status === "INSUFFICIENT_EVIDENCE") ? "INSUFFICIENT_EVIDENCE" : items.some((item) => item.status === "OVERDUE") ? "OVERDUE" : items.some((item) => item.status === "DUE") ? "DUE" : items.some((item) => item.status === "APPROACHING") ? "APPROACHING" : items.every((item) => item.status === "COMPLETED") ? "COMPLETED" : "UPCOMING";
  const result = { ...base, status: aggregateStatus, knowledgeStatus: verified ? "MANUFACTURER_VERIFIED" : "MANUFACTURER_SUPPORTED", items: ordered, nextMaintenance: ordered[0], breakIn: { active: Boolean(breakIn && breakIn.status !== "COMPLETED" && input.currentMileage < (breakIn.dueMileage ?? 0)), ...(breakIn ? { endpointMileage: breakIn.dueMileage, eventKey: breakIn.eventKey } : {}) } } as MaintenanceCalculation;
  return result;
}

export function parseMaintenanceRule(value: unknown): MaintenanceRule | null {
  return parseRule({
    id: "", sourceId: "", sourceVersionId: "", factType: "maintenance_rule",
    applicability: { manufacturer: "", model: "", modelYear: 2000, engineSize: "", variant: "", market: "", language: "" },
    valueJson: value, verificationState: "", source: { title: "", manufacturer: "", model: "", modelYear: null },
  });
}