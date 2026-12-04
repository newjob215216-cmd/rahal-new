/** Required U3 native-owner ABI. No issuer, SQLite connection, statement, SQL
 * registration or implementation is exported. This file cannot grant access. */
import type { Access, Writer, InvocationEvent, InvocationProjection, ReductionFacts } from './model.ts';
import { freezeData } from '../serialization.ts';

declare const nativeOperationProof: unique symbol;
export type NativeOperationProof = Readonly<{ [nativeOperationProof]: true }>;
export type ExactRowTransition = Readonly<{
  guard: string; table: string; event: 'INSERT' | 'UPDATE' | 'DELETE';
  identity: string; before: string | null; after: string | null;
}>;
export interface NativeOperationRequest {
  readonly access: Access;
  readonly writer: Writer | null;
  readonly recoveryCapability: object | null;
  readonly operationId: string;
  readonly eventId: string;
  readonly transitions: readonly ExactRowTransition[];
}
/** Trusted embedding implements this against actual retained authority/loaders.
 * Any implementation supplied by an untrusted caller is NOT an authority. */
export interface RequiredNativeOwnerABI {
  readonly abi: 'RAHAL_V2_PRIVATE_OPERATION_V1';
  validateActualCapabilities(request: NativeOperationRequest): NativeOperationProof;
  loadActualState(proof: NativeOperationProof): Readonly<{
    prior: InvocationProjection; event: InvocationEvent; facts: ReductionFacts;
  }>;
  executePrevalidatedSchedule(proof: NativeOperationProof): 'COMMITTED' | 'ROLLED_BACK' | 'COMMIT_UNKNOWN';
  expireAndQuarantine(proof: NativeOperationProof): void;
}
export const CORE_SQL_AUTHORITY_ABI = freezeData({
  id: 'RAHAL_V2_PRIVATE_OPERATION_V1', implementation: 'NOT_IMPLEMENTED',
  sourceInspection: {
    url: 'https://raw.githubusercontent.com/nodejs/node/v26.13.0/src/node_sqlite.cc',
    sha256: '04842a02b6a6d10d14d56549e992a6f8bf9658fc5be66345b2ee0dd9fe4df327',
    provenance: 'Version-tagged binding source inspected; not a native binary qualification or source-archive equivalence proof',
    findings: ['setAuthorizer is connection-specific', 'function registration supports SQLITE_DIRECTONLY',
      'No SQLITE_INNOCUOUS registration flag exposed by the inspected binding'],
  },
  requiredNativeFunction: {
    name: 'rahal_v2_authorize_row',
    signature: '(guard_name TEXT, old_image TEXT_OR_NULL, new_image TEXT_OR_NULL) -> INTEGER 0_OR_1',
    flags: ['SQLITE_UTF8', 'SQLITE_INNOCUOUS'],
    forbiddenFlags: ['SQLITE_DETERMINISTIC', 'SQLITE_DIRECTONLY'],
    reason: 'Trigger-callable non-deterministic read of private native context; DIRECTONLY forbids schema-trigger calls',
    implementation: 'REQUIRED_NATIVE_HELPER_NOT_IMPLEMENTED_OR_QUALIFIED',
  },
  trustBoundary: [
    'Native owner installs context only after actual Access/Writer/Recovery verification and actual transactional loads',
    'Context belongs to exact connection, synchronous transaction, event, statement ordinal and expected row transition',
    'Consume each planned row effect once; compare complete OLD/NEW canonical images and expected identities',
    'SQL guards independently validate reduction and relational postconditions; context cannot substitute for SQL correctness',
    'No raw SQLite/statement escape, callback reentry, JS callback credential, use-after-completion or user-settable SQL token',
    'Missing context, exceptions, mismatch, second connection, COMMIT ambiguity and operation completion expire/refuse authority',
    'Authorizer rejects unplanned SQL, DDL, unsafe PRAGMAs, ATTACH, writable_schema and guard removal on each owned connection',
    'All application connections must come from trusted owner/factory; setAuthorizer is NOT database-wide',
    'Unowned writable handles or external file writers remain outside the claimed boundary and block activation',
  ],
  trustedSchema: 'OFF',
  registrationViaNodeFunction: 'REFUSED_MISSING_INNOCUOUS_FLAG',
  usableForApplicationWrites: false,
});
