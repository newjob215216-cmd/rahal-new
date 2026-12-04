import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { readGaragePhotoSource } from "./garagePhotoSource.ts";

test("Android content URI is materialized and uses its verified size without a JS fetch", async () => {
  let cleaned = false;
  const source = await readGaragePhotoSource(
    { uri: "content://photos/image/1", size: 3 },
    "android",
    async (uri, size) => {
      assert.equal(uri, "content://photos/image/1");
      assert.equal(size, 3);
      return { uri: "file:///cache/photo.upload", size: 3, cleanup: async () => { cleaned = true; } };
    },
    async () => { throw new Error("Native file URI cannot be fetched as a Blob"); },
  );
  assert.equal(source.nativeFileUri, "file:///cache/photo.upload");
  assert.equal(source.size, 3);
  assert.equal(source.bytes, undefined);
  await source.cleanup();
  assert.equal(cleaned, true);
});

test("web photo preserves binary Blob and rejects an unreadable or changed selection", async () => {
  const bytes = new Blob(["abc"], { type: "image/png" });
  const prepare = async () => { throw new Error("Native preparation must not run on web"); };
  const read = async () => new Response(bytes);
  const source = await readGaragePhotoSource({ uri: "blob:photo", size: 3 }, "web", prepare, read);
  assert.equal(source.bytes?.size, 3);
  assert.equal(source.bytes?.type, "image/png");
  assert.equal(source.nativeFileUri, undefined);
  await assert.rejects(
    () => readGaragePhotoSource({ uri: "blob:photo", size: 2 }, "web", prepare, read),
    /changed since it was selected/,
  );
  await assert.rejects(
    () => readGaragePhotoSource({ uri: "blob:missing" }, "web", prepare, async () => { throw new Error("missing"); }),
    /inaccessible/,
  );
});

test("Garage native and deferred uploads pass file metadata without a Blob fetch; finalize precedes attach", () => {
  const garage = readFileSync("lib/garagePhoto.ts", "utf8");
  const history = readFileSync("lib/historySync.ts", "utf8");
  const upload = readFileSync("lib/privateUpload.ts", "utf8");
  const context = readFileSync("context/GarageContext.tsx", "utf8");
  assert.match(garage, /readGaragePhotoSource\(file, uploadPlatform, prepareNativeUploadSource, fetch\)/);
  assert.match(garage, /size: source\.size,[\s\S]*nativeFileUri: source\.nativeFileUri/);
  assert.match(history, /if \(prepared\) \{[\s\S]*?size: prepared\.size, nativeFileUri: sourceUri,[\s\S]*?\}\s*let response: Response/);
  assert.match(upload, /await putPrivateUpload[\s\S]*?await customFetch<\{ claimId:/);
  assert.match(context, /if \(!claim\) claim = await claimGaragePhoto\(id, file\)/);
  assert.match(context, /await attachGaragePhoto\(id, expectedRevision, attachOperationId, activeClaim\.claimId\)/);
  assert.match(context, /await readAuthoritativeMotorcycle\(id\)/);
});