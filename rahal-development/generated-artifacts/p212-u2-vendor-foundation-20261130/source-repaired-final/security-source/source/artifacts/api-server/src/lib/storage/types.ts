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
  /** Unversioned providers must validate metadata on the actual GET as well. */
  createVerifiedReadStream?(expected: { contentType: string; size: number }): Readable;
}

export interface ObjectStorageAdapter {
  /** Exact observed generation precondition; never implemented as an
   * unconditional delete after a separate metadata check. */
  deleteVersioned?(objectPath: string, generation: string): Promise<void>;
  /** Only providers explicitly lacking usable generation identity opt out. */
  scannerGenerationRequired?: boolean;
  prepareScannerWrite?(signal: AbortSignal): Promise<NonNullable<ObjectStorageAdapter["writeScannerObject"]>>;
  writeScannerObject?(path: string, bytes: Buffer, mime: string, signal: AbortSignal): Promise<{ generation: string | null }>;
  seal?(objectPath: string, generation: string): Promise<{ objectPath: string; generation: string }>;
  uploadUrl(): Promise<{ uploadURL: string; objectPath: string }>;
  file(objectPath: string): Promise<StoredObject>;
  delete(objectPath: string): Promise<void>;
}