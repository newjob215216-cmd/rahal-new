import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { createInteractionGuard, withInteractionGuard } from "../lib/interactionGuard.ts";

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const read = (file: string) => readFileSync(join(root, file), "utf8");
const assertSource = (file: string, patterns: RegExp[]) => {
  const source = read(file);
  for (const pattern of patterns) assert.match(source, pattern, `${file} should contain ${pattern}`);
  return source;
};

test("garage persists selection before navigation and surfaces selection failures", () => {
  const source = assertSource("app/(tabs)/garage.tsx", [
    /selectMotorcycle\(item\.id\)\.then\(\(\) => \{/,
    /router\.push\(\{ pathname: '\/bike\/\[id\]'/,
    /\.catch\(\(error: unknown\) => \{/,
    /testID="garage-selection-error"/,
  ]);
  assert.ok(source.indexOf("selectMotorcycle(item.id).then") < source.indexOf("router.push({ pathname: '/bike/[id]'"));
  assertSource("context/GarageContext.tsx", [
    /throw new Error\('Motorcycle is no longer available\.'\)/,
    /throw new Error\('Sign in before selecting a motorcycle\.'\)/,
  ]);
});

test("bike profile guards selection failures and marks unavailable document rows", () => {
  assertSource("app/bike/[id].tsx", [
    /testID="switch-bike"/,
    /disabled=\{isSelecting\}/,
    /\.catch\(\(\) => setSelectionError/,
    /testID=\{`bike-section-unavailable-\$\{section\.label\.toLowerCase\(\)/,
    /accessibilityState=\{\{ disabled: true \}\}/,
  ]);
});

test("account transfer and signout settle duplicate and error paths", () => {
  assertSource("app/account.tsx", [
    /if \(validateTransfer\.isPending \|\| !transferCredential\.trim\(\)\) return;/,
    /validateTransfer\.mutateAsync/,
    /friendlyError\(error, "That transfer code is unavailable\."/,
    /if \(!transferValidation \|\| confirmTransfer\.isPending\) return;/,
    /friendlyError\(error, "The transfer could not be completed\."/,
    /if \(signingOut\) return;/,
    /setSigningOut\(true\)/,
    /setSigningOut\(false\)/,
    /setSignOutMessage\(t\("account\.signOutError"\)\)/,
  ]);
});

test("add-bike rejects malformed catalog responses and prevents invalid or duplicate saves", () => {
  assertSource("app/add-bike.tsx", [
    /result\.candidates\.filter\(\(item\) => configurationMatchesSelection\(item, next\)\)/,
    /result\.status === 'UNIQUE'/,
    /if \(saving\) return;/,
    /parseMileage\(mileage\)/,
    /!mileage\.trim\(\) \|\| parsedMileage === null/,
    /testID="save-bike"[\s\S]*?disabled=\{!configuration \|\| saving\}/,
  ]);
  assertSource("context/GarageContext.tsx", [
    /const priorAddQueue = addQueue\.current;/,
    /enqueueGenerationWork\(priorAddQueue,/,
  ]);
});

test("history handles initial and pagination failures with explicit retries", () => {
  assertSource("context/HistoryContext.tsx", [
    /setLastError\(null\)/,
    /setLastError\(errorStatus\(e\) === undefined \? 'offline' : String\(errorStatus\(e\) \?\? 'history-unavailable'\)\)/,
    /throw e;/,
  ]);
  assertSource("app/history/[bikeId]/index.tsx", [
    /Promise\.all\(\[/,
    /refreshSummary\(bikeId\)/,
    /loadFirstPage\(bikeId, activeFilters\)/,
    /loadNextPage\(bikeId\)\.catch\(\(\) => setPaginationError\(true\)\)/,
    /testID="history-retry"/,
    /testID="history-pagination-retry"/,
    /setLoadingInitial\(false\)/,
  ]);
});

test("health recalculation and history failures reset state and remain retryable", () => {
  assertSource("context/HealthContext.tsx", [
    /const recalculateHealth = useCallback/,
    /setLastError\(null\)/,
    /setLastError\(String\(status\)\)/,
    /const loadHistory = useCallback/,
    /setLastError\(errorStatus\(error\) === undefined \? 'offline' : String\(errorStatus\(error\) \?\? 'health-history-unavailable'\)\)/,
    /throw error;/,
  ]);
  assertSource("app/health/[bikeId]/index.tsx", [
    /refreshSnapshot\(bikeId\)\.catch/,
    /loadHistory\(bikeId\)\.then\(setHistory\)\.catch/,
    /try \{\s*await recalculateHealth\(bikeId\);\s*\} finally/,
    /testID="health-retry"/,
    /disabled=\{recalculating \|\| \(!!lastError && !snapshot\)\}/,
  ]);
});

test("passport surfaces initial failure, retries, and gates actions without authority", () => {
  assertSource("context/PassportContext.tsx", [
    /setLastError\(null\)/,
    /setLastError\(status === undefined \? 'offline' : String\(status \?\? 'passport-unavailable'\)\)/,
  ]);
  assertSource("app/passport/[bikeId]/index.tsx", [
    /refresh\(bikeId\)\.catch\(\(\) => setRefreshError\(true\)\)/,
    /testID="passport-retry"/,
    /const authoritativeUnavailable = \(!!lastError \|\| refreshError\) && !state;/,
    /testID="passport-share"[\s\S]*?disabled=\{authoritativeUnavailable\}/,
    /testID="passport-sale"[\s\S]*?disabled=\{authoritativeUnavailable\}/,
  ]);
});

test("AI gates failed authority reads and prevents duplicate settlement", () => {
  const source = read("app/(tabs)/ai.tsx");
  assert.match(source, /capabilitiesUnavailable/);
  assert.match(source, /creditsUnavailable/);
  assert.match(source, /sendInFlightRef/);
  assert.match(source, /sendInFlightRef\.current\.tryAcquire/);
  assert.match(source, /sendInFlightRef\.current\.release/);
  assert.match(source, /getAiCredits\(\)\.then\(setCredits\)/);
});

test("AI insufficient-credit early return releases the interaction guard", async () => {
  const guard = createInteractionGuard();
  let remaining = 0;
  let committed = 0;
  const attempt = () => withInteractionGuard(guard, async () => {
    if (remaining < 1) return "credits";
    committed += 1;
    return "sent";
  });

  assert.equal(await attempt(), "credits");
  remaining = 1;
  assert.equal(await attempt(), "sent");
  assert.equal(committed, 1);
  assert.equal(guard.isHeld(), false);
});

test("map failed location acquisition releases the route guard", async () => {
  const guard = createInteractionGuard();
  let locationAvailable = false;
  let routeCalls = 0;
  const attempt = () => withInteractionGuard(guard, async () => {
    if (!locationAvailable) return "location-unavailable";
    routeCalls += 1;
    return "route-ready";
  });

  assert.equal(await attempt(), "location-unavailable");
  locationAvailable = true;
  assert.equal(await attempt(), "route-ready");
  assert.equal(routeCalls, 1);
  assert.equal(guard.isHeld(), false);
});

test("map keeps routing in-app and guards duplicate route and search requests", () => {
  const source = read("app/(tabs)/map.tsx");
  assert.doesNotMatch(source, /Linking\.openURL|canOpenURL|externalMapsInFlight/);
  assert.match(source, /getMapRoute\(/);
  assert.match(source, /routeInFlight/);
  assert.match(source, /searchInFlight/);
});

test("billing checkout controls are visibly and behaviorally unavailable", () => {
  const source = read("app/monetization.tsx");
  assert.match(source, /billing-checkout-unavailable/);
  assert.match(source, /testID="billing-upgrade-plus"[\s\S]*?disabled/);
  assert.match(source, /testID="billing-buy-garage"[\s\S]*?disabled/);
  assert.match(source, /checkoutNotConfigured/);
  assert.doesNotMatch(source, /providerReadiness\.missing\.join/);
  assert.doesNotMatch(source, /productIds/);
  assert.match(source, /\{subscription \? \(/);
  assert.doesNotMatch(source, /subscription \? t\(billingProviderKey/);
  assert.doesNotMatch(source, /subscription \? t\(billingStatusKey/);
});