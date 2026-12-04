import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Server } from "node:http";
import { catalogMotorcycle, createPhase1Database } from "./phase1Harness";

type HttpResponse = { status: number; body: any };

describe("Phase 17 PostgreSQL sync ride contract", () => {
  let fixture: Awaited<ReturnType<typeof createPhase1Database>>;
  let server: Server | undefined;
  let call: (method: string, path: string, body?: unknown, user?: string) => Promise<HttpResponse>;
  let sql: (text: string, values?: unknown[]) => Promise<any[]>;

  beforeAll(async () => {
    fixture = await createPhase1Database();
    const { pool } = await import("@workspace/db");
    sql = async (text, values) => (await pool.query(text, values)).rows;
    const { default: app } = await import("../app");
    const { createServer } = await import("node:http");
    server = createServer(app).listen(0);
    await new Promise<void>((resolve) => server!.once("listening", () => resolve()));
    const port = (server.address() as { port: number }).port;
    call = async (method, path, body, user = "phase17-owner") => {
      const headers: Record<string, string> = fixture.auth(user);
      if (body !== undefined) headers["content-type"] = "application/json";
      const response = await fetch(`http://127.0.0.1:${port}/api${path}`, {
        method,
        headers,
        body: body === undefined ? undefined : JSON.stringify(body),
      });
      return { status: response.status, body: await response.json().catch(() => null) };
    };
  });

  afterAll(async () => {
    if (server?.listening) await new Promise<void>((resolve) => server!.close(() => resolve()));
    await fixture?.destroy();
  });

  async function bootstrap(user: string) {
    const response = await call("POST", "/account/bootstrap", { email: `${user}@example.test` }, user);
    expect(response, JSON.stringify(response.body)).toMatchObject({ status: 200 });
  }

  async function bike(user: string, id: string) {
    const response = await call("POST", "/motorcycles", {
      ...catalogMotorcycle(), id,
    }, user);
    expect(response, JSON.stringify(response.body)).toMatchObject({ status: 201 });
    return response.body;
  }

  function rideData(clientRequestId: string, overrides: Record<string, unknown> = {}) {
    return {
      startedAt: "2025-01-01T00:00:00.000Z",
      endedAt: "2025-01-01T01:00:00.000Z",
      distanceKm: 12,
      durationSeconds: 3600,
      clientRequestId,
      route: [
        { latitude: 31.95, longitude: 35.91, timestamp: "2025-01-01T00:00:00.000Z" },
        { latitude: 31.96, longitude: 35.92, timestamp: "2025-01-01T00:01:00.000Z" },
      ],
      ...overrides,
    };
  }

  function mutation(operationId: string, motorcycleId: string, entityId: string, data: Record<string, unknown>, extra: Record<string, unknown> = {}) {
    return {
      operationId,
      entityType: "ride",
      entityId,
      motorcycleId,
      clearEpoch: 0,
      data,
      ...extra,
    };
  }

  it("replays a stable operationId and rejects a mismatched replay", async () => {
    const user = "phase17-replay";
    await bootstrap(user);
    const motorcycle = await bike(user, "phase17-replay-bike");
    const request = mutation("phase17-replay-operation", motorcycle.id, "phase17-replay-ride", rideData("phase17-replay-client"));

    const first = await call("POST", "/sync/mutate", request, user);
    const replay = await call("POST", "/sync/mutate", request, user);
    expect(first.status).toBe(200);
    expect(replay).toEqual(first);
    expect((await sql("select count(*)::int as n from rides where id = $1", [request.entityId]))[0].n).toBe(1);

    const mismatch = await call("POST", "/sync/mutate", {
      ...request,
      data: rideData("phase17-replay-client", { distanceKm: 13 }),
    }, user);
    expect(mismatch).toMatchObject({ status: 409, body: { code: "IDEMPOTENCY_HASH_MISMATCH" } });
  });

  it("creates one finalized ride and applies mileage once for concurrent clientRequestId retries", async () => {
    const user = "phase17-concurrent";
    await bootstrap(user);
    const motorcycle = await bike(user, "phase17-concurrent-bike");
    const payload = rideData("phase17-concurrent-client");
    const requests = [
      mutation("phase17-concurrent-operation-a", motorcycle.id, "phase17-concurrent-ride-a", payload),
      mutation("phase17-concurrent-operation-b", motorcycle.id, "phase17-concurrent-ride-b", payload),
    ];
    const results = await Promise.all(requests.map((request) => call("POST", "/sync/mutate", request, user)));

    expect(results.every((result) => result.status === 200)).toBe(true);
    expect(results[0].body.entity.id).toBe(results[1].body.entity.id);
    expect((await sql("select count(*)::int as n from rides where motorcycle_id = $1", [motorcycle.id]))[0].n).toBe(1);
    expect(Number((await sql("select current_mileage::text from motorcycles where id = $1", [motorcycle.id]))[0].current_mileage)).toBe(12);
  });

  it("rejects invalid and out-of-order route points before writing a ride", async () => {
    const user = "phase17-route-validation";
    await bootstrap(user);
    const motorcycle = await bike(user, "phase17-route-validation-bike");
    const invalid = await call("POST", "/sync/mutate", mutation(
      "phase17-invalid-point-operation",
      motorcycle.id,
      "phase17-invalid-point-ride",
      rideData("phase17-invalid-point-client", {
        route: [{ latitude: 91, longitude: 0, timestamp: "2025-01-01T00:00:00.000Z" }],
      }),
    ), user);
    expect(invalid).toMatchObject({ status: 400, body: { code: "INVALID_SYNC_ENTITY" } });

    const outOfOrder = await call("POST", "/sync/mutate", mutation(
      "phase17-out-of-order-operation",
      motorcycle.id,
      "phase17-out-of-order-ride",
      rideData("phase17-out-of-order-client", {
        route: [
          { latitude: 31.95, longitude: 35.91, timestamp: "2025-01-01T00:02:00.000Z" },
          { latitude: 31.96, longitude: 35.92, timestamp: "2025-01-01T00:01:00.000Z" },
        ],
      }),
    ), user);
    expect(outOfOrder).toMatchObject({ status: 400, body: { code: "INVALID_SYNC_ENTITY" } });
    expect((await sql("select count(*)::int as n from rides where motorcycle_id = $1", [motorcycle.id]))[0].n).toBe(0);
  });

  it("does not allow one account to mutate another account's motorcycle", async () => {
    const owner = "phase17-isolated-owner";
    const attacker = "phase17-isolated-attacker";
    await bootstrap(owner);
    await bootstrap(attacker);
    const motorcycle = await bike(owner, "phase17-isolated-bike");
    const response = await call("POST", "/sync/mutate", mutation(
      "phase17-isolated-operation",
      motorcycle.id,
      "phase17-isolated-ride",
      rideData("phase17-isolated-client"),
    ), attacker);
    expect(response).toMatchObject({ status: 409, body: { code: "NOT_FOUND" } });
    expect((await sql("select count(*)::int as n from rides where id = $1", ["phase17-isolated-ride"]))[0].n).toBe(0);
  });

  it("increments mileage only when an active ride is finalized, including replay safety", async () => {
    const user = "phase17-finalization";
    await bootstrap(user);
    const motorcycle = await bike(user, "phase17-finalization-bike");
    const active = await call("POST", "/sync/mutate", mutation(
      "phase17-active-operation",
      motorcycle.id,
      "phase17-active-ride",
      rideData("phase17-active-client", { endedAt: undefined, syncStatus: "active" }),
    ), user);
    expect(active.status).toBe(200);
    expect(Number((await sql("select current_mileage::text from motorcycles where id = $1", [motorcycle.id]))[0].current_mileage)).toBe(0);

    const finalizeRequest = mutation(
      "phase17-finalize-operation",
      motorcycle.id,
      "phase17-active-ride",
      { endedAt: "2025-01-01T01:00:00.000Z", syncStatus: "synced" },
      { expectedRevision: active.body.revision },
    );
    const finalized = await call("POST", "/sync/mutate", finalizeRequest, user);
    expect(finalized.status).toBe(200);
    expect(finalized.body.entity.syncStatus).toBe("synced");
    expect(Number((await sql("select current_mileage::text from motorcycles where id = $1", [motorcycle.id]))[0].current_mileage)).toBe(12);

    const replay = await call("POST", "/sync/mutate", finalizeRequest, user);
    expect(replay).toEqual(finalized);
    expect(Number((await sql("select current_mileage::text from motorcycles where id = $1", [motorcycle.id]))[0].current_mileage)).toBe(12);
    expect((await sql("select count(*)::int as n from rides where id = $1", ["phase17-active-ride"]))[0].n).toBe(1);
  });
});