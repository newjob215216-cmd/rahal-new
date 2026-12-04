/** Only a stale motorcycle revision is a concurrency conflict. Other 409s
 * (including failed upload metadata validation) must not blame another device. */
export function isMotorcycleRevisionConflict(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const candidate = error as { status?: unknown; data?: { code?: unknown } };
  return candidate.status === 409 && candidate.data?.code === "REVISION_CONFLICT";
}