import { beforeAll, afterAll, expect, it, vi } from "vitest";
import { writeFileSync } from "node:fs";
import { ReplayHarness, Q, output, status, Adjudication, comparePair, json } from "./replayPresentationHarness";
import { catalogMotorcycle } from "./phase1Harness";
import { preferenceScenario } from "./replayPresentationPreferences";
import { ReplayExecutionGate } from "./replayPresentationExecution";
import { runR2Leg } from "./replayPresentationR2Allocation";

// Provider SDK is not installed here and provider access is expressly forbidden.
// This fail-closed import boundary cannot turn any storage operation into success.
vi.mock("../lib/storage/r2Adapter", () => ({
  R2ObjectStorageAdapter: class {
    constructor() { throw new Error("BLOCKED: provider access forbidden in Replay × Presentation"); }
  },
}));

const h = new ReplayHarness();
const results: any[] = [];
const execution = new ReplayExecutionGate(error => error instanceof Adjudication || error?.name === "AssertionError");
beforeAll(() => execution.run("harness-initialization", () => h.start()));
afterAll(async () => {
  writeFileSync(`${output}/summary.json`, JSON.stringify(results, null, 2));
  writeFileSync(`${output}/run-status.json`, JSON.stringify({
    status: execution.blocked ? "HARNESS_BLOCKED" : "COMPLETED",
    failure: execution.failure, results: results.map(({ id, executed, result }) => ({ id, executed, result })),
  }, null, 2));
  await h.stop();
});

async function schedule() {
  const cmd = h.command("maintenance-schedule", `${h.bike}-schedule`, { name: "Oil", mileageInterval: 5000 });
  const receipt = await h.submit(cmd, Q);
  return { cmd, receipt, pending: { ...cmd, operationId: `${h.bike}-pending`, expectedRevision: receipt.body.revision, data: { name: "Queued oil" } } };
}

async function serverScenario(id: string, query: string) {
  if (id === "R2") return runR2Leg(h, query, status);
  const baseline = await h.manifest("baseline");
  status(baseline.health, 200);
  if (id === "R1") {
    const revision = baseline.state.motorcycles[0].revision;
    const cmd = h.command("motorcycle", h.bike, { nickname: "Presentation-independent name" }, revision);
    // Server commits, but client does not use the returned response to settle
    // its queue. Receipt/database observation is the evidence of that commit.
    const committed = await h.submit(cmd, query);
    h.events.push({ kind: "lost-response", operationId: cmd.operationId, clientAcknowledged: false, simulated: true });
    const applied = await h.replay(cmd, committed);
    const duplicates = await Promise.all([h.submit(cmd, ""), h.submit(cmd, Q)]);
    expect(duplicates).toEqual([committed, committed]);
    expect(await h.manifest("after-concurrent-replays")).toEqual(applied);
    expect(applied.state.motorcycles[0].revision).toBe(revision + 1);
    expect(applied.state.motorcycles[0].nickname).toBe(cmd.data.nickname);
    await h.reject({ ...cmd, data: { nickname: "Different intent" } }, "IDEMPOTENCY_HASH_MISMATCH", 409, query);
    await h.reject({ ...cmd, operationId: `${cmd.operationId}-stale-new` }, "REVISION_CONFLICT", 409, query);
  } else if (id === "R3") {
    const cmd = h.command("ride", `${h.bike}-ride`, { startedAt: "2026-09-01T12:00:00.000Z", endedAt: "2026-09-01T12:10:00.000Z",
      distanceKm: 12.5, durationSeconds: 600, clientRequestId: `${h.bike}-ride-business-id` });
    const receipt = await h.submit(cmd, query);
    const applied = await h.replay(cmd, receipt);
    expect(Number(applied.state.motorcycles[0].current_mileage)).toBe(1012.5);
    expect(applied.state.rides).toHaveLength(1);
    const business = { ...cmd, operationId: `${cmd.operationId}-business-retry`, entityId: `${cmd.entityId}-alternate` };
    const duplicate = await h.submit(business, query);
    expect(duplicate.body.entity).toEqual(receipt.body.entity);
    const after = await h.replay(business, duplicate);
    expect(after.state.rides).toEqual(applied.state.rides);
    expect(after.state.motorcycles).toEqual(applied.state.motorcycles);
    expect(after.state.sync_changes).toEqual(applied.state.sync_changes);
    expect(after.state.sync_operations.length).toBe(applied.state.sync_operations.length + 1);
  } else if (id === "R4") {
    const claim = `${h.bike}-claim`;
    await h.sql(`insert into private_upload_claims
      (id,owner_id,motorcycle_id,object_path,mime_type,declared_name,declared_size,status,expires_at)
      values ($1,$2,$3,$4,'application/pdf','fixture.pdf',100,'COMPLETED',$5)`,
      [claim, h.owner, h.bike, `/objects/uploads/${claim}`, new Date(Date.now() + 60_000)]);
    const cmd = h.command("document", `${h.bike}-document`, { documentType: "OTHER", name: "Fixture", storageKey: `/objects/uploads/${claim}`, mimeType: "application/pdf", isPrivate: true });
    const receipt = await h.submit(cmd, query);
    const applied = await h.replay(cmd, receipt);
    expect(applied.state.private_upload_claims[0].status).toBe("CONSUMED");
    expect(applied.state.private_upload_claims[0].consumed_at).not.toBeNull();
    // Advance only claim expiry, not Health's semantic asOf. This is a fixture
    // boundary, explicitly recorded before the expired-claim replay baseline.
    await h.sql("update private_upload_claims set expires_at=$2 where id=$1", [claim, new Date(Date.now() - 1)]);
    await h.replay(cmd, receipt);
  } else {
    const { cmd, receipt, pending } = await schedule();
    if (id === "L1") {
      const clear = { operationId: `${h.bike}-clear` };
      const cleared = await h.call("/sync/clear", "POST", clear);
      status(cleared, 200);
      const transition = await h.manifest("after-real-clear");
      expect(transition.state.sync_owner_state.find((x: any) => x.owner_id === h.owner).clear_epoch).toBe(1);
      await h.replay(cmd, receipt);
      await h.reject(pending, "CLEAR_EPOCH_CONFLICT", 409, query);
      expect(await h.call("/sync/clear", "POST", clear)).toEqual(cleared);
      expect(await h.manifest("after-duplicate-clear")).toEqual(transition);
    } else if (id === "L2" || id === "L3") {
      const originalEpoch = baseline.state.motorcycle_ownerships.find((x: any) => x.status === "CURRENT").id;
      await h.transfer(h.owner, h.other, `${id}-away`);
      const away = await h.manifest("after-transfer");
      expect(away.state.motorcycles[0].owner_id).toBe(h.other);
      status(away.health, 404);
      await h.replay(cmd, receipt);
      await h.reject(pending, "NOT_FOUND", 409, query);
      if (id === "L3") {
        await h.transfer(h.other, h.owner, `${id}-return`);
        const returned = await h.manifest("after-return");
        status(returned.health, 200);
        expect(returned.state.motorcycle_ownerships.find((x: any) => x.status === "CURRENT").id).not.toBe(originalEpoch);
        await h.replay(cmd, receipt);
        await h.reject(pending, "REVISION_CONFLICT", 409, query);
      }
    } else if (id === "L4") {
      // Real entitlement expiry: add Plus fixture, create a subscription-only
      // second bike via the actual route, then expire that entitlement.
      await h.sql(`insert into billing_subscriptions
        (id,user_id,provider,provider_subscription_id,product_id,status,current_period_ends_at,provider_event_time)
        values ($1,$2,'TEST',$1,'rahal_plus','ACTIVE',$3,$4)`,
        [`${h.bike}-plus`, h.owner, new Date(Date.now() + 3600_000), new Date()]);
      const originalBike = h.bike;
      h.bike = `${originalBike}-subscription`;
      status(await h.call("/motorcycles", "POST", { ...catalogMotorcycle(), id: h.bike, currentMileage: 1000 }), 201);
      const locked = await schedule();
      await h.sql("update billing_subscriptions set current_period_ends_at=$2 where id=$1", [`${originalBike}-plus`, new Date(Date.now() - 1)]);
      const transition = await h.manifest("after-entitlement-expiry");
      status(transition.health, 423);
      await h.replay(locked.cmd, locked.receipt);
      await h.reject(locked.pending, "GARAGE_MOTORCYCLE_LOCKED", 423, query);
      h.bike = originalBike;
    } else if (id === "L5") {
      let revision = (await h.sql("select revision from motorcycles where id=$1", [h.bike]))[0].revision;
      status(await h.call(`/motorcycles/${h.bike}`, "DELETE", { expectedRevision: revision }), 204);
      await h.manifest("after-delete");
      await h.replay(cmd, receipt);
      await h.reject(pending, "NOT_FOUND", 409, query);
      revision = (await h.sql("select revision from motorcycles where id=$1", [h.bike]))[0].revision;
      status(await h.call(`/motorcycles/${h.bike}/restore`, "POST", { expectedRevision: revision }), 200);
      await h.manifest("after-restore");
      const applied = await h.submit(pending, query);
      await h.replay(pending, applied);
    }
  }
  return h.manifest("final");
}

const ids = ["R1","R2","R3","R4","L1","L2","L3","L4","L5","P1","P2","P3","P4","P5","P6"];
for (const id of ids) it(id, async (context) => {
  const result: any = { id, executed: false, result: "BLOCKED", manifests: [], deviations: [] };
  results.push(result);
  if (execution.blocked) {
    result.deviations.push({ classification: "HARNESS_BLOCKED", message: "Not started: dependent scenario aborted", failure: execution.failure });
    writeFileSync(`${output}/${id}.json`, JSON.stringify({ ...result, evidence: [] }, null, 2));
    context.skip();
    return;
  }
  try {
    await execution.run(id, async () => {
    await h.setup(id);
    result.executed = true;
    if (id.startsWith("P")) await preferenceScenario(id, h);
    else {
      if (id === "R2") h.enableR2Allocation();
      try {
      const checkpoint = await h.checkpoint();
      if (id === "R2") await h.beginR2AllocationLeg("control");
      const control = await serverScenario(id, "");
      await h.restore(checkpoint);
      if (id === "R2") await h.beginR2AllocationLeg("query");
      const query = await serverScenario(id, Q);
      comparePair(control, query, h.events, ["R2", "L2", "L3", "L4"].includes(id)
        ? { scenario: id, originalRawScenarioResult: "NEW_EXECUTION_PENDING" } : undefined);
      } finally { if (id === "R2") h.disableR2Allocation(); }
    }
    result.result = "PASS";
    });
  } catch (error: any) {
    result.result = error instanceof Adjudication ? "ADJUDICATION_REQUIRED" :
      error?.name === "AssertionError" ? "FAIL" : "BLOCKED";
    if (execution.blocked && h.reset) h.reset.poisoned = true;
    result.deviations.push({ name: error.name, message: error.message, stack: error.stack,
      classification: execution.blocked ? "HARNESS_BLOCKED" : result.result, original: execution.failure });
    throw error; // Never turn a blocked/failed scenario into a green runner test.
  } finally {
    result.manifests = h.events.filter(x => x.kind === "manifest").map(x => x.label);
    writeFileSync(`${output}/${id}.json`, JSON.stringify({ ...result, evidence: h.events }, null, 2));
  }
});