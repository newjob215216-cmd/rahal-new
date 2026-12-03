import {
  getCurrentRideScope,
  readActiveRide,
  type RidePersistence,
} from './activeRide.ts';

/**
 * A native task registration is not permission to collect GPS. Read the
 * authoritative scoped journal before enabling a Ride subscription.
 * Null means unknown/corrupt/unresolved: leave the native gate closed.
 */
export async function resolveRideLifecycleState(
  store: RidePersistence,
  expectedScope?: { accountId: string; motorcycleId: string },
): Promise<'riding' | 'paused' | 'stopped' | null> {
  try {
    const scope = await getCurrentRideScope(store);
    if (!scope || expectedScope &&
        (scope.accountId !== expectedScope.accountId ||
          scope.motorcycleId !== expectedScope.motorcycleId)) return null;
    const ride = await readActiveRide(store, scope.accountId, scope.motorcycleId);
    if (!ride || ride.accountId !== scope.accountId ||
        ride.motorcycleId !== scope.motorcycleId) return null;
    return ride.status === 'riding' || ride.status === 'paused'
      ? ride.status : 'stopped';
  } catch {
    return null;
  }
}