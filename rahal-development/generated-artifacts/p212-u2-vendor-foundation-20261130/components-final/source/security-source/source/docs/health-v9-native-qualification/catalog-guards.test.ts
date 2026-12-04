import { beforeAll, afterAll, describe, expect, it } from "../../artifacts/api-server/node_modules/vitest";
import { createRequire } from "node:module";
import { readFile, writeFile } from "node:fs/promises";
import { createPhase1Database } from "../health-v9-final-temporal-implementation/b/artifacts/api-server/src/test/phase1Harness";
import { protectHealth, assertCanonicalStorage } from "../health-v9-final-temporal-implementation/b/artifacts/api-server/src/lib/healthProtection";
const require = createRequire(new URL("../../lib/db/package.json", import.meta.url));
const { drizzle } = require("drizzle-orm/node-postgres");
let fixture: any, pool: any;
const receipts: any[] = [];
const fkName = "motorcycles_owner_id_rahal_users_id_fk";
beforeAll(async () => {
  fixture = await createPhase1Database({ enforceBillingCapacity: true });
  pool = (await import("@workspace/db")).pool;
  const c = await pool.connect();
  try {
    await c.query("BEGIN");
    await c.query("SET LOCAL lock_timeout='1s'");
    await c.query("SET LOCAL statement_timeout='10s'");
    for (const name of ["0064_health_identity_format_additive.sql", "0065_health_identity_format_cutover.sql"])
      await c.query(await readFile(new URL(`../health-v9-final-temporal-implementation/b/lib/db/migrations/${name}`, import.meta.url), "utf8"));
    await c.query("COMMIT");
    await c.query("insert into rahal_users(id,email) values('guard-owner','guard-owner')");
    await c.query(`insert into motorcycles(id,owner_id,manufacturer,model,model_year,rahal_motorcycle_id)
      values('guard-bike','guard-owner','Honda','CB',2020,'RAHAL-MC-AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA')`);
  } finally { c.release(); }
}, 120000);
afterAll(async () => {
  await writeFile(new URL("./catalog-guards-evidence.json", import.meta.url), JSON.stringify(receipts, null, 2) + "\n");
  await fixture?.destroy();
});
async function check(name: string, mutate: string | undefined, kind: "fk" | "storage", error?: string) {
  const c = await pool.connect();
  try {
    await c.query("BEGIN");
    await c.query("SET LOCAL lock_timeout='100ms'");
    await c.query("SET LOCAL statement_timeout='2s'");
    if (mutate) await c.query(mutate);
    const query = (text: string) => c.query(text);
    const run = () => kind === "fk"
      ? protectHealth(drizzle(c), query, "guard-owner", "guard-bike")
      : assertCanonicalStorage(query);
    if (error) await expect(run()).rejects.toThrow(error);
    else if (kind === "fk") expect(await run()).toBe(true);
    else await run();
    await c.query("ROLLBACK");
    receipts.push({ name, outcome: error ? "EXPECTED GUARD REJECTION" : "VALID METADATA ACCEPTED", rollbackAcknowledged: true });
  } finally { await c.query("ROLLBACK"); c.release(); }
}
describe.sequential("native metadata guards — casts preserve strict rejection", () => {
  it("valid FK metadata is accepted by the actual protectHealth", () => check("valid FK", undefined, "fk"));
  it("missing FK remains rejected", () => check("missing FK",
    `alter table motorcycles drop constraint ${fkName}`, "fk", "Health FK protection unavailable"));
  it("wrong parent key remains rejected", () => check("wrong parent key",
    `alter table motorcycles drop constraint ${fkName};
     alter table motorcycles add constraint ${fkName} foreign key(owner_id) references rahal_users(email)`,
    "fk", "Health FK protection unavailable"));
  it("unvalidated FK remains rejected", () => check("unvalidated FK",
    `alter table motorcycles drop constraint ${fkName};
     alter table motorcycles add constraint ${fkName} foreign key(owner_id) references rahal_users(id) not valid`,
    "fk", "Health FK protection unavailable"));
  it("deferrable FK remains rejected", () => check("deferrable FK",
    `alter table motorcycles alter constraint ${fkName} deferrable initially immediate`,
    "fk", "Health FK protection unavailable"));
  it("disabled FK triggers remain rejected", () => check("disabled FK triggers",
    "alter table motorcycles disable trigger all", "fk", "Health FK protection unavailable"));
  it("valid canonical indexes/checks/immutability are accepted", () => check("valid storage", undefined, "storage"));
  it("missing canonical index remains rejected", () => check("missing index",
    "drop index health_snapshots_canonical_input_unique", "storage", "Health indexes unavailable"));
  it("wrong canonical index key remains rejected", () => check("wrong index key",
    `drop index health_snapshots_canonical_input_unique;
     create unique index health_snapshots_canonical_input_unique on health_snapshots
       (motorcycle_id,calculation_version,identity_format,input_fingerprint)
       where identity_format='health-v9-option-b-1'`, "storage", "Health indexes unavailable"));
  it("unvalidated format constraint remains rejected", () => check("unvalidated format constraint",
    `alter table health_snapshots drop constraint health_snapshots_identity_format_check;
     alter table health_snapshots add constraint health_snapshots_identity_format_check
       check (identity_format in ('LEGACY','health-v9-option-b-1')) not valid`,
    "storage", "Health format constraint mismatch"));
  it("disabled immutable trigger remains rejected", () => check("disabled immutable trigger",
    "alter table health_snapshots disable trigger health_snapshots_immutable",
    "storage", "Health UPDATE/DELETE immutability mismatch"));
});