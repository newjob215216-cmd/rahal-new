/** Existing A28 protocol limits, centralized without changing their values.
 * These bound payload only; they do not prove allocator/runtime overhead. */
export const CATALOG_BOUNDS28=Object.freeze({
  rowBytes:65536,cellBytes:32768,bodyBytes:262144-32,
  rows:8192,projections:86,frames:16384,schemaLimit:64,
});
