// Web and Node tests use the existing Blob PUT. Metro resolves the .native.ts
// counterpart for iOS/Android, where fetch(Blob) drops object Content-Type.
export const uploadPlatform: string = "web";

export async function prepareNativeUploadSource(_uri: string, _size?: number): Promise<{ uri: string; size: number; cleanup: () => Promise<void> }> {
  throw new Error("Native upload is unavailable on web");
}

export async function validateNativeUploadSource(_uri: string, _size: number): Promise<void> {
  throw new Error("Native upload is unavailable on web");
}

export async function nativeSignedPut(_url: string, _uri: string, _mimeType: string): Promise<{ status: number }> {
  throw new Error("Native upload is unavailable on web");
}