import https from "node:https";
import http from "node:http";
import { once } from "node:events";
import { Storage } from "@google-cloud/storage";
import { afterEach, expect, it, vi } from "vitest";
import { ReplitObjectStorageAdapter } from "./replitAdapter";

afterEach(() => { vi.restoreAllMocks(); vi.unstubAllEnvs(); });

function syntheticGcsAdapter() {
  const client = new Storage({ projectId: "synthetic" });
  const auth = client.authClient.fromJSON({ type: "authorized_user", client_id: "synthetic",
    client_secret: "synthetic", refresh_token: "synthetic" });
  auth.credentials = { access_token: "synthetic-local-only", expiry_date: Date.now() + 3_600_000 };
  client.authClient.cachedCredential = auth;
  const adapter = new ReplitObjectStorageAdapter();
  // Real installed GoogleAuth/OAuth2Client, synthetic credentials. No ADC,
  // sidecar credential request or external provider is used by this fixture.
  (adapter as any).client = client;
  return adapter;
}

it("uses installed Google Auth and one create-only JSON API request, with observable native transport closure", async () => {
  vi.stubEnv("PRIVATE_OBJECT_DIR", "/synthetic-bucket/private");
  const requests: any[] = [];
  const server = http.createServer((req, res) => {
    requests.push({ url: req.url, headers: req.headers, bytes: 0 });
    req.on("data", b => { requests[0].bytes += b.length; });
    req.on("end", () => res.end(JSON.stringify({ generation: "123" })));
  }).listen(0, "127.0.0.1");
  await once(server, "listening");
  const local = `http://127.0.0.1:${(server.address() as any).port}`;
  let requestClosed = false;
  let socketClosed = false;
  const transport = vi.spyOn(https, "request").mockImplementation(((url: URL, options: any) => {
    expect(url.origin).toBe("https://storage.googleapis.com");
    expect(url.pathname).toBe("/upload/storage/v1/b/synthetic-bucket/o");
    const req = http.request(new URL(url.pathname + url.search, local), options);
    req.on("close", () => { requestClosed = true; });
    req.on("socket", s => s.once("close", () => { socketClosed = true; }));
    return req;
  }) as any);
  try {
    const adapter = syntheticGcsAdapter();
    const write = await adapter.prepareScannerWrite(new AbortController().signal);
    expect(transport).not.toHaveBeenCalled(); // Preparation alone cannot upload.
    expect(await write("/objects/uploads/synthetic", Buffer.from("synthetic"), "image/png", new AbortController().signal)).toEqual({ generation: "123" });
    expect(requestClosed && socketClosed).toBe(true);
    expect(transport).toHaveBeenCalledTimes(1);
    expect(requests[0]).toMatchObject({ bytes: 9, headers: {
      authorization: "Bearer synthetic-local-only", "content-type": "image/png", "content-length": "9",
    } });
    const query = new URL(requests[0].url, local).searchParams;
    expect(Object.fromEntries(query)).toEqual({ uploadType: "media", name: "private/uploads/synthetic", ifGenerationMatch: "0" });
  } finally {
    server.closeAllConnections(); await new Promise<void>(r => server.close(() => r()));
  }
});

it("cancels the actual held HTTP operation, awaits request/socket close and ignores late success without retry", async () => {
  vi.stubEnv("PRIVATE_OBJECT_DIR", "/synthetic-bucket/private");
  let remote!: http.ServerResponse;
  let received = 0;
  let bodyDone!: () => void;
  const seen = new Promise<void>(r => { bodyDone = r; });
  const server = http.createServer((req, res) => {
    remote = res;
    req.on("data", b => { received += b.length; });
    req.on("end", bodyDone);
  }).listen(0, "127.0.0.1");
  await once(server, "listening");
  let actual!: http.ClientRequest;
  let socketClosed = false;
  let requestClosed = false;
  vi.spyOn(https, "request").mockImplementation(((url: URL, options: any) => {
    actual = http.request(`http://127.0.0.1:${(server.address() as any).port}${url.pathname}${url.search}`, options);
    actual.on("close", () => { requestClosed = true; });
    actual.on("socket", s => s.once("close", () => { socketClosed = true; }));
    return actual;
  }) as any);
  try {
    const controller = new AbortController();
    const pending = syntheticGcsAdapter().writeScannerObject("/objects/uploads/synthetic", Buffer.alloc(1024), "image/png", controller.signal);
    const rejected = expect(pending).rejects.toThrow("Scanner storage write failed");
    await seen;
    expect(socketClosed || requestClosed).toBe(false);
    controller.abort();
    await rejected;
    expect(requestClosed && socketClosed && actual.destroyed).toBe(true);
    const bytesAtSettlement = received;
    remote.end(JSON.stringify({ generation: "late-123" }));
    await new Promise(r => setTimeout(r, 30));
    expect(received).toBe(bytesAtSettlement);
    expect(https.request).toHaveBeenCalledTimes(1);
    console.log("LOCAL GCS JSON API: cancellation rejection follows actual request/socket close; late response cannot return accepted generation");
  } finally {
    server.closeAllConnections(); await new Promise<void>(r => server.close(() => r()));
  }
});
