export type GaragePhotoSourceFile = {
  uri: string;
  size?: number;
};

export async function readGaragePhotoSource(
  file: GaragePhotoSourceFile,
  platform: string,
  prepare: (uri: string, size?: number) => Promise<{ uri: string; size: number; cleanup: () => Promise<void> }>,
  read: (uri: string) => Promise<Response>,
): Promise<{ bytes?: Blob; size?: number; nativeFileUri?: string; cleanup: () => Promise<void> }> {
  if (platform !== "web") {
    const prepared = await prepare(file.uri, file.size);
    return { nativeFileUri: prepared.uri, size: prepared.size, cleanup: prepared.cleanup };
  }
  let response: Response;
  try {
    response = await read(file.uri);
  } catch {
    throw new Error("Motorcycle photo is blocked: local image is inaccessible");
  }
  if (!response.ok) throw new Error("Motorcycle photo is blocked: local image is inaccessible");
  const bytes = await response.blob().catch(() => {
    throw new Error("Motorcycle photo is blocked: local image is inaccessible");
  });
  if (file.size !== undefined && file.size !== bytes.size) throw new Error("Motorcycle photo changed since it was selected");
  return { bytes, cleanup: async () => undefined };
}