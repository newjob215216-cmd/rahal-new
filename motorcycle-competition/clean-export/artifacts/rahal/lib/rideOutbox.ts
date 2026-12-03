import type { HistoryOperation } from '@workspace/history-sync';

/**
 * Canonical ride mutation serialization shared by the production history
 * transport and the injectable outbox test transport. Network delivery remains
 * the existing customFetch/history-sync path.
 */
export function serializeRideOperation(operation: HistoryOperation) {
  const value = operation.value as Record<string, any>;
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
          ...value,
          route: serializedRoute,
          id: value.id,
          clientRequestId: value.id,
          startedAt: new Date(value.startedAt).toISOString(),
          endedAt: new Date(value.endedAt).toISOString(),
        },
      }),
    },
  };
}