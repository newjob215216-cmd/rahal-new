/** Pure callback-visible data codec. Does not claim native bytes or Proxy safety. */
export const RAW_SERIALIZATION = 'RAHAL_RAW_VALUE_V1' as const;
/**
 * Explicit inclusive bounds; root depth is zero and holes count as source nodes.
 * Depth/nodes/array/object bounds apply to each traversed value tree. The byte
 * bound also applies to the entire validated observation/event, not just payload.
 * No runtime stack/memory or device-throughput qualification is implied.
 */
export type RawEvidenceLimits = Readonly<{
  maxDepth: number;
  maxNodes: number;
  maxEncodedObservationBytes: number;
  maxArrayLength: number;
  maxObjectEntries: number;
}>;
export type RawPath = readonly (string | number)[];
export type RawNode =
  | readonly ['null'] | readonly ['undefined'] | readonly ['hole']
  | readonly ['boolean', boolean] | readonly ['string', string] | readonly ['number', number]
  | readonly ['negative-zero'] | readonly ['nan'] | readonly ['positive-infinity'] | readonly ['negative-infinity']
  | readonly ['array', readonly RawNode[]]
  | readonly ['object', 'OBJECT' | 'NULL', readonly (readonly [string, RawNode])[]];
export type EncodedRawValue = Readonly<{ serialization: typeof RAW_SERIALIZATION; value: RawNode }>;
export class RawEvidenceError extends Error {
  readonly code: string;
  readonly path: RawPath;
  readonly limit?: keyof RawEvidenceLimits;
  constructor(code: string, path: RawPath = [], limit?: keyof RawEvidenceLimits) {
    super(code); // Never include source payloads in messages.
    this.name = 'RawEvidenceError';
    this.code = code;
    this.path = Object.freeze([...path]);
    this.limit = limit;
  }
}
export function fail(code: string, path: RawPath = []): never { throw new RawEvidenceError(code, path); }
export function freezeData<T>(value: T): Readonly<T> {
  if (value !== null && typeof value === 'object') {
    Object.values(value).forEach(freezeData);
    Object.freeze(value);
  }
  return value;
}
const limitNames = ['maxDepth', 'maxNodes', 'maxEncodedObservationBytes', 'maxArrayLength', 'maxObjectEntries'] as const;

/** Reads only own data descriptors. Ordinary values only: Proxies can run traps. */
export function dataObject(value: unknown, path: RawPath = []): Record<string, unknown> {
  if (value === null || typeof value !== 'object' || Array.isArray(value)
    || ![Object.prototype, null].includes(Object.getPrototypeOf(value))) fail('UNSUPPORTED_OBJECT', path);
  if (Object.getOwnPropertySymbols(value).length) fail('SYMBOL_KEY', path);
  const out: Record<string, unknown> = Object.create(null);
  for (const [key, d] of Object.entries(Object.getOwnPropertyDescriptors(value))) {
    if (!('value' in d)) fail('ACCESSOR', [...path, key]);
    if (!d.enumerable) fail('NON_ENUMERABLE', [...path, key]);
    out[key] = d.value;
  }
  return out;
}
export function validateLimits(value: unknown): RawEvidenceLimits {
  const obj = dataObject(value, ['limits']);
  if (Object.keys(obj).length !== limitNames.length) fail('INVALID_LIMITS', ['limits']);
  for (const key of limitNames) {
    if (!Number.isSafeInteger(obj[key]) || (obj[key] as number) < (key === 'maxDepth' ? 0 : 1)) {
      fail('INVALID_LIMITS', ['limits', key]);
    }
  }
  return Object.freeze(Object.fromEntries(limitNames.map(key => [key, obj[key]]))) as RawEvidenceLimits;
}
function bounded(limits: RawEvidenceLimits, key: keyof RawEvidenceLimits, value: number, path: RawPath) {
  if (value > limits[key]) throw new RawEvidenceError('LIMIT_EXCEEDED', path, key);
}
/** UTF-8 byte length of JSON transport. JSON escapes unpaired surrogates. */
export function encodedByteLength(value: unknown): number {
  const json = JSON.stringify(value);
  if (json === undefined) fail('INVALID_TRANSPORT');
  let bytes = 0;
  for (const c of json) {
    const cp = c.codePointAt(0)!;
    bytes += cp <= 0x7f ? 1 : cp <= 0x7ff ? 2 : cp <= 0xffff ? 3 : 4;
  }
  return bytes;
}
export function checkObservationBytes(value: unknown, limits: RawEvidenceLimits, path: RawPath = []) {
  bounded(limits, 'maxEncodedObservationBytes', encodedByteLength(value), path);
}
function arrayData(value: unknown, path: RawPath, dense: boolean): unknown[] {
  if (!Array.isArray(value) || Object.getPrototypeOf(value) !== Array.prototype) fail('EXPECTED_ARRAY', path);
  if (Object.getOwnPropertySymbols(value).length) fail('SYMBOL_KEY', path);
  const descriptors = Object.getOwnPropertyDescriptors(value);
  for (const [key, d] of Object.entries(descriptors)) {
    if (key === 'length') continue;
    const index = Number(key);
    if (!Number.isSafeInteger(index) || index < 0 || index >= value.length || String(index) !== key) {
      fail('ARRAY_CUSTOM_PROPERTY', [...path, key]);
    }
    if (!('value' in d)) fail('ACCESSOR', [...path, index]);
    if (!d.enumerable) fail('NON_ENUMERABLE', [...path, index]);
  }
  if (dense && Object.keys(descriptors).length !== value.length + 1) fail('MALFORMED_ENCODING', path);
  // Detached container; never read an indexed getter or inherited array value.
  const out = new Array(value.length);
  for (const [key, d] of Object.entries(descriptors)) {
    if (key !== 'length') Object.defineProperty(out, key, { value: d.value, enumerable: true, writable: true, configurable: true });
  }
  return out;
}
export function encodeRawValue(input: unknown, inputLimits: RawEvidenceLimits): EncodedRawValue {
  const limits = validateLimits(inputLimits);
  const ancestors = new Set<object>();
  let nodes = 0;
  function encode(value: unknown, path: RawPath, depth: number): RawNode {
    bounded(limits, 'maxDepth', depth, path);
    bounded(limits, 'maxNodes', ++nodes, path);
    if (value === null) return ['null'];
    if (value === undefined) return ['undefined'];
    if (typeof value === 'boolean') return ['boolean', value];
    if (typeof value === 'string') return ['string', value];
    if (typeof value === 'number') {
      if (Object.is(value, -0)) return ['negative-zero'];
      if (Number.isNaN(value)) return ['nan'];
      if (value === Infinity) return ['positive-infinity'];
      if (value === -Infinity) return ['negative-infinity'];
      return ['number', value];
    }
    if (typeof value !== 'object') fail('UNSUPPORTED_VALUE', path);
    if (ancestors.has(value)) fail('CYCLE', path);
    ancestors.add(value);
    let result: RawNode;
    if (Array.isArray(value)) {
      bounded(limits, 'maxArrayLength', value.length, path);
      const array = arrayData(value, path, false);
      const children: RawNode[] = [];
      for (let i = 0; i < array.length; i++) {
        if (Object.hasOwn(array, i)) children.push(encode(array[i], [...path, i], depth + 1));
        else {
          bounded(limits, 'maxDepth', depth + 1, [...path, i]);
          bounded(limits, 'maxNodes', ++nodes, [...path, i]);
          children.push(['hole']);
        }
      }
      result = ['array', children];
    } else {
      const obj = dataObject(value, path);
      bounded(limits, 'maxObjectEntries', Object.keys(obj).length, path);
      result = ['object', Object.getPrototypeOf(value) === null ? 'NULL' : 'OBJECT',
        Object.keys(obj).map(key => [key, encode(obj[key], [...path, key], depth + 1)] as const)];
    }
    ancestors.delete(value);
    return result;
  }
  const result: EncodedRawValue = { serialization: RAW_SERIALIZATION, value: encode(input, [], 0) };
  checkObservationBytes(result, limits);
  return freezeData(result);
}
/** Validates every tag/arity/field, detaches and freezes the decoded tree. */
export function decodeRawValue(input: unknown, inputLimits: RawEvidenceLimits): unknown {
  const limits = validateLimits(inputLimits);
  const envelope = dataObject(input);
  if (Object.keys(envelope).length !== 2 || !Object.hasOwn(envelope, 'value')) fail('MALFORMED_ENCODING');
  if (envelope.serialization !== RAW_SERIALIZATION) fail('UNSUPPORTED_SERIALIZATION', ['serialization']);
  const ancestors = new Set<object>();
  let nodes = 0;
  function decode(inputNode: unknown, path: RawPath, depth: number, allowHole = false): unknown {
    bounded(limits, 'maxDepth', depth, path);
    bounded(limits, 'maxNodes', ++nodes, path);
    if (inputNode !== null && typeof inputNode === 'object' && ancestors.has(inputNode)) fail('CYCLE', path);
    const node = arrayData(inputNode, path, true);
    ancestors.add(inputNode as object);
    const tag = node[0];
    const arity = ['array', 'boolean', 'string', 'number'].includes(tag as string) ? 2 : tag === 'object' ? 3 : 1;
    if (node.length !== arity) fail('MALFORMED_ENCODING', path);
    let result: unknown;
    switch (tag) {
      case 'null': result = null; break;
      case 'undefined': result = undefined; break;
      case 'negative-zero': result = -0; break;
      case 'nan': result = NaN; break;
      case 'positive-infinity': result = Infinity; break;
      case 'negative-infinity': result = -Infinity; break;
      case 'hole':
        if (!allowHole) fail('MISPLACED_HOLE', path);
        result = undefined; break;
      case 'boolean':
      case 'string':
        if (typeof node[1] !== tag) fail('MALFORMED_ENCODING', path);
        result = node[1]; break;
      case 'number':
        if (typeof node[1] !== 'number' || !Number.isFinite(node[1]) || Object.is(node[1], -0)) fail('MALFORMED_ENCODING', path);
        result = node[1]; break;
      case 'array': {
        const raw = node[1];
        if (!Array.isArray(raw)) fail('MALFORMED_ENCODING', path);
        bounded(limits, 'maxArrayLength', raw.length, path);
        const children = arrayData(raw, path, true);
        const out = new Array(children.length);
        children.forEach((child, i) => {
          const value = decode(child, [...path, i], depth + 1, true);
          // decode() has validated this node; safe descriptor read, not caller getter.
          if (Object.getOwnPropertyDescriptor(child as object, '0')!.value !== 'hole') {
            Object.defineProperty(out, String(i), { value, enumerable: true, writable: true, configurable: true });
          }
        });
        result = out; break;
      }
      case 'object': {
        if (node[1] !== 'NULL' && node[1] !== 'OBJECT') fail('MALFORMED_ENCODING', path);
        const raw = node[2];
        if (!Array.isArray(raw)) fail('MALFORMED_ENCODING', path);
        bounded(limits, 'maxObjectEntries', raw.length, path);
        const entries = arrayData(raw, path, true);
        const out = Object.create(node[1] === 'NULL' ? null : Object.prototype);
        const keys: string[] = [];
        for (const entry of entries) {
          const pair = arrayData(entry, path, true);
          if (pair.length !== 2 || typeof pair[0] !== 'string' || Object.hasOwn(out, pair[0])) fail('MALFORMED_ENCODING', path);
          keys.push(pair[0]);
          Object.defineProperty(out, pair[0], { value: decode(pair[1], [...path, pair[0]], depth + 1),
            enumerable: true, writable: true, configurable: true });
        }
        // Numeric property names must have their actual JS enumeration order.
        if (JSON.stringify(Object.keys(out)) !== JSON.stringify(keys)) fail('INVALID_ENTRY_ORDER', path);
        result = out; break;
      }
      default: fail('UNKNOWN_TAG', path);
    }
    ancestors.delete(inputNode as object);
    return result;
  }
  const result = decode(envelope.value, [], 0);
  // Use the detached validated representation, never JSON.stringify untrusted input.
  const normalized = encodeRawValue(result, limits);
  checkObservationBytes(normalized, limits);
  return freezeData(result);
}
