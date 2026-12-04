import type { Readable } from 'node:stream';
import { createHash } from 'node:crypto';
import type { ObjectStorageAdapter } from '../storage/types';
import { UNKNOWN_OBJECT_CAPABILITIES, unsupported, type ObjectCapabilities, type PortResult } from './capabilities';

/** RAHAL-owned references stay separate from infrastructure mapping metadata. */
export interface LogicalObject { objectId: string; aggregateId: string; logicalPath: string }
export interface ObjectIdentity {
  bytes: string; contentType: string; sha256: string | null;
  logicalVersion: string | null; metadata: Readonly<Record<string, string>>;
}
export interface ObjectStoragePort {
  readonly capabilities: Readonly<ObjectCapabilities>;
  put(ref: LogicalObject, bytes: Uint8Array, contentType: string, absent: boolean,
    signal: AbortSignal): Promise<PortResult<{ logicalVersion: string | null }>>;
  get(ref: LogicalObject): Promise<PortResult<{ identity: ObjectIdentity; stream: Readable }>>;
  head(ref: LogicalObject): Promise<PortResult<ObjectIdentity>>;
  list(prefix: string, cursor?: string): Promise<PortResult<{ objects: LogicalObject[]; cursor: string | null }>>;
  delete(ref: LogicalObject, expectedVersion: string): Promise<PortResult<null>>;
  copy(source: LogicalObject, destination: LogicalObject): Promise<PortResult<ObjectIdentity>>;
  multipart(ref: LogicalObject): Promise<PortResult<{ uploadId: string }>>;
  signedRead(ref: LogicalObject): Promise<PortResult<{ url: string }>>;
}
function valid(ref: LogicalObject) {
  if (!/^[A-Za-z0-9-]{1,128}$/.test(ref.objectId) ||
      !/^[A-Za-z0-9._:-]{1,128}$/.test(ref.aggregateId) ||
      ref.logicalPath !== '/objects/uploads/' + ref.objectId)
    throw Error('OBJECT_LOGICAL_IDENTITY');
}
/** Adapter for the ACTUAL current application object handles. Do not advertise
 * capabilities not expressed by those handles or infer cloud feature parity.
 * Existing unconditional cleanup API remains separate and unchanged. */
export function currentObjectPort(adapter: ObjectStorageAdapter): ObjectStoragePort {
  const capabilities = Object.freeze({ ...UNKNOWN_OBJECT_CAPABILITIES,
    conditionalCreate: typeof adapter.writeScannerObject === 'function',
    conditionalDelete: typeof adapter.deleteVersioned === 'function',
    logicalVersionIdentity: typeof adapter.deleteVersioned === 'function',
  });
  function token(path: string, generation: string) {
    return createHash('sha256').update(path).update('\0').update(generation).digest('hex');
  }
  function identity(path: string, metadata: { size?: string | number | null;
    contentType?: string | null; generation?: string | number | null }): ObjectIdentity | null {
    const bytes = String(metadata.size ?? '');
    if (!/^(0|[1-9][0-9]*)$/.test(bytes) || !metadata.contentType) return null;
    return { bytes, contentType: metadata.contentType, sha256: null,
      logicalVersion: metadata.generation == null ? null : token(path, String(metadata.generation)), metadata: {} };
  }
  async function head(ref: LogicalObject): Promise<PortResult<ObjectIdentity>> {
    valid(ref);
    try {
      const file = await adapter.file(ref.logicalPath), [metadata] = await file.getMetadata();
      const value = identity(ref.logicalPath, metadata);
      return value ? { status: 'OK', value } : { status: 'INTEGRITY_FAILURE' };
    } catch { return { status: 'OUTCOME_UNKNOWN' }; }
  }
  return Object.freeze({
    capabilities, head,
    async get(ref: LogicalObject) {
      valid(ref);
      try {
        const file = await adapter.file(ref.logicalPath), [metadata] = await file.getMetadata();
        const value = identity(ref.logicalPath, metadata);
        if (!value) return { status: 'INTEGRITY_FAILURE' as const };
        // Replit file() returns a generation-pinned handle. An unversioned
        // backend requires metadata verification on the actual GET too.
        if (!metadata.generation && !file.createVerifiedReadStream) return unsupported('verifiedGet');
        const size = Number(value.bytes);
        if (!Number.isSafeInteger(size)) return unsupported('streamLengthRepresentation');
        return { status: 'OK' as const, value: { identity: value,
          stream: file.createVerifiedReadStream
            ? file.createVerifiedReadStream({ contentType: value.contentType, size }) : file.createReadStream() } };
      } catch { return { status: 'OUTCOME_UNKNOWN' as const }; }
    },
    async put(ref: LogicalObject, bytes: Uint8Array, type: string, absent: boolean, signal: AbortSignal) {
      valid(ref);
      if (!absent || !adapter.writeScannerObject) return unsupported(absent ? 'conditionalCreate' : 'unconditionalPut');
      // Preserve the current supported scanner operation's actual MIME/size
      // contract instead of broadening its authority to arbitrary object types.
      if (!['image/jpeg', 'image/png', 'image/webp'].includes(type) ||
          bytes.byteLength < 1 || bytes.byteLength > 5 * 1024 * 1024) return unsupported('writeContentProfile');
      try {
        signal.throwIfAborted();
        const result = await adapter.writeScannerObject(ref.logicalPath, Buffer.from(bytes), type, signal);
        return { status: 'OK' as const, value: {
          logicalVersion: result.generation ? token(ref.logicalPath, result.generation) : null,
        } };
      } catch { return { status: 'OUTCOME_UNKNOWN' as const }; }
    },
    async list(_prefix: string, _cursor?: string) { return unsupported('list'); },
    async delete(ref: LogicalObject, expectedVersion: string) {
      valid(ref);
      if (!adapter.deleteVersioned) return unsupported('conditionalDelete');
      try {
        const file = await adapter.file(ref.logicalPath), [metadata] = await file.getMetadata();
        const generation = String(metadata.generation ?? '');
        if (!generation || token(ref.logicalPath, generation) !== expectedVersion)
          return { status: 'CONFLICT' as const };
        await adapter.deleteVersioned(ref.logicalPath, generation);
        return { status: 'OK' as const, value: null };
      } catch { return { status: 'OUTCOME_UNKNOWN' as const }; }
    },
    async copy(source: LogicalObject, destination: LogicalObject) {
      valid(source); valid(destination); return unsupported('copy');
    },
    async multipart(ref: LogicalObject) { valid(ref); return unsupported('multipart'); },
    async signedRead(ref: LogicalObject) { valid(ref); return unsupported('signedRead'); },
  });
}
