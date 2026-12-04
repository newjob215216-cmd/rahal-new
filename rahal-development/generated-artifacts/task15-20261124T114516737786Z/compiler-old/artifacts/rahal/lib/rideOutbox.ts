import type { HistoryOperation } from '@workspace/history-sync';

/** Numeric local clocks are milliseconds; explicit string instants can carry
 * PostgreSQL microseconds. Do not silently discard the latter during replay. */
function serializeRideTimestamp(value: string | number | Date) {
  const iso = new Date(value).toISOString();
  const fraction = typeof value === "string"
    ? /\.(\d+)(?:Z|[+-]\d\d(?::?\d\d)?)$/.exec(value)?.[1] : undefined;
  if (fraction && fraction.length > 6) throw new Error("Unsupported ride timestamp precision");
  const remainder = fraction?.padEnd(6, "0").slice(3);
  return remainder && remainder !== "000" ? iso.replace(/Z$/, `${remainder}Z`) : iso;
}

/**
 * Canonical ride mutation serialization shared by the production history
 * transport and the injectable outbox test transport. Network delivery remains
 * the existing customFetch/history-sync path.
 */
export function serializeRideOperation(operation: HistoryOperation) {
  const value = operation.value as Record<string, any>;
  const fields = ["id", "motorcycleId", "distanceKm", "durationSeconds", "averageSpeedKmh", "maxSpeedKmh",
    "startLocation", "endLocation", "syncStatus"] as const;
  const command = Object.fromEntries(fields.filter((key) => Object.hasOwn(value, key)).map((key) => [key, value[key]]));
  const serializedRoute = Array.isArray(value.route)
    ? value.route.map((point: Record<string, unknown>) => ({
        ...point,
        ...(point.timestamp == null ? {} : { timestamp: new Date(Number(point.timestamp)).toISOString() }),
      }))
    : value.route;
  return {
    url: '/api/sync/mutate',
    options: {
      method: 'POST' as const,
      responseType: 'json' as const,
      body: JSON.stringify({
        operationId: operation.operationId,
        entityType: 'ride',
        entityId: value.id,
        motorcycleId: value.motorcycleId,
        clearEpoch: (operation as any).clearEpoch ?? 0,
        expectedRevision: (operation as any).expectedRevision,
        data: {
          ...command,
          route: serializedRoute,
          id: value.id,
          clientRequestId: value.id,
          startedAt: serializeRideTimestamp(value.startedAt),
          endedAt: serializeRideTimestamp(value.endedAt),
        },
      }),
    },
  };
}