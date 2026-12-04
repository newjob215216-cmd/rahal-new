import { sha256 } from '@noble/hashes/sha256';

/**
 * Unconnected, synchronous evidence inventory. No acquisition, filtering, physics,
 * persistence, authenticity verification or component/Health attribution.
 *
 * Source fields mirror local FinalizedRide (activeRide.ts), but allow explicit
 * partial evidence. This module deliberately imports neither that runtime nor GPS
 * filtering: supplied route points are recorded accepted-GPS evidence, not points
 * independently accepted/verified by this evaluator.
 *
 * Canonicalization RAHAL_CANONICAL_JSON_V1:
 * - plain JSON objects; own enumerable data properties, keys sorted by UTF-16
 *   code unit order; dense arrays retain order and duplicates;
 * - JSON string escaping, no Unicode normalization; reject unpaired surrogates;
 * - finite numbers encoded by ECMAScript JSON.stringify (shortest round-trip);
 *   reject -0, NaN/Infinity, unsafe integers, undefined, accessors, symbols,
 *   exotic prototypes, cycles and sparse arrays;
 * - omitted keys remain omitted; explicit null remains null, never zero;
 * - units are exact case-sensitive tokens, with no implicit conversion.
 * Fingerprint = SHA-256(UTF-8(canonical({canonicalizationVersion, source: input}))).
 * Event ID separately binds model/contract, identities, representation, fingerprint,
 * event type and declared interval. No processing timestamp or runtime state.
 */
export const RIDE_EVIDENCE_MODEL_ID = 'rahal.ride-intelligence.evidence-summary';
export const RIDE_EVIDENCE_MODEL_VERSION = '1.0.0';
export const RIDE_EVIDENCE_CONTRACT_VERSION = 1;
export const RIDE_SOURCE_REPRESENTATION = 'LOCAL_FINALIZED_RIDE_NUMERIC_MS_V1';
export const RIDE_CANONICALIZATION_VERSION = 'RAHAL_CANONICAL_JSON_V1';

export type EvidenceClassification = 'RECORDED_MEASUREMENT' | 'DETERMINISTIC_DERIVATION'
  | 'EXTERNAL_ESTIMATE' | 'INFERENCE' | 'UNKNOWN';
export type TelemetryModality = 'GPS' | 'ACCELEROMETER' | 'GYROSCOPE' | 'DERIVED_TELEMETRY';
export type TelemetryMetric = 'POSITION' | 'VELOCITY' | 'ACCELERATION' | 'ANGULAR_VELOCITY'
  | 'LEAN_ANGLE' | 'LONGITUDINAL_ACCELERATION' | 'BRAKING_FORCE'
  | 'PHYSICAL_ODOMETER_READING' | 'PHYSICAL_ODOMETER_DELTA';
export type QualityCode = 'MISSING_TELEMETRY' | 'INVALID_SAMPLE' | 'CONFLICTING_TIMESTAMP'
  | 'OUT_OF_ORDER_SAMPLES' | 'PARTIAL_RECORD' | 'SOURCE_MODALITY_UNKNOWN'
  | 'CALIBRATION_UNKNOWN' | 'OBSERVATION_CONTINUITY_UNKNOWN' | 'PROVENANCE_UNKNOWN'
  | 'DUPLICATE_OBSERVATION';
export type Diagnostic = Readonly<{ code: QualityCode; path: string; detail: string }>;
export type AcquisitionProvenance = Readonly<{
  sourceReference: string | null;
  acquisitionMethod: string | null;
  deviceId?: string | null;
}>;
export type CalibrationDeclaration = Readonly<{
  status: 'DECLARED_CALIBRATED' | 'NOT_CALIBRATED' | 'UNKNOWN';
  reference: string | null;
  method: string | null;
}>;
export type TelemetryObservation = Readonly<{
  modality: TelemetryModality | 'UNKNOWN' | null;
  metric: TelemetryMetric | string | null;
  value: number | Readonly<Record<string, number>> | null;
  unit: string | null;
  /** Milliseconds since Unix epoch, strictly positive safe integer, or unknown. */
  sourceTimestamp: number | null;
  sourceReference: string | null;
  evidenceClassification: EvidenceClassification | null;
  acquisitionProvenance: AcquisitionProvenance | null;
  coordinateFrame?: string | null;
  calibration?: CalibrationDeclaration | null;
  externalDerivation?: Readonly<{ modelId: string | null; modelVersion: string | null }> | null;
}>;
export type RideEvidence = Readonly<{
  id: string;
  motorcycleId: string;
  startedAt?: number | null;
  endedAt?: number | null;
  durationSeconds?: number | null;
  distanceKm?: number | null;
  averageSpeedKmh?: number | null;
  route?: readonly Readonly<{
    latitude: number; longitude: number; accuracy: number | null; timestamp: number;
  }>[] | null;
  startLocation?: Readonly<{ latitude: number; longitude: number }> | null;
  endLocation?: Readonly<{ latitude: number; longitude: number }> | null;
}>;
export type RideEvidenceSummaryInput = Readonly<{
  motorcycleId: string;
  rideId: string;
  sourceRepresentation: typeof RIDE_SOURCE_REPRESENTATION;
  rideEvidence: RideEvidence;
  provenance?: AcquisitionProvenance | null;
  telemetry?: Readonly<{ version: 1; records: readonly TelemetryObservation[] }> | null;
}>;

type Json = null | boolean | number | string | Json[] | { [key: string]: Json };
type Row = Record<string, Json>;
export class RideEvidenceContractError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'RideEvidenceContractError';
  }
}
function fail(message: string): never { throw new RideEvidenceContractError(message); }
function validString(value: string): boolean {
  for (let i = 0; i < value.length; i++) {
    const code = value.charCodeAt(i);
    if (code >= 0xd800 && code <= 0xdbff) {
      const next = value.charCodeAt(++i);
      if (!(next >= 0xdc00 && next <= 0xdfff)) return false;
    } else if (code >= 0xdc00 && code <= 0xdfff) return false;
  }
  return true;
}
export function canonicalizeRideEvidence(value: unknown): string {
  const ancestors = new Set<object>();
  function encode(v: unknown): string {
    if (v === null) return 'null';
    if (typeof v === 'boolean') return String(v);
    if (typeof v === 'string') {
      if (!validString(v)) fail('Unpaired Unicode surrogate');
      return JSON.stringify(v);
    }
    if (typeof v === 'number') {
      if (!Number.isFinite(v) || Object.is(v, -0) || (Number.isInteger(v) && !Number.isSafeInteger(v))) {
        fail('Ambiguous canonical number');
      }
      return JSON.stringify(v);
    }
    if (typeof v !== 'object') fail('Unsupported canonical value');
    if (ancestors.has(v)) fail('Cyclic canonical value');
    const array = Array.isArray(v);
    const proto = Object.getPrototypeOf(v);
    if (array ? proto !== Array.prototype : proto !== Object.prototype && proto !== null) {
      fail('Only plain JSON objects and arrays are supported');
    }
    if (Object.getOwnPropertySymbols(v).length) fail('Symbol property');
    const descriptors = Object.getOwnPropertyDescriptors(v);
    for (const [key, d] of Object.entries(descriptors)) {
      if (array && key === 'length') continue;
      if (!d.enumerable || !('value' in d)) fail('Non-JSON property');
    }
    ancestors.add(v);
    let result: string;
    if (array) {
      if (Object.keys(v).length !== v.length) fail('Sparse or extended array');
      const parts: string[] = [];
      for (let i = 0; i < v.length; i++) {
        if (!Object.hasOwn(v, i)) fail('Sparse array');
        parts.push(encode(descriptors[String(i)].value));
      }
      result = `[${parts.join(',')}]`;
    } else {
      result = `{${Object.keys(v).sort().map(key => `${encode(key)}:${encode(descriptors[key].value)}`).join(',')}}`;
    }
    ancestors.delete(v);
    return result;
  }
  return encode(value);
}
/** UTF-8 and digest are provided by pinned pure-JS @noble/hashes, never native APIs. */
export function rideEvidenceSha256(text: string): string {
  if (!validString(text)) fail('Unpaired Unicode surrogate');
  return Array.from(sha256(text), byte => byte.toString(16).padStart(2, '0')).join('');
}
function row(value: Json | undefined): value is Row {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}
function text(value: Json | undefined): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}
function timestamp(value: Json | undefined): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value > 0;
}
function nonnegative(value: Json | undefined): value is number {
  return typeof value === 'number' && value >= 0;
}
function provenanceKnown(value: Json | undefined): boolean {
  return row(value) && text(value.sourceReference) && text(value.acquisitionMethod);
}
function calibrated(value: Json | undefined): boolean {
  return row(value) && value.status === 'DECLARED_CALIBRATED'
    && text(value.reference) && text(value.method);
}
function derivationKnown(value: Json | undefined): boolean {
  return row(value) && text(value.modelId) && text(value.modelVersion);
}
const classifications: readonly string[] = ['RECORDED_MEASUREMENT', 'DETERMINISTIC_DERIVATION',
  'EXTERNAL_ESTIMATE', 'INFERENCE', 'UNKNOWN'];
const modalities: readonly string[] = ['GPS', 'ACCELEROMETER', 'GYROSCOPE', 'DERIVED_TELEMETRY'];
const metricRules: Record<string, { modality: TelemetryModality; units: readonly string[]; keys?: readonly string[]; frame?: boolean }> = {
  POSITION: { modality: 'GPS', units: ['WGS84_DEGREES'], keys: ['latitude', 'longitude'] },
  VELOCITY: { modality: 'GPS', units: ['m/s'], keys: ['x', 'y', 'z'], frame: true },
  ACCELERATION: { modality: 'ACCELEROMETER', units: ['m/s^2', 'g'], keys: ['x', 'y', 'z'], frame: true },
  ANGULAR_VELOCITY: { modality: 'GYROSCOPE', units: ['rad/s', 'deg/s'], keys: ['x', 'y', 'z'], frame: true },
  LEAN_ANGLE: { modality: 'DERIVED_TELEMETRY', units: ['deg', 'rad'], frame: true },
  LONGITUDINAL_ACCELERATION: { modality: 'DERIVED_TELEMETRY', units: ['m/s^2', 'g'], frame: true },
  BRAKING_FORCE: { modality: 'DERIVED_TELEMETRY', units: ['N'], frame: true },
  PHYSICAL_ODOMETER_READING: { modality: 'DERIVED_TELEMETRY', units: ['km', 'm'] },
  PHYSICAL_ODOMETER_DELTA: { modality: 'DERIVED_TELEMETRY', units: ['km', 'm'] },
};
export type RideEventIdentity = Readonly<{
  contractVersion: number; modelId: string; modelVersion: string;
  motorcycleId: string; rideId: string; sourceRepresentation: string;
  sourceFingerprint: string; eventType: 'RIDE_EVIDENCE_SUMMARY';
  interval: Readonly<{ startedAt: number | null; endedAt: number | null }>;
}>;
/** Identity helper permits comparison across future versions; evaluator stays v1.0.0. */
export function deriveRideEvidenceEventId(identity: RideEventIdentity): string {
  return `ride-evidence-summary:sha256:${rideEvidenceSha256(canonicalizeRideEvidence({
    canonicalizationVersion: RIDE_CANONICALIZATION_VERSION, identity,
  }))}`;
}
function deepFreeze<T>(value: T): Readonly<T> {
  if (value !== null && typeof value === 'object') {
    Object.values(value).forEach(deepFreeze);
    Object.freeze(value);
  }
  return value;
}

/**
 * Identity/envelope/canonical errors reject the input. Representable incomplete or
 * invalid observations remain in the detached inventory with indexed diagnostics;
 * validation is never physical verification. Arrays are never sorted/deduplicated.
 */
export function evaluateRideEvidenceSummary(input: RideEvidenceSummaryInput) {
  // Canonical snapshot is detached from caller-owned objects before any evaluation.
  const sourceCanonical = canonicalizeRideEvidence(input);
  const source = JSON.parse(sourceCanonical) as Row;
  if (!row(source) || !text(source.motorcycleId) || !text(source.rideId)) fail('Exact identity required');
  if (source.sourceRepresentation !== RIDE_SOURCE_REPRESENTATION) fail('Unsupported source representation');
  if (!row(source.rideEvidence)) fail('Local finalized-ride evidence required');
  const ride = source.rideEvidence;
  if (ride.id !== source.rideId || ride.motorcycleId !== source.motorcycleId) fail('Ride identity mismatch');
  for (const key of ['startedAt', 'endedAt']) {
    if (ride[key] != null && typeof ride[key] !== 'number') fail('Local ride timestamps must be numeric milliseconds');
  }
  if (ride.route != null && !Array.isArray(ride.route)) fail('Route must be array, null or absent');
  if (source.telemetry != null && (!row(source.telemetry)
    || source.telemetry.version !== 1 || !Array.isArray(source.telemetry.records))) fail('Unsupported telemetry envelope');

  const diagnostics: Diagnostic[] = [];
  const add = (code: QualityCode, path: string, detail: string) => diagnostics.push({ code, path, detail });
  // Validate supplied metadata shapes independently of whether their content is
  // known/required for a particular classification. Never rewrite the source.
  function invalidMetadata(
    value: Json | undefined, path: string, fields: readonly string[], optionalFields: readonly string[] = [],
  ): boolean {
    if (value == null) return false; // Entire optional metadata may be absent/null.
    if (!row(value)) {
      add('INVALID_SAMPLE', path, 'Supplied metadata must be an object or null');
      return true;
    }
    let invalid = false;
    for (const field of [...fields, ...optionalFields]) {
      if (optionalFields.includes(field) && !Object.hasOwn(value, field)) continue;
      if (value[field] !== null && typeof value[field] !== 'string') {
        add('INVALID_SAMPLE', `${path}.${field}`, 'Declared metadata field must be a string or null');
        invalid = true;
      }
    }
    return invalid;
  }
  invalidMetadata(
    source.provenance, 'provenance', ['sourceReference', 'acquisitionMethod'], ['deviceId'],
  );
  add('OBSERVATION_CONTINUITY_UNKNOWN', '$', 'Sampling completeness and physical continuity are not verified');
  if (!provenanceKnown(source.provenance)) add('PROVENANCE_UNKNOWN', 'provenance', 'Acquisition provenance unavailable or incomplete');
  const interval = {
    startedAt: timestamp(ride.startedAt) ? ride.startedAt : null,
    endedAt: timestamp(ride.endedAt) ? ride.endedAt : null,
  };
  for (const key of ['startedAt', 'endedAt'] as const) {
    if (ride[key] == null) add('PARTIAL_RECORD', `rideEvidence.${key}`, 'Recorded interval endpoint unknown');
    else if (!timestamp(ride[key])) add('INVALID_SAMPLE', `rideEvidence.${key}`, 'Invalid Unix millisecond timestamp');
  }
  if (interval.startedAt !== null && interval.endedAt !== null && interval.endedAt < interval.startedAt) {
    add('CONFLICTING_TIMESTAMP', 'rideEvidence', 'Recorded end precedes start; not repaired');
  }
  const totals: { distanceKm: number | null; durationSeconds: number | null; averageSpeedKmh: number | null } = {
    distanceKm: null, durationSeconds: null, averageSpeedKmh: null,
  };
  for (const key of ['distanceKm', 'durationSeconds', 'averageSpeedKmh'] as const) {
    const value = ride[key];
    totals[key] = nonnegative(value) ? value : null;
    if (value == null) add('PARTIAL_RECORD', `rideEvidence.${key}`, 'Recorded total unknown');
    else if (!nonnegative(value)) add('INVALID_SAMPLE', `rideEvidence.${key}`, 'Invalid recorded total; retained in source evidence');
  }
  const route = Array.isArray(ride.route) ? ride.route : null;
  const routeStatus = route === null ? 'UNKNOWN' : route.length === 0 ? 'EMPTY' : 'PRESENT';
  if (route === null) add('PARTIAL_RECORD', 'rideEvidence.route', 'Accepted GPS evidence unavailable');
  // Timestamp ordering compares supplied order, including equal-time conflicts.
  const sequences = new Map<string, number>();
  const seen = new Map<string, number>();
  const atTime = new Map<string, string>();
  function inspectSequence(value: Json, index: number, path: string, stream: string, t: Json | undefined, content: Json) {
    const exact = `${stream}:${canonicalizeRideEvidence(value)}`;
    if (seen.has(exact)) add('DUPLICATE_OBSERVATION', path, `Exact duplicate of index ${seen.get(exact)}`);
    else seen.set(exact, index);
    if (!timestamp(t)) return;
    const previous = sequences.get(stream);
    if (previous !== undefined && t < previous) add('OUT_OF_ORDER_SAMPLES', path, 'Source ordering retained');
    sequences.set(stream, t);
    const timeKey = `${stream}:${t}`;
    const encoded = canonicalizeRideEvidence(content);
    if (atTime.has(timeKey) && atTime.get(timeKey) !== encoded) {
      add('CONFLICTING_TIMESTAMP', path, 'Different supplied readings at the same timestamp; no winner selected');
    } else atTime.set(timeKey, encoded);
    if ((interval.startedAt !== null && t < interval.startedAt) || (interval.endedAt !== null && t > interval.endedAt)) {
      add('CONFLICTING_TIMESTAMP', path, 'Observation outside declared ride interval');
    }
  }
  let validRoutePoints = 0;
  route?.forEach((point, index) => {
    const path = `rideEvidence.route[${index}]`;
    const valid = row(point) && typeof point.latitude === 'number' && Math.abs(point.latitude) <= 90
      && typeof point.longitude === 'number' && Math.abs(point.longitude) <= 180
      && timestamp(point.timestamp) && (point.accuracy === null || nonnegative(point.accuracy));
    if (!valid) add('INVALID_SAMPLE', path, 'Invalid supplied GPS point');
    else validRoutePoints++;
    if (row(point)) inspectSequence(point, index, path, 'route', point.timestamp,
      { latitude: point.latitude ?? null, longitude: point.longitude ?? null });
    if (row(point) && point.accuracy == null) add('PARTIAL_RECORD', `${path}.accuracy`, 'GPS accuracy unknown');
  });
  const telemetry = row(source.telemetry) ? source.telemetry : null;
  const records = telemetry && Array.isArray(telemetry.records) ? telemetry.records : null;
  if (records === null || records.length === 0) add('MISSING_TELEMETRY', 'telemetry', 'No supplied telemetry observations');
  const inventory = records?.map((record, index) => {
    const path = `telemetry.records[${index}]`;
    const initial = diagnostics.length;
    if (!row(record)) {
      add('INVALID_SAMPLE', path, 'Observation must be an object');
      return { index, declared: record, authenticity: 'UNVERIFIED' as const, validation: 'INVALID' as const,
        calibration: { declared: null, effectiveStatus: 'NOT_CALIBRATED', verified: false } };
    }
    const required = ['modality', 'metric', 'value', 'unit', 'sourceTimestamp', 'sourceReference',
      'evidenceClassification', 'acquisitionProvenance'];
    for (const field of required) {
      if (record[field] == null) add('PARTIAL_RECORD', `${path}.${field}`, 'Required observation metadata unknown');
    }
    invalidMetadata(record.acquisitionProvenance, `${path}.acquisitionProvenance`,
      ['sourceReference', 'acquisitionMethod'], ['deviceId']);
    invalidMetadata(record.externalDerivation, `${path}.externalDerivation`, ['modelId', 'modelVersion']);
    invalidMetadata(record.calibration, `${path}.calibration`, ['reference', 'method']);
    if (row(record.calibration) && !['DECLARED_CALIBRATED', 'NOT_CALIBRATED', 'UNKNOWN']
      .includes(record.calibration.status as string)) {
      add('INVALID_SAMPLE', `${path}.calibration.status`, 'Unsupported calibration declaration status');
    }
    if (record.coordinateFrame != null && typeof record.coordinateFrame !== 'string') {
      add('INVALID_SAMPLE', `${path}.coordinateFrame`, 'Declared coordinate frame must be a string or null');
    }
    if (!modalities.includes(record.modality as string)) add('SOURCE_MODALITY_UNKNOWN', path, 'Unsupported or unknown source modality');
    const rule = typeof record.metric === 'string' && Object.hasOwn(metricRules, record.metric) ? metricRules[record.metric] : undefined;
    if (!rule || rule.modality !== record.modality || !rule.units.includes(record.unit as string)) {
      add('INVALID_SAMPLE', path, 'Unsupported metric/modality/unit combination; no conversion attempted');
    }
    if (!timestamp(record.sourceTimestamp)) add('INVALID_SAMPLE', `${path}.sourceTimestamp`, 'Invalid or unknown numeric millisecond timestamp');
    if (!classifications.includes(record.evidenceClassification as string)) add('INVALID_SAMPLE', path, 'Unsupported or unknown evidence classification');
    if (!provenanceKnown(record.acquisitionProvenance) || !text(record.sourceReference)) {
      add('PROVENANCE_UNKNOWN', path, 'Observation provenance unavailable or incomplete');
    }
    if (rule?.keys) {
      if (!row(record.value) || Object.keys(record.value).sort().join(',') !== [...rule.keys].sort().join(',')
        || rule.keys.some(key => typeof (record.value as Row)[key] !== 'number')) {
        add('INVALID_SAMPLE', `${path}.value`, 'Required vector/coordinate representation missing or invalid');
      } else if (record.metric === 'POSITION'
        && (Math.abs(record.value.latitude as number) > 90 || Math.abs(record.value.longitude as number) > 180)) {
        add('INVALID_SAMPLE', `${path}.value`, 'GPS coordinates out of range');
      }
    } else if (typeof record.value !== 'number') add('INVALID_SAMPLE', `${path}.value`, 'Scalar value required');
    if (rule?.frame && !text(record.coordinateFrame)) add('PARTIAL_RECORD', `${path}.coordinateFrame`, 'Coordinate frame unknown');
    if (!calibrated(record.calibration)) add('CALIBRATION_UNKNOWN', path, 'No complete calibration declaration; not independently calibrated');
    if (['DETERMINISTIC_DERIVATION', 'EXTERNAL_ESTIMATE', 'INFERENCE'].includes(record.evidenceClassification as string)
      && !derivationKnown(record.externalDerivation)) add('PARTIAL_RECORD', `${path}.externalDerivation`, 'Upstream model identity/version unknown');
    if (record.metric === 'BRAKING_FORCE' && (record.evidenceClassification !== 'RECORDED_MEASUREMENT'
      || !provenanceKnown(record.acquisitionProvenance) || !calibrated(record.calibration))) {
      add('INVALID_SAMPLE', path, 'Braking force requires declared measurement and calibration provenance');
    }
    if ((record.metric === 'PHYSICAL_ODOMETER_READING' || record.metric === 'PHYSICAL_ODOMETER_DELTA')
      && (record.evidenceClassification !== 'RECORDED_MEASUREMENT' || !provenanceKnown(record.acquisitionProvenance)
        || !nonnegative(record.value))) add('INVALID_SAMPLE', path, 'Physical odometer requires nonnegative declared measurement and acquisition provenance');
    const stream = canonicalizeRideEvidence([record.modality ?? null, record.metric ?? null,
      record.sourceReference ?? null, record.acquisitionProvenance ?? null, record.coordinateFrame ?? null]);
    inspectSequence(record, index, path, stream, record.sourceTimestamp, { value: record.value ?? null, unit: record.unit ?? null });
    const local = diagnostics.slice(initial);
    return {
      index, declared: record, authenticity: 'UNVERIFIED' as const,
      validation: local.some(d => d.code === 'INVALID_SAMPLE' || d.code === 'SOURCE_MODALITY_UNKNOWN') ? 'INVALID' as const
        : local.length ? 'PARTIAL' as const : 'VALID_DECLARATION' as const,
      calibration: { declared: record.calibration ?? null,
        effectiveStatus: calibrated(record.calibration) ? 'DECLARED_CALIBRATED' : 'NOT_CALIBRATED', verified: false },
    };
  }) ?? null;
  const sourceFingerprint = rideEvidenceSha256(canonicalizeRideEvidence({
    canonicalizationVersion: RIDE_CANONICALIZATION_VERSION, source,
  }));
  const identity: RideEventIdentity = {
    contractVersion: RIDE_EVIDENCE_CONTRACT_VERSION, modelId: RIDE_EVIDENCE_MODEL_ID,
    modelVersion: RIDE_EVIDENCE_MODEL_VERSION, motorcycleId: source.motorcycleId as string,
    rideId: source.rideId as string, sourceRepresentation: RIDE_SOURCE_REPRESENTATION,
    sourceFingerprint, eventType: 'RIDE_EVIDENCE_SUMMARY', interval,
  };
  return deepFreeze({
    ...identity, eventId: deriveRideEvidenceEventId(identity), canonicalizationVersion: RIDE_CANONICALIZATION_VERSION,
    authenticity: 'UNVERIFIED' as const, sourceEvidence: source,
    recordedTotals: { ...totals, classification: 'RECORDED_FIELDS_NOT_INDEPENDENTLY_VERIFIED' as const,
      distanceUnit: 'km', durationUnit: 's', speedUnit: 'km/h', physicalOdometer: null },
    acceptedGpsEvidence: { status: routeStatus, recordedPointCount: route?.length ?? null,
      structurallyValidPointCount: route === null ? null : validRoutePoints, independentlyVerified: false },
    telemetryEvidence: { version: telemetry === null ? null : 1, records: inventory },
    diagnostics,
  });
}
