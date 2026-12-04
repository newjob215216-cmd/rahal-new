import { createHash, randomUUID } from "node:crypto";
import { canonicalJson } from "./syncPrimitives";

/**
 * Contract-only boundary for signed Passport documents.
 *
 * This module intentionally has no PDF library, key material, database writes,
 * or object-storage calls. A future implementation must provide an embedded
 * PAdES/CMS PDF signature; a detached digest/signature is not a PDF signature.
 */
export type PassportPdfSignatureFormat = "PAdES" | "CMS";
export type PassportDocumentStatus = "ACTIVE" | "REVOKED";
export const MAX_RENDERED_PDF_BYTES = 10 * 1024 * 1024;

export type PassportSnapshot = {
  motorcyclePublicId: string;
  version: number;
  identity: Record<string, unknown>;
  sections: Record<string, unknown>;
  evidenceStatus?: string;
  verificationStatus?: string;
};

export type PassportSnapshotManifest = {
  snapshotHash: string;
  algorithm: "SHA-256";
  motorcyclePublicId: string;
  version: number;
  canonicalSnapshot: string;
};

export type RenderedPassportPdf = {
  pdf: Uint8Array;
  contentType: "application/pdf";
  rendererVersion: string;
};

export type SignedPassportPdf = {
  pdf: Uint8Array;
  signatureFormat: PassportPdfSignatureFormat;
  /** A signature embedded in the PDF byte structure, not detached metadata. */
  embeddedPdfSignature: true;
  keyId: string;
  certificateFingerprint: string;
  signedAt: string;
};

export type VerifiedPassportPdf = {
  valid: true;
  embeddedPdfSignature: true;
  signatureFormat: PassportPdfSignatureFormat;
  keyId: string;
  certificateFingerprint: string;
  signedAt: string;
};

export type PassportPdfRenderer = {
  render(input: {
    snapshot: PassportSnapshot;
    manifest: PassportSnapshotManifest;
    documentId: string;
    verificationUrl: string;
  }): Promise<RenderedPassportPdf>;
};

export type PassportPdfSigner = {
  sign(input: {
    pdf: Uint8Array;
    snapshotHash: string;
    documentId: string;
    verificationUrl: string;
  }): Promise<SignedPassportPdf>;
};

export type PassportPdfVerifier = {
  verify(input: {
    pdf: Uint8Array;
    expectedSnapshotHash: string;
    documentId: string;
  }): Promise<VerifiedPassportPdf>;
};

export type PassportDocumentIssuance = {
  documentId: string;
  motorcyclePublicId: string;
  version: number;
  snapshotHash: string;
  verificationUrl: string;
  signatureFormat: PassportPdfSignatureFormat;
  keyId: string;
  certificateFingerprint: string;
  signedAt: string;
  status: PassportDocumentStatus;
};

/**
 * The repository is deliberately append-only at this boundary. Persistence,
 * object paths, ownership epoch checks, and revocation belong to a later
 * server-authoritative implementation.
 */
export type PassportDocumentIssuanceRepository = {
  append(issuance: PassportDocumentIssuance): Promise<void>;
};

export type PassportDocumentAudit = {
  record(input: {
    action: "PASSPORT_PDF_RENDERED" | "PASSPORT_PDF_SIGNED" | "PASSPORT_PDF_VERIFICATION";
    documentId: string;
    motorcyclePublicId: string;
    snapshotHash: string;
    version: number;
    keyId?: string;
    result: "SUCCESS" | "FAILURE";
  }): Promise<void>;
};

export class PassportDocumentSigningError extends Error {
  constructor(
    public readonly code:
      | "SIGNING_UNAVAILABLE"
      | "SIGNATURE_NOT_EMBEDDED"
      | "SIGNATURE_INVALID"
      | "RENDER_FAILED"
      | "AUDIT_UNAVAILABLE"
      | "ISSUANCE_UNAVAILABLE",
    message: string,
  ) {
    super(message);
    this.name = "PassportDocumentSigningError";
  }
}

export function createPassportSnapshotManifest(snapshot: PassportSnapshot): PassportSnapshotManifest {
  if (!/^RAHAL-MC-[A-F0-9]{32}$/.test(snapshot.motorcyclePublicId)) {
    throw new TypeError("A permanent public Motorcycle Identity is required");
  }
  if (!Number.isSafeInteger(snapshot.version) || snapshot.version < 1) {
    throw new TypeError("Passport snapshot version must be a positive integer");
  }
  const canonicalSnapshot = canonicalJson(snapshot);
  return {
    snapshotHash: createHash("sha256").update(canonicalSnapshot).digest("hex"),
    algorithm: "SHA-256",
    motorcyclePublicId: snapshot.motorcyclePublicId,
    version: snapshot.version,
    canonicalSnapshot,
  };
}

export async function renderAndSignPassportPdf(input: {
  snapshot: PassportSnapshot;
  verificationUrl: string;
  renderer: PassportPdfRenderer;
  signer: PassportPdfSigner | null | undefined;
  verifier: PassportPdfVerifier;
  /** Required: returning without an append-only audit is never acceptable. */
  audit: PassportDocumentAudit | null | undefined;
  /** Required: returning without a durable issuance is never acceptable. */
  repository: PassportDocumentIssuanceRepository | null | undefined;
  documentId?: string;
}): Promise<{ issuance: PassportDocumentIssuance; pdf: Uint8Array; manifest: PassportSnapshotManifest }> {
  if (!input.signer) {
    throw new PassportDocumentSigningError("SIGNING_UNAVAILABLE", "No embedded PDF signer is configured");
  }
  if (!input.audit) {
    throw new PassportDocumentSigningError("AUDIT_UNAVAILABLE", "No append-only Passport document audit is configured");
  }
  if (!input.repository) {
    throw new PassportDocumentSigningError("ISSUANCE_UNAVAILABLE", "No append-only Passport document repository is configured");
  }
  const manifest = createPassportSnapshotManifest(input.snapshot);
  const documentId = input.documentId ?? `RPD-${randomUUID()}`;
  let rendered: RenderedPassportPdf;
  try {
    rendered = await input.renderer.render({
      snapshot: input.snapshot, manifest, documentId, verificationUrl: input.verificationUrl,
    });
  } catch (error) {
    await input.audit.record({
      action: "PASSPORT_PDF_RENDERED", documentId, motorcyclePublicId: input.snapshot.motorcyclePublicId,
      snapshotHash: manifest.snapshotHash, version: input.snapshot.version, result: "FAILURE",
    });
    throw new PassportDocumentSigningError("RENDER_FAILED", "Passport PDF rendering failed");
  }
  if (!(rendered.pdf instanceof Uint8Array) || rendered.contentType !== "application/pdf" ||
      rendered.pdf.byteLength < 5 || rendered.pdf.byteLength > MAX_RENDERED_PDF_BYTES ||
      new TextDecoder().decode(rendered.pdf.slice(0, 5)) !== "%PDF-") {
    await input.audit.record({
      action: "PASSPORT_PDF_RENDERED", documentId, motorcyclePublicId: input.snapshot.motorcyclePublicId,
      snapshotHash: manifest.snapshotHash, version: input.snapshot.version, result: "FAILURE",
    });
    throw new PassportDocumentSigningError("RENDER_FAILED", "Renderer did not return a bounded PDF byte stream");
  }
  await input.audit.record({
    action: "PASSPORT_PDF_RENDERED", documentId, motorcyclePublicId: input.snapshot.motorcyclePublicId,
    snapshotHash: manifest.snapshotHash, version: input.snapshot.version, result: "SUCCESS",
  });
  const signed = await input.signer.sign({
    pdf: rendered.pdf, snapshotHash: manifest.snapshotHash, documentId, verificationUrl: input.verificationUrl,
  });
  if (!signed.embeddedPdfSignature || !signed.pdf.length || !signed.keyId || !signed.certificateFingerprint) {
    throw new PassportDocumentSigningError("SIGNATURE_NOT_EMBEDDED", "Signer did not return a verifiable embedded PDF signature");
  }
  const verified = await input.verifier.verify({
    pdf: signed.pdf, expectedSnapshotHash: manifest.snapshotHash, documentId,
  });
  if (!verified.valid || !verified.embeddedPdfSignature || verified.keyId !== signed.keyId ||
      verified.certificateFingerprint !== signed.certificateFingerprint) {
    throw new PassportDocumentSigningError("SIGNATURE_INVALID", "Signed Passport PDF failed cryptographic verification");
  }
  await input.audit.record({
    action: "PASSPORT_PDF_SIGNED", documentId, motorcyclePublicId: input.snapshot.motorcyclePublicId,
    snapshotHash: manifest.snapshotHash, version: input.snapshot.version, keyId: signed.keyId, result: "SUCCESS",
  });
  const issuance: PassportDocumentIssuance = {
    documentId, motorcyclePublicId: input.snapshot.motorcyclePublicId, version: input.snapshot.version,
    snapshotHash: manifest.snapshotHash, verificationUrl: input.verificationUrl,
    signatureFormat: verified.signatureFormat, keyId: verified.keyId,
    certificateFingerprint: verified.certificateFingerprint, signedAt: verified.signedAt, status: "ACTIVE",
  };
  await input.repository.append(issuance);
  return { issuance, pdf: signed.pdf, manifest };
}