import type { GaragePhotoFile } from "./garagePhoto";

/** The browser picker has no image editor. Keep changes local until confirmation. */
export async function transformWebGaragePhoto(
  file: GaragePhotoFile,
  action: "rotate" | "crop",
): Promise<GaragePhotoFile> {
  if (typeof document === "undefined") throw new Error("Image editing is unavailable on this device");
  const image = new window.Image();
  image.src = file.uri;
  await new Promise<void>((resolve, reject) => {
    image.onload = () => resolve();
    image.onerror = () => reject(new Error("Image preview could not be loaded"));
  });

  const srcWidth = image.naturalWidth;
  const srcHeight = image.naturalHeight;
  if (!srcWidth || !srcHeight) throw new Error("Image preview could not be loaded");

  let cropWidth = srcWidth;
  let cropHeight = srcHeight;
  if (action === "crop") {
    if (srcWidth / srcHeight > 4 / 3) cropWidth = Math.round(srcHeight * 4 / 3);
    else cropHeight = Math.round(srcWidth * 3 / 4);
  }
  const targetWidth = action === "rotate" ? cropHeight : cropWidth;
  const targetHeight = action === "rotate" ? cropWidth : cropHeight;
  const scale = Math.min(1, 1800 / Math.max(targetWidth, targetHeight));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(targetWidth * scale));
  canvas.height = Math.max(1, Math.round(targetHeight * scale));
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Image editing is unavailable in this browser");
  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  if (action === "rotate") {
    context.translate(canvas.width, 0);
    context.rotate(Math.PI / 2);
    context.drawImage(image, 0, 0, srcWidth, srcHeight, 0, 0, canvas.height, canvas.width);
  } else {
    context.drawImage(
      image, (srcWidth - cropWidth) / 2, (srcHeight - cropHeight) / 2,
      cropWidth, cropHeight, 0, 0, canvas.width, canvas.height,
    );
  }
  const blob = await new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((value) => value ? resolve(value) : reject(new Error("Image editing failed")), "image/jpeg", 0.85),
  );
  return { uri: URL.createObjectURL(blob), name: "motorcycle-photo.jpg", mimeType: "image/jpeg", size: blob.size };
}