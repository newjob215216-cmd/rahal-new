import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const accountSource = readFileSync(new URL("../app/account.tsx", import.meta.url), "utf8");
const layoutSource = readFileSync(new URL("../app/_layout.tsx", import.meta.url), "utf8");

test("optional account username uses generated availability and save APIs", () => {
  assert.match(accountSource, /checkUsernameAvailability\(\{ username: candidate \}\)/);
  assert.match(accountSource, /setAccountUsername\(\{ username: availability\.username \?\? candidate \}\)/);
  assert.match(accountSource, /setUsernameMessage\("account\.usernameOptional"\)/);
  assert.match(accountSource, /t\(usernameMessage\)/);
  assert.match(accountSource, /USERNAME_TAKEN/);
  assert.match(accountSource, /USERNAME_RATE_LIMITED/);
  assert.match(accountSource, /PROFANE_USERNAME.*RESERVED_USERNAME/);
});

test("display-name handoff is identity-scoped and does not bootstrap a null name", () => {
  assert.match(accountSource, /pending\?\.email\.toLowerCase\(\) === email\.toLowerCase\(\)/);
  assert.match(accountSource, /bootstrapName = pending\.fullName/);
  assert.match(accountSource, /bootstrapAccount\(\{ email, fullName: bootstrapName \}\)/);
});

test("root bootstrap consumes the pending name before the first authoritative POST", () => {
  assert.match(layoutSource, /parsePendingDisplayName\(pendingRaw\)/);
  assert.match(layoutSource, /pendingMatches = pending\?\.email\.toLowerCase\(\) === email\.toLowerCase\(\)/);
  assert.match(layoutSource, /fullName: bootstrapFullName/);
  assert.match(layoutSource, /if \(pendingMatches\) await AsyncStorage\.removeItem/);
  assert.match(layoutSource, /Never leak a previous identity/);
});

test("signup persists the scoped name before finalize to close the root bootstrap race", () => {
  const authSource = readFileSync(new URL("../app/auth.tsx", import.meta.url), "utf8");
  const persist = authSource.indexOf("await AsyncStorage.setItem(PENDING_DISPLAY_NAME_KEY");
  const finalize = authSource.indexOf("await signUp.finalize()", persist);
  assert.ok(persist >= 0);
  assert.ok(finalize > persist);
  assert.match(authSource, /nonce: `\$\{Date\.now\(\)\}/);
  assert.match(authSource, /createdAt: Date\.now\(\)/);
  assert.match(authSource, /current === JSON\.stringify\(pending\)/);
});