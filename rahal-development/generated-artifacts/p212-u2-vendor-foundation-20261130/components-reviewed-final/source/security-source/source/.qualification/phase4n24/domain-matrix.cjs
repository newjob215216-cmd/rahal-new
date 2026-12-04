// Expected-state preparation only. No query/route runner.
const assert = require('node:assert/strict');
const { callbackIds } = require('./pi-schema.cjs');
const maps = {
  'sync-mutate': {
    source: 'routes/sync.ts:135',
    cells: { success: true, 'callback-failure': true, rollback: true, 'commit-known': true,
      'commit-unknown': true, disposition: true, ownership: true, accounting: true,
      'existing-no-operation-ID': false, 'global-bike-access-transaction': false },
    domain: {
      mileage: 'Selected motorcycle/ride mutation branch and existing mileage guard; never assume every entity changes mileage',
      rides: 'Selected ride entity only: insertion/deletion and deduplication baseline',
      'maintenance-state': 'Maintenance schedule or permitted legacy record branch; authoritative completion writes remain prohibited',
      'resource-state': 'Selected entity/revision/tombstone and sync change rows',
    },
  },
  'sync-clear': {
    source: 'routes/sync.ts:549-613',
    cells: { success: true, 'callback-failure': true, rollback: true, 'commit-known': true,
      'commit-unknown': true, disposition: true, ownership: true, accounting: true,
      'existing-no-operation-ID': false, 'global-bike-access-transaction': false },
    domain: {
      'clear-epoch': 'Fresh clear adds exactly one; receipt replay adds zero',
      'resource-state': 'Accessible motorcycle/entity tombstones; excluded locked bikes unchanged',
      'privacy-state': 'Passport revocation, active sale archive, transfer revocation and component evidence unlink',
    },
  },
  'raw-ride': {
    source: 'routes/ride.ts:115',
    cells: { success: true, 'callback-failure': true, rollback: true, 'commit-known': true,
      'commit-unknown': true, disposition: true, ownership: true, accounting: true,
      'existing-no-operation-ID': false, 'global-bike-access-transaction': false },
    domain: {
      mileage: 'Original eligible finalized-ride increment, not each state transition',
      rides: 'Official ride output only for applicable finalization',
      'ride-session-state': 'Exact command-specific session state, sequence and timing',
      events: 'Discard audit row only for the applicable discard command; not arbitrary history-event creation',
      'resource-state': 'Actual raw/state payload and associated sync changes',
    },
  },
  'motorcycle-create': {
    source: 'routes/garage.ts:286-440',
    cells: { success: true, 'callback-failure': true, rollback: true, 'commit-known': true,
      'commit-unknown': true, disposition: true, ownership: true, accounting: true,
      'existing-no-operation-ID': true, 'global-bike-access-transaction': false },
    domain: {
      mileage: 'Initial mileage and exactly one initial owner-reported mileage event on new insertion',
      'creation-identity': 'Motorcycle identity and current ownership row; replay no second creation',
      'initial-configuration': 'Canonical resolved configuration or permitted legacy freeform branch',
      'maintenance-state': 'Optional initial service only on actual new motorcycle insertion',
      services: 'Optional initial service row only when requested and valid',
      'generated-identity-time': 'Capture actual created IDs/timestamps; no resampling at replay',
      'resource-state': 'Knowledge profile where configuration supplied; original sync/Y rows',
    },
  },
  'legacy-ride-create': {
    source: 'routes/garage.ts:865-962',
    cells: { success: true, 'callback-failure': true, rollback: true, 'commit-known': true,
      'commit-unknown': true, disposition: true, ownership: true, accounting: true,
      'existing-no-operation-ID': true, 'global-bike-access-transaction': true },
    domain: {
      rides: 'Exactly one successful insertion or matching clientRequestId duplicate',
      mileage: 'Increment only on eligible successful insertion; duplicate adds zero',
      'generated-identity-time': 'Prepared ride ID/time is reused rather than resampled',
      'resource-state': 'Ride/motorcycle sync changes only for actual nonduplicate insertion',
    },
  },
};
function callbackMatrix() {
  return callbackIds.map(callback => ({
    callback, ...structuredClone(maps[callback]), qualified: false, observed: false,
    prerequisites: ['F-01 authenticated traversal BLOCKED', 'RELEASE/F2 unresolved', 'separate native authorization'],
  }));
}
function validateCell(callback, cell) {
  assert(typeof callback === 'string' && typeof cell === 'string', 'CANONICAL_MATRIX_KEY_REQUIRED');
  assert(Object.hasOwn(maps, callback));
  assert(Object.hasOwn(maps[callback].cells, cell) && maps[callback].cells[cell] === true, 'non-applicable matrix cell');
}
function validateDomainExpectation(callback, e) {
  require('./domain-effects.cjs').validateSourceEffect(callback, e);
  assert(Object.hasOwn(maps, callback));
  assert(Object.hasOwn(maps[callback].domain, e.domain), 'domain on wrong callback');
  assert.equal(e.observed, false);
  assert(['FRESH', 'REPLAY', 'ROLLBACK', 'DUPLICATE'].includes(e.scenario));
  // Concrete, explicitly supplied expected observations, never an invented DB capture.
  for (const k of ['condition', 'selector', 'source']) assert(typeof e[k] === 'string' && e[k].length);
  assert(Object.hasOwn(e, 'before') && Object.hasOwn(e, 'after'));
  assert(['UNCHANGED', 'DELTA', 'EXACT'].includes(e.relation));
  if (e.relation === 'UNCHANGED') assert.deepEqual(e.after, e.before);
  if (e.relation === 'DELTA') {
    assert(Number.isFinite(e.before) && Number.isFinite(e.after) && Number.isFinite(e.delta));
    assert.equal(e.after - e.before, e.delta);
  }
  if (e.scenario === 'REPLAY' || e.scenario === 'ROLLBACK') {
    assert.equal(e.relation, 'UNCHANGED');
    assert.deepEqual(e.after, e.before);
  }
  if (e.domain === 'clear-epoch' && e.scenario === 'FRESH') {
    assert.equal(e.relation, 'DELTA'); assert.equal(e.delta, 1);
  }
  return structuredClone(e);
}
module.exports = { callbackMatrix, validateCell, validateDomainExpectation };
