import assert from "node:assert/strict";
import { test } from "node:test";
import { createSaudiRidePhraseSession, SAUDI_RIDE_PHRASES } from "../localization/saudiRidePhrase.ts";

test("Saudi ride phrase session returns only an approved phrase and stays stable", () => {
  const session = createSaudiRidePhraseSession(() => 0.25);
  const first = session();
  assert.ok((SAUDI_RIDE_PHRASES as readonly string[]).includes(first));
  assert.equal(session(), first);
});

test("a new launch can select a different Saudi ride phrase deterministically", () => {
  const first = createSaudiRidePhraseSession(() => 0)();
  const second = createSaudiRidePhraseSession(() => 0.99)();
  assert.notEqual(first, second);
});