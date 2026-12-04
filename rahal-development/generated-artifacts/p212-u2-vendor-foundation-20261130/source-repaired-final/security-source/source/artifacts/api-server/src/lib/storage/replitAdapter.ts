import { randomUUID } from "node:crypto";
import { Storage } from "@google-cloud/storage";
import { writeGcsScannerMedia } from "./gcsScannerTransport";
import { isPrivateObjectPath } from "../objectStorage";
import type { ObjectStorageAdapter, StoredObject } from "./types";

function sidecarUrl(): string {
  const configured = process.env.REPLIT_OBJECT_STORAGE_SIDECAR_URL ?? "http://127.0.0.1:1106";
  const url = new URL(configured);
  if (!["http:", "https:"].includes(url.protocol) || url.username || url.password || url.search || url.hash || url.pathname !== "/") {
    throw new Error("Invalid Replit object storage sidecar URL");
  }
  return url.origin;
}

function privateDir(): string {
  const dir = process.env.PRIVATE_OBJECT_DIR?.replace(/\/$/, "");
  if (!dir) throw new Error("PRIVATE_OBJECT_DIR is not configured");
  return dir;
}

function split(path: string) {
  const pieces = path.replace(/^\//, "").split("/");
  if (pieces.length < 2) throw new Error("Invalid object storage path");
  return { bucket: pieces[0], name: pieces.slice(1).join("/") };
}

export class ReplitObjectStorageAdapter implements ObjectStorageAdapter {
  private readonly sidecar = sidecarUrl();
  private readonly client = new Storage({
    credentials: {
      audience: "replit",
      subject_token_type: "access_token",
      token_url: `${this.sidecar}/token`,
      type: "external_account",
      credential_source: {
        url: `${this.sidecar}/credential`,
        format: { type: "json", subject_token_field_name: "access_token" },
      },
      universe_domain: "googleapis.com",
    },
    projectId: "",
  });

  private providerPath(objectPath: string) {
    if (!isPrivateObjectPath(objectPath)) throw new Error("Invalid object path");
    return split(`${privateDir()}/${objectPath.slice("/objects/".length)}`);
  }

  async prepareScannerWrite(signal: AbortSignal) {
    try {
      signal.throwIfAborted();
      // Installed Google Auth prepares authenticated headers OUTSIDE the
      // admission transaction. No upload begins here. Credential/sidecar
      // acquisition is not claimed to be cancelled by the upload signal.
      const headers = Object.fromEntries(
        (await this.client.authClient.getRequestHeaders("https://storage.googleapis.com")).entries(),
      );
      signal.throwIfAborted();
      return async (path: string, bytes: Buffer, mime: string, operationSignal: AbortSignal) => {
        const { bucket, name } = this.providerPath(path);
        const url = new URL(`https://storage.googleapis.com/upload/storage/v1/b/${encodeURIComponent(bucket)}/o`);
        url.search = new URLSearchParams({ uploadType: "media", name, ifGenerationMatch: "0" }).toString();
        return writeGcsScannerMedia(url, headers, bytes, mime, operationSignal);
      };
    } catch { throw new Error("Scanner storage write failed"); }
  }

  async writeScannerObject(path: string, bytes: Buffer, mime: string, signal: AbortSignal) {
    const write = await this.prepareScannerWrite(signal);
    return write(path, bytes, mime, signal);
  }

  async uploadUrl() {
    const fullPath = `${privateDir()}/uploads/${randomUUID()}`;
    const { bucket, name } = split(fullPath);
    const response = await fetch(`${this.sidecar}/object-storage/signed-object-url`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        bucket_name: bucket,
        object_name: name,
        method: "PUT",
        expires_at: new Date(Date.now() + 900_000).toISOString(),
      }),
      signal: AbortSignal.timeout(30_000),
    });
    if (!response.ok) throw new Error("Unable to sign object URL");
    const { signed_url } = await response.json() as { signed_url: string };
    return { uploadURL: signed_url, objectPath: `/objects/uploads/${name.split("/").pop()}` };
  }

  async file(objectPath: string): Promise<StoredObject> {
    const { bucket, name } = this.providerPath(objectPath);
    const file = this.client.bucket(bucket).file(name);
    if (!(await file.exists())[0]) throw new Error("Object not found");
    const [metadata] = await file.getMetadata();
    if (!metadata.generation) throw new Error("Object generation missing");
    return this.client.bucket(bucket).file(name, { generation: metadata.generation });
  }

  async seal(objectPath: string, generation: string) {
    const { bucket, name } = this.providerPath(objectPath);
    if (!/^\d+$/.test(generation)) throw new Error("Object generation missing");
    const sealedPath = `/objects/uploads/${randomUUID()}`;
    const destination = this.providerPath(sealedPath);
    const target = this.client.bucket(destination.bucket).file(destination.name);
    await this.client.bucket(bucket).file(name, { generation }).copy(target, {
      preconditionOpts: { ifGenerationMatch: 0 },
    });
    const [metadata] = await target.getMetadata();
    if (!metadata.generation) throw new Error("Sealed object generation missing");
    return { objectPath: sealedPath, generation: String(metadata.generation) };
  }

  async delete(objectPath: string): Promise<void> {
    if (!isPrivateObjectPath(objectPath)) return;
    const { bucket, name } = this.providerPath(objectPath);
    const file = this.client.bucket(bucket).file(name);
    if (!(await file.exists())[0]) return;
    const [metadata] = await file.getMetadata();
    if (!metadata.generation) throw new Error("Object generation missing");
    await file.delete({ ignoreNotFound: true, ifGenerationMatch: metadata.generation });
  }

  async deleteVersioned(objectPath: string, generation: string): Promise<void> {
    if (!/^[1-9][0-9]*$/.test(generation)) throw new Error("Invalid object version");
    const { bucket, name } = this.providerPath(objectPath);
    try {
      await this.client.bucket(bucket).file(name).delete({
        ifGenerationMatch: generation, ignoreNotFound: true,
      });
    } catch { throw new Error("Conditional object deletion unconfirmed"); }
  }
}