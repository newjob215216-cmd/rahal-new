import { describe, expect, it } from "vitest";
import crypto, { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { R2SnapshotAllocation } from "./replayPresentationR2Allocation";

const sourcePath = fileURLToPath(new URL("../routes/healthIntelligence.ts", import.meta.url));
const sourceLine = readFileSync(sourcePath, "utf8")
  .split("\n").findIndex(s => s.trim() === "const snapshotId = randomUUID();") + 1;
const site = `Error\n    at calculateAndPersistUnshared (${sourcePath}:${sourceLine}:22)`;
const request = { url: "/api/motorcycles/rp-R2-bike/health", method: "GET",
  headers: { "x-phase1-test-user": "rp-R2-A" } };
const make = (fault: "none" | "swap-query-baseline-create" = "none") => new R2SnapshotAllocation(() => {}, () => {}, fault);
function populate(c: R2SnapshotAllocation) {
  c.begin("control", 0);
  for (const role of ["baseline", "create", "update"] as const) {
    c.setRole(role); c.dispatch(request, () => c.allocate(site));
  }
}

describe("R2-only allocation guard units; no product scenarios", () => {
  it("rejects private-fixture guard failure before touching the builtin", () => {
    const before = crypto.randomUUID;
    expect(() => new R2SnapshotAllocation(() => { throw new Error("wrong fixture"); }, () => {})).toThrow("wrong fixture");
    expect(crypto.randomUUID).toBe(before); expect(randomUUID).toBe(before);
  });
  it("refuses overlapping hook ownership", () => {
    const c = make();
    try { expect(() => make()).toThrow("already installed"); } finally { c.close(); }
  });
  it("delegates outside the exact HTTP actor/path/method scope without assigning a plan", () => {
    const c = make();
    try {
      c.begin("control", 0);
      c.allocate(site);
      for (const bad of [{ ...request, method: "POST" }, { ...request, url: "/api/motorcycles/rp-R1-bike/health" },
        { ...request, headers: { "x-phase1-test-user": "rp-R2-B" } }])
        c.dispatch(bad, () => c.allocate(site));
      expect(c.plan.size).toBe(0);
      expect(c.audit.filter(e => e.kind === "snapshot-attempt")).toHaveLength(0);
    } finally { c.close(); }
  });
  it("delegates category and unrelated UUID sites inside an authorized request", () => {
    const c = make();
    try {
      c.begin("control", 0);
      c.dispatch(request, () => c.allocate(`Error\n    at ${sourcePath}:${sourceLine + 23}:17`));
      c.dispatch(request, () => c.allocate("Error\n    at unrelated (/fixture/other.ts:1:1)"));
      c.dispatch(request, () => c.allocate(`Error\n    at calculateAndPersistUnshared (/unrelated/healthIntelligence.ts:${sourceLine}:22)`));
      expect(c.plan.size).toBe(0);
      expect(c.audit.filter(e => e.kind === "snapshot-attempt")).toHaveLength(0);
      expect(c.audit.filter(e => e.kind === "native-delegation")).toHaveLength(1);
    } finally { c.close(); }
  });
  it("resets attempts between legs while replaying actual native allocations by role, never UUID-call position", () => {
    const c = make();
    try {
      populate(c); const plan = Object.fromEntries(c.plan);
      // Arbitrary extra native category calls and persisted-reuse attempts.
      c.dispatch(request, () => c.allocate(`Error\n    at category (${sourcePath}:204:17)`));
      c.dispatch(request, () => c.allocate(site));
      c.begin("query", 0);
      for (const role of ["baseline", "create", "update", "delete"] as const) {
        c.setRole(role);
        expect(c.dispatch(request, () => c.allocate(site))).toBe(plan[role === "delete" ? "baseline" : role]);
      }
      const attempts = c.audit.filter(e => e.kind === "snapshot-attempt" && e.leg === "query");
      expect(attempts[0].attempt).toBe(1); expect(attempts.every(e => !e.nativeCreation)).toBe(true);
      expect(c.plan.size).toBe(3);
    } finally { c.close(); }
  });
  it("fails closed on nonempty checkpoints, absent control plan and unknown roles", () => {
    const c = make();
    try {
      expect(() => c.begin("control", 1)).toThrow("empty restored");
      expect(() => c.begin("query", 0)).toThrow("three proven");
      expect(() => c.setRole("baseline")).toThrow("No active");
    } finally { c.close(); }
  });
  it("negative precondition swaps only actual query snapshot allocations", () => {
    const c = make("swap-query-baseline-create");
    try {
      populate(c); c.begin("query", 0);
      expect(c.dispatch(request, () => c.allocate(site))).toBe(c.plan.get("create"));
      c.setRole("create");
      expect(c.dispatch(request, () => c.allocate(site))).toBe(c.plan.get("baseline"));
    } finally { c.close(); }
  });
  it("restores default and named builtin exports exactly on close, with no leaked active controller", () => {
    const before = crypto.randomUUID, c = make();
    expect(crypto.randomUUID).not.toBe(before);
    expect(randomUUID).toBe(crypto.randomUUID);
    c.close(); c.close();
    expect(crypto.randomUUID).toBe(before); expect(randomUUID).toBe(before);
    const next = make(); next.close();
  });
});