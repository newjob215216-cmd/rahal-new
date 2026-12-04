import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { build } from "esbuild";
import { expect, it } from "vitest";
import * as baseline from "../lib/usageEvidenceBoundary";
import { routePoints, usageFixture, type UsageFixture } from "./usageEvidenceFixtures";
type Implementation = typeof baseline;
const run = (m: Implementation, change: (f: UsageFixture) => void = () => {}) => {
  const f = usageFixture(); change(f); return m.evaluateUsageEvidence(f.input, f.request, f.sources);
};
const gps = (f: UsageFixture) => { f.sources[0].points = [...routePoints(3)]; };
type Mutant = { name: string; edits: [string, string][]; probe: (m: Implementation) => boolean };
const mutants: Mutant[] = [
  { name: "GPS_to_mechanical_evidence", edits: [['physicalCondition: "NOT_ESTABLISHED"', 'physicalCondition: sources.some(s => s.points.length) ? "ESTABLISHED" : "NOT_ESTABLISHED"']],
    probe: (m) => run(m, gps).physicalCondition === "NOT_ESTABLISHED" },
  { name: "GPS_to_independent_evidence", edits: [['independenceBenefit: false', 'independenceBenefit: sources.some(s => s.points.length)']],
    probe: (m) => run(m, gps).assessments.every((a) => !a.independenceBenefit) },
  { name: "telemetry_to_authoritative", edits: [['authority: "not_established", verification:', 'authority: s.sourceKind === "device_observed" ? "authoritative" : "not_established", verification:']],
    probe: (m) => run(m, (f) => { f.sources[0].sourceKind = "device_observed"; }).provenance.every((p) => p.authority === "not_established") },
  { name: "owner_usage_to_measured", edits: [['? "reported_claim" :', '? "measured" :']],
    probe: (m) => run(m, (f) => { f.sources[0].sourceKind = "owner_entered"; }).provenance[0].representation === "reported_claim" },
  { name: "AI_summary_to_original", edits: [['if (s.sourceKind === "ai_derived" || s.sourceKind === "ocr_extracted") flag(s.id, "DERIVED_NOT_ORIGINAL");',
    'if (s.sourceKind === "ocr_extracted") flag(s.id, "DERIVED_NOT_ORIGINAL");']],
    probe: (m) => !run(m, (f) => { f.sources[0].sourceKind = "ai_derived"; }).assessments[0].metadataEligible },
  { name: "duplicate_ride_to_independent", edits: [['independenceBenefit: false', 'independenceBenefit: sources.length > byId.size']],
    probe: (m) => run(m, (f) => { f.sources.push(structuredClone(f.sources[0])); }).assessments.every((a) => !a.independenceBenefit) },
  { name: "missing_unit_accepted", edits: [['if (v.unit === null) flag(s.id, "UNIT_MISSING");', 'if (v.unit === null) { /* accepted */ }']],
    probe: (m) => !run(m, (f) => { f.sources[0].measurement!.unit = null; }).assessments[0].metadataEligible },
  { name: "incompatible_unit_accepted", edits: [['else if (v.unit !== unitFor[v.type]) throw new Error("D06_INCOMPATIBLE_UNIT");', '/* incompatible accepted */']],
    probe: (m) => { try { run(m, (f) => { f.sources[0].measurement!.unit = "V"; }); return false; } catch { return true; } } },
  { name: "missing_timestamp_current_time", edits: [['if (s.observedAt === null) flag(s.id, "OBSERVATION_TIME_MISSING");',
    'if (s.observedAt === null) s.observedAt = request.evaluatedAt;']],
    probe: (m) => !run(m, (f) => { f.sources[0].observedAt = null; f.sources[0].endedAt = null; f.sources[0].recordedAt = null; f.sources[0].acquiredAt = null; }).assessments[0].metadataEligible },
  { name: "future_timestamp_valid", edits: [['if (t !== null && t > request.evaluatedAt) flag(s.id, "FUTURE_TIME");', '/* future accepted */']],
    probe: (m) => !run(m, (f) => { f.sources[0].acquiredAt = "2099-01-01T00:00:00Z"; }).assessments[0].metadataEligible },
  { name: "previous_epoch_current", edits: [['s.ownershipEpoch !== m.scope.epoch.value', 'false']],
    probe: (m) => !run(m, (f) => { f.sources[0].ownershipEpoch = "previous"; }).assessments[0].metadataEligible },
  { name: "environment_to_condition", edits: [['physicalCondition: "NOT_ESTABLISHED"', 'physicalCondition: sources.some(s => s.class === "ambient_temperature") ? "ESTABLISHED" : "NOT_ESTABLISHED"']],
    probe: (m) => run(m, (f) => { f.sources[0].class = "ambient_temperature"; f.sources[0].measurement = null; }).physicalCondition === "NOT_ESTABLISHED" },
  { name: "route_to_wear", edits: [['wear: null', 'wear: sources.some(s => s.points.length) ? 1 : null']],
    probe: (m) => run(m, gps).wear === null },
  { name: "weather_to_brake_condition", edits: [['brakeCondition: null', 'brakeCondition: sources.some(s => s.class === "weather_context") ? "degraded" : null']],
    probe: (m) => run(m, (f) => { f.sources[0].class = "weather_context"; f.sources[0].measurement = null; }).brakeCondition === null },
  { name: "altitude_to_engine_condition", edits: [['engineCondition: null', 'engineCondition: sources.some(s => s.class === "elevation") ? "stressed" : null']],
    probe: (m) => run(m, (f) => { f.sources[0].class = "elevation"; f.sources[0].measurement = { type: "elevation", unit: "m", value: "100" }; }).engineCondition === null },
  { name: "no_telemetry_normal", edits: [['telemetryAbsence: "unknown"', 'telemetryAbsence: sources.every(s => !s.samples.length) ? "normal" : "unknown"']],
    probe: (m) => run(m).telemetryAbsence === "unknown" },
  { name: "no_route_no_exposure", edits: [['routeAbsence: "unknown"', 'routeAbsence: sources.every(s => !s.points.length) ? "no_exposure" : "unknown"']],
    probe: (m) => run(m).routeAbsence === "unknown" },
  { name: "conflicting_telemetry_first_source_wins", edits: [['for (const s of group) flag(s.id, "SOURCE_VALUE_CONFLICT");',
    'for (const s of group.slice(1)) flag(s.id, "SOURCE_VALUE_CONFLICT");']],
    probe: (m) => !run(m, (f) => { f.sources.push({ ...structuredClone(f.sources[0]), id: "other", recordId: "other",
      measurement: { type: "distance", unit: "km", value: "2" } }); }).assessments[0].metadataEligible },
  { name: "invalid_sensor_calibration_trusted", edits: [['if (s.calibration === "invalid") flag(s.id, "INVALID_CALIBRATION");', '/* invalid calibration accepted */']],
    probe: (m) => !run(m, (f) => { f.sources[0].calibration = "invalid"; }).assessments[0].metadataEligible },
  { name: "unsupported_measurement_eligible", edits: [
    ['if (v.type === "unsupported") flag(s.id, "MEASUREMENT_UNSUPPORTED");', '/* unsupported measurement accepted */'],
    ['if (!classSupport.has(s.class)) flag(s.id, "CLASS_UNSUPPORTED");',
      'if (!classSupport.has(s.class) && s.class !== "device_telemetry") flag(s.id, "CLASS_UNSUPPORTED");']],
    probe: (m) => !run(m, (f) => { f.sources[0].class = "device_telemetry"; f.request.requests[0].class = "device_telemetry";
      f.sources[0].measurement = { type: "unsupported", value: "1", unit: "1" }; }).assessments[0].metadataEligible },
];
it("kills all twenty named actual implementation-source mutants; no output wrappers or changed assertions", async () => {
  const results = [];
  for (const mutant of mutants) {
    expect(mutant.probe(baseline), `baseline:${mutant.name}`).toBe(true);
    let replacements = 0;
    const bundle = await build({
      stdin: { contents: 'export * from "./usageEvidenceBoundary";', resolveDir: resolve("src/lib"), loader: "ts" },
      bundle: true, write: false, format: "cjs", platform: "node", target: "node22", logLevel: "silent",
      plugins: [{ name: "d06-source-mutant", setup(plugin) {
        plugin.onLoad({ filter: /usageEvidenceBoundary\.ts$/ }, (args) => {
          let source = readFileSync(args.path, "utf8");
          for (const [before, after] of mutant.edits) {
            if (source.split(before).length !== 2) throw new Error(`NONUNIQUE_MUTATION_SITE:${mutant.name}`);
            source = source.replace(before, after); replacements++;
          }
          return { contents: source, loader: "ts" };
        });
      } }],
    });
    expect(replacements).toBe(mutant.edits.length);
    const isolated = { exports: {} as Implementation };
    new Function("require", "module", "exports", bundle.outputFiles[0].text)(createRequire(import.meta.url), isolated, isolated.exports);
    const killed = !mutant.probe(isolated.exports); results.push({ name: mutant.name, killed });
    expect(killed, `survivor:${mutant.name}`).toBe(true);
  }
  expect(results).toHaveLength(20);
  console.info("D06_MUTATIONS", JSON.stringify({ attempted: results.length, baselinePassed: results.length,
    killed: results.filter((r) => r.killed).length, survivors: results.filter((r) => !r.killed).length, results }));
}, 120000);