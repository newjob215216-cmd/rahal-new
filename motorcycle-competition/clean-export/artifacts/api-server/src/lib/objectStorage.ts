import { Readable } from "node:stream";
import { ReplitObjectStorageAdapter } from "./storage/replitAdapter";
import type { ObjectStorageAdapter, StoredObject } from "./storage/types";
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
  throw new Error(`Unsupported object storage provider: ${provider}`);
}

export class ObjectStorageService {
  private readonly adapter: ObjectStorageAdapter;

  constructor(adapter: ObjectStorageAdapter = configuredAdapter()) {
    this.adapter = adapter;
  }

  uploadUrl() {
    return this.adapter.uploadUrl();
  }

  async file(objectPath: string): Promise<StoredObject> {
    if (!isPrivateObjectPath(objectPath)) throw new Error("Invalid object path");
    return this.adapter.file(objectPath);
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