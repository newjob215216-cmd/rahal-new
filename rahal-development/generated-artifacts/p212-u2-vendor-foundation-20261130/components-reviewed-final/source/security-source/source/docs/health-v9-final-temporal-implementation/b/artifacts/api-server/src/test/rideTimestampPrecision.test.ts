import { expect, it } from "vitest";
import { validateRecordedAt, validateRideStartedAt } from "../lib/rideState";
import { instant } from "../lib/canonicalHealthInputManifest";
import { normalizeResourceDates, validateRidePayload } from "../lib/privateHistory";
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { build } from "esbuild";

it("D07.1 original divergence: Date START defaults retain .013 inside the .012 epoch", () => {
  const start = new Date("2026-10-01T10:00:00.013Z");
  expect(validateRecordedAt(start, start.getTime()).toISOString()).toBe("2026-10-01T10:00:00.013Z");
});

it("canonical microsecond normalization and exact inclusive START replay bounds are unchanged", () => {
  const now = Date.parse("2026-10-01T10:00:00.012Z");
  expect(validateRideStartedAt("2026-10-01T12:00:00.012001+02:00", now)).toBe("2026-10-01T10:00:00.012001Z");
  expect(validateRideStartedAt("Thu, 01 Oct 2026 10:00:00 GMT", now)).toBe("2026-10-01T10:00:00.000Z");
  expect(instant(validateRideStartedAt("2026-10-01T10:00:00.012Z", now))).toBe("2026-10-01T10:00:00.012000Z");
  expect(validateRideStartedAt("2026-10-01T10:05:00.012000Z", now)).toBe("2026-10-01T10:05:00.012Z");
  expect(() => validateRideStartedAt("2026-10-01T10:05:00.012001Z", now)).toThrow(/offline replay window/);
  const lower = new Date(now - 30 * 86400000).toISOString();
  expect(validateRideStartedAt(lower, now)).toBe(lower);
  expect(() => validateRideStartedAt("2026-09-01T10:00:00.011999Z", now)).toThrow(/offline replay window/);
  for (const invalid of ["not-a-time", "2026-10-01T10:00:00.0120001Z", "2026-02-30T10:00:00.012001Z"]) {
    expect(() => validateRideStartedAt(invalid, now)).toThrow();
  }
});

it("history hydration preserves submilliseconds without changing legacy Date hydration or hashes", () => {
  expect(normalizeResourceDates("rides", { startedAt: "2026-10-01T10:00:00.012Z" }).startedAt)
    .toEqual(new Date("2026-10-01T10:00:00.012Z"));
  expect(normalizeResourceDates("rides", { startedAt: "2026-10-01T12:00:00.012001+02:00" }).startedAt)
    .toBe("2026-10-01T10:00:00.012001Z");
  expect(() => validateRidePayload({
    startedAt: "2026-10-01T10:00:00.012001Z", endedAt: "2026-10-01T10:00:00.012000Z",
  })).toThrow("endedAt must not be before startedAt");
  expect(() => validateRidePayload({
    startedAt: "2026-10-01T10:00:00.012001Z", endedAt: "2026-10-01T10:00:00.012001Z",
  })).not.toThrow();
});

for (const [name, replacement] of [
  ["truncate_milliseconds", 'const start = instant(new Date(Math.floor(validated.getTime() / 1000) * 1000));'],
  ["round_to_seconds", 'const start = instant(new Date(Math.round(validated.getTime() / 1000) * 1000));'],
  ["substitute_current_time", 'const start = instant(new Date(now));'],
]) {
  it(`kills actual isolated START source mutation: ${name}`, async () => {
    const expected = "2026-10-01T10:00:00.999999Z", now = Date.parse("2026-10-01T10:00:01.500Z");
    expect(validateRideStartedAt(expected, now)).toBe(expected);
    const path = resolve("src/lib/rideState.ts"), original = readFileSync(path, "utf8");
    const site = original.match(/const start = instant\([^\n]+\);/)![0];
    expect(original.split(site)).toHaveLength(2);
    let edits = 0;
    const result = await build({
      stdin: { contents: 'export * from "./rideState";', resolveDir: resolve("src/lib"), loader: "ts" },
      bundle: true, write: false, platform: "node", format: "cjs", target: "node22",
      plugins: [{ name: "isolated-precision-mutant", setup(plugin) {
        plugin.onLoad({ filter: /rideState\.ts$/ }, () => { edits++; return { contents: original.replace(site, replacement), loader: "ts" }; });
      } }],
    });
    const module = { exports: {} as { validateRideStartedAt: typeof validateRideStartedAt } };
    new Function("require", "module", "exports", result.outputFiles[0].text)(createRequire(import.meta.url), module, module.exports);
    expect(edits).toBe(1);
    expect(module.exports.validateRideStartedAt(expected, now)).not.toBe(expected);
    expect(readFileSync(path, "utf8")).toBe(original);
    console.info("D071_SOURCE_MUTANT", name, "baseline PASS; killed");
  });
}