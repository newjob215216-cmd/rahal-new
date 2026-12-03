import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  buildSaleMutation,
  emptySaleSections,
  guardedSaleResult,
  guardDisplayedSaleCredential,
  sanitizeSaleCache,
  saleRequestAllowlist,
  statusAllowsContact,
  statusAllowsTransition,
} from './salePhase11.ts';

test('sale sections and contact are conservative by default', () => {
  const sections = emptySaleSections();
  assert.equal(Object.values(sections).filter(value => value === true).length, 0);
  const request = buildSaleMutation({
    operationId: 'draft-1',
    contactEnabled: true,
    contactConsent: false,
    contactValue: 'seller@example.com',
    sections,
  });
  assert.equal(request.contactEnabled, false);
  assert.equal(request.contactConsent, false);
  assert.equal(request.contactMethod, 'NONE');
  assert.equal(request.contactValue, null);
});

test('sale request allowlist excludes authoritative fields', () => {
  const request = saleRequestAllowlist({
    operationId: 'draft-1',
    sections: emptySaleSections(),
    mileage: 10,
    history: [],
    health: { score: 1 },
  });
  assert.equal('mileage' in request, false);
  assert.equal('history' in request, false);
  assert.equal('health' in request, false);
});

test('late account result loses one-time sale credentials', () => {
  const result = guardedSaleResult(
    { listingId: 'l1', credential: 'RAHAL-SALE-secret', publicCredential: 'RAHAL-SALE-secret' },
    { userId: 'next', generation: 2 },
    { userId: 'prior', generation: 1 },
  );
  assert.equal(result.credential, undefined);
  assert.equal(result.publicCredential, undefined);
});

test('durable sale cache sanitizer removes credentials from every entry', () => {
  const cache = sanitizeSaleCache({
    bike1: { listingId: 'l1', credential: 'RAHAL-SALE-secret', publicCredential: 'RAHAL-SALE-secret' },
    bike2: null,
  });
  assert.equal(JSON.stringify(cache).includes('RAHAL-SALE-secret'), false);
  assert.equal(cache.bike1?.listingId, 'l1');
});

test('post-display account switch hides an already shown credential', () => {
  const shown = guardDisplayedSaleCredential('RAHAL-SALE-secret', 'owner-a:4', 'owner-a:4');
  assert.equal(shown, 'RAHAL-SALE-secret');
  const afterSwitch = guardDisplayedSaleCredential(shown, 'owner-a:4', 'owner-b:5');
  assert.equal(afterSwitch, null);
  assert.equal(JSON.stringify({ afterSwitch }).includes('RAHAL-SALE-secret'), false);
});

test('sold policy disables public contact', () => {
  assert.equal(statusAllowsContact('SOLD'), false);
  assert.equal(statusAllowsContact('ACTIVE'), true);
});

test('sale transition policy matches the owner state matrix', () => {
  const allowed = [
    ['DRAFT', 'ACTIVE'], ['DRAFT', 'ARCHIVED'],
    ['ACTIVE', 'SOLD'], ['ACTIVE', 'ARCHIVED'],
    ['SOLD', 'ARCHIVED'],
  ] as const;
  for (const [from, to] of allowed) assert.equal(statusAllowsTransition(from, to), true, `${from} -> ${to}`);
  for (const from of ['DRAFT', 'ACTIVE', 'SOLD', 'ARCHIVED'] as const) {
    for (const to of ['DRAFT', 'ACTIVE', 'SOLD', 'ARCHIVED'] as const) {
      if (!allowed.some(([allowedFrom, allowedTo]) => allowedFrom === from && allowedTo === to)) {
        assert.equal(statusAllowsTransition(from, to), false, `${from} -> ${to}`);
      }
    }
  }
});