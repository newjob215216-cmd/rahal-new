import { customFetch } from "@workspace/api-client-react";
import { putPrivateUpload } from "./privateUploadTransport";
import { uploadPlatform, prepareNativeUploadSource, nativeSignedPut } from "./privateUploadRuntime";
import { uploadScannerMedia } from "./scannerUploadTransport";

/** Expo-safe direct PUT; file bytes never transit the application server. */
export async function uploadPrivateMotorcycleFile(input: {
  motorcycleId: string;
  name: string;
  mimeType:
    | "image/jpeg" | "image/png" | "image/webp" | "application/pdf"
    | "audio/m4a" | "audio/x-m4a" | "audio/mp4"
    | "audio/webm" | "audio/wav" | "audio/x-wav";
  bytes?: Blob;
  /** Verified native file length when the file is uploaded without a JS Blob. */
  size?: number;
  /** Local Expo picker file; use native binary PUT so the provider keeps Content-Type. */
  nativeFileUri?: string;
  /** Receipt scanner uploads use a dedicated server-issued ticket. */
  endpoint?: "smart-scanner";
}): Promise<{ claimId: string; objectPath: string; expiresAt: string }> {
  const declaredSize = input.bytes?.size ?? input.size;
  if (!Number.isSafeInteger(declaredSize) || !declaredSize || declaredSize < 1 || declaredSize > 10 * 1024 * 1024) throw new Error("Files must be between 1 byte and 10 MB");
  if (input.size !== undefined && input.bytes && input.size !== input.bytes.size) throw new Error("Motorcycle photo changed since it was selected");
  if (!input.bytes && (uploadPlatform === "web" || !input.nativeFileUri)) throw new Error("Private file upload has no binary source");
  if (input.endpoint === "smart-scanner") {
    if (!input.bytes) throw new Error("Scanner upload requires the selected image bytes");
    return uploadScannerMedia({ ...input, bytes: input.bytes }, {
      ticket: (body, signal) => customFetch("/api/storage/uploads/smart-scanner/request-url", {
        method: "POST", responseType: "json", body: JSON.stringify(body), signal,
      }),
      put: (path, bytes, mime, signal) => customFetch(path, {
        method: "PUT", responseType: "json", headers: { "Content-Type": mime }, body: bytes, signal,
      }),
    });
  }
  let nativeSource: { uri: string; cleanup: () => Promise<void> } | null = null;
  if (uploadPlatform !== "web" && input.nativeFileUri) {
    nativeSource = await prepareNativeUploadSource(input.nativeFileUri, declaredSize);
  }
  try {
    const ticket = await customFetch<{ uploadURL: string; objectPath: string; expiresAt: string }>(
      "/api/storage/uploads/request-url", {
      method: "POST", responseType: "json",
      body: JSON.stringify({ motorcycleId: input.motorcycleId, name: input.name, size: declaredSize, contentType: input.mimeType }),
    });
    await putPrivateUpload({ uploadURL: ticket.uploadURL, mimeType: input.mimeType, bytes: input.bytes, nativeFileUri: nativeSource?.uri ?? input.nativeFileUri }, {
      platform: uploadPlatform,
      putBlob: (url, mimeType, bytes) => fetch(url, { method: "PUT", headers: { "Content-Type": mimeType }, body: bytes }),
      putNative: nativeSignedPut,
    });
    // A successful PUT only writes the object. Complete the owner-scoped
    // claim before handing it to a caller so it is safe to attach later.
    const completed = await customFetch<{ claimId: string; objectPath: string }>("/api/storage/uploads/complete", {
      method: "POST", responseType: "json",
      body: JSON.stringify({ objectPath: ticket.objectPath }),
    });
    if (!completed?.claimId || !completed.objectPath) throw new Error("Private file upload completion returned an invalid claim");
    return { claimId: completed.claimId, objectPath: completed.objectPath, expiresAt: ticket.expiresAt };
  } finally {
    await nativeSource?.cleanup();
  }
}

export async function loadPrivateImageUri(objectPath: string) {
  if (!objectPath.startsWith("/objects/")) return objectPath;
  const encoded = objectPath.slice("/objects/".length).split("/").map(encodeURIComponent).join("/");
  const blob = await customFetch<Blob>(`/api/storage/objects/${encoded}`, { responseType: "blob" });
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(reader.error);
    reader.onload = () => resolve(String(reader.result));
    reader.readAsDataURL(blob);
  });
}