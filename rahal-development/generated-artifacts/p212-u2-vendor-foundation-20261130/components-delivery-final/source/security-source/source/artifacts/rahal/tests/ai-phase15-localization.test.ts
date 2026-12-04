import assert from "node:assert/strict";
import test from "node:test";
import fs from "node:fs";

const phase15Keys = [
  "ai.serverLocked",
  "ai.creditBalance",
  "ai.creditsExhausted",
  "ai.creditsUnavailable",
  "ai.resetOn",
  "ai.history",
  "ai.selectBike",
  "ai.sources",
  "ai.unavailable",
  "ai.photoPermission",
  "ai.documentUnavailable",
  "ai.voiceUnavailable",
  "ai.dangerousState",
  "ai.renewalBody",
  "ai.textCost",
];

test("Phase 15 AI copy is assembled for all four supported locales", () => {
  const source = fs.readFileSync("localization/index.ts", "utf8");
  for (const key of phase15Keys) {
    const count = [...source.matchAll(new RegExp(`"${key.replaceAll(".", "\\.")}"\\s*:\\s*"`, "g"))].length;
    assert.ok(count >= 3, `${key} must have EN/AR/TR base values`);
  }
  assert.match(source, /commonTranslations\["ar-SA"\] = \{ \.\.\.commonTranslations\.ar/);
});