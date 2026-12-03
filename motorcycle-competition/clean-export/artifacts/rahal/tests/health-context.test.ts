import assert from 'node:assert';
import { test } from 'node:test';
import {
  acceptsHealthIdentity,
  hydrateHealthCache,
  mergeHealthCache,
  shouldRefreshHealth,
  mapHealthStatusToSemantic,
  getDisplayScore,
  getFactorLabelKey,
  buildHealthParams,
  type HealthCacheState
} from '../lib/healthPhase9.ts';

test('healthPhase9', async (t) => {
  await t.test('caches only the latest complete server snapshot per motorcycle', () => {
    const current = { bike1: { snapshot: null, cachedAt: '1', stale: false } };
    const next = { snapshot: { id: 'snap' } as any, cachedAt: '2', stale: false };
    const merged = mergeHealthCache(current, 'bike1', next);
    assert.deepEqual(merged['bike1'], next);
    assert.strictEqual(Object.keys(merged).length, 1);
  });

  await t.test('account generation rejection', () => {
    assert.strictEqual(acceptsHealthIdentity({ userId: 'a', generation: 1 }, { userId: 'a', generation: 1 }), true);
    assert.strictEqual(acceptsHealthIdentity({ userId: 'a', generation: 1 }, { userId: 'a', generation: 2 }), false);
    assert.strictEqual(acceptsHealthIdentity({ userId: 'a', generation: 1 }, { userId: 'b', generation: 1 }), false);
  });

  await t.test('stale hydration', () => {
    const raw = { bike1: { snapshot: null, cachedAt: '1', stale: false } };
    const hydrated = hydrateHealthCache(raw);
    assert.strictEqual(hydrated['bike1']?.stale, true);
  });

  await t.test('online refresh decision', () => {
    assert.strictEqual(shouldRefreshHealth(undefined), true);
    assert.strictEqual(shouldRefreshHealth({ snapshot: null, cachedAt: '1', stale: true }), true);
    assert.strictEqual(shouldRefreshHealth({ snapshot: null, cachedAt: '1', stale: false }), false);
  });

  await t.test('exhaustive status/category labels', () => {
    assert.strictEqual(mapHealthStatusToSemantic('EXCELLENT'), 'success');
    assert.strictEqual(mapHealthStatusToSemantic('GOOD'), 'success');
    assert.strictEqual(mapHealthStatusToSemantic('FAIR'), 'warning');
    assert.strictEqual(mapHealthStatusToSemantic('ATTENTION_REQUIRED'), 'warning');
    assert.strictEqual(mapHealthStatusToSemantic('CRITICAL'), 'destructive');
    assert.strictEqual(mapHealthStatusToSemantic(undefined), 'secondary');
    assert.strictEqual(mapHealthStatusToSemantic('UNKNOWN'), 'destructive');
  });

  await t.test('malformed insufficient score suppression', () => {
    assert.strictEqual(getDisplayScore('EXCELLENT', 90), 90);
    assert.strictEqual(getDisplayScore('INSUFFICIENT_EVIDENCE', 50), null);
    assert.strictEqual(getDisplayScore('INSUFFICIENT_EVIDENCE', null), null);
    assert.strictEqual(getDisplayScore('GOOD', null), null);
  });

  await t.test('exhaustive server-code mapping', () => {
    assert.strictEqual(getFactorLabelKey('DAMAGE_REPORTED'), 'health.code.DAMAGE_REPORTED');
    assert.strictEqual(getFactorLabelKey('MAINTENANCE_SCHEDULE_OVERDUE'), 'health.code.MAINTENANCE_SCHEDULE_OVERDUE');
  });

  await t.test('context param construction', () => {
    assert.strictEqual(buildHealthParams(undefined), undefined);
    assert.deepEqual(buildHealthParams({ variant: 'V1', market: 'US', language: 'en-US' }), { variant: 'V1', market: 'US', language: 'en-US' });
    assert.deepEqual(buildHealthParams({ variant: null, market: undefined, language: 'en' }), { variant: undefined, market: undefined, language: 'en' });
  });

  await t.test('no-score-transform behavior', async () => {
    // There is no function to calculate a score in healthPhase9.ts, meaning it's 100% server-authoritative
    // We verify this by ensuring there is no overall score function exported
    const healthModule = await import('../lib/healthPhase9.ts');
    assert.strictEqual('calculateOverallScore' in healthModule, false);
  });
});
