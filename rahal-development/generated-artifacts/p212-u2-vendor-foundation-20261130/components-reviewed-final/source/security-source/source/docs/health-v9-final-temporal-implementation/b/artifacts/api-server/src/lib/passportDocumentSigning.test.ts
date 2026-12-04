import { describe, expect, it, vi } from "vitest";
import {
  PassportDocumentSigningError,
  createPassportSnapshotManifest,
  renderAndSignPassportPdf,
  type PassportSnapshot,
} from "./passportDocumentSigning";

const snapshot: PassportSnapshot = {
  motorcyclePublicId: "RAHAL-MC-0123456789ABCDEF0123456789ABCDEF",
  version: 3,
  identity: { manufacturer: "RAHAL", model: "Example" },
  sections: { maintenance: [] },
  evidenceStatus: "INSUFFICIENT_EVIDENCE",
  verificationStatus: "UNVERIFIED",
};

const renderer = {
  render: vi.fn(async ({ manifest }: { manifest: { snapshotHash: string } }) => ({
    pdf: new Uint8Array([37, 80, 68, 70, 45, 49]),
    contentType: "application/pdf" as const,
    rendererVersion: "test-renderer-1",
    manifest,
  })),
};

function signer() {
  return {
    sign: vi.fn(async ({ pdf }: { pdf: Uint8Array }) => ({
      pdf: new Uint8Array([...pdf, 1]),
      signatureFormat: "PAdES" as const,
      embeddedPdfSignature: true as const,
      keyId: "test-key-1",
      certificateFingerprint: "sha256:test-cert",
      signedAt: "2026-01-01T00:00:00.000Z",
    })),
  };
}

describe("Passport PDF signing foundation", () => {
  const audit = { record: vi.fn(async () => undefined) };
  const repository = { append: vi.fn(async () => undefined) };
  it("hashes a canonical immutable snapshot tied to permanent identity and version", () => {
    const first = createPassportSnapshotManifest(snapshot);
    const reordered = createPassportSnapshotManifest({
      ...snapshot,
      sections: { maintenance: [], },
      identity: { model: "Example", manufacturer: "RAHAL" },
    });
    expect(first.snapshotHash).toHaveLength(64);
    expect(first.snapshotHash).toBe(reordered.snapshotHash);
    expect(first.version).toBe(3);
  });

  it("fails closed when no real embedded-PDF signer is configured", async () => {
    await expect(renderAndSignPassportPdf({
      snapshot, verificationUrl: "https://rahal.example/passport/RPD-test",
      renderer, signer: undefined,
      verifier: { verify: vi.fn() },
       audit, repository,
    })).rejects.toMatchObject({ code: "SIGNING_UNAVAILABLE" });
    expect(renderer.render).not.toHaveBeenCalled();
  });

  it("verifies signed bytes before returning an issuance contract", async () => {
    const signing = signer();
    const verify = vi.fn(async (): Promise<any> => ({
      valid: true as const, embeddedPdfSignature: true as const, signatureFormat: "PAdES" as const,
      keyId: "test-key-1", certificateFingerprint: "sha256:test-cert", signedAt: "2026-01-01T00:00:00.000Z",
    }));
    const append = vi.fn(async () => undefined);
    const result = await renderAndSignPassportPdf({
      snapshot, verificationUrl: "https://rahal.example/passport/RPD-test",
       renderer, signer: signing, verifier: { verify }, audit, repository: { append },
    });
    expect(verify).toHaveBeenCalledOnce();
    expect(append).toHaveBeenCalledWith(expect.objectContaining({
      motorcyclePublicId: snapshot.motorcyclePublicId, snapshotHash: result.manifest.snapshotHash,
      status: "ACTIVE", keyId: "test-key-1",
    }));
  });

  it("rejects detached or tampered output and never returns an issuance", async () => {
    const verify = vi.fn(async (): Promise<any> => ({
      valid: false as const, embeddedPdfSignature: true as const, signatureFormat: "CMS" as const,
      keyId: "test-key-1", certificateFingerprint: "sha256:test-cert", signedAt: "2026-01-01T00:00:00.000Z",
    }));
    const append = vi.fn(async () => undefined);
    await expect(renderAndSignPassportPdf({
      snapshot, verificationUrl: "https://rahal.example/passport/RPD-test",
       renderer, signer: signer(), verifier: { verify }, audit, repository: { append },
    })).rejects.toMatchObject({ code: "SIGNATURE_INVALID" });
    expect(append).not.toHaveBeenCalled();
  });

  it("does not mistake a detached CMS result for an embedded PDF signature", async () => {
    const detachedSigner = {
      sign: vi.fn(async (): Promise<any> => ({
        pdf: new Uint8Array([1]), signatureFormat: "CMS" as const,
        embeddedPdfSignature: false as const, keyId: "test-key-1",
        certificateFingerprint: "sha256:test-cert", signedAt: "2026-01-01T00:00:00.000Z",
      })),
    };
    await expect(renderAndSignPassportPdf({
      snapshot, verificationUrl: "https://rahal.example/passport/RPD-test",
       renderer, signer: detachedSigner, verifier: { verify: vi.fn() }, audit, repository,
    })).rejects.toMatchObject({ code: "SIGNATURE_NOT_EMBEDDED" });
  });

  it("requires both append-only audit and durable issuance before signing", async () => {
    await expect(renderAndSignPassportPdf({
      snapshot, verificationUrl: "https://rahal.example/passport/RPD-test",
      renderer, signer: signer(), verifier: { verify: vi.fn() }, audit: undefined, repository,
    })).rejects.toMatchObject({ code: "AUDIT_UNAVAILABLE" });
    await expect(renderAndSignPassportPdf({
      snapshot, verificationUrl: "https://rahal.example/passport/RPD-test",
      renderer, signer: signer(), verifier: { verify: vi.fn() }, audit, repository: undefined,
    })).rejects.toMatchObject({ code: "ISSUANCE_UNAVAILABLE" });
  });

  it("rejects malformed renderer output before invoking the signer", async () => {
    const badRenderer = { render: vi.fn(async () => ({
      pdf: new Uint8Array([1, 2, 3]), contentType: "application/pdf" as const, rendererVersion: "bad",
    })) };
    const signing = signer();
    await expect(renderAndSignPassportPdf({
      snapshot, verificationUrl: "https://rahal.example/passport/RPD-test",
      renderer: badRenderer, signer: signing, verifier: { verify: vi.fn() }, audit, repository,
    })).rejects.toMatchObject({ code: "RENDER_FAILED" });
    expect(signing.sign).not.toHaveBeenCalled();
  });

  it("does not return when append-only audit or issuance persistence fails", async () => {
    const failingAudit = { record: vi.fn(async () => { throw new Error("audit unavailable"); }) };
    await expect(renderAndSignPassportPdf({
      snapshot, verificationUrl: "https://rahal.example/passport/RPD-test",
      renderer, signer: signer(), verifier: { verify: vi.fn() }, audit: failingAudit, repository,
    })).rejects.toThrow("audit unavailable");
    const failingRepository = { append: vi.fn(async () => { throw new Error("repository unavailable"); }) };
    const verify = vi.fn(async (): Promise<any> => ({
      valid: true, embeddedPdfSignature: true, signatureFormat: "PAdES",
      keyId: "test-key-1", certificateFingerprint: "sha256:test-cert", signedAt: "2026-01-01T00:00:00.000Z",
    }));
    await expect(renderAndSignPassportPdf({
      snapshot, verificationUrl: "https://rahal.example/passport/RPD-test",
      renderer, signer: signer(), verifier: { verify }, audit, repository: failingRepository,
    })).rejects.toThrow("repository unavailable");
  });
});