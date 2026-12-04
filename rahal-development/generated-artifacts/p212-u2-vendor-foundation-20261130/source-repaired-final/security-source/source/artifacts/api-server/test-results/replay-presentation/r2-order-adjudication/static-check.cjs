// Read-only R2 adjudication. No application imports, fixture restore, API calls,
// existing oracle invocation, capture mutation or product database connection.
const fs = require("node:fs");
const path = require("node:path");
const os = require("node:os");
const crypto = require("node:crypto");
const cp = require("node:child_process");
const assert = require("node:assert/strict");
const base = "artifacts/api-server/test-results/replay-presentation";
const out = `${base}/r2-order-adjudication`;
const read = p => fs.readFileSync(p, "utf8");
const sha = p => crypto.createHash("sha256").update(fs.readFileSync(p)).digest("hex");
const oldHashes = JSON.parse(read(`${base}/correspondence-focused/source-hashes.json`));
const protectedPaths = [...oldHashes.validatedSources, ...oldHashes.newSources].map(r => r.path);
protectedPaths.push("artifacts/api-server/src/routes/healthIntelligence.ts",
  "lib/db/migrations/0012_phase9_health_snapshots.sql", "lib/db/src/schema/rahal.ts",
  "lib/api-spec/openapi.yaml", `${base}/R2.json`,
  `${base}/correspondence-focused/R2.proof.json`,
  `${base}/correspondence-focused/validation.json`, `${base}/summary.json`);
const before = Object.fromEntries(protectedPaths.map(p => [p, sha(p)]));
const capture = JSON.parse(read(`${base}/R2.json`));
const proof = JSON.parse(read(`${base}/correspondence-focused/R2.proof.json`));
const originalBytes = read(`${base}/R2.json`);
const groups = [];
function check(name, fn) { fn(); groups.push({ name, result: "PASS" }); }
check("Delivered harness hashes and saved raw failure", () => {
  for (const r of [...oldHashes.validatedSources, ...oldHashes.newSources])
    assert.equal(sha(r.path), r.afterSha256);
  assert.equal(capture.result, "FAIL"); assert.equal(proof.summary.result, "ORDER_MISMATCH");
});
const events = capture.evidence.filter(e => e.kind === "manifest");
const split = events.findIndex((e, i) => i > 0 && e.label === "baseline");
const legs = [events.slice(0, split), events.slice(split)];
const pairs = proof.matchedRecordPairs.filter(p => p.namespace === "snapshot");
const finals = legs.map(l => l.at(-1).manifest);
const route = read("artifacts/api-server/src/routes/healthIntelligence.ts");
const migration = read("lib/db/migrations/0012_phase9_health_snapshots.sql");
check("Static production and harness contracts", () => {
  assert.ok(route.includes("order by calculated_at desc, id desc limit ${MAX_SNAPSHOTS}"));
  assert.ok(route.includes("order by category_id limit 10")); assert.ok(route.includes("const MAX_SNAPSHOTS = 100"));
  assert.ok(route.includes("const snapshotId = randomUUID()"));
  assert.ok(migration.includes('"id" text PRIMARY KEY NOT NULL'));
  assert.ok(read("artifacts/api-server/src/test/replayPresentationHarness.ts").includes('vi.useFakeTimers({ toFake: ["Date"] })'));
  assert.ok(read("artifacts/api-server/src/test/replayPresentation.integration.test.ts").includes("await h.restore(checkpoint)"));
});
check("Two causal legs, three physical snapshots each, one exact calculation time", () => {
  assert.equal(events.length, 22); assert.equal(split, 11); assert.equal(pairs.length, 3);
  for (const m of finals) {
    assert.equal(m.state.health_snapshots.length, 3); assert.equal(m.state.categories.length, 30);
  }
  for (const e of events) {
    assert.equal(e.manifest.semanticTime, "2026-10-03T18:00:08.609Z");
    for (const r of e.manifest.state.health_snapshots) assert.equal(r.calculated_at, e.manifest.semanticTime);
  }
});
const records = pairs.map(pair => {
  const control = finals[0].state.health_snapshots.find(r => r.id === pair.control.rawRecordIdentity);
  const query = finals[1].state.health_snapshots.find(r => r.id === pair.query.rawRecordIdentity);
  return { role: pair.secondaryEvidence[0].controlRole, control, query,
    controlCategories: finals[0].state.categories.filter(c => c.snapshot_id === control.id),
    queryCategories: finals[1].state.categories.filter(c => c.snapshot_id === query.id) };
});
check("Original snapshot fields, fingerprints and 30 category relations", () => {
  for (const r of records) {
    assert.deepEqual(Object.keys(r.control).sort(), Object.keys(r.query).sort());
    for (const k of Object.keys(r.control)) if (!["id", "created_at"].includes(k))
      assert.deepEqual(r.control[k], r.query[k], `${r.role}.${k}`);
    assert.notEqual(r.control.id, r.query.id);
    assert.equal(r.controlCategories.length, 10); assert.equal(r.queryCategories.length, 10);
    for (const ca of r.controlCategories) {
      const cb = r.queryCategories.find(c => c.category_id === ca.category_id);
      assert.ok(cb); assert.equal(ca.snapshot_id, r.control.id); assert.equal(cb.snapshot_id, r.query.id);
      for (const k of Object.keys(ca)) if (!["id", "snapshot_id"].includes(k)) assert.deepEqual(ca[k], cb[k]);
    }
  }
});
const bounded = (a, n) => Array.isArray(a) ? a.filter(x => typeof x === "string").slice(0, Math.min(n, 20)) : [];
function categoryDto(c) {
  return { id: c.category_id, score: c.score == null ? null : Number(c.score), status: c.status,
    confidence: Number(c.confidence), evidenceCoverage: Number(c.evidence_coverage),
    positiveFactors: bounded(c.positive_factors, 10), negativeFactors: bounded(c.negative_factors, 10),
    warnings: bounded(c.warnings, 20), missingEvidence: bounded(c.missing_evidence, 20), evidenceCount: Number(c.evidence_count) };
}
function dto(r, categories, sqlTimestampText) {
  return { motorcycleId: r.motorcycle_id, overallScore: r.overall_score == null ? null : Number(r.overall_score),
    overallStatus: r.overall_status, confidence: Number(r.confidence), evidenceCoverage: Number(r.evidence_coverage),
    calculatedAt: sqlTimestampText, calculationVersion: r.calculation_version,
    warnings: bounded(r.warnings, 20), positiveFactors: bounded(r.positive_factors, 10),
    negativeFactors: bounded(r.negative_factors, 10), missingEvidence: bounded(r.missing_evidence, 20),
    categories: categories.map(categoryDto) };
}
// A new Unix-socket-only PostgreSQL cluster, literal VALUES/CTE queries only.
// C collation is explicit. This is not the destroyed historical test database,
// and its collation is not claimed as a recovered historical setting.
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "r2-static-sql-"));
const env = { PATH: process.env.PATH, LC_ALL: "C", TZ: "UTC" };
const exec = (cmd, args, input) => cp.execFileSync(cmd, args, { env, input, encoding: "utf8", maxBuffer: 4 * 1024 * 1024 });
const quote = x => `'${String(x).replaceAll("'", "''")}'`;
const sql = events.map(e => {
  const m = e.manifest, current = m.state.motorcycle_ownerships.filter(r => r.owner_id === m.actor && r.status === "CURRENT");
  assert.equal(current.length, 1);
  const rows = m.state.health_snapshots.map(r => `(${quote(r.id)},${quote(r.motorcycle_id)},${quote(r.ownership_epoch)},${quote(r.calculated_at)}::timestamptz)`).join(",");
  const cats = m.state.categories.map(c => `(${quote(c.snapshot_id)},${quote(c.category_id)},${quote(JSON.stringify(c))}::jsonb)`).join(",");
  return `WITH health_snapshots(id,motorcycle_id,ownership_epoch,calculated_at) AS (VALUES ${rows}),
    health_category_results(snapshot_id,category_id,original) AS (VALUES ${cats}),
    selected AS (SELECT * FROM health_snapshots WHERE motorcycle_id='rp-R2-bike'
      AND ownership_epoch=${quote(current[0].id)} ORDER BY calculated_at DESC,id DESC LIMIT 100)
    SELECT json_build_object('ids',(SELECT json_agg(id ORDER BY calculated_at DESC,id DESC) FROM selected),
      'times',(SELECT json_object_agg(id,calculated_at::text) FROM selected),
      'categories',(SELECT json_object_agg(id,(SELECT json_agg(original ORDER BY category_id) FROM
        (SELECT original,category_id FROM health_category_results WHERE snapshot_id=selected.id ORDER BY category_id LIMIT 10) c)) FROM selected));`;
}).join("\n");
let started = false, selections, sqlVersion;
try {
  exec("initdb", ["-D", `${tmp}/data`, "--no-locale", "--encoding=UTF8", "-A", "trust", "-U", "runner"]);
  exec("pg_ctl", ["-D", `${tmp}/data`, "-l", `${tmp}/server.log`, "-o",
    `-k ${tmp} -p 55447 -c listen_addresses=''`, "-w", "start"]); started = true;
  const psql = ["-X", "-h", tmp, "-p", "55447", "-U", "runner", "-d", "postgres", "-At", "-v", "ON_ERROR_STOP=1"];
  sqlVersion = exec("psql", [...psql, "-c", "SELECT json_build_object('version',version(),'lc_collate',datcollate,'connection','fresh private Unix socket; no application tables') FROM pg_database WHERE datname=current_database();"]).trim();
  selections = exec("psql", [...psql, "-f", "-"], sql).trim().split("\n").map(JSON.parse);
} finally {
  if (started) exec("pg_ctl", ["-D", `${tmp}/data`, "-m", "immediate", "-w", "stop"]);
  fs.rmSync(tmp, { recursive: true, force: true });
}
const orderEvidence = [];
check("PostgreSQL TEXT/timestamptz SQL selection and full unmodified DTOs: all 22 captures", () => {
  assert.equal(selections.length, 22);
  for (const [i, e] of events.entries()) {
    const m = e.manifest, s = selections[i];
    assert.equal(m.history.status, 200);
    const expected = { motorcycleId: "rp-R2-bike", snapshots: s.ids.map(id =>
      dto(m.state.health_snapshots.find(r => r.id === id), s.categories[id], s.times[id])) };
    assert.deepEqual(m.history.body, expected, `capture ${i}: ${e.label}`);
    orderEvidence.push({ originalEvidenceIndex: capture.evidence.indexOf(e), leg: i < split ? "control" : "query",
      label: e.label, sqlSelectedOriginalSnapshotIds: s.ids,
      actualOriginalHistoryResponse: m.history, fullExactDtoCheck: true });
  }
});
check("Original final physical tie order, not chronological insertion order", () => {
  assert.deepEqual(selections[10].ids, ["f68d2fa0-8221-4418-af07-d7a501159cf6",
    "e04aca93-2b4f-464c-af86-3642680e25f2", "cce08941-1281-4511-a7cd-0ff3854a5086"]);
  assert.deepEqual(selections[21].ids, ["ce8e5c88-7d85-4249-96c2-8268bd220c08",
    "c802b783-15d9-4196-9369-4fe4bd5a551e", "01ec1cd5-2078-4569-8e6f-dca5c0872a22"]);
});
check("Within-leg duplicate replays preserve entire manifest; delete reuses baseline", () => {
  for (const leg of legs) {
    let before;
    for (const e of leg) {
      if (e.label === "before-replay") before = e.manifest;
      if (e.label.startsWith("after-replay")) assert.deepEqual(e.manifest, before);
    }
    assert.deepEqual(leg.at(-1).manifest.health, leg[0].manifest.health);
    const ids = new Set(leg.at(-1).manifest.state.health_snapshots.map(r => r.id));
    assert.equal(ids.size, 3); assert.equal(leg.at(-1).manifest.state.maintenance_records.length, 0);
  }
});
check("Paired raw order remains unequal; stored proof does not conceal failure", () => {
  for (let i = 0; i < 11; i++) {
    assert.equal(proof.orderedResponseProofs[i].perLegProductionOrderCheck.control, true);
    assert.equal(proof.orderedResponseProofs[i].perLegProductionOrderCheck.query, true);
    if (i === 0) assert.deepEqual(legs[0][i].manifest.history, legs[1][i].manifest.history);
    else { assert.notDeepEqual(legs[0][i].manifest.history, legs[1][i].manifest.history);
      assert.equal(proof.orderedResponseProofs[i].result, "ORDER_MISMATCH"); }
  }
});
let historicalRoute;
try {
  const commit = JSON.parse(read(`${base}/environment.json`)).commit;
  const bytes = cp.execFileSync("git", ["show", `${commit}:artifacts/api-server/src/routes/healthIntelligence.ts`], { encoding: "utf8" });
  historicalRoute = { captureCommit: commit, available: true,
    sha256: crypto.createHash("sha256").update(bytes).digest("hex"), identicalToCurrentRoute: bytes === route };
  assert.equal(historicalRoute.identicalToCurrentRoute, true);
} catch (e) { if (e.code === "ERR_ASSERTION") throw e; historicalRoute = { available: false, claim: "No recovered historical source assertion" }; }
check("Captured bytes and all protected sources/artifacts unchanged", () => {
  assert.equal(JSON.stringify(capture), JSON.stringify(JSON.parse(originalBytes)));
  assert.equal(read(`${base}/R2.json`), originalBytes);
  for (const p of protectedPaths) assert.equal(sha(p), before[p]);
});
fs.mkdirSync(out, { recursive: true });
fs.writeFileSync(`${out}/EVIDENCE.json`, JSON.stringify({ adjudication: "B",
  finalGate: "NOT PASS", checks: groups, processExitExpected: 0, sqlEngine: JSON.parse(sqlVersion),
  historicalDatabaseCollation: "Not captured/recovered; new C-collation SQL characterization matches every original response",
  historicalRoute, rawScenarioResult: capture.result, records, orderEvidence,
  unchangedFiles: protectedPaths.map(p => ({ path: p, beforeSha256: before[p], afterSha256: sha(p) })),
  scriptSha256: sha(__filename), noExistingSourceOrCaptureModified: true }, null, 2));
console.log(JSON.stringify({ result: "PASS", focusedStaticGroups: groups.length,
  originalManifestResponsesChecked: events.length, physicalSnapshotRows: 6, physicalCategoryRows: 60,
  adjudication: "B", gate: "NOT PASS", sqlEngine: JSON.parse(sqlVersion), historicalRoute }, null, 2));