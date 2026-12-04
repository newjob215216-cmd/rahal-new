import { Readable } from "node:stream";
import { createHash } from "node:crypto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DeleteObjectCommand, GetObjectCommand, HeadObjectCommand, PutObjectCommand } from "@aws-sdk/client-s3";
import { R2ObjectStorageAdapter } from "./r2Adapter";
import { ObjectStorageService } from "../objectStorage";

const mocks = vi.hoisted(() => ({
  send: vi.fn(), sign: vi.fn(), client: vi.fn(), replit: vi.fn(),
}));
vi.mock("@aws-sdk/client-s3", async (original) => ({
  ...await original<typeof import("@aws-sdk/client-s3")>(),
  S3Client: class { send = mocks.send; destroy = vi.fn(); constructor(config: unknown) { mocks.client(config); } },
}));
vi.mock("@aws-sdk/s3-request-presigner", () => ({ getSignedUrl: mocks.sign }));
vi.mock("@google-cloud/storage", () => ({
  Storage: class { constructor() { mocks.replit(); } },
}));

// Nonfunctional fixtures only. No ambient credentials or provider calls are used.
const fixture = {
  RAHAL_OBJECT_STORAGE_PROVIDER: "r2",
  RAHAL_R2_ENDPOINT: `https://${"a".repeat(32)}.r2.cloudflarestorage.com`,
  RAHAL_R2_BUCKET: "test-private",
  RAHAL_R2_ACCESS_KEY_ID: "test-access",
  RAHAL_R2_SECRET_ACCESS_KEY: "test-secret",
  RAHAL_R2_KEY_PREFIX: "private",
};
const path = "/objects/uploads/test-object";
const input = { Bucket: "test-private", Key: "private/uploads/test-object" };
const providerError = Object.assign(new Error("sensitive-provider-detail"), { name: "AccessDenied" });

beforeEach(() => {
  vi.resetAllMocks();
  for (const [key, value] of Object.entries(fixture)) vi.stubEnv(key, value);
  vi.stubEnv("REPLIT_OBJECT_STORAGE_SIDECAR_URL", "http://127.0.0.1:1106");
  vi.stubGlobal("fetch", vi.fn(() => { throw new Error("Network forbidden"); }));
  mocks.sign.mockResolvedValue("https://upload.invalid/test-fixture");
  mocks.send.mockResolvedValue({ ContentType: "image/jpeg", ContentLength: 3 });
});
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });

describe("R2 adapter", () => {
  it.each(["MATCH", "GET_MIME", "GET_SIZE"])("scanner integrity validates actual unversioned GET metadata: %s", async mode => {
    const bytes = Buffer.from("synthetic");
    mocks.send.mockImplementation(async command => command instanceof GetObjectCommand
      ? { Body: Readable.from([bytes]), ContentType: mode === "GET_MIME" ? "image/jpeg" : "image/png",
          ContentLength: mode === "GET_SIZE" ? bytes.length + 1 : bytes.length }
      : { ContentType: "image/png", ContentLength: bytes.length });
    const service = new ObjectStorageService(new R2ObjectStorageAdapter());
    const read = service.readScannerObject(path, {
      actualSize: bytes.length, declaredSize: bytes.length, mimeType: "image/png", detectedMimeType: "image/png",
      checksum: createHash("sha256").update(bytes).digest("hex"), providerGeneration: null,
    });
    if (mode === "MATCH") expect(await read).toEqual({ bytes, mime: "image/png" });
    else await expect(read).rejects.toThrow("identity could not be verified");
    expect(mocks.send.mock.calls.some(([c]) => c instanceof GetObjectCommand)).toBe(true);
    expect(mocks.sign).not.toHaveBeenCalled();
  });
  it("server scanner writes are create-only, abortable and have no SDK retry or signed URL", async () => {
    const signal = new AbortController().signal;
    const bytes = Buffer.from("synthetic");
    const result = await new R2ObjectStorageAdapter().writeScannerObject(path, bytes, "image/png", signal);
    expect(mocks.client).toHaveBeenLastCalledWith(expect.objectContaining({ maxAttempts: 1 }));
    const [command, options] = mocks.send.mock.calls[0];
    expect(command).toBeInstanceOf(PutObjectCommand);
    expect(command.input).toEqual({ ...input, Body: bytes, ContentType: "image/png", ContentLength: bytes.length, IfNoneMatch: "*" });
    expect(options).toEqual({ abortSignal: signal });
    expect(result).toEqual({ generation: null }); expect(mocks.sign).not.toHaveBeenCalled();
  });

  it("server scanner write errors are fixed diagnostics with one attempt", async () => {
    mocks.send.mockRejectedValue(providerError);
    await expect(new R2ObjectStorageAdapter().writeScannerObject(path, Buffer.from("x"), "image/png", new AbortController().signal))
      .rejects.toThrow("Scanner storage write failed");
    expect(mocks.send).toHaveBeenCalledTimes(1); expect(mocks.sign).not.toHaveBeenCalled();
  });
  it("maps provider-neutral uploads and presigns PUT for exactly 15 minutes", async () => {
    const result = await new R2ObjectStorageAdapter().uploadUrl();
    expect(result.objectPath).toMatch(/^\/objects\/uploads\/[a-f0-9-]{36}$/);
    expect(result.uploadURL).toBe("https://upload.invalid/test-fixture");
    const [, command, options] = mocks.sign.mock.calls[0];
    expect(command).toBeInstanceOf(PutObjectCommand);
    expect(command.input).toEqual({
      Bucket: "test-private", Key: `private/uploads/${result.objectPath.split("/").pop()}`,
    });
    expect(options).toEqual({ expiresIn: 900 });
    expect(mocks.send).not.toHaveBeenCalled();
    expect(fetch).not.toHaveBeenCalled();
    expect(mocks.client).toHaveBeenCalledWith(expect.objectContaining({
      region: "auto", forcePathStyle: true, requestChecksumCalculation: "WHEN_REQUIRED",
    }));
  });

  it.each(["", "tenant/private"])("maps the optional prefix %j without changing logical paths", async (prefix) => {
    vi.stubEnv("RAHAL_R2_KEY_PREFIX", prefix);
    await new R2ObjectStorageAdapter().file(path);
    expect(mocks.send.mock.calls[0][0].input.Key).toBe(`${prefix ? `${prefix}/` : ""}uploads/test-object`);
  });

  it("maps HEAD metadata without treating an ETag as a generation", async () => {
    mocks.send.mockResolvedValue({ ContentType: "image/png", ContentLength: 8, ETag: "opaque" });
    const file = await new R2ObjectStorageAdapter().file(path);
    expect(await file.getMetadata()).toEqual([{ contentType: "image/png", size: 8, generation: null }]);
    expect(mocks.send.mock.calls[0][0]).toBeInstanceOf(HeadObjectCommand);
    expect(mocks.send.mock.calls[0][0].input).toEqual(input);
  });

  it("leaves absent metadata absent rather than inventing defaults", async () => {
    mocks.send.mockResolvedValue({});
    const file = await new R2ObjectStorageAdapter().file(path);
    expect(await file.getMetadata()).toEqual([{ contentType: null, size: null, generation: null }]);
  });

  it("streams private bytes through the existing service without a signed GET", async () => {
    mocks.send.mockImplementation(async (command) => command instanceof GetObjectCommand
      ? { Body: Readable.from([Buffer.from("a"), Buffer.from("bc")]) }
      : { ContentType: "image/jpeg", ContentLength: 3 });
    const service = new ObjectStorageService();
    const response = await service.stream(await service.file(path));
    expect(await response.text()).toBe("abc");
    expect(response.headers.get("content-type")).toBe("image/jpeg");
    expect(response.headers.get("content-length")).toBe("3");
    expect(response.headers.get("cache-control")).toBe("private, max-age=0");
    expect(mocks.send.mock.calls.find(([c]) => c instanceof GetObjectCommand)?.[0].input).toEqual(input);
    expect(mocks.sign).not.toHaveBeenCalled();
  });

  it("aborts an in-flight download when its consumer closes", async () => {
    const file = await new R2ObjectStorageAdapter().file(path);
    let signal: AbortSignal | undefined;
    mocks.send.mockImplementation((_command, options) => new Promise((_resolve, reject) => {
      signal = options.abortSignal;
      signal!.addEventListener("abort", () => reject(providerError));
    }));
    const stream = file.createReadStream();
    stream.on("error", () => undefined);
    stream.resume();
    await vi.waitFor(() => expect(signal).toBeDefined());
    stream.destroy();
    await vi.waitFor(() => expect(signal!.aborted).toBe(true));
  });

  it.each(["request", "body", "missing-body"])("sanitizes %s download failures", async (kind) => {
    const file = await new R2ObjectStorageAdapter().file(path);
    if (kind === "request") mocks.send.mockRejectedValue(providerError);
    else if (kind === "missing-body") mocks.send.mockResolvedValue({});
    else mocks.send.mockResolvedValue({ Body: Readable.from((async function* () { throw providerError; yield ""; })()) });
    const read = async () => { for await (const _ of file.createReadStream()) { /* drain */ } };
    await expect(read()).rejects.toThrow("Object download failed");
  });

  it("closes the provider body when cancelled during a pending read", async () => {
    const file = await new R2ObjectStorageAdapter().file(path);
    const body = new Readable({ read() { /* wait for provider bytes */ } });
    mocks.send.mockResolvedValue({ Body: body });
    const stream = file.createReadStream();
    stream.on("error", () => undefined);
    stream.resume();
    await vi.waitFor(() => expect(mocks.send.mock.calls.some(([c]) => c instanceof GetObjectCommand)).toBe(true));
    stream.destroy();
    await vi.waitFor(() => {
      expect(body.destroyed).toBe(true);
      expect(stream.closed).toBe(true);
    });
  });

  it("deletes the mapped key repeatedly without a prior HEAD", async () => {
    const adapter = new R2ObjectStorageAdapter();
    await adapter.delete(path);
    await adapter.delete(path);
    expect(mocks.send).toHaveBeenCalledTimes(2);
    for (const [command] of mocks.send.mock.calls) {
      expect(command).toBeInstanceOf(DeleteObjectCommand);
      expect(command.input).toEqual(input);
    }
  });

  it.each(["NoSuchKey", "NotFound"])("treats missing-object %s deletion as complete", async (name) => {
    mocks.send.mockRejectedValue(Object.assign(new Error("private detail"), { name }));
    await expect(new R2ObjectStorageAdapter().delete(path)).resolves.toBeUndefined();
    await expect(new R2ObjectStorageAdapter().file(path)).rejects.toThrow("Object not found");
  });

  it.each(["AccessDenied", "NoSuchBucket", "TimeoutError"])("does not suppress %s provider failures", async (name) => {
    mocks.send.mockRejectedValue(Object.assign(new Error("sensitive detail"), { name }));
    const adapter = new R2ObjectStorageAdapter();
    await expect(adapter.delete(path)).rejects.toThrow("Object deletion failed");
    await expect(adapter.file(path)).rejects.toThrow("Object metadata unavailable");
  });

  it("sanitizes signing errors without logging signed URLs or credentials", async () => {
    mocks.sign.mockRejectedValue(providerError);
    await expect(new R2ObjectStorageAdapter().uploadUrl()).rejects.toThrow("Object upload signing failed");
  });

  it.each(["/objects/uploads/../bad", "/objects/uploads/a/b", "/objects/uploads/%2f", "https://public.invalid/a", "/objects/private/a"])(
    "rejects reads and ignores deletion for invalid path %s", async (badPath) => {
      const adapter = new R2ObjectStorageAdapter();
      await expect(adapter.file(badPath)).rejects.toThrow("Invalid object path");
      await adapter.delete(badPath);
      expect(mocks.send).not.toHaveBeenCalled();
    },
  );

  it.each(["RAHAL_R2_ENDPOINT", "RAHAL_R2_BUCKET", "RAHAL_R2_ACCESS_KEY_ID", "RAHAL_R2_SECRET_ACCESS_KEY"])(
    "fails closed when %s is missing", (key) => {
      vi.stubEnv(key, undefined);
      expect(() => new R2ObjectStorageAdapter()).toThrow(key);
      expect(mocks.client).not.toHaveBeenCalled();
    },
  );

  it.each([
    ["RAHAL_R2_ENDPOINT", "http://localhost"],
    ["RAHAL_R2_ENDPOINT", "https://public.r2.dev"],
    ["RAHAL_R2_ENDPOINT", `${fixture.RAHAL_R2_ENDPOINT}/path`],
    ["RAHAL_R2_ENDPOINT", `${fixture.RAHAL_R2_ENDPOINT}?secret=fixture`],
    ["RAHAL_R2_ENDPOINT", `https://user:password@${"a".repeat(32)}.r2.cloudflarestorage.com`],
    ["RAHAL_R2_BUCKET", "UPPERCASE"],
    ["RAHAL_R2_BUCKET", "bad/bucket"],
    ["RAHAL_R2_BUCKET", "127.0.0.1"],
    ["RAHAL_R2_KEY_PREFIX", "../escape"],
    ["RAHAL_R2_KEY_PREFIX", "/leading"],
    ["RAHAL_R2_KEY_PREFIX", "trailing/"],
    ["RAHAL_R2_KEY_PREFIX", "a".repeat(801)],
    ["RAHAL_R2_ACCESS_KEY_ID", " "],
    ["RAHAL_R2_SECRET_ACCESS_KEY", "bad\nvalue"],
  ])("rejects invalid %s configuration without echoing it", (key, value) => {
    vi.stubEnv(key, value);
    expect(() => new R2ObjectStorageAdapter()).toThrow(new RegExp(`(?:Missing or invalid|Invalid) ${key}`));
    expect(mocks.client).not.toHaveBeenCalled();
  });

  it("selects R2 without instantiating or calling Replit storage", async () => {
    vi.stubEnv("PRIVATE_OBJECT_DIR", undefined);
    vi.stubEnv("REPLIT_OBJECT_STORAGE_SIDECAR_URL", "invalid");
    await new ObjectStorageService().uploadUrl();
    expect(mocks.replit).not.toHaveBeenCalled();
    expect(fetch).not.toHaveBeenCalled();
  });

  it("keeps Replit selection independent of R2 configuration", () => {
    vi.stubEnv("RAHAL_OBJECT_STORAGE_PROVIDER", "replit");
    for (const key of Object.keys(fixture).filter((key) => key.startsWith("RAHAL_R2_"))) vi.stubEnv(key, undefined);
    new ObjectStorageService();
    expect(mocks.replit).toHaveBeenCalledTimes(1);
    expect(mocks.client).not.toHaveBeenCalled();
  });

  it("does not fall back when R2 configuration is missing", () => {
    vi.stubEnv("RAHAL_R2_ENDPOINT", undefined);
    expect(() => new ObjectStorageService()).toThrow("RAHAL_R2_ENDPOINT");
    expect(mocks.replit).not.toHaveBeenCalled();
  });

  it("preserves metadata validation at the service boundary", async () => {
    mocks.send.mockResolvedValue({ ContentType: "text/html", ContentLength: 3 });
    const service = new ObjectStorageService();
    await expect(service.stream(await service.file(path))).rejects.toThrow("Object metadata is not permitted");
    expect(mocks.send.mock.calls.some(([c]) => c instanceof GetObjectCommand)).toBe(false);
  });
});