/** Narrow operation results: unsupported is not success, absence or emulation. */
export type Unsupported = Readonly<{
  status: 'UNSUPPORTED_CAPABILITY'; capability: string;
}>;
export type PortResult<T> = Readonly<{ status: 'OK'; value: T }> | Unsupported |
  Readonly<{ status: 'CONFLICT' | 'NOT_FOUND' | 'OUTCOME_UNKNOWN' | 'INTEGRITY_FAILURE' }>;
export function unsupported(capability: string): Unsupported {
  return Object.freeze({ status: 'UNSUPPORTED_CAPABILITY', capability });
}
export interface ObjectCapabilities {
  conditionalCreate: boolean;
  conditionalDelete: boolean;
  logicalVersionIdentity: boolean;
  immutableRetention: boolean;
  objectLock: boolean;
  metadataMutation: boolean;
  multipart: boolean;
  copy: boolean;
  checksums: readonly ('SHA256' | 'CRC32C' | 'MD5')[];
  encryption: 'PROVIDER_MANAGED' | 'CUSTOMER_MANAGED' | 'UNKNOWN';
  lifecyclePolicies: boolean;
  signedRead: boolean;
  signedWrite: boolean;
}
export const UNKNOWN_OBJECT_CAPABILITIES: Readonly<ObjectCapabilities> = Object.freeze({
  conditionalCreate: false, conditionalDelete: false, logicalVersionIdentity: false,
  immutableRetention: false, objectLock: false, metadataMutation: false,
  multipart: false, copy: false, checksums: Object.freeze([]),
  encryption: 'UNKNOWN', lifecyclePolicies: false, signedRead: false, signedWrite: false,
});
export function requireObjectCapability<T>(capabilities: Readonly<ObjectCapabilities>,
  key: keyof ObjectCapabilities, operation: () => Promise<PortResult<T>>): Promise<PortResult<T>> {
  return capabilities[key] === true ? operation() : Promise.resolve(unsupported(key));
}
