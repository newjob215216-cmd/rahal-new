import { Readable } from "node:stream";
import { createHash } from "node:crypto";
import { ReplitObjectStorageAdapter } from "./storage/replitAdapter";
import { R2ObjectStorageAdapter } from "./storage/r2Adapter";
import type { ObjectStorageAdapter, StoredObject } from "./storage/types";
import { currentObjectPort, type ObjectStoragePort } from "./infrastructure/objectPort";
/**
 * Application object references are deliberately narrower than the provider's
 * object-name grammar.  Keeping this check at the storage boundary prevents
 * path traversal and makes it impossible for a caller to select a bucket or
 * prefix outside the private uploads namespace.
 */
export const PRIVATE_OBJECT_PATH_PATTERN = /^\/objects\/uploads\/[a-zA-Z0-9-]{1,128}$/;
export const PRIVATE_UPLOAD_MAX_BYTES = 10 * 1024 * 1024;
export const PRIVATE_UPLOAD_CONTENT_TYPES = new Set([
  "image/jpeg", "image/png", "image/webp", "application/pdf",
  "audio/m4a", "audio/x-m4a", "audio/mp4",
  "audio/mpeg", "audio/mp3", "audio/wav", "audio/x-wav",
  "audio/webm", "audio/ogg",
]);
export function isPrivateObjectPath(path: unknown): path is string {
  return typeof path === "string" && PRIVATE_OBJECT_PATH_PATTERN.test(path);
}

function configuredAdapter(): ObjectStorageAdapter {
  const provider = process.env.RAHAL_OBJECT_STORAGE_PROVIDER ?? "replit";
  if (provider === "replit") return new ReplitObjectStorageAdapter();
  if (provider === "r2") return new R2ObjectStorageAdapter();
  throw new Error(`Unsupported object storage provider: ${provider}`);
}

export class ObjectStorageService {
  private readonly adapter: ObjectStorageAdapter;
  /** Capability-explicit view over the SAME configured adapter; no new registry,
   * provider selection, credentials, domain IDs or cleanup semantics. */
  readonly portable: ObjectStoragePort;

  constructor(adapter: ObjectStorageAdapter = configuredAdapter()) {
    this.adapter = adapter;
    this.portable = currentObjectPort(adapter);
  }

  uploadUrl() {
    return this.adapter.uploadUrl();
  }
  async prepareScannerWrite(signal: AbortSignal) {
    // Credential acquisition happens before account-lock admission. The
    // returned writer cannot be invoked until the route rechecks consent.
    const prepared = await this.adapter.prepareScannerWrite?.(signal);
    signal.throwIfAborted();
    return prepared
      ? (path: string, bytes: Buffer, mime: string, operationSignal: AbortSignal) =>
        this.writeScannerObject(path, bytes, mime, operationSignal, prepared)
      : this.writeScannerObject.bind(this);
  }
  async writeScannerObject(path: string, bytes: Buffer, mime: string, signal: AbortSignal,
    writer = this.adapter.writeScannerObject?.bind(this.adapter)) {
    if (!isPrivateObjectPath(path) || !["image/jpeg", "image/png", "image/webp"].includes(mime) ||
        bytes.length < 1 || bytes.length > 5 * 1024 * 1024 || !writer) {
      throw new Error("Scanner storage write unavailable");
    }
    signal.throwIfAborted();
    return writer(path, bytes, mime, signal);
  }
  async readScannerObject(path: string, identity: {
    actualSize: number | null; declaredSize: number; mimeType: string;
    detectedMimeType: string | null; checksum: string | null; providerGeneration: string | null;
  }) {
    const fail = () => Object.assign(new Error("Accepted scanner media identity could not be verified"), {
      status: 409, code: "OCR_MEDIA_IDENTITY_MISMATCH",
    });
    const { actualSize: size, mimeType: mime, checksum, providerGeneration: generation } = identity;
    if (!Number.isSafeInteger(size) || !size || size < 1 || size > 5 * 1024 * 1024 ||
        size !== identity.declaredSize || !["image/jpeg", "image/png", "image/webp"].includes(mime) ||
        mime !== identity.detectedMimeType || !checksum || !/^[a-f0-9]{64}$/.test(checksum) ||
        (!generation && this.adapter.scannerGenerationRequired !== false)) throw fail();
    try {
      const file = await this.file(path, generation);
      const [metadata] = await file.getMetadata();
      if (Number(metadata.size) !== size || metadata.contentType !== mime ||
          (generation && String(metadata.generation ?? "") !== generation)) throw fail();
      if (!generation && !file.createVerifiedReadStream) throw fail();
      const chunks: Buffer[] = [];
      let length = 0;
      // Bounded actual read, not arrayBuffer trusting a Content-Length header.
      const input = file.createVerifiedReadStream
        ? file.createVerifiedReadStream({ contentType: mime, size }) : file.createReadStream();
      for await (const chunk of input) {
        const bytes = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
        length += bytes.length;
        if (length > size) throw fail();
        chunks.push(bytes);
      }
      const bytes = Buffer.concat(chunks, length);
      if (length !== size || createHash("sha256").update(bytes).digest("hex") !== checksum) throw fail();
      return { bytes, mime };
    } catch { throw fail(); }
  }
  async seal(path: string, generation: string) {
    if (!isPrivateObjectPath(path) || !generation || !this.adapter.seal) throw new Error("Immutable storage completion unavailable");
    return this.adapter.seal(path, generation);
  }

  async file(objectPath: string, expectedGeneration?: string | null): Promise<StoredObject> {
    if (!isPrivateObjectPath(objectPath)) throw new Error("Invalid object path");
    const file = await this.adapter.file(objectPath);
    if (expectedGeneration) {
      const [metadata] = await file.getMetadata();
      if (String(metadata.generation ?? "") !== expectedGeneration) throw new Error("Stored object generation mismatch");
    }
    return file;
  }

  async stream(file: StoredObject) {
    const [metadata] = await file.getMetadata();
    const contentType = String(metadata.contentType || "");
    const size = Number(metadata.size);
    // Signed PUTs are provider-dependent, so validate the object metadata at
    // the read boundary as a second fail-closed check.
    if (!PRIVATE_UPLOAD_CONTENT_TYPES.has(contentType) || !Number.isSafeInteger(size) || size < 0 || size > PRIVATE_UPLOAD_MAX_BYTES) {
      throw new Error("Object metadata is not permitted");
    }
    return new Response(Readable.toWeb(file.createReadStream()) as ReadableStream, { headers: { "Content-Type": contentType, "Cache-Control": "private, max-age=0", "Content-Length": String(size) } });
  }
  async delete(path: string) {
    if (!isPrivateObjectPath(path)) return;
    // Deletion is intentionally idempotent.  Account/resource cleanup must
    // succeed even when an upload was never completed or has already expired.
    await this.adapter.delete(path);
  }
}
