import { createHash } from "node:crypto";
import { Readable } from "node:stream";
import { expect, it, vi } from "vitest";
import { ObjectStorageService } from "../objectStorage";
import type { ObjectStorageAdapter, StoredObject } from "./types";

const bytes = Buffer.from("bounded synthetic bytes");
const identity = {
  actualSize: bytes.length, declaredSize: bytes.length, mimeType: "image/png",
  detectedMimeType: "image/png", checksum: createHash("sha256").update(bytes).digest("hex"),
  providerGeneration: null,
};
function fixture(generationRequired: boolean, generation: string | null = null) {
  const file: StoredObject = {
    getMetadata: async () => [{ size: bytes.length, contentType: "image/png", generation }],
    createReadStream: () => Readable.from([bytes]),
    createVerifiedReadStream: () => file.createReadStream(),
  };
  const adapter: ObjectStorageAdapter = {
    scannerGenerationRequired: generationRequired, file: vi.fn(async () => file),
    delete: vi.fn(), uploadUrl: vi.fn(),
  };
  return { service: new ObjectStorageService(adapter), adapter, file };
}

it("R2 explicitly unavailable generation still requires exact buffered-byte integrity, without inventing VersionId", async () => {
  const { service } = fixture(false);
  expect(await service.readScannerObject("/objects/uploads/synthetic", identity)).toEqual({ bytes, mime: "image/png" });
  await expect(service.readScannerObject("/objects/uploads/synthetic", { ...identity, checksum: "0".repeat(64) })).rejects.toThrow("identity could not be verified");
});
it("a claimed generation cannot silently downgrade to an unsupported provider identity", async () => {
  const { service } = fixture(false);
  await expect(service.readScannerObject("/objects/uploads/synthetic", { ...identity, providerGeneration: "1" })).rejects.toThrow("identity could not be verified");
});
it("unversioned providers without actual-GET metadata verification fail closed", async () => {
  const { service, file } = fixture(false);
  delete file.createVerifiedReadStream;
  await expect(service.readScannerObject("/objects/uploads/synthetic", identity)).rejects.toThrow("identity could not be verified");
});
it("generation-required providers fail closed before reading when completed generation is absent", async () => {
  const { service, adapter } = fixture(true);
  await expect(service.readScannerObject("/objects/uploads/synthetic", identity)).rejects.toThrow("identity could not be verified");
  expect(adapter.file).not.toHaveBeenCalled();
});
it("bounded actual reads reject extra and truncated bytes regardless of matching metadata", async () => {
  const { service, file } = fixture(false);
  file.createReadStream = () => Readable.from([bytes, Buffer.from("overflow")]);
  await expect(service.readScannerObject("/objects/uploads/synthetic", identity)).rejects.toThrow("identity could not be verified");
  file.createReadStream = () => Readable.from([bytes.subarray(0, 3)]);
  await expect(service.readScannerObject("/objects/uploads/synthetic", identity)).rejects.toThrow("identity could not be verified");
});
it("generic object streaming remains metadata-validated but does not acquire scanner identity requirements", async () => {
  const { service, file } = fixture(true);
  const response = await service.stream(file);
  expect(Buffer.from(await response.arrayBuffer()).equals(bytes)).toBe(true);
  expect(response.headers.get("content-type")).toBe("image/png");
});
