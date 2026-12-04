import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { formatRideClock } from '../components/ride/ridePresentation.ts';

const history = readFileSync(new URL('../app/ride-history/[id].tsx', import.meta.url), 'utf8');
const detail = readFileSync(new URL('../app/ride-history/[id]/[rideId].tsx', import.meta.url), 'utf8');

test('History renders scoped canonical local records and excludes trash/tombstones', () => {
  assert.match(history, /listLocalSavedRides\(storage, accountId, id\)/);
  assert.match(history, /listLocalSavedRideTombstones\(storage, accountId, id\)/);
  assert.match(history, /sessionUserId === getSyncUserId\(\)/);
  assert.match(history, /record\.localState !== 'saved'/);
  assert.match(history, /ride\.syncStatus === 'pending' \? 'ride\.savedLocalShort' : 'ride\.syncedShort'/);
  assert.doesNotMatch(history, /Saved on this device · waiting to sync/);
});

test('History and Detail show time, elapsed, distance, bike and local route', () => {
  assert.match(history, /formatDate\(ride\.startedAt, \{ dateStyle: 'medium', timeStyle: 'short' \}\)/);
  assert.match(history, /formatRideClock\(ride\.durationSeconds\)/);
  assert.match(history, /bikeName/);
  assert.match(detail, /readLocalSavedRide\(storage, accountId, id, rideId\)/);
  assert.match(detail, /SavedRideRouteMap route=\{ride\.route\}/);
  assert.match(detail, /formatRideClock\(ride\.durationSeconds\)/);
  assert.equal(formatRideClock(3661), '01:01:01');
});

test('Detail preserves offline GPX, summary sharing and seven-day Trash flow', () => {
  assert.match(detail, /gpxForRide\(ride\)/);
  assert.match(detail, /FileSystem\.writeAsStringAsync/);
  assert.match(detail, /Sharing\.shareAsync/);
  assert.match(detail, /Share\.share/);
  assert.match(detail, /trashLocalSavedRide\(storage, accountId, id, rideId\)/);
  assert.match(detail, /listLocalSavedRideTombstones\(storage, accountId, id\)/);
  assert.match(detail, /testID="saved-ride-export"/);
  assert.match(detail, /testID="saved-ride-share"/);
  assert.match(detail, /testID="saved-ride-trash"/);
});