/** Actual implementation source mutation, test-only, isolated CJS memory bundles. */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { createRequire } from "node:module";
import { build } from "esbuild";
import { expect, it } from "vitest";
import * as contract from "../lib/componentProfileContract";
import * as primitives from "../lib/componentProfilePrimitives";
import * as projection from "../lib/componentProfileProjection";
import { exactScope, reordered, testProfile, testUnit, withScope } from "./componentProfileFixtures";
import { generateMathFixtures } from "./healthMathFixtures";

const baseline = { ...contract, ...primitives, ...projection };
type Implementation = typeof baseline;
const rejected = (fn: () => unknown) => { try { fn(); return false; } catch { return true; } };
const manifest = structuredClone(generateMathFixtures(20260719)[0].experiment.input.manifest);
manifest.components[0].state = { state: "present", value: "CURRENT" };
type Mutant = { name: string; file: string; before: string; after: string; probe: (m: Implementation) => boolean };
const mutants: Mutant[] = [
  { name: "accept_invalid_unit", file: "componentProfilePrimitives.ts",
    before: "return unitSchema.parse(value);", after: "return value as ProfileUnit;",
    probe: (m) => rejected(() => m.parseProfileUnit({ ...testUnit(), unit: "invented" })) },
  { name: "repair_unknown_domain", file: "componentProfileContract.ts",
    before: "const p = schema.parse(value);", after: 'const p = schema.parse({ ...value, domainId: "brakes" });',
    probe: (m) => rejected(() => m.parseProfile({ ...testProfile(), domainId: "unknown_domain" })) },
  { name: "collapse_unavailable_into_unknown", file: "componentProfilePrimitives.ts",
    before: 'if (typeof value !== "string") return absenceSchema.parse(value);',
    after: 'if (typeof value !== "string") return { state: "UNKNOWN" };',
    probe: (m) => JSON.stringify(m.exactProfileValue({ state: "UNAVAILABLE" }, testUnit())) === '{"state":"UNAVAILABLE"}' },
  { name: "unsupported_fallback", file: "componentProfileContract.ts",
    before: 'return found ? found.profile : { state: "UNAVAILABLE" };',
    after: 'return found ? found.profile : records[0]?.profile ?? { state: "UNAVAILABLE" };',
    probe: (m) => "state" in m.createProfileRegistry([testProfile(2)]).resolve(m.profilePin(testProfile(1))) },
  { name: "skip_version_validity", file: "componentProfilePrimitives.ts",
    before: "z.number().int().positive().safe()", after: "z.number().int().safe()",
    probe: (m) => rejected(() => m.parseProfile({ ...testProfile(), identity: { ...testProfile().identity, versionNumber: 0 } })) },
  { name: "remove_configuration_compatibility", file: "componentProfileContract.ts",
    before: 'return serializeResearch(c) === serializeResearch(p.applicability) ? "EXACT_STRUCTURAL_ONLY" : "SCOPE_MISMATCH";',
    after: 'return "EXACT_STRUCTURAL_ONLY";',
    probe: (m) => m.profileCompatibility(testProfile(), exactScope("OTHER")) === "SCOPE_MISMATCH" },
  { name: "bypass_authority", file: "componentProfileContract.ts",
    before: 'authority: z.literal("NOT_ESTABLISHED"),\n  status:',
    after: 'authority: z.string(),\n  status:',
    probe: (m) => rejected(() => m.parseProfile({ ...testProfile(), authority: "ESTABLISHED" })) },
  { name: "allow_ai_promotion", file: "componentProfileContract.ts",
    before: 'if (a.observation !== observation) throw new Error("OBSERVATION_PROMOTION");',
    after: "/* mutant removes extraction-only rule */",
    probe: (m) => { const p = testProfile(1, "ai_ocr_extraction"); p.property.observation = "CLAIM_ONLY";
      return rejected(() => m.parseProfile(p)); } },
  { name: "allow_installation_promotion", file: "componentProfileProjection.ts",
    before: "verifiedInstallation: false,", after: "verifiedInstallation: true,",
    probe: (m) => m.projectComponentProfiles(manifest).components[0].verifiedInstallation === false },
  { name: "unstable_canonical_field_order", file: "componentProfileContract.ts",
    before: "const serialization = serializeResearch(profile);", after: "const serialization = JSON.stringify(value);",
    probe: (m) => m.canonicalProfile(testProfile()).contentHash === m.canonicalProfile(reordered(testProfile())).contentHash },
  { name: "ignore_pinned_profile_version", file: "componentProfileContract.ts",
    before: "r.profile.identity.versionNumber === pin.versionNumber &&", after: "true &&",
    probe: (m) => "state" in m.createProfileRegistry([testProfile()]).resolve({ ...m.profilePin(testProfile()), versionNumber: 2 }) },
  { name: "ignore_lifecycle_state", file: "componentProfileProjection.ts",
    before: 'c.state.state === "present" && c.state.value === "CURRENT" ? "CLAIM_ONLY" : "NOT_CURRENT"',
    after: '"CLAIM_ONLY"',
    probe: (m) => { const removed = structuredClone(manifest); removed.components[0].state = { state: "present", value: "REMOVED" };
      return m.projectComponentProfiles(removed).components[0].installation === "NOT_CURRENT"; } },
  { name: "unsupported_scope_becomes_exact", file: "componentProfileContract.ts",
    before: 'if (p.applicability.kind === "unsupported" || c.kind === "unsupported") return "UNSUPPORTED";',
    after: 'if (p.applicability.kind === "unsupported" || c.kind === "unsupported") return "EXACT_STRUCTURAL_ONLY";',
    probe: (m) => m.profileCompatibility(withScope(testProfile(), { kind: "unsupported" }), exactScope()) === "UNSUPPORTED" },
];

it("kills all thirteen D02 actual-source mutants after each unchanged baseline passes", async () => {
  const results: { name: string; baseline: boolean; killed: boolean }[] = [];
  for (const mutant of mutants) {
    expect(mutant.probe(baseline), `baseline:${mutant.name}`).toBe(true);
    let replacements = 0;
    const bundled = await build({
      stdin: { contents: 'export * from "./componentProfileContract"; export * from "./componentProfilePrimitives"; export * from "./componentProfileProjection";',
        resolveDir: resolve("src/lib"), loader: "ts" },
      bundle: true, write: false, format: "cjs", platform: "node", target: "node22", logLevel: "silent",
      plugins: [{ name: "d02-memory-mutant", setup(plugin) {
        plugin.onLoad({ filter: /\.ts$/ }, (args) => {
          if (args.path !== resolve("src/lib", mutant.file)) return;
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
  console.info("D02_MUTATIONS", JSON.stringify({ attempted: results.length, baselinePassed: results.length,
    killed: results.filter((r) => r.killed).length, survivors: results.filter((r) => !r.killed).length, results }));
});