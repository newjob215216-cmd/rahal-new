import { describe, it } from 'node:test';
import assert from 'node:assert';
import {
  acceptsHistoryIdentity,
  createFiltersKey,
  hydrateHistoryOutbox,
  visibleHistoryConflicts,
  mergeHistoryCache,
  type HistoryOutboxEntry,
} from './historySyncPhase8.ts';

describe('historySyncPhase8', () => {
  it('acceptsHistoryIdentity matches identity accurately', () => {
    assert.strictEqual(
      acceptsHistoryIdentity(
        { userId: 'u1', generation: 1, key: 'k1' },
        { userId: 'u1', generation: 1, key: 'k1' }
      ),
      true
    );
    assert.strictEqual(
      acceptsHistoryIdentity(
        { userId: 'u1', generation: 1, key: 'k1' },
        { userId: 'u1', generation: 2, key: 'k1' }
      ),
      false
    );
  });

  it('createFiltersKey serializes consistently', () => {
    assert.strictEqual(createFiltersKey(), 'default');
    assert.strictEqual(createFiltersKey({}), 'default');
    
    const f1 = { eventType: ['MAINTENANCE'], dateFrom: '2023-01-01' };
    const f2 = { dateFrom: '2023-01-01', eventType: ['MAINTENANCE'] };
    assert.strictEqual(createFiltersKey(f1), createFiltersKey(f2));
  });

  it('hydrateHistoryOutbox resets sending to pending', () => {
    const raw = [
      { operationId: '1', state: 'sending' },
      { operationId: '2', state: 'conflict' },
      { operationId: '3', state: 'pending' },
    ];
    
    const hydrated = hydrateHistoryOutbox(raw);
    assert.strictEqual(hydrated[0].state, 'pending');
    assert.strictEqual(hydrated[1].state, 'conflict');
    assert.strictEqual(hydrated[2].state, 'pending');
  });

  it('visibleHistoryConflicts filters correctly', () => {
    const outbox: HistoryOutboxEntry[] = [
      { motorcycleId: 'm1', eventId: 'e1', state: 'conflict', acknowledgedAt: undefined } as any,
      { motorcycleId: 'm1', eventId: 'e2', state: 'conflict', acknowledgedAt: '2024-01-01' } as any,
      { motorcycleId: 'm2', eventId: 'e3', state: 'conflict', acknowledgedAt: undefined } as any,
      { motorcycleId: 'm1', eventId: 'e4', state: 'pending', acknowledgedAt: undefined } as any,
    ];

    assert.strictEqual(visibleHistoryConflicts(outbox, 'm1').length, 1);
    assert.strictEqual(visibleHistoryConflicts(outbox, 'm1', 'e1').length, 1);
    assert.strictEqual(visibleHistoryConflicts(outbox, 'm1', 'e2').length, 0);
  });

  it('mergeHistoryCache updates state without mutating', () => {
    const initial = {};
    const updated = mergeHistoryCache(initial, 'm1', { stale: true });
    
    assert.strictEqual(updated['m1'].stale, true);
    assert.deepStrictEqual(updated['m1'].pages, []);
    assert.deepStrictEqual(initial, {});
  });
});
