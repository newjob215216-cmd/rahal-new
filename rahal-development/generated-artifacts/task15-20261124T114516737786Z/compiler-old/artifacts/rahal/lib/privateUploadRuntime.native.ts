import * as FileSystem from "expo-file-system/legacy";
import { Platform } from "react-native";

export const uploadPlatform = Platform.OS;

/**
 * Android document/photo pickers commonly return content:// URIs. Expo's
 * binary upload API requires a local file:// URI, so materialize the selected
 * provider-backed document in the app cache before validating/uploading it.
 */
export async function prepareNativeUploadSource(uri: string, size?: number): Promise<{ uri: string; size: number; cleanup: () => Promise<void> }> {
  if (uri.startsWith("file://")) {
    const info = await FileSystem.getInfoAsync(uri);
    if (!info.exists || info.isDirectory) {
      throw new Error("Motorcycle photo changed since it was selected");
    }
    if (size !== undefined && info.size !== size) throw new Error("Motorcycle photo changed since it was selected");
    return { uri, size: info.size, cleanup: async () => undefined };
  }
  const cacheDirectory = FileSystem.cacheDirectory;
  if (!cacheDirectory) throw new Error("Motorcycle photo cache is unavailable");
  const target = `${cacheDirectory}rahal-photo-${Date.now()}-${Math.random().toString(36).slice(2)}.upload`;
  await FileSystem.copyAsync({ from: uri, to: target });
  try {
    const info = await FileSystem.getInfoAsync(target);
    if (!info.exists || info.isDirectory) throw new Error("Motorcycle photo changed since it was selected");
    const actualSize = info.size;
    if (size !== undefined && actualSize !== size) throw new Error("Motorcycle photo changed since it was selected");
    await validateNativeUploadSource(target, actualSize);
    return {
      uri: target,
      size: actualSize,
      cleanup: async () => { await FileSystem.deleteAsync(target, { idempotent: true }); },
    };
  } catch (error) {
    await FileSystem.deleteAsync(target, { idempotent: true }).catch(() => undefined);
    throw error;
  }
}

export async function validateNativeUploadSource(uri: string, size: number): Promise<void> {
  if (!uri.startsWith("file://")) throw new Error("Local attachment must be a readable file URI");
  const info = await FileSystem.getInfoAsync(uri);
  if (!info.exists || info.isDirectory || info.size !== size) {
    throw new Error("Motorcycle photo changed since it was selected");
  }
}

export async function nativeSignedPut(url: string, uri: string, mimeType: string): Promise<{ status: number }> {
  return FileSystem.uploadAsync(url, uri, {
    httpMethod: "PUT",
    uploadType: FileSystem.FileSystemUploadType.BINARY_CONTENT,
    sessionType: FileSystem.FileSystemSessionType.FOREGROUND,
    headers: { "Content-Type": mimeType },
  });
}