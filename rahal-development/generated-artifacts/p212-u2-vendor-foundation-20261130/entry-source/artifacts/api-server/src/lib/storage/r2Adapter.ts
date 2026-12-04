import { randomUUID } from "node:crypto";
import { Readable } from "node:stream";
import { DeleteObjectCommand, GetObjectCommand, HeadObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { isPrivateObjectPath } from "../objectStorage";
import type { ObjectStorageAdapter, StoredObject } from "./types";
import { settledHttpsAgent } from "./settledHttpsAgent";

function required(name: string): string {
  const value = process.env[name];
  if (!value || value !== value.trim() || /\s/.test(value)) {
    throw new Error(`Missing or invalid ${name}`);
  }
  return value;
}

function configuration() {
  const endpoint = required("RAHAL_R2_ENDPOINT");
  let url: URL;
  try { url = new URL(endpoint); } catch { throw new Error("Invalid RAHAL_R2_ENDPOINT"); }
  // Only private account S3 endpoints, never public bucket URLs or arbitrary hosts.
  if (url.protocol !== "https:" || url.username || url.password || url.port ||
      url.search || url.hash || url.pathname !== "/" ||
      !/^[a-f0-9]{32}(?:\.(?:eu|fedramp))?\.r2\.cloudflarestorage\.com$/.test(url.hostname)) {
    throw new Error("Invalid RAHAL_R2_ENDPOINT");
  }
  const bucket = required("RAHAL_R2_BUCKET");
  if (!/^[a-z0-9][a-z0-9.-]{1,61}[a-z0-9]$/.test(bucket) ||
      bucket.includes("..") || bucket.includes(".-") || bucket.includes("-.") ||
      /^\d+\.\d+\.\d+\.\d+$/.test(bucket)) {
    throw new Error("Invalid RAHAL_R2_BUCKET");
  }
  const prefix = process.env.RAHAL_R2_KEY_PREFIX ?? "";
  if (prefix && (!/^[A-Za-z0-9_-]+(?:\/[A-Za-z0-9_-]+)*$/.test(prefix) ||
      Buffer.byteLength(prefix) > 800)) {
    throw new Error("Invalid RAHAL_R2_KEY_PREFIX");
  }
  return {
    endpoint: url.origin, bucket, prefix,
    credentials: {
      accessKeyId: required("RAHAL_R2_ACCESS_KEY_ID"),
      secretAccessKey: required("RAHAL_R2_SECRET_ACCESS_KEY"),
    },
  };
}

function missingObject(error: unknown): boolean {
  // Do not swallow a missing bucket, denied access, or a transport failure.
  const name = (error as { name?: string } | null)?.name;
  return name === "NoSuchKey" || name === "NotFound";
}

export class R2ObjectStorageAdapter implements ObjectStorageAdapter {
  readonly scannerGenerationRequired = false;
  private readonly client: S3Client;
  private readonly bucket: string;
  private readonly prefix: string;

  constructor() {
    const config = configuration();
    this.bucket = config.bucket;
    this.prefix = config.prefix;
    this.client = new S3Client({
      endpoint: config.endpoint, region: "auto", credentials: config.credentials,
      forcePathStyle: true,
      // Avoid SDK-default checksum headers that existing binary PUT clients do not send.
      requestChecksumCalculation: "WHEN_REQUIRED",
      responseChecksumValidation: "WHEN_REQUIRED",
    });
  }

  private key(path: string): string {
    if (!isPrivateObjectPath(path)) throw new Error("Invalid object path");
    return `${this.prefix ? `${this.prefix}/` : ""}${path.slice("/objects/".length)}`;
  }

  async writeScannerObject(path: string, bytes: Buffer, mime: string, signal: AbortSignal) {
    const config = configuration();
    const transport = settledHttpsAgent();
    const client = new S3Client({
      endpoint: config.endpoint, region: "auto", credentials: config.credentials,
      forcePathStyle: true, maxAttempts: 1, requestChecksumCalculation: "WHEN_REQUIRED",
      requestHandler: { httpsAgent: transport.agent },
    });
    try {
      const result = await client.send(new PutObjectCommand({
        Bucket: this.bucket, Key: this.key(path), Body: bytes, ContentType: mime,
        ContentLength: bytes.length, IfNoneMatch: "*",
      }), { abortSignal: signal });
      signal.throwIfAborted();
      return { generation: result.VersionId ?? null };
    } catch { throw new Error("Scanner storage write failed"); }
    finally { client.destroy(); await transport.close(); }
  }

  async uploadUrl(): Promise<{ uploadURL: string; objectPath: string }> {
    const objectPath = `/objects/uploads/${randomUUID()}`;
    try {
      const uploadURL = await getSignedUrl(this.client,
        new PutObjectCommand({ Bucket: this.bucket, Key: this.key(objectPath) }),
        { expiresIn: 900 });
      return { uploadURL, objectPath };
    } catch {
      // SDK errors may contain credentials, request URLs, or object paths.
      throw new Error("Object upload signing failed");
    }
  }

  async file(objectPath: string): Promise<StoredObject> {
    const input = { Bucket: this.bucket, Key: this.key(objectPath) };
    const head = async () => {
      try {
        const result = await this.client.send(new HeadObjectCommand(input));
        return { contentType: result.ContentType ?? null, size: result.ContentLength ?? null, generation: null };
      } catch (error) {
        throw new Error(missingObject(error) ? "Object not found" : "Object metadata unavailable");
      }
    };
    await head(); // Preserve file()'s existing existence check.
    const client = this.client;
    const read = (expected?: { contentType: string; size: number }) => {
        const controller = new AbortController();
        let body: Readable | undefined;
        const stream = Readable.from((async function* () {
          try {
            const result = await client.send(new GetObjectCommand(input), { abortSignal: controller.signal });
            if (!(result.Body instanceof Readable)) throw new Error("Invalid object response");
            body = result.Body;
            if (expected && (result.ContentType !== expected.contentType || result.ContentLength !== expected.size)) {
              throw new Error("Scanner object response identity mismatch");
            }
            for await (const chunk of body) yield chunk;
          } catch {
            throw new Error("Object download failed");
          } finally {
            body?.destroy();
          }
        })(), { objectMode: false });
        // Readable.from waits for the pending iterator before emitting close.
        // Abort first so a pending SDK request cannot delay consumer cancellation.
        const destroy = stream.destroy.bind(stream);
        stream.destroy = (error) => {
          controller.abort();
          body?.destroy();
          return destroy(error);
        };
        return stream;
    };
    return {
      getMetadata: async () => [await head()],
      createReadStream: () => read(),
      createVerifiedReadStream: expected => read(expected),
    };
  }

  async delete(objectPath: string): Promise<void> {
    if (!isPrivateObjectPath(objectPath)) return;
    try {
      await this.client.send(new DeleteObjectCommand({ Bucket: this.bucket, Key: this.key(objectPath) }));
    } catch (error) {
      if (!missingObject(error)) throw new Error("Object deletion failed");
    }
  }
}