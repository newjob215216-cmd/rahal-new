import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { build } from "esbuild";
import { expect, it } from "vitest";
import * as baseline from "../lib/sparseEvidenceEligibility";
import { createCausalRuleRegistry } from "../lib/incidentCausalBoundary";
import { addSparseAlias, reviseSparse, sparseFixture, type SparseFixture } from "./sparseEvidenceFixtures";
type Implementation = typeof baseline;
const run = (m: Implementation, change: (f: SparseFixture) => void = () => {}) => {
  const f = sparseFixture(); change(f);
  return m.evaluateSparseEligibility(f.input, f.request, f.graph, createCausalRuleRegistry([f.rule]));
};
type Mutant = { name: string; before: string; after: string; probe: (m: Implementation) => boolean };
const statusMutants: Mutant[] = (["unknown", "missing", "unavailable", "stale", "unauthorized", "conflicting", "unsupported"] as const).map((status) => ({
  name: `${status}_to_eligible`,
  before: 'if (q.status !== "available") codes.push(`${q.status.toUpperCase()}_INPUT`);',
  after: `if (q.status !== "available" && q.status !== "${status}") codes.push(\`\${q.status.toUpperCase()}_INPUT\`);`,
  probe: (m) => run(m, (f) => { f.request.requirements[0].status = status; }).eligibility.states.eligible === false,
}));
const mutants: Mutant[] = [
  ...statusMutants,
  { name: "duplicate_gains_independence",
    before: 'classification: "unknown", dependsOn: []',
    after: 'classification: "independent", dependsOn: []',
    probe: (m) => run(m, (f) => { addSparseAlias(f); }).contribution.contributions.every((c) => c.dependency === "unknown") },
  { name: "derived_gains_independence",
    before: 'n.dependency === "derived" || !n.source',
    after: '!n.source',
    probe: (m) => run(m, (f) => {
      // D04 permits a source-bearing derived event; it must not become an origin.
      f.graph.nodes[0].dependency = "derived";
      const root = structuredClone(f.graph.nodes[0]); root.id = "ancestor"; root.dependency = "independent"; root.dependsOn = [];
      f.graph.nodes.push(root); f.graph.nodes[0].dependsOn = [root.id];
    }).eligibility.states.eligible === false },
  { name: "unknown_dependence_gains_independence",
    before: 'if (n.dependency === "unknown") codes.push("UNKNOWN_DEPENDENCE");',
    after: '/* unknown dependency promoted */',
    probe: (m) => run(m, (f) => { f.graph.nodes[0].dependency = "unknown"; }).eligibility.states.eligible === false },
  { name: "maintenance_to_condition",
    before: 'definition.admissionRule !== "metadata_only"',
    after: 'definition.admissionRule !== "metadata_only" && !g.incidents.some(i => i.eventType === "maintenance")',
    probe: (m) => run(m, (f) => {
      f.request.targetId = "review_target:observed_condition"; f.graph.incidents[0].eventType = "maintenance";
    }).eligibility.states.eligible === false },
  { name: "repair_to_causality",
    before: 'if (q.role === "causal_proof") codes.push("REPAIR_NOT_CAUSAL_PROOF");',
    after: '/* repair accepted as causal proof */',
    probe: (m) => run(m, (f) => { f.request.requirements.push({ ...f.request.requirements[0], key: "cause", role: "causal_proof" }); })
      .eligibility.states.eligible === false },
  { name: "document_to_measurement",
    before: 'if (q.role === "authenticated_measurement") codes.push("DOCUMENT_NOT_MEASUREMENT");',
    after: '/* document accepted as measurement */',
    probe: (m) => run(m, (f) => { f.request.requirements.push({ ...f.request.requirements[0], key: "measure", role: "authenticated_measurement" }); })
      .eligibility.states.eligible === false },
  { name: "catalog_to_installation",
    before: 'if (q.role === "installed_state") codes.push("CATALOG_NOT_INSTALLATION");',
    after: '/* catalog accepted as installation */',
    probe: (m) => run(m, (f) => { f.request.requirements.push({ ...f.request.requirements[0], key: "install", role: "installed_state" }); })
      .eligibility.states.eligible === false },
  { name: "owner_to_authority",
    before: 'const physicalPolicyMissing = definition.admissionRule !== "metadata_only";',
    after: 'const physicalPolicyMissing = definition.admissionRule !== "metadata_only" && !m.components.some(c => c.provenance.state === "present" && c.provenance.value === "OWNER_REPORTED");',
    probe: (m) => run(m, (f) => { f.request.targetId = "review_target:observed_condition"; }).eligibility.states.eligible === false },
  { name: "AI_to_authority",
    before: 'if (n.source.sourceClass === "ai_ocr_extraction") codes.push("UNAUTHORIZED_INPUT");',
    after: '/* AI authentication promoted */',
    probe: (m) => run(m, (f) => {
      f.graph.nodes[0].source!.sourceClass = "ai_ocr_extraction"; f.graph.incidents[0].source.sourceClass = "ai_ocr_extraction";
    }).eligibility.states.unauthorized_input === true },
  { name: "previous_epoch_to_current",
    before: 'n.scope.epoch !== m.scope.epoch.value',
    after: 'false',
    probe: (m) => run(m, (f) => { f.graph.nodes[0].scope.epoch = "previous"; }).eligibility.states.eligible === false },
  { name: "unknown_configuration_exact",
    before: 'cell.state === "present" ? null : `${cell.state.toUpperCase()}_INPUT`',
    after: 'cell.state === "present" || cell.state === "unknown" ? null : `${cell.state.toUpperCase()}_INPUT`',
    probe: (m) => run(m, (f) => reviseSparse(f, (r) => { r.configuration.market = { state: "unknown" }; })).eligibility.states.eligible === false },
  { name: "irrelevant_evidence_to_coverage",
    before: 'b.componentId === r.component?.instanceId && b.property === r.property',
    after: 'b.componentId === r.component?.instanceId',
    probe: (m) => run(m, (f) => { f.request.bindings[0].property = "neighbor"; }).eligibility.states.eligible === false },
  { name: "no_evidence_to_good_condition",
    before: 'physicalCondition: "NOT_ESTABLISHED", overallPhysicalPolicy:',
    after: 'physicalCondition: g.nodes.length ? "NOT_ESTABLISHED" : "HEALTHY", overallPhysicalPolicy:',
    probe: (m) => run(m, (f) => {
      f.graph.nodes = []; f.graph.edges = []; f.graph.incidents = []; f.graph.findings = [];
      f.request.bindings = []; for (const q of f.request.requirements) q.sourceRefs = [];
    }).physicalCondition === "NOT_ESTABLISHED" },
];
it("kills twenty named actual implementation-source mutants with passing baseline probes", async () => {
  const results = [];
  for (const mutant of mutants) {
    expect(mutant.probe(baseline), `baseline:${mutant.name}`).toBe(true);
    let replacements = 0;
    const bundled = await build({
      stdin: { contents: 'export * from "./sparseEvidenceEligibility";', resolveDir: resolve("src/lib"), loader: "ts" },
      bundle: true, write: false, format: "cjs", platform: "node", target: "node22", logLevel: "silent",
      plugins: [{ name: "d05-memory-mutant", setup(plugin) {
        plugin.onLoad({ filter: /sparseEvidenceEligibility\.ts$/ }, (args) => {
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
    const killed = !mutant.probe(isolated.exports); results.push({ name: mutant.name, killed });
    expect(killed, `survivor:${mutant.name}`).toBe(true);
  }
  expect(results).toHaveLength(20);
  console.info("D05_MUTATIONS", JSON.stringify({ attempted: results.length, killed: results.filter((r) => r.killed).length,
    survivors: results.filter((r) => !r.killed).length, results }));
}, 120000);