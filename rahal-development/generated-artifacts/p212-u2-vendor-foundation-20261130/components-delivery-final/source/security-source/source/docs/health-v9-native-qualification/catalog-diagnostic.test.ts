import { it, expect } from "../../artifacts/api-server/node_modules/vitest";
import { readFile, writeFile } from "node:fs/promises";
import { createPhase1Database } from "../health-v9-final-temporal-implementation/b/artifacts/api-server/src/test/phase1Harness";

it("diagnoses native catalog result types without bypassing Health protection", async () => {
  const fixture = await createPhase1Database({ enforceBillingCapacity: true });
  try {
    const { pool } = await import("@workspace/db");
    const source = await readFile(new URL("../health-v9-final-temporal-implementation/b/artifacts/api-server/src/lib/healthProtection.ts", import.meta.url), "utf8");
    const query = source.match(/const fks=\(await query\(`([\s\S]*?)`\)\)\.rows;/)?.[1];
    expect(query).toBeTruthy();
    const original = await pool.query(query);
    // Diagnostic query only; never substitutes results into protectHealth.
    const typed = await pool.query(query.replaceAll("a.attname from unnest", "a.attname::text from unnest"));
    const required = [
      ["motorcycles", ["owner_id"], "rahal_users", ["id"]],
      ...["maintenance_records", "motorcycle_ownerships", "motorcycle_history_events", "health_snapshots"]
        .map(child => [child, ["motorcycle_id"], "motorcycles", ["id"]]),
      ...["billing_subscriptions", "billing_entitlements"].map(child => [child, ["user_id"], "rahal_users", ["id"]]),
      ["motorcycle_history_events", ["correction_of", "motorcycle_id"], "motorcycle_history_events", ["id", "motorcycle_id"]],
      ["health_category_results", ["snapshot_id"], "health_snapshots", ["id"]],
    ];
    const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
    const admits = (rows: any[], [child, keys, parent, parentKeys]: any[]) => rows.some(r =>
      r.child === child && r.parent === parent && r.child_schema === "public" && r.parent_schema === "public" &&
      same(r.child_keys, keys) && same(r.parent_keys, parentKeys) && r.convalidated && !r.condeferrable &&
      !r.condeferred && r.enabled && Number(r.trigger_count) === 4);
    const evidence = {
      classification: "DIAGNOSTIC ONLY — no guard bypass or campaign continuation",
      nativeFields: original.fields.map(f => ({ name: f.name, oid: f.dataTypeID })),
      originalRows: original.rows,
      typedFields: typed.fields.map(f => ({ name: f.name, oid: f.dataTypeID })),
      typedRows: typed.rows,
      required: required.map(fk => ({ fk, originalAdmits: admits(original.rows, fk), typedAdmits: admits(typed.rows, fk) })),
      stagedMigrationsAppliedInDiagnostic: false,
    };
    await writeFile(new URL("./catalog-diagnostic.json", import.meta.url), JSON.stringify(evidence, null, 2) + "\n");
    expect(evidence.required.every(r => r.typedAdmits)).toBe(true);
    expect(evidence.required.every(r => !r.originalAdmits)).toBe(true);
    expect(original.fields.find(f => f.name === "child_keys")?.dataTypeID).toBe(1003);
    expect(typed.fields.find(f => f.name === "child_keys")?.dataTypeID).toBe(1009);
  } finally { await fixture.destroy(); }
}, 120000);