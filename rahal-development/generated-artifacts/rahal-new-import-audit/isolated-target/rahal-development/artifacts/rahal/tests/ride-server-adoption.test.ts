import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const garage = readFileSync('context/GarageContext.tsx', 'utf8');
const history = readFileSync('app/ride-history/[id].tsx', 'utf8');
const details = readFileSync('app/ride-history/[id]/[rideId].tsx', 'utf8');

test('only current-owner server rides with a route are adopted before Garage publishes them', () => {
  assert.match(garage, /adoptConfirmedSavedRide.*@\/lib\/activeRide/s);
  const fetchedRides = garage.indexOf('const hydratedRides = remoteRides.map');
  const bikeScope = garage.indexOf('const remoteMotorcycleIds = new Set(remote.map');
  const adoption = garage.indexOf('await adoptConfirmedSavedRide(AsyncStorage, capturedUserId, ride.motorcycleId, ride)');
  const publish = garage.indexOf('setRides(mergedRides)', adoption);

  assert.ok(fetchedRides >= 0 && bikeScope > fetchedRides);
  assert.ok(adoption > bikeScope && publish > adoption);
  assert.match(
    garage.slice(bikeScope, adoption),
    /if \(!isCurrent\(\) \|\| !remoteMotorcycleIds\.has\(ride\.motorcycleId\) \|\|\s+rideHistoryTombstones\.has\(ride\.id\) \|\|\s+localRideDeletionTombstones\.has\(savedRideTombstoneIdentity\(ride\.motorcycleId, ride\.id\)\)\) continue;/,
  );
  assert.match(garage.slice(bikeScope, adoption), /if \(!Array\.isArray\(ride\.route\)\)/);
});

test('route-less server summaries fail explicitly and cannot be trashed offline', () => {
  assert.match(details, /routeMissing: 'This server Ride has no GPS route data/);
  assert.match(details, /routeMissing \? localized\.routeMissing : localized\.mapUnavailable/);
  assert.match(details, /\{localRide\?\.localState === 'saved' \? \(/);
  assert.match(details, /archivePending: 'This server Ride must be verified and saved on this device/);
});

test('Garage sweeps expired Ride Trash on startup, foreground, and hourly within the captured account generation', () => {
  assert.match(garage, /sweepExpiredLocalSavedRides.*@\/lib\/rideTrash/s);
  assert.match(garage, /const capturedUserId = syncUserId;\s+const capturedGeneration = generation\.current;/);
  assert.match(garage, /capturedUserId === syncUserId &&\s+capturedGeneration === generation\.current/);
  assert.match(garage, /withHistoryAccountTransaction\(capturedUserId, async \(\) => \{\s+if \(!isCurrent\(\)\) return;\s+await sweepExpiredLocalSavedRides\(AsyncStorage, capturedUserId\);/);
  assert.match(garage, /void sweep\(\);/);
  assert.match(garage, /AppState\.addEventListener\('change', \(state\) => \{\s+if \(state === 'active'\) void sweep\(\);/);
  assert.match(garage, /setInterval\(\(\) => \{ void sweep\(\); \}, 60 \* 60 \* 1000\)/);
  assert.match(garage, /active = false;\s+appState\.remove\(\);\s+clearInterval\(hourly\);/);
});

test('day-15 tombstones scrub persisted and in-memory Garage routes and filter offline History and Detail', () => {
  assert.match(garage, /listAccountSavedRideDeletionTombstones\(AsyncStorage, capturedUserId\)/);
  assert.match(garage, /withoutTombstonedSavedRides\(cached\.rides, tombstones\)/);
  assert.match(garage, /AsyncStorage\.setItem\(scoped\(RIDES_KEY, capturedUserId\), JSON\.stringify\(safeRides\)\)/);
  assert.match(garage, /setRides\(\(previous\) => isCurrent\(\) \? withoutTombstonedSavedRides\(previous, tombstones\) : previous\)/);
  assert.match(garage, /withoutTombstonedSavedRides\(parsedRides, rideTombstones\)/);
  assert.match(history, /listLocalSavedRideTombstones\(storage, accountId, id\)/);
  assert.match(history, /!deletedRideTombstoneIds\.includes\(ride\.id\)/);
  assert.match(history, /!loading && !loadError && getSyncUserId\(\)/);
  assert.match(details, /listLocalSavedRideTombstones\(storage, accountId, id\)/);
  assert.match(details, /tombstones\.some\(\(entry\) => entry\.clientRideId === rideId\)/);
  assert.match(details, /locallyTrashed \|\| localPrivacyStateUnavailable/);
});