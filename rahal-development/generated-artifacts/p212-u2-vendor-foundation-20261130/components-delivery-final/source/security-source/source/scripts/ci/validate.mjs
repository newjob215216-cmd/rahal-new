/** Static validation only: parse YAML, resolve commands/actions; never run tests. */
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { validateP212Workflow } from "./p212_workflow.mjs";
const require = createRequire(import.meta.url);
const yamlDir = fs.readdirSync("node_modules/.pnpm").find(p => /^yaml@2\./.test(p));
if (!yamlDir) throw Error("Dependency Failure: existing YAML 2 parser unavailable");
const YAML = require(path.resolve("node_modules/.pnpm", yamlDir, "node_modules/yaml"));
const config = JSON.parse(fs.readFileSync("scripts/ci/commands.json", "utf8"));
const actions = new Map([
  ["actions/checkout", "11d5960a326750d5838078e36cf38b85af677262"],
  ["actions/setup-node", "49933ea5288caeca8642d1e84afbd3f7d6820020"],
  ["actions/upload-artifact", "ea165f8d65b6e75b540449e92b4886f43607fa02"],
  ["pnpm/action-setup", "b906affcce14559ad1aafd4ab0e942779e9f58b1"],
]);
function assert(value, reason) { if (!value) throw Error(reason); }
function readYaml(file) {
  const doc = YAML.parseDocument(fs.readFileSync(file, "utf8"), { uniqueKeys: true });
  assert(!doc.errors.length, `${file}: ${doc.errors.map(e => e.message).join("; ")}`);
  return doc.toJS();
}
function validateSteps(steps, file) {
  assert(Array.isArray(steps) && steps.length, `${file}: steps missing`);
  for (const step of steps) {
    assert(!(step.run && step.uses), `${file}: run/uses conflict`);
    if (step.uses?.startsWith("./")) {
      assert(fs.existsSync(path.join(step.uses, "action.yml")), `${file}: missing local action`);
    } else if (step.uses) {
      const [name, sha] = step.uses.split("@");
      assert(actions.get(name) === sha, `${file}: unreviewed/unpinned action ${step.uses}`);
    }
    if (step.run) {
      assert(/^python3 -B scripts\/ci\/(?:(?:run|evidence)\.py (?:install|fast|component|integration|regression|qualification|begin|finish)|post_push\.py workflow)$/.test(step.run),
        `${file}: unexpected shell command`);
    }
    assert(!JSON.stringify(step).includes("secrets."), `${file}: secret reference forbidden`);
  }
}
const files = fs.readdirSync(".github/workflows").filter(n => n.startsWith("rahal-") && n.endsWith(".yml"));
const reusable = ["fast", "component", "integration"];
const orchestrator = "rahal-post-push.yml";
const expectedWorkflows = [...reusable.map(name => `rahal-${name}.yml`),
  orchestrator, "rahal-regression.yml", "rahal-u2-qualification.yml", "rahal-p212-validation.yml"].sort();
assert(JSON.stringify(files.sort()) === JSON.stringify(expectedWorkflows), "Unexpected RAHAL workflow inventory");
let pushCount = 0;
for (const name of files) {
  const file = `.github/workflows/${name}`;
  const doc = readYaml(file);
  if (name === "rahal-p212-validation.yml") {
    validateP212Workflow(doc);
    continue; // Separate dedicated validation branch, not a second Development trigger.
  }
  assert(doc.permissions?.contents === "read" && Object.keys(doc.permissions).length === 1, `${file}: permissions`);
  const called = reusable.some(phase => name === `rahal-${phase}.yml`);
  assert(doc.on && Object.keys(doc.on).every(e => ["push", "workflow_dispatch", "schedule", "workflow_call"].includes(e)), `${file}: event`);
  if (called) {
    assert(JSON.stringify(Object.keys(doc.on).sort()) === JSON.stringify(["workflow_call", "workflow_dispatch"]),
      `${file}: expected reusable and manual diagnostics only`);
    assert(!doc.concurrency && Object.keys(doc.jobs).length === 1, `${file}: reusable job cancellation/duplication`);
  } else {
    assert(typeof doc.concurrency?.["cancel-in-progress"] === "boolean", `${file}: concurrency`);
    assert(name === orchestrator ? Object.keys(doc.on).length === 1 && doc.on.push :
      Object.hasOwn(doc.on, "workflow_dispatch") && !Object.hasOwn(doc.on, "workflow_call"), `${file}: invalid trigger`);
  }
  if (doc.on.push) {
    pushCount++;
    assert(name === orchestrator, `${file}: competing push trigger`);
    assert(JSON.stringify(doc.on.push.branches) === JSON.stringify([config.branch]), `${file}: branch scope`);
    assert(!doc.on.push.paths && !doc.on.push["paths-ignore"], `${file}: required-run path filtering`);
  }
  for (const [jobId, job] of Object.entries(doc.jobs)) {
    if (name === orchestrator && reusable.includes(jobId)) {
      assert(Object.keys(job).length === 1 && job.uses === `./.github/workflows/rahal-${jobId}.yml`,
        `${file}: unexpected delegation or inter-job dependency`);
      continue;
    }
    if (name === orchestrator) {
      assert(jobId === "post-push-review" && job.if === "always()" &&
        JSON.stringify(job.needs) === JSON.stringify(reusable) &&
        JSON.stringify(job.permissions) === JSON.stringify({ contents: "read", actions: "read" }),
      `${file}: review must aggregate all three jobs without write permission`);
      assert(job.steps.some(step => step.if === "always()" && step.run === "python3 -B scripts/ci/post_push.py workflow"),
        `${file}: missing unconditional aggregation`);
      const upload = job.steps.at(-1);
      assert(upload.uses?.startsWith("actions/upload-artifact@") && upload.with?.["retention-days"] === 7 &&
        upload.with?.["include-hidden-files"] === false, `${file}: unbounded or missing report upload`);
    } else {
      assert(!job.permissions && !job.uses, `${file}: unexpected elevated permissions or nested call`);
    }
    assert(job["runs-on"] === "ubuntu-24.04", `${file}: paid/custom runner forbidden`);
    assert(job["timeout-minutes"] > 0 && job["timeout-minutes"] <= 60, `${file}: timeout`);
    assert(job.steps.at(-1).if === "always()", `${file}: evidence must run on failure`);
    validateSteps(job.steps, file);
    if (job.services) {
      assert(job.services.postgres.image === "postgres:16", `${file}: PostgreSQL major drift`);
      assert(job.env.CI_DATABASE_URL === "postgresql://postgres:ci_fixture_only@127.0.0.1:5432/rahal_ci",
        `${file}: non-fixture DB`);
    }
  }
  if (name === orchestrator) assert(Object.keys(doc.jobs).length === 4, `${file}: missing required jobs`);
}
assert(pushCount === 1, "Exactly one development push trigger is required");
for (const dir of ["rahal-setup", "rahal-evidence"]) {
  const file = `.github/actions/${dir}/action.yml`;
  const doc = readYaml(file);
  assert(doc.runs.using === "composite", `${file}: composite action`);
  validateSteps(doc.runs.steps, file);
  for (const step of doc.runs.steps) {
    if (step.uses?.startsWith("actions/setup-node@")) assert(String(step.with["node-version"]) === config.tooling_node, "Node drift");
    if (step.uses?.startsWith("pnpm/action-setup@")) assert(step.with.version === config.pnpm, "pnpm drift");
  }
}
const packages = [".", "scripts", ...fs.readdirSync("artifacts").map(x => `artifacts/${x}`),
  ...fs.readdirSync("lib").map(x => `lib/${x}`)]
  .filter(p => fs.existsSync(`${p}/package.json`))
  .map(dir => ({ dir, ...JSON.parse(fs.readFileSync(`${dir}/package.json`, "utf8")) }));
let commands = [...config.fast, ...config.integration, ...config.regression, ...Object.values(config.components).flat()];
for (const cmd of commands) {
  if (cmd[0] === "pnpm") {
    const filterIndex = cmd.indexOf("--filter");
    const pkg = filterIndex < 0 ? packages.find(p => p.dir === ".") : packages.find(p => p.name === cmd[filterIndex + 1]);
    assert(pkg, `Unknown workspace ${cmd}`);
    const run = cmd.indexOf("run");
    // Vitest's "run" is an exec subcommand, not a package-script invocation.
    if (!cmd.includes("exec") && run >= 0) {
      const script = pkg.scripts?.[cmd[run + 1]];
      assert(script, `Missing script ${cmd}`);
      for (const token of script.split(/\s+/)) {
        const candidate = token.replace(/^["']|["';]$/g, "");
        if (/\.(?:test\.(?:ts|js|mjs)|mjs|config\.ts)$/.test(candidate) &&
            !/[*$`{}]/.test(candidate) && !candidate.startsWith("-")) {
          assert(fs.existsSync(path.resolve(pkg.dir, candidate)), `Missing package-script input ${candidate}`);
        }
      }
    }
    for (const arg of cmd.filter(x => x.endsWith(".test.ts"))) assert(fs.existsSync(`${pkg.dir}/${arg}`), `Missing test ${arg}`);
  } else {
    const source = cmd.find(arg => arg.startsWith("scripts/") && /\.(py|mjs)$/.test(arg));
    assert(!source || fs.existsSync(source), `Missing tooling source ${source}`);
  }
}
for (const p of [config.native_inventory.runner, config.native_inventory.build, ...config.native_inventory.tests]) {
  assert(fs.existsSync(p), `Missing native inventory path ${p}`);
}
const canonical = ".agents/skills";
const skillNames = new Set(fs.readdirSync(canonical).filter(n => fs.existsSync(`${canonical}/${n}/SKILL.md`)));
assert(skillNames.size === 8 && skillNames.has("rahal-dev-loop"),
  "Expected eight canonical skills including rahal-dev-loop; exact names and drift are checked by sync_skills.py");
for (const name of skillNames) {
  const file = `${canonical}/${name}/SKILL.md`;
  if (!fs.existsSync(file)) continue;
  const content = fs.readFileSync(file, "utf8");
  const match = content.match(/^---\n([\s\S]*?)\n---\n/);
  assert(match, `${file}: YAML frontmatter`);
  const meta = YAML.parseDocument(match[1], { uniqueKeys: true });
  assert(!meta.errors.length && meta.toJS().name === name && meta.toJS().description, `${file}: metadata`);
}
const protocol = fs.readFileSync("replit.md", "utf8");
const routing = new Map([
  ["New API feature", ["rahal-dev-loop"]],
  ["UI/mobile feature", ["rahal-dev-loop"]],
  ["SQLite/native work", ["rahal-dev-loop", "p212-u2-sqlite-native"]],
  ["CI failure investigation", ["ci-test-orchestration", "test-failure-triage", "independent-verification"]],
  ["Git commit/push", ["rahal-dev-loop"]],
  ["Health work", ["independent-verification"]],
  ["P2.12 U2 work", ["rahal-dev-loop", "gate-slicer", "p212-u2-sqlite-native", "independent-verification"]],
]);
assert(protocol.includes("“Core” below means `owner-authority` and `baseline-and-git-integrity`"),
  "Routing matrix must define both core skills");
for (const [task, required] of routing) {
  const rows = protocol.split("\n").filter(line => line.startsWith(`| ${task} |`));
  assert(rows.length === 1 && rows[0].includes("| Core + "), `${task}: missing or duplicate core route`);
  const selected = [...rows[0].matchAll(/`([a-z0-9-]+)`/g)].map(match => match[1]);
  assert(selected.every(name => skillNames.has(name)) && required.every(name => selected.includes(name)),
    `${task}: a required canonical routing skill is missing or unknown`);
}
console.log(JSON.stringify({
  workflowsParsed: files.length, compositeActionsParsed: 2, commandReferencesChecked: commands.length,
  yamlParser: require(path.resolve("node_modules/.pnpm", yamlDir, "node_modules/yaml/package.json")).version,
  kind: "STATIC_CONFIGURATION_VALIDATION_NOT_GITHUB_EXECUTION", actions: Object.fromEntries(actions),
}, null, 2));
