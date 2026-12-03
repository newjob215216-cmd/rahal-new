import assert from "node:assert/strict";
import { test } from "node:test";
import fs from "node:fs";

const source = fs.readFileSync("localization/index.ts", "utf8");

test("consumer picker exposes only canonical locales", () => {
  assert.match(source, /SELECTABLE_LOCALES = \["en", "ar", "ar-SA", "tr"\]/);
  const picker = source.slice(source.indexOf("SUPPORTED_LANGUAGES"), source.indexOf("];", source.indexOf("SUPPORTED_LANGUAGES")) + 2);
  assert.match(picker, /code: "ar-SA"/);
  assert.doesNotMatch(picker, /code: "sa"/);
  assert.match(source, /legacy `sa`/);
});

test("core catalog keys have EN/AR/SA/TR values and placeholder parity", () => {
  const block = source.slice(source.indexOf("const coreTranslations"), source.indexOf("const commonTranslations"));
  const keys = [...block.matchAll(/"((?:auth|catalog|map|bike|common)\.[^"]+)":\s*"([^"]*)"/g)];
  assert.ok(keys.length > 20);
  for (const [, key, value] of keys) {
    const count = [...block.matchAll(new RegExp(`"${key.replaceAll(".", "\\.")}"\\s*:\\s*"`, "g"))].length;
    assert.equal(count, 3, `${key} must have EN/AR/TR values in the base catalog`);
    const placeholders = (value.match(/\{[^}]+\}/g) ?? []).sort().join("|");
    const values = [...block.matchAll(new RegExp(`"${key.replaceAll(".", "\\.")}"\\s*:\\s*"([^"]*)"`, "g"))]
      .map((match) => (match[1].match(/\{[^}]+\}/g) ?? []).sort().join("|"));
    assert.ok(values.every((candidate) => candidate === placeholders), `${key} placeholder parity`);
  }
});

test("missing translations return raw keys and legacy Saudi values migrate", () => {
  assert.match(source, /const value = commonTranslations\[canonical\]\?\.\[key\] \?\? key/);
  assert.match(source, /value === "sa".*return "ar-SA"/);
  assert.match(source, /const canonical = normalizeLocale\(locale\)/);
});

test("web and native maps localize controls and expose RTL direction", () => {
  for (const file of ["components/map/RahalMapView.web.tsx", "components/map/RahalMapView.native.tsx"]) {
    const content = fs.readFileSync(file, "utf8");
    assert.match(content, /rtl \? ['"]rtl['"] : ['"]ltr['"]/);
  }
  const screen = fs.readFileSync("app/(tabs)/map.tsx", "utf8");
  assert.match(screen, /map\.currentLocation/);
});

test("guest Arabic default is volatile and respects explicit language preferences", () => {
  assert.match(source, /setHasExplicitPreference\(Boolean\(stored\)\)/);
  const guestDefault = source.slice(source.indexOf("const applyGuestDefault"), source.indexOf("const rtl = isRTL(locale)"));
  assert.match(guestDefault, /ready && !hasExplicitPreference/);
  assert.match(guestDefault, /setLocaleState\("ar"\)/);
  assert.doesNotMatch(guestDefault, /setItem|setLocale\(/);
  const provider = fs.readFileSync("context/GuestSessionContext.tsx", "utf8");
  assert.match(provider, /if \(session && !isSignedIn\) applyGuestDefault\(\)/);
  const home = fs.readFileSync("app/(tabs)/index.tsx", "utf8");
  assert.equal((home.match(/testID="home-language"/g) ?? []).length, 2);
  const policy = fs.readFileSync("lib/capabilities.ts", "utf8");
  assert.match(policy, /root === 'language'/);
  const picker = fs.readFileSync("app/language.tsx", "utf8");
  assert.match(picker, /if \(isSignedIn && user\?\.primaryEmailAddress\?\.emailAddress\)/);
});

test("full motorcycle history labels exist for every supported locale", () => {
  for (const key of ["bike.fullHistory", "bike.fullHistoryDetail"]) {
    for (const locale of ["en", "tr"]) {
      const block = source.slice(source.lastIndexOf(`Object.assign(commonTranslations.${locale}, {`)).split("});")[0];
      assert.ok(block.includes(`"${key}"`), `${locale}: ${key}`);
    }
    assert.equal([...source.matchAll(new RegExp(`"${key.replaceAll(".", "\\.")}"\\s*:`, "g"))].length, 4, `${key}: EN/AR/SA/TR`);
  }
});