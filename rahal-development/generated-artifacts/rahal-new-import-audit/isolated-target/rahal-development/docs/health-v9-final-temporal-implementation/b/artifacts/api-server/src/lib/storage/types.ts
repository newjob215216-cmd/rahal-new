import type { Readable } from "node:stream";

export interface StoredObjectMetadata {
  contentType?: string | null;
  size?: string | number | null;
  generation?: string | number | null;
}

// The handle carries no bucket, provider client, or sidecar detail to callers.
export interface StoredObject {
  getMetadata(): Promise<[StoredObjectMetadata, ...unknown[]]>;
  createReadStream(): Readable;
}

export interface ObjectStorageAdapter {
  seal?(objectPath: string, generation: string): Promise<{ objectPath: string; generation: string }>;
  uploadUrl(): Promise<{ uploadURL: string; objectPath: string }>;
  file(objectPath: string): Promise<StoredObject>;
  delete(objectPath: string): Promise<void>;
}