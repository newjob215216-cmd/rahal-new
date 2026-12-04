import { describe, expect, it } from "vitest";
import { PgDialect } from "drizzle-orm/pg-core";
import type { Request } from "express";
import { readFileSync } from "node:fs";
import { load } from "./maintenance";
import { loadCurrentPersistedHealthForPassport } from "./healthIntelligence";

const dialect = new PgDialect();
const configurations = {
  A: { manufacturer: "Honda", model: "CB", model_year: 2024, engine_size: "500", variant: "ABS", market: "US", language: "en" },
  B: { manufacturer: "Honda", model: "CB", model_year: 2024, engine_size: "500", variant: "Standard", market: "SA", language: "ar" },
};
const request = (query = {}) => ({ query } as Request);

// Exercise the production loader and its SQL bindings, without booting an app.
function database(configurationId: keyof typeof configurations | null | "gone", id = "bike-A", owner = "owner") {
  const queries: { sql: string; params: unknown[] }[] = [];
  return {
    queries,
    async execute(statement: any) {
      const query = dialect.sqlToQuery(statement);
      queries.push(query);
      if (query.sql.includes("from motorcycles where")) {
        return { rows: query.params[0] === id && query.params[1] === owner ? [{
          id, configuration_id: configurationId, manufacturer: "stale make", model: "stale model",
          model_year: 2000, engine_size: "stale engine", current_mileage: 100, revision: 1,
        }] : [] };
      }
      if (query.sql.includes("from motorcycle_configurations")) {
        const row = configurations[query.params[0] as keyof typeof configurations];
        return { rows: row ? [row] : [] };
      }
      return { rows: [] };
    },
  };
}

describe("saved motorcycle configuration context", () => {
  it("A/B same loose model identity selects distinct exact saved configurations", async () => {
    for (const id of ["A", "B"] as const) {
      const db = database(id, `bike-${id}`);
      const loaded = await load("owner", `bike-${id}`, request(), db);
      const config = configurations[id];
      expect(loaded?.bike.id).toBe(`bike-${id}`);
      expect(loaded?.context).toEqual({
        manufacturer: config.manufacturer, model: config.model, modelYear: config.model_year,
        engineSize: config.engine_size, variant: config.variant, market: config.market, language: config.language,
      });
      expect(db.queries[1].params).toEqual([id]);
      expect(db.queries.find(q => q.sql.includes("from manufacturer_facts f"))?.params).toContain(config.variant);
    }
  });

  it("conflicting request variant/market/language cannot substitute identity", async () => {
    const loaded = await load("owner", "bike-A", request({ variant: "Standard", market: "SA", language: "ar" }), database("A"));
    expect(loaded?.context).toMatchObject({ variant: "ABS", market: "US", language: "en" });
  });

  it.each([null, "gone"] as const)("missing/legacy reference %s is explicit, never a loose lookup", async (id) => {
    const db = database(id);
    await expect(load("owner", "bike-A", request({ variant: "ABS", market: "US", language: "en" }), db))
      .rejects.toMatchObject({ code: id === null ? "CONFIGURATION_UNRESOLVED" : "CONFIGURATION_UNAVAILABLE" });
    expect(db.queries).toHaveLength(id === null ? 1 : 2);
  });

  it("cross-bike and cross-owner requests do not reach configuration facts", async () => {
    for (const [owner, bike] of [["other", "bike-A"], ["owner", "bike-B"]]) {
      const db = database("A");
      expect(await load(owner, bike, request(), db)).toBeNull();
      expect(db.queries).toHaveLength(1);
    }
  });

  it("concurrent reads and retries retain their captured motorcycle context", async () => {
    const a = database("A"), b = database("B", "bike-B");
    const results = await Promise.all([
      load("owner", "bike-B", request(), b),
      load("owner", "bike-A", request(), a),
      load("owner", "bike-B", request({ variant: "ABS", market: "US", language: "en" }), b),
    ]);
    expect(results.map(r => [r?.bike.id, r?.context.variant])).toEqual([
      ["bike-B", "Standard"], ["bike-A", "ABS"], ["bike-B", "Standard"],
    ]);
  });

  it("Passport V9 adapter stays read-only and scoped to current ownership epoch", async () => {
    const queries: ReturnType<PgDialect["sqlToQuery"]>[] = [];
    const db = { async execute(statement: any) {
      const query = dialect.sqlToQuery(statement);
      queries.push(query);
      return { rows: query.sql.includes("from motorcycle_ownerships") ? [{ id: "epoch-B" }] : [] };
    } };
    expect(await loadCurrentPersistedHealthForPassport(db, "bike-B", "owner-B")).toBeNull();
    expect(queries[0].params).toEqual(["bike-B", "owner-B"]);
    expect(queries[0].sql).toContain("status='CURRENT'");
    expect(queries[1].params).toEqual(["bike-B", "epoch-B"]);
    expect(queries.every(q => !/\b(insert|update|delete)\b/i.test(q.sql))).toBe(true);
  });

  it("AI grounder uses authorized saved catalog identity, not conversation dimensions", () => {
    const source = readFileSync(new URL("./ai.ts", import.meta.url), "utf8");
    expect(source).toContain("resolveAccessibleMotorcycle(tx, t, ownerId, id)");
    expect(source).toContain("eq(t.motorcycleConfigurationsTable.id, row.configurationId)");
    expect(source).toContain("...(bike.configuration ?? dimensions)");
    expect(source).toContain('"CONFIGURATION_UNRESOLVED"');
  });
});