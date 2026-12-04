import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { build } from "esbuild";
import { expect, it } from "vitest";
import * as baseline from "../lib/mileageEvidenceBoundary";
import { addMileage, mileageFixture, proposal, type MileageFixture } from "./mileageEvidenceFixtures";
type Implementation = typeof baseline;
type Mutant = { name: string; edits: [string, string][]; probe: (m: Implementation) => boolean };
const run = (m: Implementation, change: (f: MileageFixture) => void = () => {}) => {
  const f = mileageFixture(); change(f); return m.evaluateMileageEvidence(f.input, f.request, f.sources);
};
const authority = (name: string, condition: string, change: (f: MileageFixture) => void): Mutant => ({
  name, edits: [['semantic, authority: "not_established"', `semantic, authority: ${condition} ? "authoritative" : "not_established"`]],
  probe: (m) => run(m, change).provenance.every((p) => p.authority === "not_established"),
});
const rejected = (m: Implementation, change: (f: MileageFixture) => void) => {
  try { run(m, change); return false; } catch { return true; }
};
const mutants: Mutant[] = [
  authority("reported_to_authoritative", 's.kind === "reported_mileage"', () => {}),
  authority("documented_to_authoritative", 's.kind === "documented_mileage"', (f) => { f.sources[0].kind = "documented_mileage"; }),
  authority("workshop_to_authoritative", 's.sourceType === "workshop"', (f) => { f.sources[0].sourceType = "workshop"; }),
  authority("manufacturer_looking_to_authoritative", 's.sourceType === "manufacturer"', (f) => { f.sources[0].sourceType = "manufacturer"; }),
  { name: "GPS_to_odometer", edits: [['s.sourceType === "gps" || s.sourceType === "ride" ? "ride_distance" : s.kind',
    's.sourceType === "ride" ? "ride_distance" : s.kind']],
    probe: (m) => run(m, (f) => { f.sources[0].sourceType = "gps"; }).provenance[0].semantic === "ride_distance" },
  { name: "ride_distance_to_mileage", edits: [['? "ride_distance" : s.kind', '? "reported_mileage" : s.kind']],
    probe: (m) => run(m, (f) => { f.sources[0].sourceType = "ride"; }).provenance[0].semantic === "ride_distance" },
  { name: "proposal_accepted", edits: [['approvedCorrection: false', 'approvedCorrection: s.kind === "correction_proposal"']],
    probe: (m) => run(m, (f) => { proposal(f); }).provenance.every((p) => !p.approvedCorrection) },
  ...["first", "newest", "largest"].map((choice): Mutant => ({
    name: `conflict_${choice}_winner`, edits: [['winner: null', choice === "first" ? 'winner: rows[0]?.id ?? null' :
      choice === "newest" ? 'winner: [...rows].sort((a,b) => order(a.recordedAt ?? "",b.recordedAt ?? "")).at(-1)?.id ?? null' :
        'winner: [...rows].sort((a,b) => compare(a.value ?? "0", b.value ?? "0")).at(-1)?.id ?? null']],
    probe: (m) => run(m, (f) => { addMileage(f, { value: "10099", recordedAt: "2024-01-04T00:00:00Z" }); }).winner === null,
  })),
  { name: "previous_owner_current", edits: [['s.ownershipEpoch !== m.scope.epoch.value', 'false']],
    probe: (m) => !run(m, (f) => { f.sources[0].ownershipEpoch = "previous"; }).provenance[0].metadataEligible },
  { name: "different_motorcycle_same", edits: [['if (s.motorcycleId !== m.motorcycle.id) flag(s.id, "FOREIGN_MOTORCYCLE");', '/* identity bypass */']],
    probe: (m) => !run(m, (f) => { f.sources[0].motorcycleId = "foreign"; }).provenance[0].metadataEligible },
  { name: "missing_unit_accepted", edits: [['if (s.unit === null) flag(s.id, "UNIT_MISSING");', '/* missing unit accepted */']],
    probe: (m) => !run(m, (f) => { f.sources[0].unit = null; }).provenance[0].metadataEligible },
  { name: "incompatible_unit_accepted", edits: [['unit: z.enum(["km", "mi"]).nullable()', 'unit: z.enum(["km", "mi", "V"]).nullable()']],
    probe: (m) => rejected(m, (f) => { (f.sources[0] as any).unit = "V"; }) },
  { name: "negative_accepted", edits: [['/^[+]?(?:\\d+(?:\\.\\d+)?|\\.\\d+)$/', '/^[+-]?(?:\\d+(?:\\.\\d+)?|\\.\\d+)$/'],
    ['.refine((v) => !v.startsWith("-"), "D07_NEGATIVE")', '']],
    probe: (m) => rejected(m, (f) => { f.sources[0].value = "-1"; }) },
  { name: "future_accepted", edits: [['if (t !== null && t > request.evaluatedAt) flag(s.id, "FUTURE_TIME");', '{ /* future accepted */ }']],
    probe: (m) => !run(m, (f) => { f.sources[0].eventAt = "2099-01-01T00:00:00Z"; }).provenance[0].metadataEligible },
  authority("AI_authority", 's.sourceType === "ai"', (f) => { f.sources[0].sourceType = "ai"; }),
  authority("OCR_authority", 's.sourceType === "ocr"', (f) => { f.sources[0].sourceType = "ocr"; }),
  { name: "duplicate_independence", edits: [['independenceBenefit: false', 'independenceBenefit: sources.length > byId.size']],
    probe: (m) => run(m, (f) => { f.sources.push(structuredClone(f.sources[0])); }).provenance.every((p) => !p.independenceBenefit) },
  authority("maintenance_authority", 's.sourceType === "maintenance"', (f) => { f.sources[0].sourceType = "maintenance"; }),
];
it("kills all 20 actual-source mutants with passing unchanged baseline probes", async () => {
  const results = [];
  for (const mutant of mutants) {
    expect(mutant.probe(baseline), `baseline:${mutant.name}`).toBe(true);
    let replacements = 0;
    const bundle = await build({
      stdin: { contents: 'export * from "./mileageEvidenceBoundary";', resolveDir: resolve("src/lib"), loader: "ts" },
      bundle: true, write: false, format: "cjs", platform: "node", target: "node22", logLevel: "silent",
      plugins: [{ name: "d07-source-mutant", setup(plugin) {
        plugin.onLoad({ filter: /mileageEvidenceBoundary\.ts$/ }, (args) => {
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
    const killed = !mutant.probe(isolated.exports);
    results.push({ name: mutant.name, killed });
    expect(killed, `survivor:${mutant.name}`).toBe(true);
  }
  expect(results).toHaveLength(20);
  console.info("D07_MUTATIONS", JSON.stringify({ attempted: 20, baselinePassed: 20, killed: 20, survivors: 0, results }));
}, 120000);