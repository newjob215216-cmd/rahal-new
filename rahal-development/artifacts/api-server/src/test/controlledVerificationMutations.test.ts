/**
 * Actual-source mutation testing, entirely test-only. esbuild transforms ONE
 * exact source site in memory into an isolated bundle. No production source,
 * fixture, expected report, registry or authorization flag is edited.
 */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { createRequire } from "node:module";
import { build } from "esbuild";
import { describe, expect, it } from "vitest";
import { performance } from "node:perf_hooks";
import { generateMathFixtures } from "./healthMathFixtures";
import { expectedMathOutput } from "./healthMathOracle";
import { mathDefinitions } from "../lib/healthMathDefinitions";
import { evaluateMath, type MathInput } from "../lib/healthMathEvaluation";
import { canonicalizeHealthInputs } from "../lib/canonicalHealthInputManifest";
import { serializeResearch } from "../lib/candidateModelFramework";

const fixtures = generateMathFixtures(20260719);
type Evaluator = typeof evaluateMath;
type Mutant = { name: string; file: string; before: string; after: string; probe: (evaluate: Evaluator) => boolean };
const exact = (ordinal: number, model = 0) => (evaluate: Evaluator) =>
  serializeResearch(evaluate(fixtures[ordinal].experiment, mathDefinitions[model])) ===
  serializeResearch(expectedMathOutput(fixtures[ordinal], mathDefinitions[model].modelFamily));
const unknownProvenance = structuredClone(fixtures[0].experiment);
{
  const { manifestVersion, normalization, replay, ...raw } = unknownProvenance.input.manifest;
  raw.components[0].provenance = { state: "unknown" };
  unknownProvenance.input = canonicalizeHealthInputs(raw);
  unknownProvenance.request.contributions = unknownProvenance.request.contributions.map((c) => ({
    ...c, manifestIdentity: { hash: unknownProvenance.input.hash, manifestVersion },
  }));
}
const duplicate = structuredClone(fixtures[0].experiment);
duplicate.request.contributions = [...duplicate.request.contributions, structuredClone(duplicate.request.contributions[0])];
duplicate.request.dependencies = [...duplicate.request.dependencies, structuredClone(duplicate.request.dependencies[0])];
const allNull = (evaluate: Evaluator, input: MathInput) => {
  const result = evaluate(input, mathDefinitions[0]);
  return result.status === "research_only" && result.domains.every((d) => d.value === null);
};
const mutants: Mutant[] = [
  { name: "comparison_operator", file: "healthMathRational.ts",
    before: "BigInt(a.numerator) * BigInt(b.denominator) <= BigInt(b.numerator) * BigInt(a.denominator)",
    after: "BigInt(a.numerator) * BigInt(b.denominator) >= BigInt(b.numerator) * BigInt(a.denominator)", probe: exact(0) },
  { name: "aggregation_operator", file: "healthMathEvaluation.ts",
    before: "return divide(add(a, b), count);", after: "return multiply(add(a, b), count);", probe: exact(0, 2) },
  { name: "ordering", file: "healthMathEvaluation.ts",
    before: ".sort((a, b) => a.contributionId < b.contributionId ? -1 : a.contributionId > b.contributionId ? 1 : 0);",
    after: ".sort((a, b) => a.contributionId < b.contributionId ? 1 : a.contributionId > b.contributionId ? -1 : 0);", probe: exact(0) },
  { name: "contribution_inclusion", file: "healthTargetContributions.ts",
    before: "if (!reasons.length) {", after: "if (true) {", probe: exact(60) },
  { name: "provenance_handling", file: "healthTargetContributions.ts",
    before: "p.push(...cellReasons(row.provenance));", after: "/* MUTANT: provenance check removed */",
    probe: (evaluate) => allNull(evaluate, unknownProvenance) },
  { name: "duplicate_collapse", file: "healthTargetContributions.ts",
    before: "const records = [...new Map(parsed.data.contributions.map((d) => [serializeResearch(d), d])).values()]",
    after: "const records = [...parsed.data.contributions]",
    probe: (evaluate) => serializeResearch(evaluate(duplicate, mathDefinitions[0])) ===
      serializeResearch(expectedMathOutput(fixtures[0], mathDefinitions[0].modelFamily)) },
  { name: "conflict_handling", file: "healthTargetContributions.ts",
    before: 'if (typeof measurement !== "string" && measurement.states.conflicted) p.push("UNRESOLVED_CONFLICT");',
    after: "/* MUTANT: conflict check removed */", probe: exact(60) },
  { name: "abstention_handling", file: "healthMathEvaluation.ts",
    before: "abstained: !complete,", after: "abstained: false,", probe: exact(30) },
  { name: "null_unknown_handling", file: "healthMathEvaluation.ts",
    before: 'states.every((state) => ["missing", "unknown", "null", "unavailable"].includes(state))',
    after: "false", probe: exact(40, 2) },
  { name: "exact_arithmetic", file: "healthMathRational.ts",
    before: "return rational(BigInt(a.numerator) * BigInt(b.denominator), BigInt(a.denominator) * BigInt(b.numerator));",
    after: "return rational(BigInt(a.numerator) + BigInt(b.denominator), BigInt(a.denominator) * BigInt(b.numerator));", probe: exact(0, 1) },
  { name: "version_selection", file: "healthMathEvaluation.ts",
    before: "!mathDefinitions.some((d) => serializeResearch(d) === serializeResearch(definition)) ||",
    after: "false ||",
    probe: (evaluate) => evaluate(fixtures[0].experiment, { ...mathDefinitions[0], candidateVersion: "UNSUPPORTED" }).status === "research_error" },
];

describe("controlled actual-implementation mutation gate", () => {
  it("kills all eleven bounded source mutants using frozen-oracle or explicit boundary assertions", async () => {
    const started = performance.now(); const results: { operator: string; status: string }[] = [];
    for (const mutant of mutants) {
      // A failing baseline is not a mutation kill.
      expect(mutant.probe(evaluateMath), `baseline:${mutant.name}`).toBe(true);
      let replacements = 0;
      const bundled = await build({
        entryPoints: [resolve("src/lib/healthMathEvaluation.ts")], bundle: true, write: false,
        format: "cjs", platform: "node", target: "node22", logLevel: "silent",
        plugins: [{
          name: "bounded-source-mutant",
          setup(plugin) {
            plugin.onLoad({ filter: /\.ts$/ }, (args) => {
              if (args.path !== resolve("src/lib", mutant.file)) return undefined;
              const source = readFileSync(args.path, "utf8");
              if (source.split(mutant.before).length !== 2) throw new Error(`NONUNIQUE_MUTATION_SITE:${mutant.name}`);
              replacements++;
              return { contents: source.replace(mutant.before, mutant.after), loader: "ts" };
            });
          },
        }],
      });
      expect(replacements).toBe(1);
      // Fresh CJS module avoids Vite's VM dynamic-import callback requirement.
      // All project dependencies are bundled; native builtins use Node require.
      const isolated = { exports: {} as { evaluateMath: Evaluator } };
      const load = new Function("require", "module", "exports", bundled.outputFiles[0].text);
      load(createRequire(import.meta.url), isolated, isolated.exports);
      const survived = mutant.probe(isolated.exports.evaluateMath);
      results.push({ operator: mutant.name, status: survived ? "SURVIVED" : "KILLED" });
      expect(survived, `surviving implementation mutant:${mutant.name}`).toBe(false);
    }
    expect(results).toHaveLength(11);
    console.info("CONTROLLED_MUTATION_OBSERVATION", JSON.stringify({ attempted: results.length,
      killed: results.filter((r) => r.status === "KILLED").length, survivors: results.filter((r) => r.status === "SURVIVED").length,
      elapsedMs: performance.now() - started, results, scope: "ACTUAL_IN_MEMORY_SOURCE_MUTATIONS_NO_PRODUCTION_PATCHES" }));
  });
});