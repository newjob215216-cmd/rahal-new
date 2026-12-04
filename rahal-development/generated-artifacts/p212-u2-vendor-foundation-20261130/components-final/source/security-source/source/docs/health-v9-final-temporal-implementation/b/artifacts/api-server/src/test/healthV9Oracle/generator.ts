import { createHash } from "node:crypto";
import { insist, unique } from "./assertions";

export const seed = "RAHAL-HV9-POPULATION-ATTACK-2026-10-04-v1";
export const format = "health-v9-oracle-manifest/1";
export const algorithm = "sha256-label-counter-be64-first-u32be-rejection/1";

/** Random access draw: call scheduling cannot change the result. No subjects are instantiated. */
export function draw(label: string, ordinal: number, bound: number): number {
  insist(/^[a-z][a-z0-9_.:-]*$/.test(label), "DRAW_LABEL");
  insist(Number.isSafeInteger(ordinal) && ordinal >= 0, "DRAW_ORDINAL");
  insist(Number.isSafeInteger(bound) && bound > 0 && bound <= 0x1_0000_0000, "DRAW_BOUND");
  const cutoff = Math.floor(0x1_0000_0000 / bound) * bound;
  for (let attempt = 0; attempt < 65_536; attempt++) {
    const counters = Buffer.alloc(16);
    counters.writeBigUInt64BE(BigInt(ordinal), 0);
    counters.writeBigUInt64BE(BigInt(attempt), 8);
    const digest = createHash("sha256").update(`${seed}\0${label}\0`, "utf8").update(counters).digest();
    const value = digest.readUInt32BE(0);
    if (value < cutoff) return value % bound;
  }
  throw new Error("DRAW_EXHAUSTED");
}
export interface CaseDescriptor { id: string; dimension: string; ordinal: number }
export interface Manifest {
  format: typeof format; seed: typeof seed; algorithm: typeof algorithm;
  encoding: "utf8-ascii-labels-nul-be64"; populationSize: 0; cases: CaseDescriptor[];
}
export function manifest(cases: readonly CaseDescriptor[]): Manifest {
  unique(cases.map(row => row.id), "CASE_IDS");
  unique(cases.map(row => `${row.dimension}:${row.ordinal}`), "DRAW_COORDINATE_REUSE");
  const result = cases.map(row => {
    insist(/^[A-Za-z0-9_.:-]+$/.test(row.id) && /^[a-z][a-z0-9_.:-]*$/.test(row.dimension), "CASE_ENCODING");
    insist(Number.isSafeInteger(row.ordinal) && row.ordinal >= 0, "CASE_ORDINAL");
    return { id: row.id, dimension: row.dimension, ordinal: row.ordinal };
  }).sort((a, b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
  return { format, seed, algorithm, encoding: "utf8-ascii-labels-nul-be64", populationSize: 0, cases: result };
}
export function manifestDigest(value: Manifest): string {
  // This is a qualification-manifest encoding, NOT a Health fingerprint serializer.
  const canonical = manifest(value.cases);
  insist(JSON.stringify(value) === JSON.stringify(canonical), "NONCANONICAL_MANIFEST");
  return createHash("sha256").update(JSON.stringify(canonical), "utf8").digest("hex");
}