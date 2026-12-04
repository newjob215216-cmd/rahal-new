import {
  RAW_SERIALIZATION, dataObject, decodeRawValue, encodeRawValue, checkObservationBytes,
  fail, freezeData, validateLimits, type EncodedRawValue, type RawEvidenceLimits, type RawPath,
} from './serialization.ts';
export type { RawEvidenceLimits, RawPath } from './serialization.ts';
export const RAW_SCHEMA_VERSION = 1 as const;
export type RawScope = Readonly<{ ownerAccountId: string; motorcycleId: string; rideId: string; scopeFenceId: string }>;
export type RawReceiptTime = Readonly<{
  source: 'INJECTED_RECEIPT_CLOCK'; clockDomain: 'UNIX_EPOCH'; unit: 'MILLISECONDS'; value: number;
}>;
export type RawSourceTimestamp = Readonly<{
  sourcePath: RawPath;
  presence: 'MISSING' | 'UNDEFINED' | 'EXPLICIT_NULL' | 'PRESENT';
  clockDomain: 'UNIX_EPOCH' | 'MONOTONIC' | 'UNKNOWN';
  unit: 'MILLISECONDS' | 'SECONDS' | 'NANOSECONDS' | 'UNKNOWN';
}>;
export type CapabilitySnapshot = Readonly<{
  permission: 'GRANTED' | 'DENIED' | 'UNDETERMINED' | 'UNKNOWN';
  capability: 'AVAILABLE' | 'UNAVAILABLE' | 'UNKNOWN';
  availability: 'AVAILABLE' | 'UNAVAILABLE' | 'INTERRUPTED' | 'UNKNOWN';
}>;
export type CaptureDiagnostic = Readonly<{
  code: 'SOURCE_TIMESTAMP_MISSING' | 'SOURCE_TIMESTAMP_UNDEFINED' | 'SOURCE_TIMESTAMP_NULL'
    | 'SOURCE_TIMESTAMP_INVALID' | 'SOURCE_CLOCK_UNKNOWN' | 'SOURCE_UNIT_UNKNOWN'
    | 'SOURCE_UNAVAILABLE' | 'PERMISSION_DENIED' | 'CAPTURE_INTERRUPTED';
  path: RawPath;
}>;
type Identity = Readonly<{ acquisitionSessionId: string; streamId: string; sequence: number }>;
type Base = Readonly<{
  schemaVersion: 1; serialization: typeof RAW_SERIALIZATION;
  scope: RawScope; acquisitionSessionId: string; streamId: string; sequence: number;
  receivedAt: RawReceiptTime; capabilitySnapshot: CapabilitySnapshot;
  captureDiagnostics: readonly CaptureDiagnostic[];
}>;
export type RawObservation = Base & Readonly<{
  kind: 'GPS_POSITION_CALLBACK'; observationId: string;
  source: Readonly<{
    modality: 'GPS'; metric: 'POSITION'; adapterId: string; adapterVersion: string;
    channel: 'FOREGROUND_EXPO_LOCATION' | 'BACKGROUND_EXPO_LOCATION' | 'WEB_GEOLOCATION';
  }>;
  originalPayload: EncodedRawValue;
  sourceTimestamp: RawSourceTimestamp;
  units: Readonly<{
    position: 'WGS84_DEGREES' | 'UNKNOWN'; accuracy: 'METERS' | 'UNKNOWN';
    speed: 'METERS_PER_SECOND' | 'UNKNOWN'; heading: 'DEGREES_CLOCKWISE_FROM_NORTH' | 'UNKNOWN';
  }>;
  coordinateFrame: 'WGS84_GEODETIC_LAT_LON' | 'UNKNOWN';
  acquisitionProvenance: Readonly<{ sourceReference: string | null; acquisitionMethod: string | null; deviceId?: string | null }>;
}>;
export type CaptureEvent = Base & Readonly<{
  kind: 'CAPTURE_EVENT'; eventId: string;
  event: 'SESSION_STARTED' | 'SESSION_CLOSED' | 'PERMISSION_CHANGED' | 'SOURCE_UNAVAILABLE'
    | 'CAPTURE_INTERRUPTED' | 'CLOCK_DISCONTINUITY' | 'CAPTURE_FAILED';
}>;
export type RawObservationDraft = Omit<RawObservation, 'receivedAt'>;
const diagnostics = ['SOURCE_TIMESTAMP_MISSING', 'SOURCE_TIMESTAMP_UNDEFINED', 'SOURCE_TIMESTAMP_NULL',
  'SOURCE_TIMESTAMP_INVALID', 'SOURCE_CLOCK_UNKNOWN', 'SOURCE_UNIT_UNKNOWN', 'SOURCE_UNAVAILABLE',
  'PERMISSION_DENIED', 'CAPTURE_INTERRUPTED'] as const;
function shape(v: unknown, required: readonly string[], optional: readonly string[] = [], path: RawPath = []) {
  const obj = dataObject(v, path);
  for (const key of required) if (!Object.hasOwn(obj, key)) fail('MISSING_FIELD', [...path, key]);
  for (const key of Object.keys(obj)) if (![...required, ...optional].includes(key)) fail('UNEXPECTED_FIELD', [...path, key]);
  return obj;
}
function id(value: unknown, path: RawPath): string {
  if (typeof value !== 'string' || !value.trim().length || /[\u0000-\u001f\u007f]/u.test(value)) fail('INVALID_IDENTIFIER', path);
  return value;
}
function choice<T extends string | number>(value: unknown, values: readonly T[], path: RawPath): T {
  if (!values.includes(value as T)) fail('INVALID_ENUM', path);
  return value as T;
}
function sequence(value: unknown): number {
  if (!Number.isSafeInteger(value) || (value as number) <= 0) fail('INVALID_SEQUENCE', ['sequence']);
  return value as number;
}
/** Tuple JSON is injective for strings + positive safe integers; no delimiter ambiguity. */
export function observationIdentity(session: string, stream: string, seq: number): string {
  return `raw-observation:v1:${JSON.stringify([id(session, ['acquisitionSessionId']), id(stream, ['streamId']), sequence(seq)])}`;
}
export function captureEventIdentity(session: string, stream: string, seq: number): string {
  return `raw-event:v1:${JSON.stringify([id(session, ['acquisitionSessionId']), id(stream, ['streamId']), sequence(seq)])}`;
}
function pathValue(value: unknown, limits: RawEvidenceLimits, location: RawPath): RawPath {
  const cloned = decodeRawValue(encodeRawValue(value, limits), limits);
  if (!Array.isArray(cloned) || !cloned.length || Object.keys(cloned).length !== cloned.length) fail('INVALID_PATH', location);
  for (const part of cloned) {
    if (typeof part === 'string' ? !/^[A-Za-z_$][A-Za-z0-9_$-]*$/.test(part)
      : !Number.isSafeInteger(part) || part < 0) fail('INVALID_PATH', location);
  }
  return cloned;
}
function diagnosticList(value: unknown, limits: RawEvidenceLimits): CaptureDiagnostic[] {
  // This also bounds arrays/objects and rejects accessors before iteration.
  const cloned = decodeRawValue(encodeRawValue(value, limits), limits);
  if (!Array.isArray(cloned) || Object.keys(cloned).length !== cloned.length) fail('INVALID_DIAGNOSTICS', ['captureDiagnostics']);
  return cloned.map((v, i) => {
    const obj = shape(v, ['code', 'path'], [], ['captureDiagnostics', i]);
    return { code: choice(obj.code, diagnostics, ['captureDiagnostics', i, 'code']),
      path: pathValue(obj.path, limits, ['captureDiagnostics', i, 'path']) };
  });
}
function base(obj: Record<string, unknown>, limits: RawEvidenceLimits): Base {
  choice(obj.schemaVersion, [1], ['schemaVersion']);
  choice(obj.serialization, [RAW_SERIALIZATION], ['serialization']);
  const s = shape(obj.scope, ['ownerAccountId', 'motorcycleId', 'rideId', 'scopeFenceId'], [], ['scope']);
  const scope = Object.fromEntries(Object.keys(s).map(key => [key, id(s[key], ['scope', key])])) as RawScope;
  const time = shape(obj.receivedAt, ['source', 'clockDomain', 'unit', 'value'], [], ['receivedAt']);
  choice(time.source, ['INJECTED_RECEIPT_CLOCK'], ['receivedAt', 'source']);
  choice(time.clockDomain, ['UNIX_EPOCH'], ['receivedAt', 'clockDomain']);
  choice(time.unit, ['MILLISECONDS'], ['receivedAt', 'unit']);
  if (!Number.isSafeInteger(time.value) || (time.value as number) <= 0) fail('INVALID_RECEIPT_TIME', ['receivedAt', 'value']);
  const cap = shape(obj.capabilitySnapshot, ['permission', 'capability', 'availability'], [], ['capabilitySnapshot']);
  return {
    schemaVersion: 1, serialization: RAW_SERIALIZATION, scope,
    acquisitionSessionId: id(obj.acquisitionSessionId, ['acquisitionSessionId']),
    streamId: id(obj.streamId, ['streamId']), sequence: sequence(obj.sequence),
    receivedAt: { source: 'INJECTED_RECEIPT_CLOCK', clockDomain: 'UNIX_EPOCH', unit: 'MILLISECONDS', value: time.value as number },
    capabilitySnapshot: {
      permission: choice(cap.permission, ['GRANTED', 'DENIED', 'UNDETERMINED', 'UNKNOWN'], ['capabilitySnapshot', 'permission']),
      capability: choice(cap.capability, ['AVAILABLE', 'UNAVAILABLE', 'UNKNOWN'], ['capabilitySnapshot', 'capability']),
      availability: choice(cap.availability, ['AVAILABLE', 'UNAVAILABLE', 'INTERRUPTED', 'UNKNOWN'], ['capabilitySnapshot', 'availability']),
    },
    captureDiagnostics: diagnosticList(obj.captureDiagnostics, limits),
  };
}
const baseKeys = ['schemaVersion', 'serialization', 'kind', 'scope', 'acquisitionSessionId', 'streamId',
  'sequence', 'receivedAt', 'capabilitySnapshot', 'captureDiagnostics'];
function identityMatches(obj: Record<string, unknown>, b: Identity, event: boolean) {
  const key = event ? 'eventId' : 'observationId';
  const expected = (event ? captureEventIdentity : observationIdentity)(b.acquisitionSessionId, b.streamId, b.sequence);
  if (obj[key] !== expected) fail('IDENTITY_MISMATCH', [key]);
  return expected;
}
export function validateRawObservation(input: unknown, inputLimits: RawEvidenceLimits): RawObservation {
  const limits = validateLimits(inputLimits);
  const obj = shape(input, [...baseKeys, 'observationId', 'source', 'originalPayload', 'sourceTimestamp',
    'units', 'coordinateFrame', 'acquisitionProvenance']);
  choice(obj.kind, ['GPS_POSITION_CALLBACK'], ['kind']);
  const b = base(obj, limits);
  const observationId = identityMatches(obj, b, false);
  const src = shape(obj.source, ['modality', 'metric', 'adapterId', 'adapterVersion', 'channel'], [], ['source']);
  const source: RawObservation['source'] = {
    modality: choice(src.modality, ['GPS'], ['source', 'modality']),
    metric: choice(src.metric, ['POSITION'], ['source', 'metric']),
    adapterId: id(src.adapterId, ['source', 'adapterId']), adapterVersion: id(src.adapterVersion, ['source', 'adapterVersion']),
    channel: choice(src.channel, ['FOREGROUND_EXPO_LOCATION', 'BACKGROUND_EXPO_LOCATION', 'WEB_GEOLOCATION'], ['source', 'channel']),
  };
  const decoded = decodeRawValue(obj.originalPayload, limits);
  const originalPayload = encodeRawValue(decoded, limits);
  const ts = shape(obj.sourceTimestamp, ['sourcePath', 'presence', 'clockDomain', 'unit'], [], ['sourceTimestamp']);
  const sourcePath = pathValue(ts.sourcePath, limits, ['sourceTimestamp', 'sourcePath']);
  const sourceTimestamp: RawSourceTimestamp = {
    sourcePath, presence: choice(ts.presence, ['MISSING', 'UNDEFINED', 'EXPLICIT_NULL', 'PRESENT'], ['sourceTimestamp', 'presence']),
    clockDomain: choice(ts.clockDomain, ['UNIX_EPOCH', 'MONOTONIC', 'UNKNOWN'], ['sourceTimestamp', 'clockDomain']),
    unit: choice(ts.unit, ['MILLISECONDS', 'SECONDS', 'NANOSECONDS', 'UNKNOWN'], ['sourceTimestamp', 'unit']),
  };
  let found: unknown = decoded;
  let exists = true;
  for (const part of sourcePath) {
    if (found === null || typeof found !== 'object' || !Object.hasOwn(found, part)) { exists = false; break; }
    found = Object.getOwnPropertyDescriptor(found, part)!.value;
  }
  const actual = !exists ? 'MISSING' : found === undefined ? 'UNDEFINED' : found === null ? 'EXPLICIT_NULL' : 'PRESENT';
  if (actual !== sourceTimestamp.presence) fail('TIMESTAMP_PRESENCE_MISMATCH', ['sourceTimestamp', 'presence']);
  const generated: CaptureDiagnostic[] = [];
  const add = (code: CaptureDiagnostic['code']) => generated.push({ code, path: [...sourcePath] });
  if (actual !== 'PRESENT') {
    add(actual === 'MISSING' ? 'SOURCE_TIMESTAMP_MISSING' : actual === 'UNDEFINED' ? 'SOURCE_TIMESTAMP_UNDEFINED' : 'SOURCE_TIMESTAMP_NULL');
  } else if (typeof found !== 'number' || !Number.isFinite(found)
    || (sourceTimestamp.clockDomain === 'UNIX_EPOCH' ? found <= 0 : found < 0)) add('SOURCE_TIMESTAMP_INVALID');
  if (sourceTimestamp.clockDomain === 'UNKNOWN') add('SOURCE_CLOCK_UNKNOWN');
  if (sourceTimestamp.unit === 'UNKNOWN') add('SOURCE_UNIT_UNKNOWN');
  const u = shape(obj.units, ['position', 'accuracy', 'speed', 'heading'], [], ['units']);
  const prov = shape(obj.acquisitionProvenance, ['sourceReference', 'acquisitionMethod'], ['deviceId'], ['acquisitionProvenance']);
  const provenance: Record<string, string | null> = {};
  for (const key of Object.keys(prov)) {
    if (prov[key] !== null && typeof prov[key] !== 'string') fail('INVALID_PROVENANCE', ['acquisitionProvenance', key]);
    provenance[key] = prov[key] as string | null;
  }
  const combined = [...b.captureDiagnostics];
  for (const d of generated) if (!combined.some(v => v.code === d.code && JSON.stringify(v.path) === JSON.stringify(d.path))) combined.push(d);
  // Revalidate generated diagnostics against the same caller-supplied bounds.
  const result: RawObservation = {
    ...b, kind: 'GPS_POSITION_CALLBACK', observationId, source, originalPayload, sourceTimestamp,
    units: {
      position: choice(u.position, ['WGS84_DEGREES', 'UNKNOWN'], ['units', 'position']),
      accuracy: choice(u.accuracy, ['METERS', 'UNKNOWN'], ['units', 'accuracy']),
      speed: choice(u.speed, ['METERS_PER_SECOND', 'UNKNOWN'], ['units', 'speed']),
      heading: choice(u.heading, ['DEGREES_CLOCKWISE_FROM_NORTH', 'UNKNOWN'], ['units', 'heading']),
    },
    coordinateFrame: choice(obj.coordinateFrame, ['WGS84_GEODETIC_LAT_LON', 'UNKNOWN'], ['coordinateFrame']),
    acquisitionProvenance: provenance as RawObservation['acquisitionProvenance'],
    captureDiagnostics: diagnosticList(combined, limits),
  };
  checkObservationBytes(result, limits);
  return freezeData(result);
}
export function createRawObservation(draft: RawObservationDraft, receiptClock: () => number, limits: RawEvidenceLimits): RawObservation {
  validateLimits(limits); // Missing resource policy fails before invoking a caller clock.
  const obj = dataObject(draft);
  if (Object.hasOwn(obj, 'receivedAt')) fail('UNEXPECTED_FIELD', ['receivedAt']);
  let value: number;
  try { value = receiptClock(); } catch { return fail('RECEIPT_CLOCK_FAILED', ['receivedAt']); }
  return validateRawObservation({ ...obj, receivedAt: {
    source: 'INJECTED_RECEIPT_CLOCK', clockDomain: 'UNIX_EPOCH', unit: 'MILLISECONDS', value,
  } }, limits);
}
export function validateCaptureEvent(input: unknown, inputLimits: RawEvidenceLimits): CaptureEvent {
  const limits = validateLimits(inputLimits);
  const obj = shape(input, [...baseKeys, 'eventId', 'event']);
  choice(obj.kind, ['CAPTURE_EVENT'], ['kind']);
  const b = base(obj, limits);
  const result: CaptureEvent = {
    ...b, kind: 'CAPTURE_EVENT', eventId: identityMatches(obj, b, true),
    event: choice(obj.event, ['SESSION_STARTED', 'SESSION_CLOSED', 'PERMISSION_CHANGED', 'SOURCE_UNAVAILABLE',
      'CAPTURE_INTERRUPTED', 'CLOCK_DISCONTINUITY', 'CAPTURE_FAILED'], ['event']),
  };
  checkObservationBytes(result, limits);
  return freezeData(result);
}
