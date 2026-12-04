import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { build } from "esbuild";
import { expect, it } from "vitest";
import * as baseline from "../lib/incidentCausalBoundary";
import { causalFixture } from "./incidentCausalFixtures";
type Implementation = typeof baseline;
type Fixture = ReturnType<typeof causalFixture>;
const rejects = (fn: () => unknown) => { try { fn(); return false; } catch { return true; } };
const assess = (m: Implementation, change: (f: Fixture) => void = () => {}) => {
  const f = causalFixture(); change(f);
  return m.evaluateCausalGraph(f.input, f.graph, m.createCausalRuleRegistry([f.rule]));
};
const first = (m: Implementation, change?: (f: Fixture) => void) => assess(m, change).findings[0];
const mutants: { name: string; before: string; after: string; probe: (m: Implementation) => boolean }[] = [
  { name: "temporal_relation_as_causal",
    before: 'relationship === "supported_causal_relation" ? "requires_unavailable_authority" : "not_causal_proof"',
    after: 'relationship === "temporal_association" ? "causal_proof" : "not_causal_proof"',
    probe: (m) => m.causalMeaning("temporal_association") === "not_causal_proof" },
  { name: "unknown_applicability_as_applicable",
    before: 'const applicability = priority.find((state) => states.includes(state)) ?? "applicable";',
    after: 'const applicability = priority.find((state) => state !== "unknown_applicability" && states.includes(state)) ?? "applicable";',
    probe: (m) => first(m, (f) => { f.graph.findings[0].applicability = "unknown_applicability"; }).decision === "ABSTAIN" },
  { name: "unsupported_as_applicable",
    before: 'if (!rule || rule.status === "unsupported") states.push("unsupported");',
    after: 'if (!rule) states.push("unsupported");',
    probe: (m) => first(m, (f) => { f.rule.status = "unsupported"; f.graph.findings[0].rule = m.causalRulePin(f.rule); }).applicability === "unsupported" },
  { name: "duplicate_evidence_independent",
    before: 'const matching = groups.filter((group) => group.some((id) => roots.get(id)!.some((r) => roots.get(n.id)!.includes(r))));',
    after: 'const matching: string[][] = [];',
    probe: (m) => {
      const f = causalFixture(), alias = structuredClone(f.graph.nodes[0]); alias.id += ":alias";
      f.graph.nodes.push(alias);
      return m.analyzeCausalDependencies(m.parseCausalGraph(f.graph)).groups.length === 1;
    } },
  { name: "derived_evidence_independent",
    before: 'independenceBenefit: false, physicalMeasurement: false, installed: false,',
    after: 'independenceBenefit: n.dependency === "derived", physicalMeasurement: false, installed: false,',
    probe: (m) => first(m, (f) => { f.graph.nodes[1].dependency = "derived"; }).independenceBenefit === false },
  { name: "unknown_dependence_independent",
    before: 'independenceBenefit: false, physicalMeasurement: false, installed: false,',
    after: 'independenceBenefit: n.dependency === "unknown", physicalMeasurement: false, installed: false,',
    probe: (m) => first(m, (f) => { f.graph.nodes[1].dependency = "unknown"; }).independenceBenefit === false },
  { name: "conflict_automatically_resolved",
    before: 'if (n.conflict === "unresolved") problems.push("conflicting_input");',
    after: '/* ignores unresolved source conflict */',
    probe: (m) => first(m, (f) => { f.graph.nodes[0].conflict = "unresolved"; }).applicability === "conflicting_input" },
  { name: "AI_output_promoted",
    before: 'authority: "not_established", independenceBenefit:',
    after: 'authority: g.nodes.some(n => n.source?.sourceClass === "ai_ocr_extraction") ? "established" : "not_established", independenceBenefit:',
    probe: (m) => first(m, (f) => {
      f.graph.nodes[0].source!.sourceClass = "ai_ocr_extraction"; f.graph.incidents[0].source.sourceClass = "ai_ocr_extraction";
    }).authority === "not_established" },
  { name: "owner_claim_promoted",
    before: 'authority: "not_established", independenceBenefit:',
    after: 'authority: f.derivation === "reported" ? "established" : "not_established", independenceBenefit:',
    probe: (m) => first(m).authority === "not_established" },
  { name: "catalog_match_promoted",
    before: 'independenceBenefit: false, physicalMeasurement: false, installed: false,',
    after: 'independenceBenefit: false, physicalMeasurement: false, installed: applicability === "applicable",',
    probe: (m) => first(m).installed === false },
  { name: "repair_promoted_to_cause",
    before: 'if (incident.eventType === "repair") reasons.push("REPAIR_NOT_CAUSE");',
    after: 'if (incident.eventType === "repair") reasons.push("REPAIR_PROVES_CAUSE");',
    probe: (m) => first(m, (f) => { f.graph.incidents[0].eventType = "repair"; }).reasons.includes("REPAIR_NOT_CAUSE") },
  { name: "maintenance_promoted_to_physical_condition",
    before: 'physicalCondition: "NOT_ESTABLISHED", safety:',
    after: 'physicalCondition: g.incidents.some(i => i.eventType === "maintenance") ? "HEALTHY" : "NOT_ESTABLISHED", safety:',
    probe: (m) => assess(m, (f) => { f.graph.incidents[0].eventType = "maintenance"; }).physicalCondition === "NOT_ESTABLISHED" },
  { name: "rule_output_promoted_to_measurement",
    before: 'independenceBenefit: false, physicalMeasurement: false, installed: false,',
    after: 'independenceBenefit: false, physicalMeasurement: true, installed: false,',
    probe: (m) => first(m).physicalMeasurement === false },
  { name: "configuration_mismatch_accepted",
    before: 'if (!same(rule.configuration, scope.configuration)) states.push("not_applicable");',
    after: '/* configuration mismatch ignored */',
    probe: (m) => first(m, (f) => {
      f.rule.configuration.id = { state: "present", value: "OTHER" }; f.graph.findings[0].rule = m.causalRulePin(f.rule);
    }).applicability === "not_applicable" },
  { name: "lifecycle_mismatch_accepted",
    before: 'if (!rule.lifecycle.includes(f.component.lifecycle)) states.push("not_applicable");',
    after: '/* lifecycle mismatch ignored */',
    probe: (m) => first(m, (f) => {
      f.rule.lifecycle = ["REMOVED"]; f.graph.findings[0].rule = m.causalRulePin(f.rule);
    }).applicability === "not_applicable" },
  { name: "historical_rule_replaced_by_latest",
    before: 'return records.find((r) => r.pin.id === pin.id && r.pin.version === pin.version && r.pin.hash === pin.hash)?.rule ?? null;',
    after: 'return records.filter(r => r.pin.id === pin.id).sort((a,b) => b.pin.version-a.pin.version)[0]?.rule ?? null;',
    probe: (m) => {
      const f = causalFixture(), v2 = structuredClone(f.rule); v2.version = 2; v2.status = "unsupported";
      return m.evaluateCausalGraph(f.input, f.graph, m.createCausalRuleRegistry([f.rule, v2])).findings[0].applicability === "applicable";
    } },
  { name: "cross_epoch_evidence_accepted",
    before: 'n.scope.motorcycleId !== scope.motorcycleId || n.scope.epoch !== scope.epoch || !scope.epoch',
    after: 'n.scope.motorcycleId !== scope.motorcycleId',
    probe: (m) => first(m, (f) => { f.graph.nodes[0].scope.epoch = "OLD"; }).applicability === "unauthorized_input" },
  { name: "causal_cycle_allowed",
    before: '  analyzeCausalDependencies(g);\n  return g;',
    after: '  return g;',
    probe: (m) => {
      const f = causalFixture();
      f.graph.edges.push({ from: f.graph.nodes[1].id, to: f.graph.nodes[1].id, relationship: "derived_relation" });
      return rejects(() => m.parseCausalGraph(f.graph));
    } },
  { name: "contribution_role_ignored",
    before: 'if (f.role === "excluded") role = "excluded";',
    after: '/* explicit exclusion ignored */',
    probe: (m) => first(m, (f) => { f.graph.findings[0].role = "excluded"; }).role === "excluded" },
];
it("48 kills all nineteen actual-source memory mutants with unchanged baseline probes", async () => {
  const results = [];
  for (const mutant of mutants) {
    expect(mutant.probe(baseline), `baseline:${mutant.name}`).toBe(true);
    let replacements = 0;
    const bundled = await build({
      stdin: { contents: 'export * from "./incidentCausalBoundary";', resolveDir: resolve("src/lib"), loader: "ts" },
      bundle: true, write: false, format: "cjs", platform: "node", target: "node22", logLevel: "silent",
      plugins: [{ name: "d04-memory-mutant", setup(plugin) {
        plugin.onLoad({ filter: /incidentCausalBoundary\.ts$/ }, (args) => {
          const source = readFileSync(args.path, "utf8");
          if (source.split(mutant.before).length !== 2) throw new Error(`NONUNIQUE_MUTATION_SITE:${mutant.name}`);
          replacements++;
          return { contents: source.replace(mutant.before, mutant.after), loader: "ts" };
        });
      } }],
    });
    expect(replacements).toBe(1);
    const isolated = { exports: {} as Implementation };
    new Function("require", "module", "exports", bundled.outputFiles[0].text)(createRequire(import.meta.url), isolated, isolated.exports);
    const killed = !mutant.probe(isolated.exports);
    results.push({ name: mutant.name, baseline: true, killed });
    expect(killed, `survivor:${mutant.name}`).toBe(true);
  }
  console.info("D04_MUTATIONS", JSON.stringify({ attempted: results.length, killed: results.filter((r) => r.killed).length,
    survivors: results.filter((r) => !r.killed).length, results }));
}, 120000);