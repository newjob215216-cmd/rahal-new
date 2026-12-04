/**
 * Inspection-owned async lifetime. Await use before cleanup; a synchronous
 * finally or withInspectionCleanup would close a live sqlite.backup source.
 * This is not an Owner Close, reservation release or native closure proof.
 */
export async function withInspectionAsyncCleanup<T>(
  use: () => T | PromiseLike<T>, cleanup: () => void | PromiseLike<void>,
): Promise<T> {
  let result: T;
  try {
    result = await use();
  } catch (primary) {
    try { await cleanup(); }
    catch (secondary) {
      throw new AggregateError([primary, secondary], 'V2_INSPECTION_CLEANUP_FAILED');
    }
    throw primary;
  }
  await cleanup();
  return result;
}
