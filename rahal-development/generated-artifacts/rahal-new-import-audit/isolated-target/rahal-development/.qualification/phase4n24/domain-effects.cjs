// Closed source-derived selectors. These constrain expectations, never prove writes.
const assert = require('node:assert/strict');
const { own, preparation } = require('./proof-boundary.cjs');
const selectors = {
  'sync-mutate': {
    mileage: ['motorcycles.current_mileage'],
    rides: ['rides'],
    'maintenance-state': ['maintenance_schedules', 'legacy_maintenance_records'],
    'resource-state': ['sync_entities', 'sync_changes'],
  },
  'sync-clear': {
    'clear-epoch': ['owner clearEpoch'],
    'resource-state': ['motorcycles.deleted_at', 'sync_entities.deleted_at'],
    'privacy-state': ['passport.revocation', 'sale.archive', 'transfer.revocation', 'component_evidence.unlink'],
  },
  'raw-ride': {
    mileage: ['motorcycles.current_mileage'],
    rides: ['rides'],
    'ride-session-state': ['ride_sessions'],
    events: ['discard_audit'],
    'resource-state': ['sync_entities', 'sync_changes'],
  },
  'motorcycle-create': {
    mileage: ['motorcycles.current_mileage', 'initial_mileage_event'],
    'creation-identity': ['motorcycle.identity'],
    'initial-configuration': ['motorcycle.configuration'],
    'maintenance-state': ['initial_service'],
    services: ['initial_service'],
    'generated-identity-time': ['motorcycle.generated'],
    'resource-state': ['knowledge_profile', 'sync_changes'],
  },
  'legacy-ride-create': {
    rides: ['rides'],
    mileage: ['motorcycles.current_mileage'],
    'generated-identity-time': ['ride.generated'],
    'resource-state': ['sync_changes'],
  },
};
function validateSourceEffect(callback, e) {
  preparation(e);
  assert(typeof callback === 'string' && Object.hasOwn(selectors, callback), 'CANONICAL_CALLBACK_REQUIRED');
  own(e, ['domain', 'selector', 'scenario', 'before', 'after', 'relation']);
  assert(typeof e.domain === 'string' && Object.hasOwn(selectors[callback], e.domain), 'DOMAIN_CALLBACK_MISMATCH');
  assert(selectors[callback][e.domain].includes(e.selector), 'SOURCE_SELECTOR_FORBIDDEN');
  if (e.scenario === 'DUPLICATE') {
    assert.equal(e.relation, 'UNCHANGED', 'DUPLICATE_MUST_NOT_WRITE');
    assert.deepEqual(e.after, e.before, 'DUPLICATE_MUST_NOT_WRITE');
  }
  if (e.domain === 'clear-epoch') {
    assert(Number.isSafeInteger(e.before) && e.before >= 0 && Number.isSafeInteger(e.after) && e.after >= 0, 'EPOCH_INTEGER_REQUIRED');
    return; // relation and exact +1 validated by outer validator
  }
  if (callback === 'sync-clear' && e.domain === 'privacy-state') {
    require('./clear-privacy-contract.cjs').validateClearPrivacy(e);
    return;
  }
  if (e.selector === 'motorcycles.current_mileage') {
    assert(Number.isFinite(e.before) && e.before >= 0 && Number.isFinite(e.after) && e.after >= 0, 'MILEAGE_NUMBER_REQUIRED');
    if (e.relation === 'UNCHANGED') return;
  }
  own(e, ['scope', 'branch']);
  own(e.scope, ['ownerId', 'motorcycleId', 'ownershipEpoch']);
  for (const v of Object.values(e.scope)) assert(typeof v === 'string' && v.length, 'DOMAIN_SCOPE_REQUIRED');
  if (e.selector === 'motorcycles.current_mileage') {
    assert.equal(e.relation, 'DELTA', 'MILEAGE_DELTA_REQUIRED');
    assert(Number.isFinite(e.delta) && e.delta >= 0, 'MILEAGE_DELTA_INVALID');
    const branches = {
      'sync-mutate': ['GUARDED_MILEAGE_MUTATION'],
      'raw-ride': ['ELIGIBLE_SAVE'],
      'motorcycle-create': ['NEW_MOTORCYCLE'],
      'legacy-ride-create': ['ELIGIBLE_NEW_RIDE'],
    };
    assert(branches[callback]?.includes(e.branch), 'MILEAGE_BRANCH_FORBIDDEN');
    own(e, ['expectedDistance']);
    assert.equal(e.delta, e.expectedDistance, 'MILEAGE_SOURCE_DELTA_MISMATCH');
    return;
  }
  // Do not accept arbitrary EXACT payloads as source-correct row mutations.
  // Complex row effects need a complete branch-specific source contract.
  assert.fail('ROW_EFFECT_CONTRACT_NOT_IMPLEMENTED');
}
// Typed row projections are a separate explicit entry, not authority for the
// legacy label-only EXACT shape. Old incomplete expectations still fail closed.
module.exports = { validateSourceEffect,
  validateRowEffect: (...args) => require('./rows/index.cjs').validateRowEffect(...args),
  validateRowEffectSet: (...args) => require('./rows/index.cjs').validateRowEffectSet(...args),
};
