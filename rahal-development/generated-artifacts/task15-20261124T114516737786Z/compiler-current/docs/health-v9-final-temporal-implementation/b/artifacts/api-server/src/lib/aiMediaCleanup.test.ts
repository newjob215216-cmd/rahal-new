import { beforeEach, describe, expect, it, vi } from "vitest";

const { cleanupObject } = vi.hoisted(() => ({ cleanupObject: vi.fn() }));
vi.mock("../routes/storage", () => ({ cleanupObject }));

import { reconcileAiMediaCleanup } from "./aiMediaCleanup";
import fs from "node:fs";

function fakeTables(rows: any[]) {
  const table = {
    cleanupStatus: "cleanupStatus",
    cleanupNextAt: "cleanupNextAt",
    id: "id",
  };
  const updates: any[] = [];
  const db = {
    select: () => ({ from: () => ({ where: () => ({ limit: async () => rows }) }) }),
    update: () => ({ set: (values: any) => ({ where: async () => updates.push(values) }) }),
  };
  return { db, aiMediaRequestsTable: table, updates };
}

describe("AI media cleanup reconciliation", () => {
  beforeEach(() => cleanupObject.mockReset());

  it("is wired as a bounded request-time reconciler", () => {
    const source = fs.readFileSync(new URL("../routes/aiMedia.ts", import.meta.url), "utf8");
    expect(source).toContain('cleanupStatus: "SCHEDULED"');
    expect(fs.readFileSync(new URL("../index.ts", import.meta.url), "utf8")).toContain("reconcileAiMediaCleanup");
  });

  it("retries a transient deletion failure and completes cleanup", async () => {
    cleanupObject.mockRejectedValueOnce(new Error("temporary")).mockResolvedValueOnce(undefined);
    const first = fakeTables([{ id: "r1", objectPath: "/objects/private/a", cleanupAttempts: 0 }]);
    await reconcileAiMediaCleanup(first, 10);
    expect(first.updates[0].cleanupStatus).toBe("SCHEDULED");
    const second = fakeTables([{ id: "r1", objectPath: "/objects/private/a", cleanupAttempts: 1 }]);
    await reconcileAiMediaCleanup(second, 10);
    expect(second.updates[0].cleanupStatus).toBe("COMPLETED");
  });

  it("bounds permanent cleanup failures", async () => {
    const tables = fakeTables([{ id: "r1", cleanupAttempts: 4 }]);
    await reconcileAiMediaCleanup(tables, 10);
    expect(tables.updates[0].cleanupStatus).toBe("FAILED");
    expect(tables.updates[0].cleanupAttempts).toBe(5);
  });
});