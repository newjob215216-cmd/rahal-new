import { validateRawObservation, validateCaptureEvent } from '../contracts.ts';
import { dataObject, type RawEvidenceLimits } from '../serialization.ts';
import { insist, TRANSPORT, type Envelope, type ParserLimits } from './model.ts';
import { parseJson } from './jsonParser.ts';
export { TRANSPORT };

const common = ['schemaVersion', 'serialization', 'kind', 'scope', 'acquisitionSessionId', 'streamId', 'sequence'];
const tail = ['receivedAt', 'capabilitySnapshot', 'captureDiagnostics'];
const orders: Record<string, readonly string[]> = {
  scope: ['ownerAccountId', 'motorcycleId', 'rideId', 'scopeFenceId'],
  receivedAt: ['source', 'clockDomain', 'unit', 'value'],
  capabilitySnapshot: ['permission', 'capability', 'availability'],
  source: ['modality', 'metric', 'adapterId', 'adapterVersion', 'channel'],
  originalPayload: ['serialization', 'value'],
  sourceTimestamp: ['sourcePath', 'presence', 'clockDomain', 'unit'],
  units: ['position', 'accuracy', 'speed', 'heading'],
  acquisitionProvenance: ['sourceReference', 'acquisitionMethod', 'deviceId'],
};
function ordered(obj: Record<string, unknown>, keys: readonly string[]): Record<string, unknown> {
  return Object.fromEntries(keys.filter(k => Object.hasOwn(obj, k)).map(k => [k, obj[k]]));
}
function canonicalObject(value: Record<string, unknown>): Record<string, unknown> {
  const keys = value.kind === 'GPS_POSITION_CALLBACK'
    ? [...common, 'observationId', ...tail, 'source', 'originalPayload', 'sourceTimestamp', 'units', 'coordinateFrame', 'acquisitionProvenance']
    : [...common, 'eventId', ...tail, 'event'];
  const out = ordered(value, keys);
  for (const [key, order] of Object.entries(orders)) {
    if (Object.hasOwn(out, key)) out[key] = ordered(dataObject(out[key]), order);
  }
  if (Array.isArray(out.captureDiagnostics)) {
    out.captureDiagnostics = out.captureDiagnostics.map(d => ordered(dataObject(d), ['code', 'path']));
  }
  return out;
}
export function equalBytes(a: Uint8Array, b: Uint8Array): boolean {
  return a.length === b.length && a.every((v, i) => v === b[i]);
}
function validateWithoutRepair(input: unknown, limits: RawEvidenceLimits): Envelope {
  const obj = dataObject(input);
  const valid = obj.kind === 'GPS_POSITION_CALLBACK'
    ? validateRawObservation(input, limits) : validateCaptureEvent(input, limits);
  // Metadata insertion order is insignificant; payload arrays remain positional.
  const before = stringify(canonicalObject(obj));
  const after = stringify(canonicalObject(valid as unknown as Record<string, unknown>));
  insist(before === after, 'CONTENT_REPAIR_REQUIRED');
  return valid;
}
function stringify(value: unknown): string {
  return JSON.stringify(value, (_key, v) => {
    insist(!Object.is(v, -0), 'NEGATIVE_ZERO_METADATA');
    return v;
  });
}
export function encodeEnvelope(input: unknown, raw: RawEvidenceLimits): Uint8Array {
  const valid = validateWithoutRepair(input, raw);
  return new TextEncoder().encode(stringify(canonicalObject(valid as unknown as Record<string, unknown>)));
}
export function decodeEnvelope(bytes: Uint8Array, raw: RawEvidenceLimits, parser: ParserLimits): Envelope {
  const parsed = parseJson(bytes, parser);
  const valid = validateWithoutRepair(parsed, raw);
  insist(equalBytes(bytes, encodeEnvelope(valid, raw)), 'NONCANONICAL_STORAGE');
  return valid;
}
export function recordId(record: Envelope): string {
  return record.kind === 'GPS_POSITION_CALLBACK' ? record.observationId : record.eventId;
}
