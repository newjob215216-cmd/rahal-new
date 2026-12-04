/** Preventive admission, not an OOM detector or a repository capacity grant.
 * No caller-supplied "complete"/measurement can close a source-proof gap. */
import { insist } from './model.ts';
import { freezeData } from '../serialization.ts';
import { resourceProof34 } from './resourceProofA34.node.ts';

export const A22_UNPROVED_TERMS = Object.freeze([
  'Node/V8 startup, runtime structures, allocator overhead/alignment and non-heap native allocations',
  'Next SQLite schema definition parser/VDBE allocation before accumulated-object limit rejects it',
  'SQLite SYSTEM_MALLOC/PCache1/pager/WAL/statement simultaneous maxima; cache_size is only a suggestion',
  'Node SQLite native BLOB-to-Buffer copy lifetime and allocator overhead',
  'Pinned V8 row/property/array backing-store/container and string-allocation simultaneous maxima',
  'Physical comparator validation snapshot, FK grouping, Sets/Maps and temporary workspace',
]);
export const A22_MEMORY_PHASES = freezeData([
  { phase: 'A', name: 'Runtime startup', live: ['Node/V8 baseline', 'loader/environment', 'allocator metadata', 'launcher child stack'] },
  { phase: 'B', name: 'Extension loading', live: ['A retained structures', 'extension ELF/state', 'SQLite API and in-memory connection', 'control receipt/statement'] },
  { phase: 'C', name: 'Scratch ATTACH', live: ['B retained structures', 'schema objects', 'next-definition parser', 'pager/PCache/WAL/SHM', 'limit and defensive settings'] },
  { phase: 'D', name: 'Native preflight', live: ['C retained structures', 'one fixed statement and VDBE', 'SQLite UTF-8 cell conversion', 'fixed native totals', '48-byte preflight receipt'] },
  { phase: 'E', name: 'Native capture', live: ['D retained structures', 'exact encoded native allocation', 'SQLite result ownership', 'Node Buffer copy/retention', 'IPC output buffering'] },
  { phase: 'F', name: 'Observation construction', live: ['binary Buffer retained', 'UTF-8→UTF-16 strings', 'one observation row/container graph', 'decoder state', 'worker runtime'] },
  { phase: 'G', name: 'Strict comparison', live: ['F retained graph', 'existing validation snapshot (a second graph)', 'FK grouping', 'Sets/Maps/index coverage workspace', 'supervisor receive Buffer'] },
  { phase: 'H', name: 'Teardown', live: ['retained result until verified release', 'connection/statement destruction', 'IPC/receipt buffers', 'source hash copy buffer', 'cgroup final events'] },
]);
export function a22WireBound(cells: number, logicalBytes: number): number {
  insist(Number.isSafeInteger(cells) && cells >= 0 && Number.isSafeInteger(logicalBytes) && logicalBytes >= 0,
    'A22_INVALID_WIRE_INPUT');
  const n=32n+86n*12n+BigInt(cells)*5n+BigInt(logicalBytes);
  insist(n <= BigInt(Number.MAX_SAFE_INTEGER), 'A22_WIRE_OVERFLOW');
  return Number(n);
}
export function a22MemoryLedger(explicitBudget: number) {
  insist(Number.isSafeInteger(explicitBudget) && explicitBudget > 0, 'A22_EXPLICIT_MEMORY_BUDGET_REQUIRED');
  return freezeData({
    formula: 'peakMemory = max(peakA, peakB, peakC, peakD, peakE, peakF, peakG, peakH)',
    phases: A22_MEMORY_PHASES,
    explicitBudget,
    maximumBytes: null,
    wholeEngine: resourceProof34(),
    stringRepresentation: {
      pointerBytes: 8, pointerCompression: false,
      source: 'Pinned V8 14.6.202.34-node.40 string-inl.h SeqTwoByteString::DataSizeFor/SizeFor',
      payloadBound: '2 * UTF8_input_bytes bounds UTF16 code-unit payload; source header size, tagged alignment and allocator costs must also be proved',
      limitations: 'Payload arithmetic alone is not a complete V8 live-allocation bound',
    },
    unknown: A22_UNPROVED_TERMS,
    containment: 'cgroup memory.max, not preventive allocation admission',
    complete: false, nativeMaterialization: 'REFUSED',
    capacityStatus: 'NOT_RESERVED', accounting: { complete: false },
  } as const);
}
export class A22Refusal extends Error {
  readonly safeToCleanup:boolean;
  constructor(message: string, safeToCleanup: boolean) { super(message);this.safeToCleanup=safeToCleanup; }
}
export function requireA22MemoryAdmission(budget: number): void {
  const proof=a22MemoryLedger(budget);
  throw new A22Refusal(`A22_MAXIMUM_LIVE_UNPROVED:${proof.unknown.join(';')}`,true);
}
