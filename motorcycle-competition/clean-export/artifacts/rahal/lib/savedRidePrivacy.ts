export type SavedRideDeletionIdentity = {
  motorcycleId: string;
  clientRideId: string;
};

export const savedRideTombstoneIdentity = (motorcycleId: string, rideId: string) =>
  `${motorcycleId}\u0000${rideId}`;

export function withoutTombstonedSavedRides<T extends { id: string; motorcycleId: string }>(
  rides: T[],
  tombstones: SavedRideDeletionIdentity[],
): T[] {
  if (!tombstones.length) return rides;
  const deleted = new Set(tombstones.map((entry) =>
    savedRideTombstoneIdentity(entry.motorcycleId, entry.clientRideId),
  ));
  return rides.filter((ride) =>
    !deleted.has(savedRideTombstoneIdentity(ride.motorcycleId, ride.id)),
  );
}