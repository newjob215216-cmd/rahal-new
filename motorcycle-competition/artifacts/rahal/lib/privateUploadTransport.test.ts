import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { putPrivateUpload } from "./privateUploadTransport.ts";

const bytes = new Blob(["motorcycle photo"], { type: "image/jpeg" });
const source = { uploadURL: "https://uploads.example/signed", mimeType: "image/jpeg", bytes };

for (const platform of ["ios", "android"]) {
  test(`${platform} motorcycle photo uses a native binary PUT with the exact MIME type`, async () => {
    const calls: unknown[][] = [];
    await putPrivateUpload({ ...source, nativeFileUri: "file:///cache/motorcycle.jpg" }, {
      platform,
      putBlob: async () => { throw new Error("Blob PUT must not run on native"); },
      putNative: async (...args) => { calls.push(args); return { status: 200 }; },
    });
    assert.deepEqual(calls, [[source.uploadURL, "file:///cache/motorcycle.jpg", "image/jpeg"]]);
  });
}

test("web upload keeps the original signed binary Blob PUT", async () => {
  const calls: unknown[][] = [];
  await putPrivateUpload({ ...source, nativeFileUri: "file:///cache/motorcycle.jpg" }, {
    platform: "web",
    putBlob: async (...args) => { calls.push(args); return { status: 201 }; },
    putNative: async () => { throw new Error("Native upload must not run on web"); },
  });
  assert.deepEqual(calls, [[source.uploadURL, "image/jpeg", bytes]]);
});

test("a failed PUT cannot proceed to claim completion; unsupported native URI fails explicitly", async () => {
  await assert.rejects(() => putPrivateUpload({ ...source, nativeFileUri: "file:///cache/motorcycle.jpg" }, {
    platform: "ios",
    putBlob: async () => { throw new Error("unexpected Blob PUT"); },
    putNative: async () => ({ status: 403 }),
  }), /Private file upload failed/);
  await assert.rejects(() => putPrivateUpload({ ...source, nativeFileUri: "content://provider/photo" }, {
    platform: "android",
    putBlob: async () => { throw new Error("unexpected Blob PUT"); },
    putNative: async () => { throw new Error("unexpected native PUT"); },
  }), /file URI/);
});

test("Android native-only source sends the selected file and MIME without synthesizing a Blob", async () => {
  const calls: unknown[][] = [];
  await putPrivateUpload({ uploadURL: source.uploadURL, mimeType: "image/png", nativeFileUri: "file:///cache/picked.upload" }, {
    platform: "android",
    putBlob: async () => { throw new Error("Blob PUT must not run"); },
    putNative: async (...args) => { calls.push(args); return { status: 200 }; },
  });
  assert.deepEqual(calls, [[source.uploadURL, "file:///cache/picked.upload", "image/png"]]);
  await assert.rejects(() => putPrivateUpload({ uploadURL: source.uploadURL, mimeType: "image/png" }, {
    platform: "web",
    putBlob: async () => { throw new Error("Missing Blob must not upload"); },
    putNative: async () => { throw new Error("Native PUT must not run"); },
  }), /no binary source/);
});

test("the native transport sends the selected file as a binary PUT with a Content-Type header", () => {
  const native = readFileSync("lib/privateUploadRuntime.native.ts", "utf8");
  assert.match(native, /FileSystem\.uploadAsync\(url, uri,/);
  assert.match(native, /httpMethod: "PUT"/);
  assert.match(native, /uploadType: FileSystem\.FileSystemUploadType\.BINARY_CONTENT/);
  assert.match(native, /headers: \{ "Content-Type": mimeType \}/);
  assert.match(native, /info\.size !== size/);
  assert.match(native, /content:\/\/|prepareNativeUploadSource/);
  assert.match(native, /FileSystem\.copyAsync/);
  const client = readFileSync("lib/privateUpload.ts", "utf8");
  assert.match(client, /putNative: nativeSignedPut/);
  assert.match(client, /await putPrivateUpload[\s\S]*?await customFetch<\{ claimId:/);
  const garage = readFileSync("lib/garagePhoto.ts", "utf8");
  assert.match(garage, /readGaragePhotoSource\(file, uploadPlatform, prepareNativeUploadSource, fetch\)/);
  assert.doesNotMatch(garage, /fetch\(file\.uri\)/);
  const history = readFileSync("lib/historySync.ts", "utf8");
  assert.match(history, /prepareNativeUploadSource\(imageUri/);
  assert.match(history, /name: value\.imageName \|\| imageUri\.split/);
});

test("picker MIME handling rejects HEIC/HEIF and unknown providers instead of relabeling bytes", () => {
  const add = readFileSync("app/add-bike.tsx", "utf8");
  assert.match(add, /asset\.mimeType \? null/);
  assert.match(add, /ext === 'jpg' \|\| ext === 'jpeg'/);
  assert.match(add, /if \(!supportedMime\)/);
  const edit = readFileSync("app/bike/[id]/edit.tsx", "utf8");
  assert.match(edit, /asset\.mimeType && !\['image\/jpeg', 'image\/png', 'image\/webp'\]/);
  assert.match(edit, /if \(!mimeType\)/);
});