import https from "node:https";
import { once } from "node:events";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, afterEach, beforeAll, beforeEach, expect, it, vi } from "vitest";
import { R2ObjectStorageAdapter } from "./r2Adapter";

let lab: string;
let tls: { key: Buffer; cert: Buffer };
beforeAll(() => {
  lab = mkdtempSync(join(tmpdir(), "scanner-r2-tls-"));
  execFileSync("openssl", ["req", "-x509", "-newkey", "rsa:2048", "-nodes",
    "-keyout", join(lab, "key"), "-out", join(lab, "cert"), "-days", "1", "-subj", "/CN=localhost"], { stdio: "ignore" });
  tls = { key: readFileSync(join(lab, "key")), cert: readFileSync(join(lab, "cert")) };
});
beforeEach(() => {
  vi.stubEnv("RAHAL_R2_ENDPOINT", "https://00000000000000000000000000000000.r2.cloudflarestorage.com");
  vi.stubEnv("RAHAL_R2_BUCKET", "synthetic-bucket");
  vi.stubEnv("RAHAL_R2_ACCESS_KEY_ID", "synthetic");
  vi.stubEnv("RAHAL_R2_SECRET_ACCESS_KEY", "synthetic");
  vi.stubEnv("RAHAL_R2_KEY_PREFIX", "private");
});
afterEach(() => { vi.restoreAllMocks(); vi.unstubAllEnvs(); });
afterAll(() => { if (lab) rmSync(lab, { recursive: true, force: true }); });

it.each(["SUCCESS", "CANCEL"])("installed S3/Smithy transport awaits real TLS socket closure: %s", async mode => {
  let remote!: import("node:http").ServerResponse;
  let received = 0;
  let arrived!: () => void;
  const seen = new Promise<void>(r => { arrived = r; });
  const server = https.createServer(tls, (req, res) => {
    remote = res;
    expect(req.headers["if-none-match"]).toBe("*");
    expect(req.headers["content-type"]).toBe("image/png");
    expect(req.url).toContain("/synthetic-bucket/private/uploads/synthetic");
    req.on("data", b => { received += b.length; });
    req.on("end", () => { arrived(); if (mode === "SUCCESS") res.end(); });
  }).listen(0, "127.0.0.1");
  await once(server, "listening");
  const original = https.request;
  let requestClosed = false; let socketClosed = false;
  const transport = vi.spyOn(https, "request").mockImplementation(((options: any, callback: any) => {
    expect(options.host).toBe("00000000000000000000000000000000.r2.cloudflarestorage.com");
    const req = original({ ...options, host: "127.0.0.1", port: (server.address() as any).port,
      servername: "localhost", rejectUnauthorized: false }, callback);
    req.once("close", () => { requestClosed = true; });
    req.on("socket", socket => socket.once("close", () => { socketClosed = true; }));
    return req;
  }) as any);
  try {
    const controller = new AbortController();
    const pending = new R2ObjectStorageAdapter().writeScannerObject("/objects/uploads/synthetic", Buffer.from("synthetic"), "image/png", controller.signal);
    const result = mode === "CANCEL" ? expect(pending).rejects.toThrow("Scanner storage write failed") : expect(pending).resolves.toEqual({ generation: null });
    await seen;
    if (mode === "CANCEL") {
      expect(requestClosed || socketClosed).toBe(false);
      controller.abort();
    }
    await result;
    expect(socketClosed).toBe(true);
    // A close listener registered by Node's handler may precede our listener,
    // but request close must be delivered in the same terminal turn.
    await new Promise(r => setImmediate(r));
    expect(requestClosed).toBe(true);
    const bytesAtSettlement = received;
    if (mode === "CANCEL") remote.end();
    await new Promise(r => setTimeout(r, 20));
    expect(received).toBe(bytesAtSettlement);
    expect(transport).toHaveBeenCalledTimes(1);
    console.log(`LOCAL R2 ${mode}: installed S3/Smithy native TLS transport closed before adapter settlement, one request`);
  } finally {
    server.closeAllConnections(); await new Promise<void>(r => server.close(() => r()));
  }
});
