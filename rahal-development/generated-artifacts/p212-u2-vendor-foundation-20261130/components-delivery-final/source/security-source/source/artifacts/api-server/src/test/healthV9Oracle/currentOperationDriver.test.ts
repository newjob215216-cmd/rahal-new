import { it, vi } from "vitest";
import { createHash } from "node:crypto";
import { writeFileSync } from "node:fs";
import { extendedFixture } from "../../../../../docs/health-v9-native-qualification/extended-fixture";

// This isolated SUT driver NEVER imports the parent expected-result module.
// Dispatch is literal and closed; no payload has a function/URL/expected field.
it("G49 fixed candidate HTTP dispatch: eight variants, three approved operations", async () => {
  if (!process.env.G49_RUN || !process.env.G49_EVIDENCE) throw Error("PARENT_OWNED_RUN_REQUIRED");
  const environmentIdentity = createHash("sha256").update(process.env.DATABASE_URL!).digest("hex");
  const f = await extendedFixture();
  try {
    const bike = await f.bike();
    const rows: any[] = [];
    const fixed = [
      ["current:get", "health.current", "get", "GET", ""],
      ["current:categories", "health.current", "categories", "GET", "/categories"],
      ["current:explanation", "health.current", "explanation", "GET", "/explanation"],
      ["current:head", "health.current", "head", "HEAD", ""],
      ["current:head-categories", "health.current", "head-categories", "HEAD", "/categories"],
      ["current:head-explanation", "health.current", "head-explanation", "HEAD", "/explanation"],
      ["recalculate:post", "health.recalculate", "post", "POST", "/recalculate"],
      ["history:get", "health.history", "get", "GET", "/history"],
    ];
    const original = f.executor.ownedHealthPhase;
    let phases: string[] = [], admitted = false, executed = false;
    vi.spyOn(f.executor, "ownedHealthPhase").mockImplementation(async (...args: any[]) => {
      phases.push(args[1]); executed = true;
      const result = await (original as any)(...args);
      if (result !== null && ["current", "history"].includes(args[1])) admitted = true;
      return result;
    });
    // f.call parses JSON even for HEAD; observe its actual fetch Response instead,
    // without changing request URL, result, headers, body or candidate execution.
    const originalFetch = fetch;
    let headBody = "", headStatus = 0;
    vi.stubGlobal("fetch", async (...args: Parameters<typeof fetch>) => {
      const response = await originalFetch(...args);
      if (args[1]?.method === "HEAD") {
        headStatus = response.status; headBody = await response.clone().text();
      }
      return response;
    });
    for (const [caseId, operation, variant, method, suffix] of fixed) {
      phases = []; admitted = false; executed = false;
      let status: number, body: any;
      if (method === "HEAD") {
        // JSON parse on an empty HEAD is expected only in this fixture helper.
        try { await f.call(method, `/motorcycles/${bike}/health${suffix}`); }
        catch (e) { if (!(e instanceof SyntaxError)) throw e; }
        status = headStatus; body = headBody;
      } else {
        const response = await f.call(method, `/motorcycles/${bike}/health${suffix}`);
        status = response.status; body = response.body;
      }
      rows.push({ caseId, operation, variant, status, body, phases: [...phases],
        admitted, executed, observed: true, counts: await f.counts(bike) });
    }
    const database = (await f.query("select current_database() as name"))[0].name;
    writeFileSync(process.env.G49_EVIDENCE!, JSON.stringify({
      run: process.env.G49_RUN, session: process.env.G49_SESSION,
      generation: Number(process.env.G49_GENERATION), environmentIdentity, database, bike, rows,
    }));
    if (process.env.G49_NEGATIVE_CONTROL === "nonzero-after-observation")
      throw Error("G49_NEGATIVE_NONZERO_AFTER_OBSERVATION");
  } finally { vi.unstubAllGlobals(); await f.close(); }
});
