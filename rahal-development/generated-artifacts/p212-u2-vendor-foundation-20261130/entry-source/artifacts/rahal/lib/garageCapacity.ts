/** Only the server's specific capacity response may offer a capacity action. */
export function isGarageCapacityExceeded(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  const candidate = error as { status?: unknown; data?: unknown };
  if (candidate.status !== 409 || !candidate.data || typeof candidate.data !== 'object') return false;
  return (candidate.data as { code?: unknown }).code === 'GARAGE_CAPACITY_EXCEEDED';
}