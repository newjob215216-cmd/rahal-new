// An application mock is not a network boundary. Guard every native connect
// before importing production helpers, including any accidentally unmocked DB.
import fs from "node:fs";
import { expect } from "vitest";
// Other suites install their own database-free guards as their first import.
// Do not pre-import pg in those files and defeat their hoisted driver binding.
if (expect.getState().testPath?.endsWith("/h4-local.test.ts")) {
const { default: pg } = await import("pg");
const file = process.env.RAHAL_H4_LOCAL_CONFIG;
if (!file || !/^\/tmp\/rhp-[^/]+\/h4-connection\.json$/.test(file)) throw new Error("No private H4 config");
const c = JSON.parse(fs.readFileSync(file, "utf8"));
if (c.host !== file.replace(/\/h4-connection\.json$/, "") || c.database !== "phase2_test_qualification") {
  throw new Error("H4 target escape");
}
const connect = pg.Client.prototype.connect;
pg.Client.prototype.connect = function (this: InstanceType<typeof pg.Client>, ...args: any[]) {
  const p = (this as any).connectionParameters;
  if (p.host !== c.host || p.port !== 5432 || p.database !== c.database
    || ![c.user, c.adminUser].includes(p.user) || p.ssl) throw new Error("H4 native connection escaped");
  return (connect as any).apply(this, args);
} as any;
}
