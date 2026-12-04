/**
 * D06 internal response-only evidence boundary. Pure evaluation is NOT an
 * authorization capability: application callers must use usageEvidenceProjection.
 * No physical authority, location serializer, mileage writer or model exists here.
 */
import { createHash } from "node:crypto";
import { z } from "zod";
import { decimal, instant } from "./canonicalHealthInputManifest";
import { assertCanonicalEnvelopeData, assertProfileData, profileReference } from "./componentProfilePrimitives";
import { serializeResearch, verifyCandidateInput, type CandidateInput } from "./candidateModelFramework";
import { odometerAuthority } from "./odometerAuthority";
import { MAX_ROUTE_POINTS } from "./privateHistory";

export const usageClasses = ["ride", "route", "distance", "duration", "speed_observation", "elevation",
  "stop_start_exposure", "ambient_temperature", "weather_context", "road_surface_context", "traffic_context",
  "device_telemetry", "engine_telemetry", "battery_telemetry", "tire_pressure_telemetry", "gps_derived_context",
  "rider_reported_usage", "external_environmental_record", "derived_usage_interpretation"] as const;
export const usageStatuses = ["available", "missing", "unknown", "unavailable", "unsupported", "stale",
  "unauthorized", "contradictory", "conflicting", "not_applicable"] as const;
const ref = profileReference;
const time = z.string().max(64).transform(instant);
const exact = z.string().max(128).transform(decimal);
const positive = exact.refine((v) => !v.startsWith("-"), "D06_NEGATIVE_QUANTITY");
const kinds = ["app_reported", "device_observed", "provider_imported", "owner_entered", "ocr_extracted",
  "ai_derived", "external_record"] as const;
const units = ["km", "s", "km/h", "m", "K", "V", "Pa", "rpm", "1"] as const;
const measurement = z.object({
  type: z.enum(["distance", "duration", "speed", "elevation", "ambient_temperature", "voltage", "pressure", "rpm", "unsupported"]),
  value: exact, unit: z.enum(units).nullable(),
}).strict();
const point = z.object({
  latitude: z.number().finite().min(-90).max(90), longitude: z.number().finite().min(-180).max(180),
  timestamp: time.nullable(), altitude: z.number().finite().optional(), speed: z.number().finite().nonnegative().optional(),
  accuracy: z.number().finite().nonnegative().nullable().optional(), heading: z.number().finite().min(0).max(360).optional(),
}).strict();
const sample = z.object({
  id: ref, observedAt: time.nullable(), measurement,
}).strict();
export const usageSourceSchema = z.object({
  id: ref, collection: z.enum(["ride", "canonical_observation", "unsupported_capture"]),
  recordId: ref, motorcycleId: ref, ownershipEpoch: ref.nullable(),
  configurationId: ref.nullable(), configurationRevision: ref.nullable(),
  sourceKind: z.enum(kinds), providerId: ref.nullable(), deviceId: ref.nullable(), sourceVersion: ref.nullable(),
  acquiredAt: time.nullable(), observedAt: time.nullable(), recordedAt: time.nullable(),
  effectiveAt: time.nullable(), endedAt: time.nullable(),
  calibration: z.enum(["unknown", "unavailable", "reported", "invalid"]),
  precision: z.enum(["exact", "approximate", "delayed", "unknown", "redacted"]),
  privacy: z.enum(["owner_private", "home_private", "deleted", "revoked", "passport", "unknown"]),
  lineage: z.array(ref).max(128), dependency: z.enum(["original_record", "derived", "copied", "unknown"]),
  conflict: z.enum(["none_recorded", "unknown", "conflicting", "contradictory"]),
  class: z.enum(usageClasses), measurement: measurement.nullable(),
  points: z.array(point).max(MAX_ROUTE_POINTS), samples: z.array(sample).max(10000),
}).strict();
export type UsageSource = z.input<typeof usageSourceSchema>;
const requestSchema = z.object({
  schemaVersion: z.literal("health-usage-d06/1"), manifestHash: z.string().regex(/^sha256:canonical-health-input\/1:[a-f0-9]{64}$/),
  evaluatedAt: time, requests: z.array(z.object({
    key: ref, class: z.enum(usageClasses), sourceRefs: z.array(ref).max(128), status: z.enum(usageStatuses),
  }).strict()).max(256),
}).strict();
export type UsageRequest = z.input<typeof requestSchema>;

/** Separate bulk transport guard. Does not relax D02/D04/D05 semantic budgets. */
export function inspectUsageBulk(value: unknown): void {
  let nodes = 0, stringBytes = 0;
  const ancestors = new Set<object>();
  const visit = (v: unknown, depth: number): void => {
    if (++nodes > 250000 || depth > 32) throw new Error("D06_BULK_BUDGET");
    if (typeof v === "string" && v.length > 16384) throw new Error("D06_STRING_BUDGET");
    if (typeof v === "string" && (stringBytes += Buffer.byteLength(v)) > 8388608) throw new Error("D06_BULK_BYTE_BUDGET");
    if (v === null || typeof v === "string" || typeof v === "boolean" || typeof v === "number" && Number.isFinite(v)) return;
    if (!v || typeof v !== "object") throw new Error("D06_NOT_DATA");
    const array = Array.isArray(v);
    if (Object.getPrototypeOf(v) !== (array ? Array.prototype : Object.prototype) || ancestors.has(v))
      throw new Error("D06_PROTOTYPE_OR_CYCLE");
    if (array && (v.length > MAX_ROUTE_POINTS || Object.keys(v).length !== v.length)) throw new Error("D06_ARRAY_BUDGET");
    ancestors.add(v);
    for (const key of Reflect.ownKeys(v)) {
      if (array && key === "length") continue;
      const d = Object.getOwnPropertyDescriptor(v, key)!;
      if (typeof key !== "string" || !d.enumerable || !("value" in d) ||
        array && !/^(0|[1-9]\d*)$/.test(key)) throw new Error("D06_EXECUTABLE_OR_HIDDEN");
      visit(d.value, depth + 1);
    }
    ancestors.delete(v);
  };
  visit(value, 0);
}
export function parseUsageRequest(raw: unknown) {
  assertProfileData(raw);
  const parsed = requestSchema.parse(raw);
  if (new Set(parsed.requests.map((r) => r.key)).size !== parsed.requests.length) throw new Error("D06_DUPLICATE_REQUEST");
  return parsed;
}
export function parseUsageTransport(text: string): UsageRequest {
  if (typeof text !== "string" || Buffer.byteLength(text) > 262144) throw new Error("D06_TRANSPORT_BUDGET");
  const parsed = parseUsageRequest(JSON.parse(text));
  if (serializeResearch(parsed) !== text) throw new Error("D06_NONCANONICAL_TRANSPORT");
  return parsed;
}
const unitFor = { distance: "km", duration: "s", speed: "km/h", elevation: "m", ambient_temperature: "K",
  voltage: "V", pressure: "Pa", rpm: "rpm", unsupported: "1" } as const;
const measurementClass = { distance: "distance", duration: "duration", speed: "speed_observation", elevation: "elevation",
  ambient_temperature: "ambient_temperature", voltage: "battery_telemetry", pressure: "tire_pressure_telemetry",
  rpm: "engine_telemetry", unsupported: "device_telemetry" } as const;
const classSupport = new Set<string>(["ride", "route", "distance", "duration", "speed_observation", "elevation",
  "gps_derived_context", "rider_reported_usage", "derived_usage_interpretation"]);

export function evaluateUsageEvidence(input: CandidateInput, rawRequest: unknown, rawSources: unknown) {
  assertCanonicalEnvelopeData(input);
  const error = verifyCandidateInput(input, input.manifest.generation);
  if (error) throw new Error(`D06_${error.code}`);
  const request = parseUsageRequest(rawRequest), m = input.manifest;
  if (request.manifestHash !== input.hash) throw new Error("D06_MANIFEST_BINDING");
  inspectUsageBulk(rawSources);
  const sources = z.array(usageSourceSchema).max(256).parse(rawSources);
  const byId = new Map<string, typeof sources[number]>();
  for (const source of sources) {
    const previous = byId.get(source.id);
    if (previous && serializeResearch(previous) !== serializeResearch(source)) throw new Error("D06_DUPLICATE_SOURCE_VARIANT");
    byId.set(source.id, source);
  }
  // A dependency describes representations, never independent physical evidence.
  const visiting = new Set<string>(), heights = new Map<string, number>();
  const walk = (id: string, depth: number): number => {
    if (depth > 32 || visiting.has(id)) throw new Error("D06_LINEAGE_CYCLE_OR_DEPTH");
    const cached = heights.get(id);
    if (cached !== undefined) return cached;
    const s = byId.get(id);
    if (!s) throw new Error("D06_DANGLING_LINEAGE");
    visiting.add(id);
    const height = s.lineage.length ? 1 + Math.max(...s.lineage.map((parent) => walk(parent, depth + 1))) : 0;
    if (height > 32) throw new Error("D06_LINEAGE_CYCLE_OR_DEPTH");
    visiting.delete(id); heights.set(id, height);
    return height;
  };
  for (const s of sources) walk(s.id, 0);
  const diagnostics = new Map<string, Set<string>>();
  const flag = (id: string, reason: string) => diagnostics.get(id)!.add(reason);
  for (const s of byId.values()) {
    diagnostics.set(s.id, new Set());
    if (s.motorcycleId !== m.motorcycle.id) flag(s.id, "FOREIGN_MOTORCYCLE");
    if (m.scope.epoch.state !== "present" || s.ownershipEpoch !== m.scope.epoch.value) flag(s.id, "EPOCH_NOT_ESTABLISHED");
    if (s.configurationId === null || m.configuration.id.state !== "present" || s.configurationId !== m.configuration.id.value ||
      s.configurationRevision === null || m.configuration.revision.state !== "present" ||
      s.configurationRevision !== m.configuration.revision.value) flag(s.id, "HISTORICAL_CONFIGURATION_NOT_RECORDED");
    if (!["owner_private", "home_private"].includes(s.privacy)) flag(s.id, "PRIVATE_SCOPE_WITHHELD");
    if (s.collection === "unsupported_capture") flag(s.id, "SOURCE_CONTRACT_UNSUPPORTED");
    if (s.collection === "canonical_observation") {
      const row = m.observations.find((r) => r.id === s.recordId);
      if (!row || s.class !== "distance" || row.value.state !== "present" || s.measurement?.value !== row.value.value ||
        s.measurement.unit !== "km") flag(s.id, "CANONICAL_SOURCE_MISMATCH");
      // Odometer observations are not ride distances, even when units match.
      flag(s.id, "ODOMETER_NOT_RIDE_DISTANCE");
    }
    if (s.observedAt === null) flag(s.id, "OBSERVATION_TIME_MISSING");
    for (const t of [s.observedAt, s.acquiredAt, s.recordedAt, s.effectiveAt, s.endedAt])
      if (t !== null && t > request.evaluatedAt) flag(s.id, "FUTURE_TIME");
    if (s.observedAt && s.endedAt && s.endedAt < s.observedAt) throw new Error("D06_NEGATIVE_INTERVAL");
    if (s.observedAt && m.scope.startedAt.state === "present" && s.observedAt < m.scope.startedAt.value) flag(s.id, "CROSS_EPOCH_INTERVAL");
    if (s.observedAt && s.recordedAt && s.recordedAt < s.observedAt) flag(s.id, "CLOCK_ORDER_CONTRADICTION");
    if (s.observedAt && s.acquiredAt && s.acquiredAt < s.observedAt) flag(s.id, "ACQUISITION_ORDER_CONTRADICTION");
    if (s.calibration === "invalid") flag(s.id, "INVALID_CALIBRATION");
    if (s.conflict === "conflicting" || s.conflict === "contradictory") flag(s.id, s.conflict.toUpperCase());
    if (!classSupport.has(s.class)) flag(s.id, "CLASS_UNSUPPORTED");
    if (s.class === "route" && !s.points.length) flag(s.id, "ROUTE_MISSING");
    if (s.sourceKind === "ai_derived" || s.sourceKind === "ocr_extracted") flag(s.id, "DERIVED_NOT_ORIGINAL");
    if (s.dependency === "derived" || s.dependency === "copied" || s.dependency === "unknown") flag(s.id, "DEPENDENCE_NOT_ORIGINAL");
    const checkMeasurement = (v: z.output<typeof measurement>) => {
      if (v.unit === null) flag(s.id, "UNIT_MISSING");
      else if (v.unit !== unitFor[v.type]) throw new Error("D06_INCOMPATIBLE_UNIT");
      if (v.type === "unsupported") flag(s.id, "MEASUREMENT_UNSUPPORTED");
      if (["distance", "duration", "speed", "pressure", "rpm"].includes(v.type)) positive.parse(v.value);
    };
    if (s.measurement) {
      checkMeasurement(s.measurement);
      if (measurementClass[s.measurement.type] !== s.class) flag(s.id, "MEASUREMENT_CLASS_MISMATCH");
    } else if (["distance", "duration", "speed_observation", "elevation"].includes(s.class)) flag(s.id, "MEASUREMENT_MISSING");
    const samples = new Map<string, string>(), coordinates = new Map<string, string>();
    for (const v of s.samples) {
      checkMeasurement(v.measurement);
      const serialized = serializeResearch(v);
      if (samples.has(v.id) && samples.get(v.id) !== serialized) flag(s.id, "DUPLICATE_SAMPLE_CONFLICT");
      samples.set(v.id, serialized);
      if (!v.observedAt) flag(s.id, "SAMPLE_TIME_MISSING");
      else {
        if (v.observedAt > request.evaluatedAt) flag(s.id, "FUTURE_SAMPLE");
        const key = `${v.observedAt}:${v.measurement.type}:${v.measurement.unit}`;
        if (coordinates.has(key) && coordinates.get(key) !== v.measurement.value) flag(s.id, "SAME_TIME_VALUE_CONFLICT");
        coordinates.set(key, v.measurement.value);
      }
    }
    const positions = new Map<string, string>();
    for (const p of s.points) {
      if (!p.timestamp) flag(s.id, "POINT_TIME_MISSING");
      else {
        if (p.timestamp > request.evaluatedAt) flag(s.id, "FUTURE_POINT");
        if (s.observedAt && p.timestamp < s.observedAt || s.endedAt && p.timestamp > s.endedAt) flag(s.id, "POINT_OUTSIDE_INTERVAL");
        const location = `${decimal(p.latitude)}:${decimal(p.longitude)}`;
        if (positions.has(p.timestamp) && positions.get(p.timestamp) !== location) flag(s.id, "GPS_TRACE_CONFLICT");
        positions.set(p.timestamp, location);
      }
    }
  }
  // Compare only same measurement/time/unit. Different times/units are not a
  // conflict-resolution rule; reported disagreements remain unresolved.
  const groups = new Map<string, typeof sources>();
  for (const s of byId.values()) if (s.measurement && s.observedAt) {
    const key = serializeResearch([s.motorcycleId, s.ownershipEpoch, s.observedAt, s.measurement.type, s.measurement.unit]);
    const group = groups.get(key) ?? []; group.push(s); groups.set(key, group);
  }
  for (const group of groups.values()) if (new Set(group.map((s) => s.measurement!.value)).size > 1)
    for (const s of group) flag(s.id, "SOURCE_VALUE_CONFLICT");
  const recordGroups = new Map<string, typeof sources>();
  const traces = new Map<string, { ids: Set<string>; positions: Set<string> }>();
  for (const s of byId.values()) {
    if (s.dependency === "original_record") {
      const key = serializeResearch([s.collection, s.recordId, s.class]);
      const group = recordGroups.get(key) ?? []; group.push(s); recordGroups.set(key, group);
    }
    for (const p of s.points) if (p.timestamp) {
      const key = serializeResearch([s.motorcycleId, s.ownershipEpoch, p.timestamp]);
      const trace = traces.get(key) ?? { ids: new Set<string>(), positions: new Set<string>() };
      trace.ids.add(s.id); trace.positions.add(`${decimal(p.latitude)}:${decimal(p.longitude)}`); traces.set(key, trace);
    }
  }
  for (const group of recordGroups.values()) {
    if (new Set(group.map((s) => serializeResearch([s.sourceKind, s.providerId, s.deviceId, s.sourceVersion]))).size > 1)
      for (const s of group) flag(s.id, "SOURCE_METADATA_CONFLICT");
  }
  for (const trace of traces.values()) if (trace.positions.size > 1)
    for (const id of trace.ids) flag(id, "GPS_TRACE_CONFLICT");
  const reasonsFor = (id: string, seen = new Set<string>()): string[] => {
    if (seen.has(id)) return [];
    seen.add(id);
    const s = byId.get(id);
    if (!s) return ["SOURCE_MISSING"];
    return [...diagnostics.get(id)!, ...s.lineage.flatMap((parent) => reasonsFor(parent, seen))];
  };
  const assessments = request.requests.map((r) => {
    const reasons = new Set<string>();
    if (r.status !== "available") reasons.add(`DECLARED_${r.status.toUpperCase()}`);
    if (!r.sourceRefs.length) reasons.add("SOURCE_MISSING");
    for (const id of r.sourceRefs) {
      const s = byId.get(id);
      if (s && s.class !== r.class) reasons.add("SOURCE_CLASS_MISMATCH");
      reasonsFor(id).forEach((reason) => reasons.add(reason));
    }
    return { key: r.key, class: r.class, declaredStatus: r.status, metadataEligible: reasons.size === 0,
      reasons: [...reasons].sort(), independenceBenefit: false };
  }).sort((a, b) => a.key < b.key ? -1 : a.key > b.key ? 1 : 0);
  return {
    schemaVersion: "health-usage-d06/1", manifestHash: input.hash, evaluatedAt: request.evaluatedAt,
    requestHash: createHash("sha256").update(serializeResearch(request)).digest("hex"),
    classes: usageClasses.map((className) => ({ class: className, support: classSupport.has(className) ? "recorded_context_only" : "unsupported" })),
    assessments,
    provenance: [...byId.values()].map((s) => ({
      sourceId: s.id, recordId: s.recordId, collection: s.collection, sourceKind: s.sourceKind,
      providerId: s.providerId, deviceId: s.deviceId, motorcycleId: s.motorcycleId,
      ownershipEpoch: s.ownershipEpoch, configurationId: s.configurationId, configurationRevision: s.configurationRevision,
      acquiredAt: s.acquiredAt, observedAt: s.observedAt, recordedAt: s.recordedAt, effectiveAt: s.effectiveAt,
      sourceVersion: s.sourceVersion, calibration: s.calibration, lineage: [...new Set(s.lineage)].sort(),
      precision: s.precision, privacy: s.privacy, conflict: s.conflict,
      measurementType: s.measurement?.type ?? null, unit: s.measurement?.unit ?? null,
      authority: "not_established", verification: "unverified",
      representation: s.sourceKind === "owner_entered" ? "reported_claim" :
        s.sourceKind === "ai_derived" || s.sourceKind === "ocr_extracted" ? "derived_interpretation" : "recorded_report",
      reasons: [...new Set(reasonsFor(s.id))].sort(),
    })).sort((a, b) => a.sourceId < b.sourceId ? -1 : a.sourceId > b.sourceId ? 1 : 0),
    odometer: odometerAuthority({ id: m.motorcycle.id, currentMileage: m.mileage.value.state === "present" ? m.mileage.value.value : null }, "motorcycle"),
    rideDistanceAuthority: odometerAuthority({ motorcycleId: m.motorcycle.id }, "ride"),
    physicalCondition: "NOT_ESTABLISHED", physicalValue: null, wear: null, brakeCondition: null, engineCondition: null,
    telemetryAbsence: "unknown", routeAbsence: "unknown", domainContributions: [],
    productionEligibility: "NOT_ESTABLISHED", locationDisclosure: "withheld",
  };
}