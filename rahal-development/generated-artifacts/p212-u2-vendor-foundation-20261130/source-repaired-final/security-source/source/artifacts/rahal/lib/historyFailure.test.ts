import assert from 'node:assert/strict';
import test from 'node:test';
import { historyFailureDetail } from './historyFailure.ts';

test('history errors retain actionable API status and machine code', () => {
  assert.equal(historyFailureDetail({
    status: 503,
    data: { code: 'HISTORY_UNAVAILABLE', error: 'History unavailable' },
  }), 'HTTP 503 · HISTORY_UNAVAILABLE');
  assert.equal(historyFailureDetail({
    status: 404,
    data: { code: 'MOTORCYCLE_NOT_FOUND' },
  }), 'HTTP 404 · MOTORCYCLE_NOT_FOUND');
});

test('history auth, network, and unknown errors never look like an empty history', () => {
  assert.equal(historyFailureDetail(new Error('history-auth-required')), 'AUTHENTICATION_REQUIRED');
  assert.equal(historyFailureDetail(Object.assign(new Error('request failed'), { name: 'ApiNetworkError' })), 'NETWORK_UNAVAILABLE');
  assert.equal(historyFailureDetail(new Error('unexpected history failure')), 'HISTORY_UNAVAILABLE');
});