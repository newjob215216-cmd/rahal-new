// Strict selected-row projections of sync.ts:574-582, not captured DB evidence.
const assert = require('node:assert/strict');
const { own, preparation } = require('./proof-boundary.cjs');
function exact(r, keys) {
  own(r, keys);
  assert.deepEqual(Object.keys(r).sort(), [...keys].sort(), 'UNSUPPORTED_ROW_SHAPE');
}
function timestamp(v) {
  assert(typeof v === 'string' && Number.isFinite(Date.parse(v)), 'TIMESTAMP_REQUIRED');
}
function validateClearPrivacy(e) {
  preparation(e);
  assert(['FRESH','REPLAY','ROLLBACK','DUPLICATE'].includes(e.scenario),'SCENARIO_REQUIRED');
  if (Object.hasOwn(e,'callback')) assert.equal(e.callback,'sync-clear','WRONG_CALLBACK');
  own(e, ['scope', 'branch', 'now']);
  exact(e.scope, ['ownerId', 'motorcycleId', 'ownershipEpoch', 'eligible']);
  assert.equal(e.branch, e.scenario === 'FRESH' ? 'FRESH_ACCESSIBLE_CLEAR' : 'NO_WRITE', 'CLEAR_BRANCH_REQUIRED');
  assert(typeof e.scope.eligible === 'boolean','ELIGIBILITY_REQUIRED');
  if (e.scenario === 'FRESH') assert.equal(e.scope.eligible, true, 'LOCKED_BIKE_MUST_NOT_CHANGE');
  for (const key of ['ownerId','motorcycleId','ownershipEpoch'])
    assert(typeof e.scope[key] === 'string' && e.scope[key].length, 'SCOPE_REQUIRED');
  timestamp(e.now);
  assert(Array.isArray(e.before) && Array.isArray(e.after), 'ROW_ARRAY_REQUIRED');
  const fields = {
    'passport.revocation': ['id','motorcycleId','revokedAt','updatedAt'],
    'sale.archive': ['id','motorcycleId','status','updatedAt'],
    'transfer.revocation': ['id','motorcycleId','status','revokedAt','updatedAt'],
    'component_evidence.unlink': ['id','motorcycleId'],
  };
  const keys = fields[e.selector]; assert(keys, 'PRIVACY_SELECTOR_REQUIRED');
  for (const rows of [e.before,e.after]) {
    const ids = new Set();
    for (const row of rows) {
      exact(row,keys);assert(typeof row.id === 'string' && row.id.length, 'ROW_ID_REQUIRED');
      assert(!ids.has(row.id),'DUPLICATE_EFFECT');ids.add(row.id);
      assert.equal(row.motorcycleId,e.scope.motorcycleId,'WRONG_MOTORCYCLE');
      if ('updatedAt' in row) timestamp(row.updatedAt);
      if ('revokedAt' in row && row.revokedAt !== null) timestamp(row.revokedAt);
      if ('status' in row) assert(typeof row.status === 'string','STATUS_REQUIRED');
    }
  }
  const expected = e.scenario !== 'FRESH' ? [...e.before] : e.selector === 'component_evidence.unlink' ? [] : e.before.map(row => {
    if (e.selector === 'passport.revocation')
      return {...row,revokedAt:row.revokedAt ?? e.now,updatedAt:e.now};
    if (row.status !== 'ACTIVE') return row;
    return e.selector === 'sale.archive' ? {...row,status:'ARCHIVED',updatedAt:e.now}
      : {...row,status:'REVOKED',revokedAt:row.revokedAt ?? e.now,updatedAt:e.now};
  });
  assert.deepEqual([...e.after].sort((a,b)=>a.id.localeCompare(b.id)),
    expected.sort((a,b)=>a.id.localeCompare(b.id)), 'PRIVACY_EFFECT_MISMATCH');
}
module.exports = { validateClearPrivacy };
