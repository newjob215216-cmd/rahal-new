import assert from "node:assert/strict";
import { performance } from "node:perf_hooks";
import { createHash } from "node:crypto";

function sqlError(error) {
  let current = error;
  for (let depth = 0; current && depth < 8; depth++, current = current.cause) {
    if (/^[0-9A-Z]{5}$/.test(current.code ?? "")) return { sqlstate: current.code, message: current.message };
  }
  return { sqlstate: null, message: "No reliable native SQLSTATE recovered" };
}

export async function run(c) {
  const { q, protect, observe, setup, writer, health, observer, modules, evidence, owner, bike, drizzle } = c;
  evidence.scope = "Native lock mechanism and frozen domain-operation characterization; not HTTP, complete concurrency or oracle qualification";
  evidence.cases = [];
  evidence.settings = (await q(setup,
    "select name,setting,unit,min_val,max_val from pg_settings where name in ('lock_timeout','statement_timeout','deadlock_timeout') order by name")).rows;
  const metadata = evidence.settings.find(r => r.name === "lock_timeout");
  assert.equal(metadata.unit, "ms");
  // Derive the smallest legal positive integer from actual server metadata.
  const candidate = Math.max(1, Number(metadata.min_val));
  assert(candidate <= Number(metadata.max_val));
  evidence.candidateMs = candidate;
  evidence.candidateStatus = "MECHANISM CANDIDATE ONLY — no production timeout selected";
  c.setBudget(candidate);
  const baseLockSetting = (await q(health, "show lock_timeout")).rows[0].lock_timeout;
  const originalQuery = health.query.bind(health);
  health.query = function (...args) {
    const first = args[0];
    const op = { session: "health-driver", text: typeof first === "string" ? first : first.text,
      start: new Date().toISOString() };
    const start = performance.now();
    evidence.operations.push(op);
    return originalQuery(...args).then(r => {
      op.end = new Date().toISOString(); op.elapsedMs = performance.now() - start; return r;
    }, e => {
      op.end = new Date().toISOString(); op.elapsedMs = performance.now() - start;
      op.sqlstate = e.code; op.message = e.message; throw e;
    });
  };
  const db = drizzle(health, { schema: modules.qualificationTables });
  const request = { query: {} };
  async function load() {
    assert(await modules.qualificationAccess(db, modules.qualificationTables, owner, bike));
    return modules.qualificationLoad(db, bike, owner, new Date(), request);
  }
  async function rollbackProof() {
    await q(health, "ROLLBACK");
    await q(writer, "ROLLBACK");
    const reverted = (await q(health, "show lock_timeout")).rows[0].lock_timeout;
    assert.equal(reverted, baseLockSetting);
    const proof = (await q(observer, `select garage_access_type,
      (select count(*) from health_snapshots where motorcycle_id=$1) snapshots,
      (select count(*) from health_category_results k join health_snapshots s on s.id=k.snapshot_id where s.motorcycle_id=$1) categories
      from motorcycles where id=$1`, [bike])).rows[0];
    assert.equal(proof.garage_access_type, null);
    assert.equal(proof.snapshots, "0");
    assert.equal(proof.categories, "0");
    const snapshot = await observe(observer, [health.pid, writer.pid]);
    assert.equal(snapshot.activity.find(a => a.pid === health.pid)?.state, "idle");
    assert.equal(snapshot.locks.filter(l => l.pid === health.pid && l.locktype === "relation").length, 0);
    return { ...proof, localSettingReverted: true, healthIdle: true, noHealthRelationLocks: true };
  }
  // Each case is an independent scheduled attempt, not a retry of a failed request.
  const shapes = ["clean", "reindex-before", "reindex-after-preclaim", "owner-row-nowait", "output-index-nowait"];
  for (let repetition = 0; repetition < 3; repetition++) {
    for (const shape of shapes) {
      const entry = { id: shape + "-" + repetition, shape, repetition, candidateMs: candidate,
        start: new Date().toISOString(), safetyCancellation: false };
      evidence.cases.push(entry);
      let timer;
      try {
        await q(writer, "BEGIN");
        if (shape === "reindex-before") await q(writer, "REINDEX INDEX public.motorcycle_configurations_pkey");
        if (shape === "owner-row-nowait") await q(writer, "select id from motorcycles where id=$1 for update", [bike]);
        if (shape === "output-index-nowait") {
          const index = (await q(writer, `select ci.relname from pg_index i
            join pg_class ci on ci.oid=i.indexrelid
            where i.indrelid='public.health_snapshots'::regclass and i.indisprimary`)).rows[0]?.relname;
          assert(index && /^[a-z_0-9]+$/.test(index));
          await q(writer, 'REINDEX INDEX public."' + index + '"');
        }
        const start = performance.now();
        // Safety cancellation is a test containment mechanism, never a PASS.
        timer = setTimeout(() => {
          entry.safetyCancellation = true;
          observer.query("select pg_cancel_backend($1)", [health.pid]).catch(() => {});
        }, 5000);
        let result;
        try {
          await protect(health, owner, bike);
          entry.effectiveLocalSetting = (await q(health, "show lock_timeout")).rows[0].lock_timeout;
          if (shape === "reindex-after-preclaim") await q(writer, "REINDEX INDEX public.motorcycle_configurations_pkey");
          entry.phase = "real-access-and-calculation-loader";
          result = await load();
          entry.loaderElapsedMs = performance.now() - start;
          assert.equal(shape, "clean", "Conflict must not be silently accepted");
          assert(result?.result);
          entry.resultDigest = createHash("sha256").update(JSON.stringify(result.result)).digest("hex");
          entry.classification = "CLEAN MECHANISM CONTROL — NOT ORACLE PASS";
        } catch (error) {
          entry.loaderElapsedMs = performance.now() - start;
          entry.error = sqlError(error);
          if (shape === "clean") throw error;
          assert.equal(entry.error.sqlstate, "55P03");
          assert.equal(entry.safetyCancellation, false);
          // A failed PG transaction must reject later statements, before rollback.
          let aborted;
          try { await q(health, "select 1"); } catch (e) { aborted = e.code; }
          assert.equal(aborted, "25P02");
          entry.abortedTransactionSqlstate = aborted;
          entry.classification = "EXPECTED CONTROLLED FAILURE — NATIVE LOCK PROBE ONLY";
        }
        assert.equal(entry.safetyCancellation, false);
      } finally {
        clearTimeout(timer);
        entry.rollback = await rollbackProof();
        entry.end = new Date().toISOString();
      }
    }
  }
  evidence.mechanismCasesCompleted = evidence.cases.length;
  evidence.remainingLockQualification = [
    "release-boundary calibration", "other implicit/FK/unique/deferred/commit waits",
    "real application writer-victim permutations", "full C0/C* canonical guard",
    "HTTP error classification", "network/unknown commit outcomes",
  ];

  // Exercise the frozen production domain operation, with a schedule barrier
  // exactly between its load/calculation and its persistence transaction.
  // No calculator or production operation is patched to manufacture a result.
  const attack = { id: "frozen-runtime-mileage-between-load-and-persistence",
    boundary: "actual calculateAndPersistUnshared transaction entry", mutations: 0 };
  evidence.freshnessAttack = attack;
  const facade = {
    execute: db.execute.bind(db),
    transaction: async work => {
      assert.equal(attack.mutations, 0);
      await q(writer, "update motorcycles set current_mileage=$2 where id=$1", [bike, "1000.123"]);
      attack.mutations++;
      attack.writerCommitBeforePersistence = true; // Autocommit statement acknowledged.
      return db.transaction(work);
    },
  };
  const operation = await modules.qualificationActualOperation(facade, bike, owner, request);
  assert(operation, "Fixture must reach the real persistence boundary");
  const rows = (await q(observer,
    "select id,input_fingerprint,calculated_at from health_snapshots where motorcycle_id=$1", [bike])).rows;
  assert.equal(rows.length, 1);
  // Use the actual persisted calculation instant, not a new time bucket.
  const asOf = rows[0].calculated_at;
  assert(asOf instanceof Date, "Do not silently coerce an unexpected timestamp decoder");
  const current = await modules.qualificationLoad(db, bike, owner, asOf, request);
  assert.equal(current.bike.current_mileage, "1000.123");
  attack.persistedFingerprint = rows[0].input_fingerprint;
  attack.freshFingerprintAtSameAsOf = current.inputFingerprint;
  attack.categoryRows = (await q(observer,
    "select count(*) n from health_category_results where snapshot_id=$1", [rows[0].id])).rows[0].n;
  assert.notEqual(attack.persistedFingerprint, attack.freshFingerprintAtSameAsOf);
  attack.classification = "PRODUCT DEFECT — committed snapshot identity predates authoritative mileage";
  attack.stopCampaign = true;
  attack.limit = "Actual frozen domain function; synthetic direct SQL writer; no HTTP/authorization or independent numerical-oracle PASS";
  evidence.notReached = ["protected runtime fix", "complete lock calibration", "complete application writer qualification",
    "Phase 2 oracle campaign", "14..448 population qualification", "100/1000 extended runs",
    "full current catalog audit", "full adversarial suite", "full build/API/mobile checks", "Main application"];
}