import {
  canonicalHealthIdentity,
  type AdmittedHealthIdentity,
  type IdentityCaptureProof,
} from "./canonicalHealthIdentity";

type CaptureScope = Readonly<{ ownerId: string; asOf: Date }>;

export class HealthFreshnessChangedError extends Error {
  readonly code = "HEALTH_INPUT_CHANGED";
  constructor() {
    super("Health admission changed before persistence");
    this.name = "HealthFreshnessChangedError";
  }
}

function instant(value: Date): number {
  const milliseconds = Date.prototype.getTime.call(value);
  if (!Number.isFinite(milliseconds)) throw new Error("Invalid Health calculation instant");
  return milliseconds;
}

function principal(value: string): string {
  if (typeof value !== "string" || value.length === 0) throw new Error("Missing trusted Health principal");
  return value;
}

/**
 * Comparison only: does not establish source admission, access or DB protection.
 * The caller must prove those independently and hold final protection through
 * commit. No API/raw-metadata entry point and no legacy-fingerprint bridge.
 */
export function captureHealthFreshness(
  material: AdmittedHealthIdentity,
  proof: IdentityCaptureProof,
  scope: CaptureScope,
) {
  const ownerId = principal(scope.ownerId);
  const asOfMilliseconds = instant(scope.asOf);
  const utcTimeBucket = new Date(Math.floor(asOfMilliseconds / 900_000) * 900_000).toISOString();
  const captured = canonicalHealthIdentity(material, proof);
  if (captured.wire.utcTimeBucket !== utcTimeBucket) throw new Error("Health capture bucket mismatch");
  // Object.freeze(Date) does not freeze its internal time, and a returned Buffer
  // can be changed. Retain only private copied bytes and primitive scope values.
  const c0Bytes = Buffer.from(captured.bytes);
  const c0Digest = captured.digest;
  const motorcycleId = captured.wire.motorcycleId;
  const ownershipEpoch = captured.wire.ownership.epoch;

  return Object.freeze({
    digest: c0Digest,
    motorcycleId,
    ownershipEpoch,
    calculationAsOf: new Date(asOfMilliseconds).toISOString(),
    assertCurrent(
      current: AdmittedHealthIdentity,
      currentProof: IdentityCaptureProof,
      currentScope: CaptureScope,
    ): void {
      if (principal(currentScope.ownerId) !== ownerId ||
          instant(currentScope.asOf) !== asOfMilliseconds) {
        throw new HealthFreshnessChangedError();
      }
      const reconstructed = canonicalHealthIdentity(current, currentProof);
      if (!c0Bytes.equals(reconstructed.bytes)) throw new HealthFreshnessChangedError();
    },
  });
}
