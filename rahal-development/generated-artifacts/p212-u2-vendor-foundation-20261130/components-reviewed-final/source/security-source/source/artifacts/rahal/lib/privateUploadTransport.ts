type UploadSource = {
  uploadURL: string;
  mimeType: string;
  bytes?: Blob;
  nativeFileUri?: string;
};

type UploadTransport = {
  platform: string;
  putBlob: (url: string, mimeType: string, bytes: Blob) => Promise<{ status: number }>;
  putNative: (url: string, uri: string, mimeType: string) => Promise<{ status: number }>;
};

/** Keep the signed PUT binary, including its content type, on both platforms. */
export async function putPrivateUpload(source: UploadSource, transport: UploadTransport): Promise<void> {
  let response: { status: number };
  if (transport.platform !== "web" && source.nativeFileUri) {
    if (!source.nativeFileUri.startsWith("file://")) throw new Error("Local attachment must be a file URI");
    response = await transport.putNative(source.uploadURL, source.nativeFileUri, source.mimeType);
  } else {
    if (!source.bytes) throw new Error("Private file upload has no binary source");
    response = await transport.putBlob(source.uploadURL, source.mimeType, source.bytes);
  }
  if (response.status < 200 || response.status >= 300) throw new Error("Private file upload failed");
}