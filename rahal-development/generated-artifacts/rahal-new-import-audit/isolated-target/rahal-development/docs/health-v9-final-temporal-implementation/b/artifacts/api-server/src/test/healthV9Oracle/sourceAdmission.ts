import { insist } from "./assertions";

/** Normative direct-scalar boundary, not a parser or a repair operation.
 * The approved policy requires an actual decoded Date. Raw ORM strings cannot
 * be relabeled as pg-decoded Dates just because Date.parse accepts them.
 */
export function requireDecodedTimestamp(value: unknown): number {
  let milliseconds = NaN;
  if (value !== null && typeof value === "object") {
    try { milliseconds = Date.prototype.getTime.call(value); } catch { /* reject */ }
  }
  insist(Number.isFinite(milliseconds), "SOURCE_TIMESTAMP_BOUNDARY_MISMATCH");
  return milliseconds;
}