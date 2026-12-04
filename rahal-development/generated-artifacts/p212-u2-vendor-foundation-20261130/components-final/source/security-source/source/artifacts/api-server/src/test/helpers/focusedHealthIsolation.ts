import { afterAll, afterEach, beforeAll, beforeEach, expect, vi } from "vitest";

// This module must be the FIRST import in each focused file. Hoisted setup
// completes before production imports and pg mock factories. No app is loaded.
const isolation = await vi.hoisted(async () => {
  const modules = await Promise.all([
    import("node:net"), import("node:tls"), import("node:http"),
    import("node:https"), import("node:http2"), import("node:dgram"),
    import("node:dns"), import("node:child_process"), import("node:worker_threads"),
    import("node:module"), import("node:path"),
  ]);
  const [net, tls, http, https, http2, dgram, dns, child, workers, module, path] = modules;
  const attempts: { entry: string; expectedProbe: boolean }[] = [];
  const patches: { target: any; key: string; entry: string; deny: () => never; descriptor?: PropertyDescriptor }[] = [];
  let expectedProbe: string | undefined;

  class ForbiddenHealthTestIO extends Error {
    constructor(readonly entry: string) {
      super(`Forbidden focused Health test I/O: ${entry}`);
      this.name = "ForbiddenHealthTestIO";
    }
  }
  const deny = (entry: string) => function blockedFocusedHealthIO(): never {
    // A normal function is deliberate: constructor-style Worker/WebSocket
    // calls must record an attempt, not throw an unaudited arrow-function error.
    attempts.push({ entry, expectedProbe: expectedProbe === entry });
    throw new ForbiddenHealthTestIO(entry);
  };
  function patch(target: any, key: string, entry: string) {
    if (typeof target[key] !== "function") return;
    const descriptor = Object.getOwnPropertyDescriptor(target, key);
    const blocked = deny(entry);
    Object.defineProperty(target, key, { configurable: true, writable: true, value: blocked });
    patches.push({ target, key, entry, deny: blocked, descriptor });
  }
  const methods = (target: any, keys: string[], prefix: string) => {
    for (const key of keys) patch(target, key, `${prefix}.${key}`);
  };
  methods(net.default, ["connect", "createConnection"], "net");
  methods(net.default.Socket.prototype, ["connect"], "net.Socket");
  methods(net.default.Server.prototype, ["listen"], "net.Server");
  methods(tls.default, ["connect"], "tls");
  methods(tls.default.TLSSocket.prototype, ["connect"], "tls.TLSSocket");
  methods(http.default, ["request", "get", "createServer"], "http");
  methods(https.default, ["request", "get", "createServer"], "https");
  methods(http2.default, ["connect", "createServer", "createSecureServer"], "http2");
  methods(dgram.default, ["createSocket"], "dgram");
  methods(dgram.default.Socket.prototype, ["connect", "send", "bind"], "dgram.Socket");
  const dnsKeys = [
    "lookup", "lookupService", "resolve", "resolve4", "resolve6", "resolveAny",
    "resolveCaa", "resolveCname", "resolveMx", "resolveNaptr", "resolveNs",
    "resolvePtr", "resolveSoa", "resolveSrv", "resolveTxt", "reverse",
  ];
  methods(dns.default, dnsKeys, "dns");
  methods(dns.default.promises, dnsKeys, "dns.promises");
  methods(dns.default.Resolver.prototype, dnsKeys, "dns.Resolver");
  methods(dns.default.promises.Resolver.prototype, dnsKeys, "dns.promises.Resolver");
  methods(globalThis, ["fetch", "WebSocket"], "global");
  // Prevent escaping the transport guards into an unguarded child/worker.
  methods(child.default, ["spawn", "spawnSync", "exec", "execSync", "execFile", "execFileSync", "fork"], "child_process");
  methods(workers.default, ["Worker"], "worker_threads");
  module.syncBuiltinESMExports();

  // Resolve parser/pool modules without importing pg itself or its environment
  // configuration. pg-types is a pure parser dependency, not a driver.
  const require = module.createRequire(import.meta.url);
  const pgDirectory = path.dirname(require.resolve("pg"));
  const types = require(require.resolve("pg-types", { paths: [pgDirectory] }));
  const poolPath = require.resolve("pg-pool", { paths: [pgDirectory] });
  class Pool { constructor() { deny("pg.Pool")(); } }
  class Client { constructor() { deny("pg.Client")(); } }
  class Connection { constructor() { deny("pg.Connection")(); } }
  const driver = { Pool, Client, Connection, types };
  Object.defineProperty(driver, "native", { get: deny("pg.native") });

  function assertActive() {
    for (const { target, key, deny: blocked, entry } of patches) {
      if (target[key] !== blocked) throw new Error(`Focused Health I/O guard replaced: ${entry}`);
    }
    if (net.connect !== net.default.connect || http.request !== http.default.request
      || tls.connect !== tls.default.connect || workers.Worker !== workers.default.Worker) {
      throw new Error("Focused Health named/default builtin guards diverged");
    }
  }
  function assertNoAttempts() {
    const forbidden = attempts.filter(attempt => !attempt.expectedProbe);
    if (forbidden.length) {
      throw new Error(`Forbidden I/O was attempted even if caught or translated to 503: ${forbidden.map(a => a.entry).join(", ")}`);
    }
  }
  function probe(entry: string, invoke: () => unknown) {
    assertNoAttempts();
    const start = attempts.length;
    expectedProbe = entry;
    try {
      let caught: unknown;
      try { invoke(); } catch (error) { caught = error; }
      if (!(caught instanceof ForbiddenHealthTestIO) || caught.entry !== entry
        || attempts.length !== start + 1) {
        throw new Error(`Guard self-check did not reject before I/O: ${entry}`);
      }
      // The exception was swallowed, just as a handler could return 503. Prove
      // the SAME afterEach auditor rejects that record when not a self-probe.
      const attempt = attempts[start];
      attempt.expectedProbe = false;
      let rejected = false;
      try { assertNoAttempts(); } catch { rejected = true; }
      finally { attempt.expectedProbe = true; }
      if (!rejected) throw new Error(`Caught forbidden attempt escaped audit: ${entry}`);
    } finally { expectedProbe = undefined; }
  }
  function restore() {
    for (const { target, key, descriptor } of [...patches].reverse()) {
      if (descriptor) Object.defineProperty(target, key, descriptor);
      else delete target[key];
    }
    module.syncBuiltinESMExports();
  }
  return { driver, Pool, Client, Connection, poolPath, patches, assertActive, assertNoAttempts, probe, restore };
});

vi.mock("pg", () => ({ default: isolation.driver, ...isolation.driver }));
vi.doMock(isolation.poolPath, () => ({ default: isolation.Pool }));

// Cumulative audit: never reset evidence of a forbidden import/test attempt.
beforeAll(() => { isolation.assertActive(); isolation.assertNoAttempts(); });
beforeEach(() => { isolation.assertActive(); isolation.assertNoAttempts(); });
afterEach(() => { isolation.assertActive(); isolation.assertNoAttempts(); });
afterAll(() => {
  try { isolation.assertNoAttempts(); } finally { isolation.restore(); }
});

/** Called by a self-check in EVERY focused file, not just the route suite.
 * Probes call blocked public APIs synchronously; no original API is executed.
 * Intentional probe records alone are exempt; other attempts remain fatal.
 */
export async function verifyFocusedHealthIsolation() {
  isolation.assertActive();
  isolation.assertNoAttempts();
  const pg = await vi.importMock<{
    Pool: typeof isolation.Pool;
    Client: typeof isolation.Client;
    default: typeof isolation.driver & { native: unknown };
  }>("pg");
  expect(pg.Pool).toBe(isolation.Pool);
  expect(pg.default.Pool).toBe(isolation.Pool);
  expect(pg.Client).toBe(isolation.Client);
  isolation.probe("pg.Pool", () => new pg.Pool());
  isolation.probe("pg.Pool", () => new pg.default.Pool());
  isolation.probe("pg.Client", () => new pg.Client());
  isolation.probe("pg.Connection", () => new pg.default.Connection());
  isolation.probe("pg.native", () => pg.default.native);
  const pool = await vi.importMock<{ default: typeof isolation.Pool }>(isolation.poolPath);
  expect(pool.default).toBe(isolation.Pool);
  isolation.probe("pg.Pool", () => new pool.default());
  for (const { target, key, entry } of isolation.patches) {
    isolation.probe(entry, () => target[key]());
  }
  isolation.assertNoAttempts();
}
