import {
  createRawObservation, validateCaptureEvent, observationIdentity, captureEventIdentity,
  type RawObservation, type CaptureEvent, type RawScope, type RawPath, type CaptureDiagnostic,
} from './contracts.ts';
import {
  dataObject, encodeRawValue, decodeRawValue, freezeData, validateLimits, fail, RawEvidenceError,
  type RawEvidenceLimits,
} from './serialization.ts';
import type { RawEvidenceSink, SinkResult, CaptureLease } from './sink.ts';
import { validateGpsSourceDescriptor, type GpsSourceDescriptor } from './gpsSourceDescriptor.ts';

export type GpsClassifiedError = 'PERMISSION_DENIED' | 'SOURCE_UNAVAILABLE' | 'SOURCE_ERROR' | 'CAPTURE_INTERRUPTED';
export type GpsCloseReason = 'CALLER_CLOSED' | 'SCOPE_ENDED' | 'SESSION_ENDED';
export type PositionFieldStatus = 'VALID' | 'FINITE_RANGE_UNKNOWN' | 'MISSING' | 'UNDEFINED'
  | 'EXPLICIT_NULL' | 'MALFORMED' | 'OUT_OF_RANGE';
export type PositionAssessment = Readonly<{ latitude: PositionFieldStatus; longitude: PositionFieldStatus }>;
export type CaptureFailure = Readonly<{
  status: 'CAPTURE_FAILURE';
  stage: 'ADMISSION' | 'CONSTRUCTION';
  code: string;
  path: RawPath;
  limit?: keyof RawEvidenceLimits;
}>;
export type CaptureOutcome<T extends RawObservation | CaptureEvent> = CaptureFailure
  | Readonly<{ status: 'SINK_RESULT'; record: T; sinkResult: SinkResult; position?: PositionAssessment }>
  | Readonly<{ status: 'SINK_FAILURE'; code: 'SINK_EXCEPTION'; record: T; position?: PositionAssessment }>;
export type GpsCaptureOptions = Readonly<{
  sourceDescriptor: GpsSourceDescriptor;
  scope: RawScope;
  acquisitionSessionId: string;
  streamId: string;
  sink: RawEvidenceSink;
  receiptClock: () => number;
  limits: RawEvidenceLimits;
  /** Explicit new-instance starting sequence; default 1. NOT repository resume. */
  initialSequence?: number;
}>;
export interface GpsCaptureAdapter {
  /** Optional lease checks local consistency only, not durable authorization. */
  captureCallback(payload: unknown, lease?: CaptureLease): Promise<CaptureOutcome<RawObservation>>;
  captureSourceError(error: GpsClassifiedError, lease?: CaptureLease): Promise<CaptureOutcome<CaptureEvent>>;
  close(reason: GpsCloseReason): Readonly<{ status: 'CLOSED'; reason: GpsCloseReason }> | CaptureFailure;
}

function shape(input: unknown, required: readonly string[], optional: readonly string[] = []) {
  const obj = dataObject(input);
  for (const k of required) if (!Object.hasOwn(obj, k)) fail('MISSING_FIELD', [k]);
  for (const k of Object.keys(obj)) if (![...required, ...optional].includes(k)) fail('UNEXPECTED_FIELD', [k]);
  return obj;
}
function sinkMethods(input: unknown): RawEvidenceSink {
  try {
    if (input === null || (typeof input !== 'object' && typeof input !== 'function')) fail('INVALID_SINK');
    function method(key: keyof RawEvidenceSink): Function {
      let current: object | null = input as object;
      const visited = new Set<object>();
      while (current !== null) {
        if (visited.has(current)) fail('INVALID_SINK');
        visited.add(current);
        const descriptor = Object.getOwnPropertyDescriptor(current, key);
        if (descriptor) {
          // Never evaluate accessors or bypass a shadowing invalid definition.
          if (!('value' in descriptor) || typeof descriptor.value !== 'function') fail('INVALID_SINK');
          return descriptor.value;
        }
        current = Object.getPrototypeOf(current);
      }
      return fail('INVALID_SINK');
    }
    const appendObservation = method('appendObservation');
    const appendCaptureEvent = method('appendCaptureEvent');
    // Snapshot methods with the original receiver; leave its state untouched.
    // Wrappers avoid bind() reading potentially accessor-backed name/length.
    return {
      appendObservation: (lease, record) => Reflect.apply(appendObservation, input, [lease, record]),
      appendCaptureEvent: (lease, record) => Reflect.apply(appendCaptureEvent, input, [lease, record]),
    };
  } catch {
    // Reflection can throw (including Proxy traps); this is not Proxy qualification.
    return fail('INVALID_SINK');
  }
}
function scopeOf(input: unknown): RawScope {
  const obj = shape(input, ['ownerAccountId', 'motorcycleId', 'rideId', 'scopeFenceId']);
  for (const value of Object.values(obj)) {
    if (typeof value !== 'string') fail('INVALID_SCOPE');
    observationIdentity(value, 'scope-validation', 1); // Same identifier rules as Phase 1.
  }
  return Object.freeze({ ...obj }) as RawScope;
}
function leaseOf(input: unknown): CaptureLease {
  const obj = shape(input, ['scope', 'acquisitionSessionId', 'streamId']);
  observationIdentity(obj.acquisitionSessionId as string, obj.streamId as string, 1);
  return freezeData({ scope: scopeOf(obj.scope),
    acquisitionSessionId: obj.acquisitionSessionId as string, streamId: obj.streamId as string });
}
function failure(error: unknown, stage: CaptureFailure['stage']): CaptureFailure {
  // Never retain arbitrary Error messages, payload values or provider errors.
  return Object.freeze(error instanceof RawEvidenceError
    ? { status: 'CAPTURE_FAILURE', stage, code: error.code, path: error.path, ...(error.limit ? { limit: error.limit } : {}) }
    : { status: 'CAPTURE_FAILURE', stage, code: 'CONSTRUCTION_FAILED', path: Object.freeze([]) });
}
function at(payload: unknown, path: RawPath): { exists: boolean; value: unknown } {
  let value = payload;
  for (const part of path) {
    if (value === null || typeof value !== 'object' || !Object.hasOwn(value, part)) return { exists: false, value: undefined };
    value = Object.getOwnPropertyDescriptor(value, part)!.value;
  }
  return { exists: true, value };
}
function coordinate(payload: unknown, path: RawPath, range: number, knownFrame: boolean): PositionFieldStatus {
  const field = at(payload, path);
  if (!field.exists) return 'MISSING';
  if (field.value === undefined) return 'UNDEFINED';
  if (field.value === null) return 'EXPLICIT_NULL';
  if (typeof field.value !== 'number' || !Number.isFinite(field.value)) return 'MALFORMED';
  if (!knownFrame) return 'FINITE_RANGE_UNKNOWN';
  return Math.abs(field.value) > range ? 'OUT_OF_RANGE' : 'VALID';
}
const eventMapping = {
  PERMISSION_DENIED: { event: 'PERMISSION_CHANGED', diagnostic: 'PERMISSION_DENIED' },
  SOURCE_UNAVAILABLE: { event: 'SOURCE_UNAVAILABLE', diagnostic: 'SOURCE_UNAVAILABLE' },
  SOURCE_ERROR: { event: 'CAPTURE_FAILED', diagnostic: null },
  CAPTURE_INTERRUPTED: { event: 'CAPTURE_INTERRUPTED', diagnostic: 'CAPTURE_INTERRUPTED' },
} as const;

/**
 * Pure disconnected boundary. No listeners, native services, queue or retry.
 * Invalid factory configuration throws RawEvidenceError; invocation failures
 * are structured outcomes. All admitted callbacks/events consume one sequence,
 * including later construction/sink failures: gaps are allowed, reuse is not.
 * Closing admission does not cancel already submitted independent sink calls.
 */
export function createGpsCaptureAdapter(options: GpsCaptureOptions): GpsCaptureAdapter {
  const obj = shape(options, ['sourceDescriptor', 'scope', 'acquisitionSessionId', 'streamId',
    'sink', 'receiptClock', 'limits'], ['initialSequence']);
  const limits = validateLimits(obj.limits);
  const lease = leaseOf({ scope: obj.scope, acquisitionSessionId: obj.acquisitionSessionId, streamId: obj.streamId });
  const descriptor = validateGpsSourceDescriptor(obj.sourceDescriptor);
  const { appendObservation, appendCaptureEvent } = sinkMethods(obj.sink);
  if (typeof obj.receiptClock !== 'function') fail('INVALID_RECEIPT_CLOCK');
  const receiptClock = obj.receiptClock as () => number;
  let next: number | null = Object.hasOwn(obj, 'initialSequence') ? obj.initialSequence as number : 1;
  observationIdentity(lease.acquisitionSessionId, lease.streamId, next);
  let closed: Readonly<{ status: 'CLOSED'; reason: GpsCloseReason }> | undefined;

  function admit(supplied: CaptureLease | undefined): number {
    if (closed) fail('SESSION_CLOSED');
    if (supplied !== undefined) {
      let candidate: CaptureLease;
      try { candidate = leaseOf(supplied); } catch { return fail('INVALID_LEASE'); }
      if (candidate.acquisitionSessionId !== lease.acquisitionSessionId || candidate.streamId !== lease.streamId
        || Object.keys(lease.scope).some(k => candidate.scope[k as keyof RawScope] !== lease.scope[k as keyof RawScope])) fail('STALE_SCOPE');
    }
    if (next === null) fail('SEQUENCE_EXHAUSTED');
    const seq = next;
    next = seq === Number.MAX_SAFE_INTEGER ? null : seq + 1;
    return seq; // Before any clock, codec or await; synchronous invocation order.
  }
  async function submit<T extends RawObservation | CaptureEvent>(record: T,
    append: (lease: CaptureLease, record: T) => Promise<SinkResult>, position?: PositionAssessment): Promise<CaptureOutcome<T>> {
    try {
      const sinkResult = await append(lease, record);
      // Sink results belong to the injected boundary. Do not mutate/freeze them.
      return Object.freeze({ status: 'SINK_RESULT', record, sinkResult, ...(position ? { position } : {}) });
    } catch {
      return Object.freeze({ status: 'SINK_FAILURE', code: 'SINK_EXCEPTION', record, ...(position ? { position } : {}) });
    }
  }
  return Object.freeze({
    async captureCallback(payload: unknown, supplied?: CaptureLease): Promise<CaptureOutcome<RawObservation>> {
      let seq: number;
      try { seq = admit(supplied); } catch (error) { return failure(error, 'ADMISSION'); }
      let record: RawObservation;
      let position: PositionAssessment;
      try {
        const originalPayload = encodeRawValue(payload, limits);
        const decoded = decodeRawValue(originalPayload, limits);
        // Restrict admission to ordinary raw callback-shaped records, not scalar
        // roots or platform instances. Missing/malformed fields still survive.
        dataObject(decoded);
        const ts = at(decoded, descriptor.timestamp.sourcePath);
        const presence = !ts.exists ? 'MISSING' : ts.value === undefined ? 'UNDEFINED' : ts.value === null ? 'EXPLICIT_NULL' : 'PRESENT';
        record = createRawObservation({
          schemaVersion: 1, serialization: originalPayload.serialization, kind: 'GPS_POSITION_CALLBACK',
          ...lease, sequence: seq, observationId: observationIdentity(lease.acquisitionSessionId, lease.streamId, seq),
          source: descriptor.source, originalPayload, sourceTimestamp: { ...descriptor.timestamp, presence },
          units: descriptor.units, coordinateFrame: descriptor.coordinateFrame,
          acquisitionProvenance: { sourceReference: descriptor.sourceReference, acquisitionMethod: descriptor.acquisitionMethod },
          // Actual permission/capability is not established by an ordinary call.
          capabilitySnapshot: { permission: 'UNKNOWN', capability: 'UNKNOWN', availability: 'UNKNOWN' },
          captureDiagnostics: [],
        }, receiptClock, limits);
        const known = descriptor.coordinateFrame === 'WGS84_GEODETIC_LAT_LON';
        // Phase 1 has no position-error codes. These local assessments are NOT
        // added to its envelope or used as condition/confidence conclusions.
        position = Object.freeze({
          latitude: coordinate(decoded, descriptor.latitudePath, 90, known),
          longitude: coordinate(decoded, descriptor.longitudePath, 180, known),
        });
      } catch (error) { return failure(error, 'CONSTRUCTION'); }
      return submit(record, appendObservation, position);
    },
    async captureSourceError(error: GpsClassifiedError, supplied?: CaptureLease): Promise<CaptureOutcome<CaptureEvent>> {
      let seq: number;
      try {
        // Admission checks must precede construction; invalid classifications
        // do not consume sequence or retain arbitrary provider messages.
        if (closed) fail('SESSION_CLOSED');
        if (typeof error !== 'string' || !Object.hasOwn(eventMapping, error)) fail('INVALID_SOURCE_ERROR');
        seq = admit(supplied);
      } catch (cause) { return failure(cause, 'ADMISSION'); }
      let record: CaptureEvent;
      try {
        const mapped = eventMapping[error];
        let value: number;
        try { value = receiptClock(); } catch { return failure(new RawEvidenceError('RECEIPT_CLOCK_FAILED', ['receivedAt']), 'CONSTRUCTION'); }
        const diagnostic: CaptureDiagnostic[] = mapped.diagnostic ? [{ code: mapped.diagnostic, path: ['source'] }] : [];
        record = validateCaptureEvent({
          schemaVersion: 1, serialization: 'RAHAL_RAW_VALUE_V1', kind: 'CAPTURE_EVENT', ...lease, sequence: seq,
          eventId: captureEventIdentity(lease.acquisitionSessionId, lease.streamId, seq), event: mapped.event,
          receivedAt: { source: 'INJECTED_RECEIPT_CLOCK', clockDomain: 'UNIX_EPOCH', unit: 'MILLISECONDS', value },
          capabilitySnapshot: { permission: error === 'PERMISSION_DENIED' ? 'DENIED' : 'UNKNOWN',
            capability: 'UNKNOWN', availability: error === 'SOURCE_UNAVAILABLE' ? 'UNAVAILABLE' : error === 'CAPTURE_INTERRUPTED' ? 'INTERRUPTED' : 'UNKNOWN' },
          captureDiagnostics: diagnostic,
        }, limits);
      } catch (cause) { return failure(cause, 'CONSTRUCTION'); }
      return submit(record, appendCaptureEvent);
    },
    close(reason: GpsCloseReason) {
      if (closed) return closed;
      if (!['CALLER_CLOSED', 'SCOPE_ENDED', 'SESSION_ENDED'].includes(reason)) return failure(new RawEvidenceError('INVALID_CLOSE_REASON'), 'ADMISSION');
      closed = Object.freeze({ status: 'CLOSED', reason });
      return closed;
    },
  });
}
