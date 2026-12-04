/**
 * Synchronous inspection-local cleanup, not Owner Close or lease release.
 * The caller must already own the resource. Never retries, grants admission,
 * suppresses a failure, or proves native closure from a callback's return.
 */
export function withInspectionCleanup<T>(use: () => T, cleanup: () => void): T {
  let result: T;
  try {
    result = use();
  } catch (primary) {
    try {
      cleanup();
    } catch (secondary) {
      // Explicit catch, not truthiness: even `throw undefined` is a failure.
      throw new AggregateError([primary, secondary], 'V2_INSPECTION_CLEANUP_FAILED');
    }
    throw primary;
  }
  cleanup();
  return result;
}
