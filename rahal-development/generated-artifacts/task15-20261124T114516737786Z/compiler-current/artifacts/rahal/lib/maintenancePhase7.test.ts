import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import {
  applicabilityQuery,
  acceptsMaintenanceGeneration,
  acceptsMaintenanceIdentity,
  canonicalCompletionRequest,
  conditionsForBike,
  completionDisabledReason,
  consumeMaintenanceReplay,
  findMaintenanceItem,
  hydrateOutbox,
  mergeMaintenanceCache,
  maintenanceContextQuery,
  normalizeSevereUseConditions,
  normalizeMaintenanceContext,
  replayCandidates,
  supportedSevereUseConditions,
  visibleConflicts,
  withMaintenanceOutboxLock,
  type MaintenanceOutboxEntry,
} from './maintenancePhase7.ts';

const applicability = { manufacturer: 'M', model: 'X', modelYear: 2025, engineSize: '900', variant: 'ABS', market: 'TR', language: 'tr' };

test('maintenance cache adoption fences response identity, hydration, and older requests', () => {
  const source = readFileSync(new URL('../context/MaintenanceContext.tsx', import.meta.url), 'utf8');
  assert.match(source, /refreshVersions\.current\[motorcycleId\] = version/);
  assert.match(source, /isCurrentIdentity\(identity\) && refreshVersions\.current\[motorcycleId\] === version/);
  assert.match(source, /overview\.motorcycle\.id !== motorcycleId/);
  assert.match(source, /state\?\.overview\?\.motorcycle\?\.id === id/);
  assert.match(source, /withCacheLock\(async \(\) => \{\s*if \(!current\(\)\) return/);
  assert.match(source, /maintenance-phase7\/v2/);
});

test('maintenance item lookup is scoped by motorcycle and event', () => {
  const overview = {
    motorcycle: { id: 'bike-a' },
    items: [{ ruleId: 'shared-rule', eventKey: 'shared-rule:occurrence:1' }, { ruleId: 'shared-rule', eventKey: 'shared-rule:occurrence:2' }],
  };
  assert.equal(findMaintenanceItem(overview, 'bike-b', 'shared-rule', 'shared-rule:occurrence:1'), undefined);
  assert.equal(findMaintenanceItem(overview, 'bike-a', 'shared-rule', 'shared-rule:occurrence:2')?.eventKey, 'shared-rule:occurrence:2');
});

test('applicability preserves all unknown and rejects partial context', () => {
  assert.deepEqual(normalizeMaintenanceContext(), {});
  assert.deepEqual(normalizeMaintenanceContext({ market: 'TR' }), {});
  assert.deepEqual(applicabilityQuery({ variant: 'ABS', market: 'TR', language: 'tr' }), { variant: 'ABS', market: 'TR', language: 'tr' });
});

test('severe context is normalized identically for overview and completion paths', () => {
  const query = maintenanceContextQuery({ variant: 'ABS', market: 'TR', language: 'tr' }, ['dusty.environment', 'dusty.environment', 'short-trips']);
  assert.deepEqual(query, { variant: 'ABS', market: 'TR', language: 'tr', severeUseConditions: ['dusty.environment', 'short-trips'] });
});

test('one canonical bike condition array is safe for GET and completion', () => {
  const items = [
    { supportedSevereUseConditions: ['short-trips', 'dusty.environment'] },
    { supportedSevereUseConditions: ['high-load', 'short-trips'] },
  ];
  const conditions = conditionsForBike(['short-trips', 'high-load', 'unsupported'], items);
  const getQuery = maintenanceContextQuery(undefined, conditions);
  assert.deepEqual(getQuery.severeUseConditions, conditions);
  const completion = canonicalCompletionRequest('bike', { ruleId: 'rule', ruleKey: 'rule', eventKey: 'event' } as never, applicability, 1, 100, {
    operationId: 'operation',
    completionDate: '2025-01-01',
    completionMileage: 100,
    performedWork: 'work',
    severeUseConditions: conditions,
  });
  assert.deepEqual(completion.severeUseConditions, getQuery.severeUseConditions);
});

test('safe fire-and-forget replay consumes rejection and reports it', async () => {
  let reported = false;
  consumeMaintenanceReplay(Promise.reject(new Error('storage failed')), () => { reported = true; });
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(reported, true);
});

test('severe filtering consumes evidence-supported values only', () => {
  const item = { supportedSevereUseConditions: ['dusty.environment', 'bad key', 'dusty.environment', 'high-load'] };
  const supported = supportedSevereUseConditions(item);
  assert.deepEqual(supported, ['dusty.environment', 'high-load']);
  assert.deepEqual(normalizeSevereUseConditions(['dusty.environment', 'unsupported'], supported), ['dusty.environment']);
});

test('completion is disabled for non-actionable server states', () => {
  assert.equal(completionDisabledReason('INSUFFICIENT_EVIDENCE'), 'INSUFFICIENT_EVIDENCE');
  assert.equal(completionDisabledReason('CONFLICTING_EVIDENCE'), 'CONFLICTING_EVIDENCE');
  assert.equal(completionDisabledReason('UPCOMING'), undefined);
});

test('outbox lock serializes overlapping work', async () => {
  const order: string[] = [];
  await Promise.all([
    withMaintenanceOutboxLock(async () => { order.push('a-start'); await new Promise((resolve) => setTimeout(resolve, 2)); order.push('a-end'); }),
    withMaintenanceOutboxLock(async () => { order.push('b-start'); order.push('b-end'); }),
  ]);
  assert.deepEqual(order, ['a-start', 'a-end', 'b-start', 'b-end']);
});

test('generation guards reject late old-account work and cache merge retains bikes', () => {
  assert.equal(acceptsMaintenanceGeneration('old', 1, 'new', 2), false);
  assert.equal(acceptsMaintenanceGeneration('new', 2, 'new', 2), true);
  assert.deepEqual(mergeMaintenanceCache({ bikeA: 1 }, { bikeB: 2 }, 'bikeC', 3), { bikeA: 1, bikeB: 2, bikeC: 3 });
});

test('retry identity tuple rejects a switched account or storage key', () => {
  const captured = { userId: 'old', generation: 4, key: '@outbox/old' };
  assert.equal(acceptsMaintenanceIdentity(captured, { userId: 'new', generation: 5, key: '@outbox/new' }), false);
  assert.equal(acceptsMaintenanceIdentity(captured, { userId: 'old', generation: 4, key: '@outbox/old' }), true);
});

test('sending entries hydrate to pending and replay candidates exclude conflicts', () => {
  const base = { motorcycleId: 'bike', request: { operationId: 'stable-op', ruleId: 'r', ruleKey: 'r', eventKey: 'e', expectedRevision: 1, expectedStateToken: '1:1', applicability, completionDate: '2025-01-01', completionMileage: 1, performedWork: 'work' }, attempts: 1, createdAt: '2025-01-01', updatedAt: '2025-01-01' };
  const entries: MaintenanceOutboxEntry[] = [
    { ...base, state: 'sending' },
    { ...base, request: { ...base.request, operationId: 'conflict-op' }, state: 'conflict' },
  ];
  const hydrated = hydrateOutbox(entries, '2025-01-02');
  assert.equal(hydrated[0].state, 'pending');
  assert.deepEqual(replayCandidates(hydrated).map((entry) => entry.request.operationId), ['stable-op']);
  assert.equal(hydrated[0].request.operationId, 'stable-op');
});

test('acknowledged conflicts are filtered and event scope is preserved', () => {
  const entry = {
    motorcycleId: 'bike',
    state: 'conflict' as const,
    attempts: 1,
    createdAt: '2025-01-01',
    updatedAt: '2025-01-01',
    request: { operationId: 'op', ruleId: 'rule', ruleKey: 'rule', eventKey: 'event', expectedRevision: 1, expectedStateToken: '1:1', applicability, completionDate: '2025-01-01', completionMileage: 1, performedWork: 'work' },
  } satisfies MaintenanceOutboxEntry;
  assert.equal(visibleConflicts([entry], 'bike', 'rule', 'other-event').length, 0);
  assert.equal(visibleConflicts([entry], 'bike', 'rule', 'event').length, 1);
  assert.equal(visibleConflicts([{ ...entry, acknowledgedAt: '2025-01-02' }], 'bike').length, 0);
});