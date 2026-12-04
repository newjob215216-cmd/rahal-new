import { verifyFocusedHealthIsolation } from "./helpers/focusedHealthIsolation";
import type { SQL } from "drizzle-orm";
import { integer, pgTable, PgDialect, text, timestamp } from "drizzle-orm/pg-core";
import { describe, expect, it, vi } from "vitest";
import {
  evaluateHealthAccessDecision,
  type HealthAccessObservation,
} from "../lib/healthAccessDecision";
import { garageBikeIsAccessible, reconcileGarageClassifications } from "../lib/garageAccess";

const now = new Date("2026-10-11T12:00:00.000Z");
const future = new Date(now.getTime() + 1);
const past = new Date(now.getTime() - 1);
const tables = {
  billingEntitlementsTable: pgTable("billing_entitlements", {
    userId: text("user_id"), kind: text("kind"), status: text("status"), quantity: integer("quantity"),
  }),
  billingSubscriptionsTable: pgTable("billing_subscriptions", {
    userId: text("user_id"), status: text("status"), currentPeriodEndsAt: timestamp("current_period_ends_at"),
  }),
  motorcyclesTable: pgTable("motorcycles", {
    id: text("id"), ownerId: text("owner_id"), deletedAt: timestamp("deleted_at"),
    createdAt: timestamp("created_at"), garageAccessType: text("garage_access_type"),
  }),
};

function observation(overrides: Partial<HealthAccessObservation> = {}): HealthAccessObservation {
  return {
    purchasedGarageSlots: 0,
    subscriptions: [],
    orderedLiveMotorcycles: [
      { id: "first", garageAccessType: "OWNED" },
      { id: "second", garageAccessType: "SUBSCRIPTION_ONLY" },
    ],
    motorcycleId: "second",
    observedAt: now,
    ...overrides,
  };
}

/** Execute the REAL legacy reconciler against fake ORM reads/writes only.
 * No database, pool, SQL execution, or production route is involved. */
async function reference(input: HealthAccessObservation) {
  const responses = [
    [{ quantity: input.purchasedGarageSlots }],
    input.subscriptions,
    input.orderedLiveMotorcycles,
  ];
  let nextRead = 0;
  const ordering: SQL[][] = [];
  const reads: SQL[] = [];
  const writes: unknown[] = [];
  const tx = {
    select: vi.fn(() => {
      const rows = responses[nextRead++];
      return {
        from() { return this; },
        where(predicate: SQL) { reads.push(predicate); return this; },
        orderBy(...columns: SQL[]) { ordering.push(columns); return this; },
        then(resolve: (rows: unknown) => unknown) { return Promise.resolve(rows).then(resolve); },
      };
    }),
    update: vi.fn(() => ({
      set(values: unknown) {
        return { async where(predicate: SQL) { writes.push({ values, predicate }); } };
      },
    })),
  };
  const classification = await reconcileGarageClassifications(tx, tables, "test-owner", input.observedAt);
  return { classification, writes, ordering, reads };
}

describe("isolated Health access decision (unwired)", () => {
  it("enforces shared I/O isolation even when forbidden exceptions are caught", verifyFocusedHealthIsolation);
  it("matches the real reconciler's no-write domain and refuses every write-requiring case", async () => {
    const types = ["OWNED", "SUBSCRIPTION_ONLY", null] as const;
    let cases = 0;
    let decisions = 0;
    let deferred = 0;
    // All classification sequences through four bikes, four purchased-slot
    // quantities, and absent/current/expired Plus; no stochastic fixtures.
    for (let count = 0; count <= 4; count++) {
      for (let pattern = 0; pattern < 3 ** count; pattern++) {
        const bikes = Array.from({ length: count }, (_, index) => ({
          id: `bike-${index}`,
          garageAccessType: types[Math.floor(pattern / 3 ** index) % 3],
        }));
        for (let purchasedGarageSlots = 0; purchasedGarageSlots <= 3; purchasedGarageSlots++) {
          for (const subscriptions of [
            [],
            [{ status: "ACTIVE", currentPeriodEndsAt: future }],
            [{ status: "ACTIVE", currentPeriodEndsAt: past }],
          ]) {
            const input = observation({ orderedLiveMotorcycles: bikes, purchasedGarageSlots, subscriptions });
            const original = JSON.stringify(input);
            const oracle = await reference(input);
            cases++;
            for (const bike of bikes) {
              const result = evaluateHealthAccessDecision({ ...input, motorcycleId: bike.id });
              if (oracle.writes.length) {
                expect(result.kind).toBe("RECONCILIATION_REQUIRED");
                expect(result).not.toHaveProperty("accessible");
                deferred++;
              } else {
                const reconciledBike = oracle.classification.bikes.find((row: { id: string }) => row.id === bike.id);
                expect(result).toEqual({
                  kind: "OBSERVED_DECISION",
                  accessible: garageBikeIsAccessible(oracle.classification, reconciledBike),
                });
                decisions++;
              }
            }
            expect(JSON.stringify(input)).toBe(original);
          }
        }
      }
    }
    expect(cases).toBe(1452);
    expect(decisions).toBeGreaterThan(0);
    expect(deferred).toBeGreaterThan(0);
  });

  it.each(["ACTIVE", "GRACE_PERIOD", "PAST_DUE", "CANCELED", "EXPIRED", "REVOKED"])(
    "preserves subscription status %s and strict expiry semantics",
    async (status) => {
      for (const currentPeriodEndsAt of [future, now, past, null, new Date(NaN)]) {
        const input = observation({ subscriptions: [{ status, currentPeriodEndsAt }] });
        const oracle = await reference(input);
        expect(oracle.writes).toHaveLength(0);
        expect(evaluateHealthAccessDecision(input)).toEqual({
          kind: "OBSERVED_DECISION",
          accessible: garageBikeIsAccessible(oracle.classification, oracle.classification.bikes[1]),
        });
      }
    },
  );

  it("uses any granting subscription, not a chosen latest or first row", () => {
    expect(evaluateHealthAccessDecision(observation({
      subscriptions: [
        { status: "REVOKED", currentPeriodEndsAt: future },
        { status: "ACTIVE", currentPeriodEndsAt: past },
        { status: "CANCELED", currentPeriodEndsAt: future },
      ],
    }))).toEqual({ kind: "OBSERVED_DECISION", accessible: true });
  });

  it("preserves supplied database order and does not prioritize OWNED bikes", async () => {
    const input = observation({
      orderedLiveMotorcycles: [
        { id: "earlier", garageAccessType: "SUBSCRIPTION_ONLY" },
        { id: "later", garageAccessType: "OWNED" },
      ],
      motorcycleId: "later",
    });
    expect(evaluateHealthAccessDecision(input)).toEqual({ kind: "OBSERVED_DECISION", accessible: false });
    const oracle = await reference(input);
    const dialect = new PgDialect();
    expect(oracle.ordering[0].map((column) => dialect.sqlToQuery(column).sql)).toEqual([
      '"motorcycles"."created_at" asc', '"motorcycles"."id" asc',
    ]);
    const predicates = oracle.reads.map((predicate) => dialect.sqlToQuery(predicate));
    expect(predicates.every((query) => query.params.includes("test-owner"))).toBe(true);
    expect(predicates[0].params).toContain("purchased_garage_slots");
    expect(predicates[0].params).toContain("ACTIVE");
    expect(predicates[2].sql).toContain('"motorcycles"."deleted_at" is null');
  });

  it("keeps Plus capacity at five unless permanent capacity is larger", () => {
    const bikes = Array.from({ length: 7 }, (_, index) => ({
      id: `bike-${index}`, garageAccessType: "OWNED" as const,
    }));
    expect(evaluateHealthAccessDecision(observation({
      orderedLiveMotorcycles: bikes, motorcycleId: "bike-5",
      subscriptions: [{ status: "ACTIVE", currentPeriodEndsAt: future }],
    }))).toEqual({ kind: "OBSERVED_DECISION", accessible: false });
    expect(evaluateHealthAccessDecision(observation({
      orderedLiveMotorcycles: bikes, motorcycleId: "bike-6", purchasedGarageSlots: 6,
    }))).toEqual({ kind: "OBSERVED_DECISION", accessible: true });
  });

  it("returns missing before requiring reconciliation, matching the resolver's precedence", () => {
    expect(evaluateHealthAccessDecision(observation({
      motorcycleId: "not-in-owner-live-population",
      orderedLiveMotorcycles: [{ id: "other", garageAccessType: null }],
    }))).toEqual({ kind: "OBSERVED_NOT_FOUND" });
  });

  it("refuses null classification without assigning it", () => {
    const input = observation({ orderedLiveMotorcycles: [{ id: "second", garageAccessType: null }] });
    expect(evaluateHealthAccessDecision(input)).toEqual({
      kind: "RECONCILIATION_REQUIRED", reason: "NULL_CLASSIFICATION",
    });
    expect(input.orderedLiveMotorcycles[0].garageAccessType).toBeNull();
  });

  it("refuses permanent promotion even while Plus would grant temporary access", async () => {
    const input = observation({
      purchasedGarageSlots: 1,
      subscriptions: [{ status: "ACTIVE", currentPeriodEndsAt: future }],
    });
    expect(evaluateHealthAccessDecision(input)).toEqual({
      kind: "RECONCILIATION_REQUIRED", reason: "PERMANENT_PROMOTION_PENDING",
    });
    const oracle = await reference(input);
    expect(oracle.writes).toHaveLength(1);
    expect(oracle.classification.bikes[1].garageAccessType).toBe("OWNED");
    expect(input.orderedLiveMotorcycles[1].garageAccessType).toBe("SUBSCRIPTION_ONLY");
  });

  it("does not demote durable OWNED classifications after permanent capacity shrinks", async () => {
    const input = observation({
      orderedLiveMotorcycles: [
        { id: "first", garageAccessType: "OWNED" },
        { id: "second", garageAccessType: "OWNED" },
      ],
    });
    const oracle = await reference(input);
    expect(oracle.writes).toHaveLength(0);
    expect(evaluateHealthAccessDecision(input)).toEqual({ kind: "OBSERVED_DECISION", accessible: false });
    expect(input.orderedLiveMotorcycles.every((bike) => bike.garageAccessType === "OWNED")).toBe(true);
  });

  it.each([-1, NaN, Infinity, 1.5, Number.MAX_SAFE_INTEGER])(
    "produces no decision for unsupported purchased-slot aggregate %s",
    (purchasedGarageSlots) => {
      expect(evaluateHealthAccessDecision(observation({ purchasedGarageSlots })))
        .toEqual({ kind: "INVALID_OBSERVATION" });
    },
  );

  it("produces no decision for an empty requested motorcycle ID", () => {
    const input = observation({ motorcycleId: "" });
    expect(input.orderedLiveMotorcycles.every(bike => Boolean(bike.id))).toBe(true);
    expect(evaluateHealthAccessDecision(input)).toEqual({ kind: "INVALID_OBSERVATION" });
  });

  it("produces no decision for an empty population ID despite a valid requested target", () => {
    const input = observation({
      motorcycleId: "first",
      orderedLiveMotorcycles: [
        { id: "first", garageAccessType: "OWNED" },
        { id: "", garageAccessType: "OWNED" },
      ],
    });
    expect(evaluateHealthAccessDecision(input)).toEqual({ kind: "INVALID_OBSERVATION" });
  });

  it("produces no decision for invalid time or duplicate identities", () => {
    expect(evaluateHealthAccessDecision(observation({ observedAt: new Date(NaN) })))
      .toEqual({ kind: "INVALID_OBSERVATION" });
    expect(evaluateHealthAccessDecision(observation({
      orderedLiveMotorcycles: [
        { id: "second", garageAccessType: "OWNED" },
        { id: "second", garageAccessType: "OWNED" },
      ],
    }))).toEqual({ kind: "INVALID_OBSERVATION" });
  });

  it("accepts frozen observations, reads no clock, and mutates no classification", () => {
    const input = observation();
    input.orderedLiveMotorcycles.forEach(Object.freeze);
    Object.freeze(input.orderedLiveMotorcycles);
    Object.freeze(input.subscriptions);
    Object.freeze(input);
    const clock = vi.spyOn(Date, "now").mockImplementation(() => { throw new Error("no clock reads"); });
    try {
      expect(evaluateHealthAccessDecision(input)).toEqual({ kind: "OBSERVED_DECISION", accessible: false });
    } finally {
      clock.mockRestore();
    }
  });
});
