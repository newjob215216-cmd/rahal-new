import { dataObject, fail, freezeData } from './serialization.ts';
import { observationIdentity, type RawObservation, type RawPath, type RawSourceTimestamp } from './contracts.ts';

/**
 * Raw pre-projection callback paths: LocationContext.tsx:11–21 receives
 * { coords, timestamp } before flattening; rideLocationTask.ts:41–42 and
 * rideTaskInput.ts:16–19 consume individual background entries of that shape.
 * Not the flattened LocationSample or a filtered GpsPoint.
 *
 * Expo's declared timestamp is epoch milliseconds (lib/expo-location/src/
 * Location.types.ts:269–273); DOM GeolocationPosition declares EpochTimeStamp.
 * These are source declarations, NOT platform qualification. Every descriptor
 * explicitly supplies clock/unit; synthetic monotonic/unknown declarations are
 * preserved, never upgraded to epoch merely because a channel is named.
 */
export type GpsSourceDescriptor = Readonly<{
  source: RawObservation['source'];
  sourceReference: string;
  acquisitionMethod: string;
  timestamp: Readonly<Pick<RawSourceTimestamp, 'sourcePath' | 'clockDomain' | 'unit'>>;
  latitudePath: RawPath;
  longitudePath: RawPath;
  coordinateFrame: RawObservation['coordinateFrame'];
  units: RawObservation['units'];
}>;

// Phase 1 exports no nested source validator. Validate this narrower descriptor
// here; final observations still pass the authoritative Phase 1 validator.
function fields(value: unknown, keys: readonly string[], path: RawPath) {
  const obj = dataObject(value, path);
  if (Object.keys(obj).length !== keys.length || keys.some(k => !Object.hasOwn(obj, k))) {
    fail('INVALID_DESCRIPTOR_FIELDS', path);
  }
  return obj;
}
function oneOf<T extends string>(value: unknown, values: readonly T[], path: RawPath): T {
  if (!values.includes(value as T)) fail('INVALID_DESCRIPTOR_ENUM', path);
  return value as T;
}
function identifier(value: unknown, path: RawPath): string {
  if (typeof value !== 'string') fail('INVALID_DESCRIPTOR_IDENTIFIER', path);
  observationIdentity(value, 'descriptor-validation', 1);
  return value;
}
function exactPath(value: unknown, expected: RawPath, path: RawPath): RawPath {
  if (!Array.isArray(value) || Object.getPrototypeOf(value) !== Array.prototype
    || Object.getOwnPropertySymbols(value).length || value.length !== expected.length) fail('INVALID_SOURCE_PATH', path);
  const d = Object.getOwnPropertyDescriptors(value);
  if (Object.keys(d).length !== expected.length + 1) fail('INVALID_SOURCE_PATH', path);
  expected.forEach((part, i) => {
    const own = d[String(i)];
    if (!own || !('value' in own) || !own.enumerable || own.value !== part) fail('INVALID_SOURCE_PATH', path);
  });
  return [...expected];
}
export function validateGpsSourceDescriptor(input: unknown): GpsSourceDescriptor {
  const obj = fields(input, ['source', 'sourceReference', 'acquisitionMethod', 'timestamp',
    'latitudePath', 'longitudePath', 'coordinateFrame', 'units'], ['sourceDescriptor']);
  const src = fields(obj.source, ['modality', 'metric', 'adapterId', 'adapterVersion', 'channel'], ['source']);
  const ts = fields(obj.timestamp, ['sourcePath', 'clockDomain', 'unit'], ['timestamp']);
  const units = fields(obj.units, ['position', 'accuracy', 'speed', 'heading'], ['units']);
  const position = oneOf(units.position, ['WGS84_DEGREES', 'UNKNOWN'], ['units', 'position']);
  const coordinateFrame = oneOf(obj.coordinateFrame, ['WGS84_GEODETIC_LAT_LON', 'UNKNOWN'], ['coordinateFrame']);
  if ((position === 'UNKNOWN') !== (coordinateFrame === 'UNKNOWN')) fail('INCOMPATIBLE_POSITION_FRAME', ['coordinateFrame']);
  return freezeData({
    source: {
      modality: oneOf(src.modality, ['GPS'], ['source', 'modality']),
      metric: oneOf(src.metric, ['POSITION'], ['source', 'metric']),
      adapterId: identifier(src.adapterId, ['source', 'adapterId']),
      adapterVersion: identifier(src.adapterVersion, ['source', 'adapterVersion']),
      channel: oneOf(src.channel, ['FOREGROUND_EXPO_LOCATION', 'BACKGROUND_EXPO_LOCATION', 'WEB_GEOLOCATION'], ['source', 'channel']),
    },
    sourceReference: identifier(obj.sourceReference, ['sourceReference']),
    acquisitionMethod: identifier(obj.acquisitionMethod, ['acquisitionMethod']),
    timestamp: {
      sourcePath: exactPath(ts.sourcePath, ['timestamp'], ['timestamp', 'sourcePath']),
      clockDomain: oneOf(ts.clockDomain, ['UNIX_EPOCH', 'MONOTONIC', 'UNKNOWN'], ['timestamp', 'clockDomain']),
      unit: oneOf(ts.unit, ['MILLISECONDS', 'SECONDS', 'NANOSECONDS', 'UNKNOWN'], ['timestamp', 'unit']),
    },
    latitudePath: exactPath(obj.latitudePath, ['coords', 'latitude'], ['latitudePath']),
    longitudePath: exactPath(obj.longitudePath, ['coords', 'longitude'], ['longitudePath']),
    coordinateFrame,
    units: {
      position,
      accuracy: oneOf(units.accuracy, ['METERS', 'UNKNOWN'], ['units', 'accuracy']),
      speed: oneOf(units.speed, ['METERS_PER_SECOND', 'UNKNOWN'], ['units', 'speed']),
      heading: oneOf(units.heading, ['DEGREES_CLOCKWISE_FROM_NORTH', 'UNKNOWN'], ['units', 'heading']),
    },
  });
}
