import { randomUUID } from "node:crypto";
import { Readable } from "node:stream";
import { File, Storage } from "@google-cloud/storage";

const sidecar = "http://127.0.0.1:1106";
export const objectStorageClient = new Storage({ credentials: { audience: "replit", subject_token_type: "access_token", token_url: `${sidecar}/token`, type: "external_account", credential_source: { url: `${sidecar}/credential`, format: { type: "json", subject_token_field_name: "access_token" } }, universe_domain: "googleapis.com" }, projectId: "" });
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

function split(path: string) {
  const pieces = path.replace(/^\//, "").split("/");
  if (pieces.length < 2) throw new Error("Invalid object storage path");
  return { bucket: pieces[0], name: pieces.slice(1).join("/") };
}
export class ObjectStorageService {
  privateDir() {
    if (!process.env.PRIVATE_OBJECT_DIR) throw new Error("PRIVATE_OBJECT_DIR is not configured");
    return process.env.PRIVATE_OBJECT_DIR.replace(/\/$/, "");
  }
  async uploadUrl() {
    const fullPath = `${this.privateDir()}/uploads/${randomUUID()}`;
    const { bucket, name } = split(fullPath);
    const response = await fetch(`${sidecar}/object-storage/signed-object-url`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ bucket_name: bucket, object_name: name, method: "PUT", expires_at: new Date(Date.now() + 900_000).toISOString() }), signal: AbortSignal.timeout(30_000) });
    if (!response.ok) throw new Error("Unable to sign object URL");
    const { signed_url } = await response.json() as { signed_url: string };
    return { uploadURL: signed_url, objectPath: `/objects/uploads/${name.split("/").pop()}` };
  }
  async file(objectPath: string): Promise<File> {
    if (!isPrivateObjectPath(objectPath)) throw new Error("Invalid object path");
    const { bucket, name } = split(`${this.privateDir()}/${objectPath.slice("/objects/".length)}`);
    const file = objectStorageClient.bucket(bucket).file(name);
    if (!(await file.exists())[0]) throw new Error("Object not found");
    return file;
  }
  async stream(file: File) {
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
    const { bucket, name } = split(`${this.privateDir()}/${path.slice("/objects/".length)}`);
    await objectStorageClient.bucket(bucket).file(name).delete({ ignoreNotFound: true });
  }
}