import { assertData } from "./canonicalHealthIdentityEncoding";
import { canonicalHealthIdentity } from "./canonicalHealthIdentity";
import { validSourceDate } from "./canonicalHealthIdentitySchema";
import { assertOwnedSourceReceipts } from "./healthPhaseExecutor";

const liveFrames=new WeakMap<object,any>();
export function registerLiveFrame(db:object,frame:any) {
  assertOwnedSourceReceipts(db);
  // No request supplies this frame; the closed SQL loader registers its private
  // original before returning a caller-visible handle. Later mutation is inert.
  liveFrames.set(frame,structuredClone(frame));
  return frame;
}

type Origin = "postgres-query-text" | "postgres-json-text" | "synthetic-iso";
const completionFields = ["id","ruleId","ruleKey","eventKey","completedMileage","completedAt","verification","occurrenceSummary"];
const itemFields = ["ruleId","ruleKey","eventKey","item","action","serviceGroup","status","dueMileage","dueDate",
  "remainingKm","remainingDays","warningThreshold","timeWarningThresholdDays","dueBasis","nextBy","breakIn",
  "oneTime","severeUseApplied","supportedSevereUseConditions","provenance"];
function pick(row: any, keys: string[]) {
  return Object.fromEntries(keys.filter(key => row[key] !== undefined).map(key => [key, row[key]]));
}
function fail(): never { throw Object.assign(new Error("Health source not admitted"), { code: "HEALTH_ADMISSION_FAILED" }); }
function anchor(interval: any, key: string, consumed: boolean) {
  if (interval == null || !Object.hasOwn(Object(interval), key)) return { state: "absent" };
  const value = interval[key];
  if (value === null) return { state: "null" };
  const accepted = key === "dueMileage" ? Number.isSafeInteger(value)
    : typeof value === "string" && validSourceDate(value);
  if (!accepted) {
    if (consumed) fail();
    return { state: "excluded" };
  }
  return { state: "value", value };
}
function metadata(raw: any, consumesMileage: boolean, consumesDate: boolean) {
  // Data-only JSON roots cannot execute getters/coercion. Historical roots are
  // retained in the DB, not replaced with this dependency-local projection.
  assertData(raw);
  const interval = raw == null ? undefined : raw.interval;
  const lineage: any = {};
  for (const key of ["sourceId","sourceVersionId","sourceChunkId","historyAnchor"]) {
    if (raw != null && Object.hasOwn(Object(raw), key)) {
      const value = raw[key];
      if (typeof value !== "string" && !(value === null && ["sourceChunkId","historyAnchor"].includes(key))) fail();
      lineage[key] = value;
    }
  }
  return { interval: { dueMileage: anchor(interval,"dueMileage",consumesMileage),
    dueDate: anchor(interval,"dueDate",consumesDate) }, lineage };
}
export function admitLiveFrame(handle: any, instant: number) {
  const frame=liveFrames.get(handle);
  if(!frame) fail();
  if(!Number.isSafeInteger(instant) || !(frame.input.asOf instanceof Date) ||
    Date.prototype.getTime.call(frame.input.asOf)!==instant) fail();
  const evidence = structuredClone(frame.input.evidence);
  const maintenance = frame.maintenance;
  const origins: Record<string, Origin> = Object.create(null);
  const dependency = new Map<string, { mileage: boolean; date: boolean }>();
  const selected = new Set(maintenance.items.map((item: any) => item.provenance.factId));
  for (const fact of frame.facts) {
    if (!selected.has(fact.id)) continue;
    const rule = fact.valueJson;
    if (!rule || typeof rule.ruleKey !== "string") continue;
    const severe = maintenance.items.some((item:any)=>item.provenance.factId===fact.id && item.severeUseApplied);
    const interval = rule.interval ?? {};
    const mileage = severe ? rule.severeUseAdjustment.mileageKm ?? interval.mileageKm : interval.mileageKm;
    const date = severe ? rule.severeUseAdjustment.months ?? interval.months : interval.months;
    const prior = dependency.get(rule.ruleKey);
    dependency.set(rule.ruleKey, { mileage: Boolean(prior?.mileage || mileage != null),
      date: Boolean(prior?.date || date != null) });
  }
  const completion = (c: any) => {
    const descriptor = frame.completionOrigins.get(c.id);
    const origin = descriptor?.kind as Origin;
    if (!origin) fail();
    const previous = origins[c.id];
    if (previous && previous !== origin) fail();
    origins[c.id] = origin;
    const use = dependency.get(c.ruleKey);
    const result = pick(c, completionFields);
    result.completedAt = { ...descriptor, path: "maintenance_records.completed_at", value: c.completedAt };
    if(c.occurrenceSummary) result.occurrenceSummary=pick(c.occurrenceSummary,
      ["legacyCount","numericCount","numericDistinct","numericMin","numericMax","malformedCount","duplicateCount"]);
    result.calculationMetadata = metadata(c.calculationMetadata, Boolean(use?.mileage), Boolean(use?.date));
    return result;
  };
  const item = (i: any) => ({ ...pick(i,itemFields),
    provenance:{...pick(i.provenance,["factId","sourceId","sourceVersionId","sourceChunkId","verificationState"]),
      applicability:pick(i.provenance.applicability,["manufacturer","model","modelYear","engineSize","variant","market","language"])},
    ...(i.lastCompletion ? { lastCompletion: completion(i.lastCompletion) } : {}) });
  const projected: any = pick(maintenance, ["status","knowledgeStatus","currentMileage","breakIn","warningThresholds","conflicts","discrepancies"]);
  projected.items = maintenance.items.map(item);
  projected.breakIn=pick(maintenance.breakIn,["active","endpointMileage","eventKey"]);
  if (maintenance.nextMaintenance) projected.nextMaintenance = item(maintenance.nextMaintenance);
  if (maintenance.history) projected.history = maintenance.history.map(completion);
  const safeEvidence = evidence.map((e: any, index: number) => {
    const result = pick(e, ["id","sourceKey","category","provenance","health","recordedAt","recordedMileage"]);
    const descriptor = frame.evidenceOrigins[index];
    const origin = descriptor === "absent" ? "absent" : descriptor?.kind;
    if (Object.hasOwn(result,"recordedAt")) {
      if (!origin || origin === "absent") fail();
      result.recordedAt = { ...descriptor, path: "maintenance_records.completed_at", value: e.recordedAt };
    } else if (origin !== "absent") fail();
    return result;
  });
  const material = {
    identityFormat: "health-v9-option-b-1", calculationVersion: "9.0.0",
    motorcycleId: frame.bike.id,
    ownership: { epoch: frame.ownership.id, startedAt: {
      kind: "postgres-query-text", path: "motorcycle_ownerships.started_at", value: frame.ownership.started_at } },
    utcTimeBucket: new Date(Math.floor(instant/900000)*900000).toISOString(),
    motorcycle: { currentMileage: frame.bike.current_mileage },
    maintenance: projected, safeEvidence, safeHistory: frame.safeHistory,
  };
  const proof = { admission: "proven", lineage: "proven", authorization: "established", execution: "numerical-input-detached",
    sourceBoundary: "health-v9-raw-query-text-1",
    decoder: "drizzle-orm@0.45.2/pg@8.22.0:raw-query-text", isoDateStyle: "established",
    ownershipTimestampSource: "postgres-query-text", completionTimestampSources: origins,
    evidenceTimestampSources: frame.evidenceOrigins.map((o: any) => o === "absent" ? "absent" : o.kind) };
  // The frame is constructed only by the owned live loader after protection;
  // flags are downstream consequences of the preceding validation, not API input.
  const canonical = canonicalHealthIdentity(material as any, proof as any);
  const bytes = Buffer.from(canonical.bytes);
  const input = structuredClone(frame.input);
  return Object.freeze({
    digest: canonical.digest, motorcycleId: frame.bike.id, epoch: frame.ownership.id,
    ownershipStartedAt: frame.ownership.started_at, context: structuredClone(frame.context),
    conditions: Object.freeze([...frame.requestedSevereUseConditions]),
    numericalInput: () => structuredClone(input),
    assertCurrent(other: ReturnType<typeof admitLiveFrame>, principal: string, nextPrincipal: string) {
      if (principal !== nextPrincipal || !bytes.equals(other.copyBytes())) {
        throw Object.assign(new Error("Health input changed"), { code: "HEALTH_INPUT_CHANGED" });
      }
    },
    copyBytes: () => Buffer.from(bytes),
  });
}