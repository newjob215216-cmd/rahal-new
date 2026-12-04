import { customFetch } from "@workspace/api-client-react";
import { uploadPrivateMotorcycleFile } from "./privateUpload";
import { uploadPlatform, prepareNativeUploadSource } from "./privateUploadRuntime";
import { readGaragePhotoSource } from "./garagePhotoSource";

export type GaragePhotoFile = {
  uri: string;
  name: string;
  mimeType: "image/jpeg" | "image/png" | "image/webp";
  size?: number;
};

const newOperationId = () =>
  (globalThis as any).crypto?.randomUUID?.() ??
  `${Date.now()}-${Math.random().toString(36).slice(2)}`;

export async function claimGaragePhoto(motorcycleId: string, file: GaragePhotoFile) {
  const source = await readGaragePhotoSource(file, uploadPlatform, prepareNativeUploadSource, fetch);
  try {
    return await uploadPrivateMotorcycleFile({
      motorcycleId,
      name: file.name,
      mimeType: file.mimeType,
      bytes: source.bytes,
      size: source.size,
      nativeFileUri: source.nativeFileUri,
    });
  } finally {
    await source.cleanup();
  }
}

export async function attachGaragePhoto(
  motorcycleId: string,
  expectedRevision: number,
  operationId: string,
  claimId: string,
) {
  return customFetch<{ revision: number }>(
    `/api/motorcycles/${encodeURIComponent(motorcycleId)}/photo`,
    {
      method: "POST",
      responseType: "json",
      body: JSON.stringify({ claimId, expectedRevision, operationId }),
    },
  );
}

export async function removeGaragePhoto(
  motorcycleId: string,
  expectedRevision: number,
  operationId: string,
) {
  return customFetch<{ revision: number; imageUrl: string | null }>(
    `/api/motorcycles/${encodeURIComponent(motorcycleId)}/photo`,
    {
      method: "DELETE",
      responseType: "json",
      body: JSON.stringify({ expectedRevision, operationId }),
    },
  );
}

export function garagePhotoOperationId() {
  return newOperationId();
}

export function isExpiredUploadClaimError(error: any) {
  return error?.code === "UPLOAD_CLAIM_INVALID" ||
    error?.body?.code === "UPLOAD_CLAIM_INVALID" ||
    error?.data?.code === "UPLOAD_CLAIM_INVALID";
}