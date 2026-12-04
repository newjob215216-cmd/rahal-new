import test from 'node:test';
import assert from 'node:assert/strict';
import {
  WORKSHOP_ASSOCIATED,
  clearWorkshopCredential,
  createWorkshopFlowState,
  isCurrentWorkshopIdentity,
  normalizeWorkshopCredential,
  stripWorkshopCredential,
} from './workshopPhase12.ts';
import { canonicalCompletionRequest } from './maintenancePhase7.ts';

test('QR credentials are normalized without accepting empty or oversized values', () => {
  assert.equal(normalizeWorkshopCredential(`  RAHAL-WQR-${'a'.repeat(43)}  `), `RAHAL-WQR-${'a'.repeat(43)}`);
  assert.equal(normalizeWorkshopCredential('workshop-token'), '');
  assert.equal(normalizeWorkshopCredential('   '), '');
  assert.equal(normalizeWorkshopCredential('x'.repeat(257)), '');
});

test('associated completion requests use the generated allowlisted field only', () => {
  const credential = `RAHAL-WQR-${'b'.repeat(43)}`;
  const request = canonicalCompletionRequest(
    'bike-1',
    {
      ruleId: 'rule-1',
      ruleKey: 'oil.change',
      eventKey: 'oil.change:occurrence:1',
      action: 'replace',
      status: 'DUE',
      item: { key: 'oil', label: 'Oil' },
      provenance: {
        factId: 'fact',
        sourceId: 'source',
        sourceVersionId: 'version',
        sourceTitle: 'Manufacturer',
        verificationState: 'SUPPORTED',
        applicability: { manufacturer: 'A', model: 'B', modelYear: 2024, engineSize: '1', variant: 'ABS', market: 'TR', language: 'en' },
      },
    } as never,
    { manufacturer: 'A', model: 'B', modelYear: 2024, engineSize: '1', variant: 'ABS', market: 'TR', language: 'en' },
    1,
    100,
    {
      operationId: 'operation-1',
      completionDate: new Date(0).toISOString(),
      completionMileage: 100,
      performedWork: 'Oil',
      workshopQrCredential: credential,
    },
  );
  assert.equal(request.workshopQrCredential, credential);
  const { workshopQrCredential: _credential, ...safeRequest } = request;
  assert.deepEqual(stripWorkshopCredential(request), safeRequest);
  assert.equal(JSON.stringify(stripWorkshopCredential(request)).includes(credential), false);
});

test('workshop flow state is cleared when the account identity changes', () => {
  const first = { userId: 'rider-a', generation: 1 };
  const next = { userId: 'rider-b', generation: 2 };
  const state = { ...createWorkshopFlowState(first), credential: 'never-persist-this' };
  const cleared = clearWorkshopCredential(state, next);
  assert.equal(cleared.credential, '');
  assert.equal(cleared.workshop, null);
  assert.equal(cleared.provenance, null);
  assert.equal(isCurrentWorkshopIdentity(first, next), false);
  assert.equal(WORKSHOP_ASSOCIATED, 'WORKSHOP_ASSOCIATED');
});