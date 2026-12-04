import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { GuestMotorcycleStore } from './guestMotorcycles.ts';

const input = { manufacturer: 'CFMOTO', model: '250 CL-X', year: '2025', engineSize: '250', mileage: 0 };
test('create, edit, delete are ephemeral and have no permanent identity', async () => {
  const store = new GuestMotorcycleStore();
  await assert.rejects(store.createMotorcycle(input));
  await store.enterGuest();
  const bike = await store.createMotorcycle(input);
  assert.match(bike.id, /^guest-session-/);
  assert.equal('rahalMotorcycleId' in bike, false);
  await store.updateMotorcycle(bike.id, { nickname: 'رحال' });
  assert.equal((await store.listMotorcycles())[0].nickname, 'رحال');
  await store.deleteMotorcycle(bike.id);
  assert.deepEqual(await store.listMotorcycles(), []);
});
test('leaving guest and process/provider restart cannot restore motorcycles', async () => {
  const first = new GuestMotorcycleStore();
  await first.enterGuest();
  await first.createMotorcycle(input);
  assert.deepEqual(await new GuestMotorcycleStore().getSnapshot(), { session: null, motorcycles: [] });
  await first.exitGuest();
  assert.deepEqual(await first.getSnapshot(), { session: null, motorcycles: [] });
  assert.deepEqual((await first.enterGuest()).motorcycles, []);
});
test('snapshots cannot mutate the internal store, migration is unavailable', async () => {
  const store = new GuestMotorcycleStore();
  await store.enterGuest();
  const bike = await store.createMotorcycle(input);
  bike.model = 'changed';
  const snapshot = await store.getSnapshot();
  snapshot.motorcycles[0].model = 'changed again';
  assert.equal((await store.listMotorcycles())[0].model, input.model);
  assert.equal('completeMigration' in store, false);
});
test('guest store has no IO, bootstrap, uploads, passport, health, maintenance or ride dependencies', () => {
  const source = readFileSync(new URL('./guestMotorcycles.ts', import.meta.url), 'utf8');
  assert.doesNotMatch(source, /\bimport\b|fetch\(|AsyncStorage|SecureStore|localStorage|bootstrap|\bsync\b|upload|passport|health|maintenance|rideHistory/i);
});