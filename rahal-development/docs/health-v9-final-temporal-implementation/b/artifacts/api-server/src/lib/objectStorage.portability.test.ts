import { Readable } from "node:stream";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ObjectStorageService } from "./objectStorage";
import { ReplitObjectStorageAdapter } from "./storage/replitAdapter";
import type { ObjectStorageAdapter, StoredObject } from "./storage/types";

const savedDir = process.env.PRIVATE_OBJECT_DIR;
const savedProvider = process.env.RAHAL_OBJECT_STORAGE_PROVIDER;
const savedSidecar = process.env.REPLIT_OBJECT_STORAGE_SIDECAR_URL;

afterEach(() => {
  for (const [key, value] of [
    ["PRIVATE_OBJECT_DIR", savedDir],
    ["RAHAL_OBJECT_STORAGE_PROVIDER", savedProvider],
    ["REPLIT_OBJECT_STORAGE_SIDECAR_URL", savedSidecar],
  ] as const) {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
  vi.unstubAllGlobals();
});

function handle(contentType = "image/jpeg", size: string | number = 3): StoredObject {
  return {
    getMetadata: async () => [{ contentType, size, generation: "revision-1" }],
    createReadStream: () => Readable.from([Buffer.from("abc")]),
  };
}

describe("provider-neutral private object service", () => {
  it("keeps paths guarded, streams authenticated content and delegates deletion", async () => {
    const deleted: string[] = [];
    const adapter: ObjectStorageAdapter = {
      uploadUrl: async () => ({ uploadURL: "https://upload.example/one", objectPath: "/objects/uploads/one" }),
      file: async () => handle(),
      delete: async (path) => { deleted.push(path); },
    };
    const storage = new ObjectStorageService(adapter);
    expect(await storage.uploadUrl()).toEqual({
      uploadURL: "https://upload.example/one", objectPath: "/objects/uploads/one",
    });
    await expect(storage.file("/objects/../private")).rejects.toThrow("Invalid object path");
    const response = await storage.stream(await storage.file("/objects/uploads/one"));
    expect(response.headers.get("content-type")).toBe("image/jpeg");
    expect(response.headers.get("content-length")).toBe("3");
    expect(response.headers.get("cache-control")).toBe("private, max-age=0");
    expect(await response.text()).toBe("abc");
    await storage.delete("/objects/../private");
    await storage.delete("/objects/uploads/one");
    expect(deleted).toEqual(["/objects/uploads/one"]);
  });

  it("rejects wrong MIME or oversize provider metadata before opening a stream", async () => {
    const storage = new ObjectStorageService({
      uploadUrl: async () => { throw new Error("not used"); },
      file: async () => { throw new Error("not used"); },
      delete: async () => {},
    });
    await expect(storage.stream(handle("text/plain"))).rejects.toThrow("metadata is not permitted");
    await expect(storage.stream(handle("image/jpeg", 10 * 1024 * 1024 + 1))).rejects.toThrow("metadata is not permitted");
  });

  it("preserves Replit signed PUT mapping and 15-minute expiry behind the adapter", async () => {
    process.env.PRIVATE_OBJECT_DIR = "/bucket/private";
    process.env.REPLIT_OBJECT_STORAGE_SIDECAR_URL = "http://127.0.0.1:1106";
    const sign = vi.fn(async () => Response.json({ signed_url: "https://upload.example/signed" }));
    vi.stubGlobal("fetch", sign);
    const before = Date.now();
    const upload = await new ReplitObjectStorageAdapter().uploadUrl();
    const [url, options] = sign.mock.calls[0] as unknown as [string, RequestInit];
    const payload = JSON.parse(String(options.body));
    expect(url).toBe("http://127.0.0.1:1106/object-storage/signed-object-url");
    expect(payload.bucket_name).toBe("bucket");
    expect(payload.object_name).toBe(`private/uploads/${upload.objectPath.split("/").pop()}`);
    expect(payload.method).toBe("PUT");
    expect(Date.parse(payload.expires_at)).toBeGreaterThanOrEqual(before + 900_000);
    expect(upload.objectPath).toMatch(/^\/objects\/uploads\/[a-f0-9-]{36}$/);
    expect(upload.uploadURL).toBe("https://upload.example/signed");
  });

  it("fails closed for an unconfigured future provider", () => {
    process.env.RAHAL_OBJECT_STORAGE_PROVIDER = "s3";
    expect(() => new ObjectStorageService()).toThrow("Unsupported object storage provider");
  });
});