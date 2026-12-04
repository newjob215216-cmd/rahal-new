import { insist } from "./assertions";

// Independent fixture-side representation of the approved admitted envelope.
// This is NOT admission of arbitrary historical JSONB. Metadata here must already
// contain the approved anchor outcomes and lineage, not unclassified raw metadata.
type ObjectValue = Record<string, unknown>;
function record(value: unknown): ObjectValue {
  insist(value !== null && typeof value === "object" && !Array.isArray(value), "PROJECTION_OBJECT");
  insist(Object.getPrototypeOf(value) === Object.prototype, "PROJECTION_PROTOTYPE");
  const descriptors = Object.getOwnPropertyDescriptors(value);
  insist(Object.getOwnPropertySymbols(value).length === 0 &&
    Object.values(descriptors).every(d => "value" in d && d.enumerable), "PROJECTION_PROPERTIES");
  return value as ObjectValue;
}
function shape(value: unknown, required: string, optional = ""): ObjectValue {
  const result = record(value);
  const mandatory = required.split(" ").filter(Boolean);
  const allowed = [...mandatory, ...optional.split(" ").filter(Boolean)];
  insist(mandatory.every(k => Object.hasOwn(result, k)) && Object.keys(result).every(k => allowed.includes(k)), "PROJECTION_KEYS");
  return result;
}
function array(value: unknown): unknown[] { insist(Array.isArray(value), "PROJECTION_ARRAY"); return value; }
function finite(value: unknown) { insist(typeof value === "number" && Number.isFinite(value), "PROJECTION_NUMBER"); }
function text(value: unknown) { insist(typeof value === "string", "PROJECTION_TEXT"); }
function maybeText(value: unknown) { if (value !== null) text(value); }
function integer(value: unknown) { insist(typeof value === "number" && Number.isSafeInteger(value), "PROJECTION_INTEGER"); }
function consumedDate(value: unknown) {
  text(value);
  const match = /^(\d{4})-(\d{2})-(\d{2})[Tt](\d{2}):(\d{2}):(\d{2})(?:\.\d+)?([Zz]|[+-](\d{2}):(\d{2}))$/.exec(value as string);
  insist(match, "PROJECTION_DATE_TIME");
  const [year, month, day, hour, minute, second] = match.slice(1, 7).map(Number);
  const leap = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
  const days = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  insist(month >= 1 && month <= 12 && day >= 1 && day <= days[month - 1] &&
    hour <= 23 && minute <= 59 && second <= 59 &&
    (match[8] === undefined || Number(match[8]) <= 23 && Number(match[9]) <= 59) &&
    Number.isFinite(Date.parse(value as string)), "PROJECTION_DATE_TIME");
}
function optionalNumbers(value: ObjectValue, keys: string) {
  for (const key of keys.split(" ")) if (Object.hasOwn(value, key)) finite(value[key]);
}
function anchor(value: unknown, type: "date" | "integer") {
  const object = record(value);
  if (object.state === "value") {
    shape(object, "state value");
    if (type === "integer") integer(object.value);
    else consumedDate(object.value);
  } else {
    shape(object, "state");
    insist(["absent", "null", "excluded"].includes(object.state as string), "PROJECTION_ANCHOR");
  }
}
function completion(value: unknown) {
  const c = shape(value, "id ruleId ruleKey eventKey completedMileage completedAt verification calculationMetadata", "occurrenceSummary");
  text(c.id); integer(c.completedMileage); text(c.completedAt);
  insist(Number.isFinite(Date.parse(c.completedAt as string)), "PROJECTION_DATE");
  for (const k of ["ruleId", "ruleKey", "eventKey", "verification"]) maybeText(c[k]);
  const metadata = shape(c.calculationMetadata, "interval lineage");
  const interval = shape(metadata.interval, "dueMileage dueDate");
  anchor(interval.dueMileage, "integer"); anchor(interval.dueDate, "date");
  const lineage = shape(metadata.lineage, "sourceChunkId historyAnchor", "sourceId sourceVersionId");
  maybeText(lineage.sourceChunkId); maybeText(lineage.historyAnchor);
  for (const k of ["sourceId", "sourceVersionId"]) if (Object.hasOwn(lineage, k)) text(lineage[k]);
  if (Object.hasOwn(c, "occurrenceSummary")) {
    const counts = shape(c.occurrenceSummary, "legacyCount numericCount numericDistinct malformedCount duplicateCount", "numericMin numericMax");
    Object.values(counts).forEach(integer);
  }
}
const statuses = ["NOT_APPLICABLE", "UPCOMING", "APPROACHING", "DUE", "OVERDUE", "COMPLETED", "INSUFFICIENT_EVIDENCE", "CONFLICTING_EVIDENCE"];
function item(value: unknown) {
  const i = shape(value,
    "ruleId ruleKey eventKey item action status nextBy breakIn oneTime severeUseApplied supportedSevereUseConditions provenance",
    "serviceGroup dueMileage dueDate remainingKm remainingDays warningThreshold timeWarningThresholdDays dueBasis lastCompletion");
  for (const k of ["ruleId", "ruleKey", "eventKey"]) text(i[k]);
  const label = shape(i.item, "key label"); text(label.key); text(label.label);
  insist(statuses.includes(i.status as string), "PROJECTION_STATUS");
  insist(["inspect", "check", "adjust", "clean", "lubricate", "replace", "tighten", "drain", "refill", "test"].includes(i.action as string), "PROJECTION_ACTION");
  insist(["MILEAGE", "TIME", "EITHER"].includes(i.nextBy as string), "PROJECTION_NEXT_BY");
  for (const k of ["breakIn", "oneTime", "severeUseApplied"]) insist(typeof i[k] === "boolean", "PROJECTION_BOOLEAN");
  array(i.supportedSevereUseConditions).forEach(text);
  optionalNumbers(i, "dueMileage remainingKm remainingDays warningThreshold timeWarningThresholdDays");
  if (Object.hasOwn(i, "serviceGroup")) text(i.serviceGroup);
  if (Object.hasOwn(i, "dueDate")) {
    text(i.dueDate);
    insist(Number.isFinite(Date.parse(i.dueDate as string)) && new Date(i.dueDate as string).toISOString() === i.dueDate, "PROJECTION_DERIVED_DATE");
  }
  if (Object.hasOwn(i, "dueBasis")) insist(["mileage", "time", "mileage_or_time"].includes(i.dueBasis as string), "PROJECTION_DUE_BASIS");
  const p = shape(i.provenance, "factId sourceId sourceVersionId sourceChunkId verificationState applicability");
  for (const k of ["factId", "sourceId", "sourceVersionId", "verificationState"]) text(p[k]);
  maybeText(p.sourceChunkId);
  const context = shape(p.applicability, "manufacturer model modelYear engineSize variant market language");
  for (const [k, v] of Object.entries(context)) k === "modelYear" ? integer(v) : text(v);
  if (Object.hasOwn(i, "lastCompletion")) completion(i.lastCompletion);
}
export function admittedMaintenance(value: unknown): ObjectValue {
  const m = shape(value, "status knowledgeStatus currentMileage items breakIn warningThresholds",
    "asOf nextMaintenance history conflicts discrepancies");
  insist(statuses.includes(m.status as string), "PROJECTION_STATUS");
  insist(["MANUFACTURER_VERIFIED", "MANUFACTURER_SUPPORTED", "INSUFFICIENT_EVIDENCE", "CONFLICTING_EVIDENCE"].includes(m.knowledgeStatus as string), "PROJECTION_KNOWLEDGE");
  finite(m.currentMileage); array(m.items).forEach(item);
  if (Object.hasOwn(m, "nextMaintenance")) item(m.nextMaintenance);
  if (Object.hasOwn(m, "history")) array(m.history).forEach(completion);
  const breakIn = shape(m.breakIn, "active", "endpointMileage eventKey");
  insist(typeof breakIn.active === "boolean", "PROJECTION_BOOLEAN");
  if (Object.hasOwn(breakIn, "endpointMileage")) finite(breakIn.endpointMileage);
  if (Object.hasOwn(breakIn, "eventKey")) text(breakIn.eventKey);
  array(m.warningThresholds).forEach(finite);
  for (const [key, required] of [
    ["conflicts", "conflictId factId conflictingFactId conflictType status"],
    ["discrepancies", "ruleKey factId conflictingFactId sourceId conflictingSourceId sourceVersionId conflictingSourceVersionId type"],
  ]) if (Object.hasOwn(m, key)) array(m[key]).forEach(entry => Object.values(shape(entry, required)).forEach(text));
  const { asOf: _time, ...projection } = m;
  return projection;
}