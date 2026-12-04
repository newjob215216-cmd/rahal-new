import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { build } from "esbuild";
import { expect, it } from "vitest";
import * as baseline from "../lib/healthResearchGovernance";
import { compareEntries, researchFixture, researchRow, rows, withReference } from "./healthResearchFixtures";
type Implementation = typeof baseline;
type Mutant = { name: string; source?: "healthResearchLeakage"; edits: [string, string][]; probe: (m: Implementation) => boolean };
const rejected = (work: () => unknown) => { try { work(); return false; } catch { return true; } };
const leakage = () => {
  const f = researchFixture(), r = researchRow(2, "HELD_OUT");
  r.identities.physicalEvent = rows(f)[0].identities.physicalEvent; rows(f).push(r); return f;
};
const result = (m: Implementation) => m.executeResearch(researchFixture());
const blocked = 'const blocked = p.leakage.status === "LEAKAGE_DETECTED" || p.referenceLeakage?.status === "blocked" || p.temporal.length > 0;';
const mutants: Mutant[] = [
  { name: "allow calibration leakage", edits: [[blocked, 'const blocked = false;']],
    probe: m => m.executeResearch(leakage()).status === "LEAKAGE_DETECTED" },
  { name: "allow holdout leakage", edits: [[blocked, 'const blocked = p.r.rows.some(r => r.role === "HELD_OUT") ? false : p.leakage.status === "LEAKAGE_DETECTED";']],
    probe: m => m.executeResearch(leakage()).status === "LEAKAGE_DETECTED" },
  { name: "allow same physical event in calibration and holdout", edits: [[blocked,
    'const blocked = p.leakage.codes.includes("PHYSICAL_EVENT_LEAKAGE") ? false : p.leakage.status === "LEAKAGE_DETECTED";']],
    probe: m => m.executeResearch(leakage()).status === "LEAKAGE_DETECTED" },
  { name: "allow future evidence", edits: [[blocked,
    'const blocked = p.leakage.codes.includes("FUTURE_EVIDENCE") ? false : p.leakage.status === "LEAKAGE_DETECTED";']],
    probe: m => { const f = researchFixture(); rows(f)[0].availableAt = "2099-01-01T00:00:00Z"; return m.executeResearch(f).status === "LEAKAGE_DETECTED"; } },
  { name: "duplicate source independent", source: "healthResearchLeakage",
    edits: [['if (prior) {\n        union(prior, r.id);', 'if (prior && k !== "source") {\n        union(prior, r.id);']],
    probe: m => {
      const f = researchFixture(), alias = researchRow(2);
      alias.identities.source = rows(f)[0].identities.source; rows(f).push(alias);
      return m.executeResearch(f).leakage.groups === 1;
    } },
  { name: "synthetic truth becomes physical truth", edits: [['    physicalValue: null,\n    abstained:', '    physicalValue: 85,\n    abstained:']],
    probe: m => result(m).physicalValue === null },
  { name: "uncalibrated becomes calibrated", edits: [['calibration: "CALIBRATION_REQUIRED"', 'calibration: "CALIBRATED_RESEARCH_ONLY"']],
    probe: m => result(m).gate.calibration === "CALIBRATION_REQUIRED" },
  { name: "research becomes production authorized", edits: [['productionAuthorization: "PRODUCTION_AUTHORIZATION_NOT_ESTABLISHED"', 'productionAuthorization: "PRODUCTION_AUTHORIZED"']],
    probe: m => result(m).gate.productionAuthorization === "PRODUCTION_AUTHORIZATION_NOT_ESTABLISHED" },
  { name: "choose first candidate", edits: [['preferredCandidate: null', 'preferredCandidate: results[0]?.candidate']],
    probe: m => m.compareResearch(compareEntries()).selection.preferredCandidate === null },
  { name: "choose best metric automatically", edits: [['metricRanking: null', 'metricRanking: results.map(r => r.metric.abstainedCases).sort()']],
    probe: m => m.compareResearch(compareEntries()).selection.metricRanking === null },
  { name: "ignore sample insufficiency", edits: [['status: "SAMPLE_SUFFICIENCY_NOT_ESTABLISHED"', 'status: "SAMPLE_SUFFICIENT"']],
    probe: m => result(m).sample.status === "SAMPLE_SUFFICIENCY_NOT_ESTABLISHED" },
  { name: "ignore missing reference", edits: [['...(!p.r.references.length ? ["MISSING_REFERENCE"] : [])', '...([])']],
    probe: m => result(m).reasons.includes("MISSING_REFERENCE") },
  { name: "ignore target mismatch", edits: [['if (ref.targetId !== `review_target:${r.pins.target}`)', 'if (false)']],
    probe: m => { const f = researchFixture(); withReference(f).targetId = "review_target:uncertainty"; return rejected(() => m.executeResearch(f)); } },
  { name: "ignore domain mismatch", edits: [['if (ref.domainId !== r.pins.domain)', 'if (false)']],
    probe: m => { const f = researchFixture(); withReference(f).domainId = "fluids"; return rejected(() => m.executeResearch(f)); } },
  { name: "ignore model version mismatch", edits: [['!candidate || entry.candidateVersion !== candidate.candidateVersion', '!candidate']],
    probe: m => { const f = researchFixture(); f.candidateVersion = "2.0.0"; return rejected(() => m.executeResearch(f)); } },
  { name: "ignore calibration version mismatch", edits: [
    ['calibrationVersion: z.literal("research-calibration/1")', 'calibrationVersion: z.string()'],
    ['if (r.pins.calibrationVersion !== "research-calibration/1")', 'if (false)']],
    probe: m => { const f = researchFixture(); (f.request.pins as any).calibrationVersion = "2"; return rejected(() => m.executeResearch(f)); } },
  { name: "ignore split mismatch", edits: [
    ['if (p.r.pins.splitId !== first.r.pins.splitId)', 'if (false)'],
    ['if (!same({ input: p.input, request: p.r }, { input: first.input, request: first.r }))',
      'if (!same({ input: p.input, request: { ...p.r, pins: { ...p.r.pins, splitId: first.r.pins.splitId } } }, { input: first.input, request: first.r }))']],
    probe: m => { const entries = compareEntries(); entries[1].request.pins.splitId = "other"; return rejected(() => m.compareResearch(entries)); } },
  { name: "confidence as probability", edits: [['confidenceProbability: null', 'confidenceProbability: 0.85']],
    probe: m => result(m).uncertainty.confidenceProbability === null },
  { name: "suppress abstention", edits: [['    abstained: true,', '    abstained: false,']],
    probe: m => result(m).abstained },
  { name: "allow posthoc holdout tuning", edits: [['if (!locks.has(handle) || locks.get(handle) !== serializeResearch(entry))', 'if (!locks.has(handle))']],
    probe: m => { const f = researchFixture(), lock = m.lockResearchProtocol(f); f.request.rows = []; return rejected(() => m.verifyResearchLock(lock, f)); } },
];
it("kills 20 named actual implementation-source mutations against unchanged baseline probes", async () => {
  const results = [];
  for (const mutant of mutants) {
    expect(mutant.probe(baseline), `baseline:${mutant.name}`).toBe(true);
    let replacements = 0;
    const bundle = await build({
      stdin: { contents: 'export * from "./healthResearchGovernance";', resolveDir: resolve("src/lib"), loader: "ts" },
      bundle: true, write: false, format: "cjs", platform: "node", target: "node22", logLevel: "silent",
      plugins: [{ name: "d08-isolated-source-mutant", setup(plugin) {
        plugin.onLoad({ filter: /healthResearch(Governance|Leakage)\.ts$/ }, args => {
          if (!args.path.endsWith(`/${mutant.source ?? "healthResearchGovernance"}.ts`)) return;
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
    results.push({ name: mutant.name, killed }); expect(killed, `survived:${mutant.name}`).toBe(true);
  }
  console.info("D08_MUTATIONS", JSON.stringify({ attempted: 20, baselinePassed: 20, killed: 20, survivors: 0, results }));
}, 120000);
