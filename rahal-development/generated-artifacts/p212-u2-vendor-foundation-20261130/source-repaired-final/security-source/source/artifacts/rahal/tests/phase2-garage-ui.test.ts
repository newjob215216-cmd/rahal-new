import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const read = (file: string) => readFileSync(file, "utf8");
const garage = read("app/(tabs)/garage.tsx");
const details = read("app/bike/[id].tsx");
const edit = read("app/bike/[id]/edit.tsx");
const context = read("context/GarageContext.tsx");
const translations = read("localization/index.ts");
const base = translations.slice(translations.indexOf("const coreTranslations"), translations.indexOf("const commonTranslations"));
const saudi = translations.slice(translations.indexOf("const saudiTranslations"), translations.indexOf('commonTranslations["ar-SA"]'));

test("garage has real cards and explicit loading and empty states", () => {
  assert.match(garage, /data=\{motorcycles\}/);
  assert.match(garage, /<MotorcycleImage[\s\S]*?motorcycle=\{motorcycle\}/);
  assert.match(garage, /motorcycle\.mileage/);
  assert.match(garage, /isLoading/);
  assert.match(garage, /ListEmptyComponent/);
  assert.match(garage, /router\.push\('\/add-bike'/);
});

test("details links to profile editor without changing identity or mileage", () => {
  assert.match(details, /pathname: '\/bike\/\[id\]\/edit'/);
  assert.match(details, /router\.canGoBack\(\)/);
  assert.match(details, /maintenanceLoading/);
  assert.match(edit, /nickname.*color.*description.*vin.*plateNumber/s);
  assert.doesNotMatch(edit, /onChangeText=\{set(?:Mileage|Manufacturer|Model|Year|Market|Variant)/);
});

test("profile changes use a narrow CAS patch and keep input on failure", () => {
  assert.match(edit, /const changes: Record<string, string> = \{\}/);
  assert.match(edit, /updateMotorcycleProfile\(motorcycle\.id, motorcycle\.revision \?\? 1, changes\)/);
  assert.match(edit, /import \{ isMotorcycleRevisionConflict \} from '@\/lib\/motorcycleRevisionConflict'/);
  assert.match(edit, /refreshMotorcycle\(motorcycle\.id\)/);
  assert.match(edit, /garage\.edit\.unsavedTitle/);
  assert.match(context, /body: JSON\.stringify\(\{ \.\.\.payload, expectedRevision \}\)/);
});

test("cold edit links hydrate from the loaded owner bike before a save is allowed", () => {
  assert.match(edit, /hydratedKey === bikeKey/);
  assert.match(edit, /setNickname\(motorcycle\.nickname \?\? ''\)/);
  assert.match(edit, /setVin\(motorcycle\.vin \?\? ''\)/);
  assert.match(edit, /isLoading \|\| \(motorcycle && hydratedKey !== bikeKey\)/);
  assert.match(edit, /bike\.notFound/);
  assert.match(edit, /router\.replace\('\/\(tabs\)\/garage'/);
});

test("photo revision conflicts reload authoritative data without losing the selected image", () => {
  assert.match(edit, /if \(isMotorcycleRevisionConflict\(error\)\)/);
  assert.match(edit, /refreshMotorcycle\(motorcycle\.id\)/);
  assert.match(edit, /setPhotoFile\(fileToUpload\)/);
  assert.match(edit, /removeOperationId\.current = opId/);
});

test("photo UI previews before uploading and supports cancel, retry, and removal", () => {
  assert.match(edit, /launchImageLibraryAsync/);
  assert.match(edit, /launchCameraAsync/);
  assert.match(edit, /photoFile && !photoUploading/);
  assert.match(edit, /setPhotoFile\(null\)/);
  assert.match(edit, /saveMotorcyclePhoto\(motorcycle\.id/);
  assert.match(edit, /removeMotorcyclePhoto\(motorcycle\.id/);
  assert.match(edit, /window\.confirm/);
  assert.match(edit, /retryUpload/);
});

test("native camera permission is enabled for the existing Garage capture control", () => {
  const config = JSON.parse(read("app.json")).expo;
  const picker = config.plugins.find((plugin: unknown) => Array.isArray(plugin) && plugin[0] === "expo-image-picker");
  assert.ok(picker);
  assert.equal(picker[1].cameraPermission, config.ios.infoPlist.NSCameraUsageDescription);
  assert.match(picker[1].cameraPermission, /camera/i);
  assert.ok(config.android.permissions.includes("android.permission.CAMERA"));
  assert.match(edit, /requestCameraPermissionsAsync\(\)/);
  assert.match(edit, /launchCameraAsync\(/);
});

test("photo client uses private claim and authoritative reload, not local saved state", () => {
  const photo = read("lib/garagePhoto.ts");
  assert.match(photo, /uploadPrivateMotorcycleFile/);
  assert.match(photo, /expectedRevision, operationId/);
  assert.match(context, /claimGaragePhoto\(id, file\)/);
  assert.match(context, /attachGaragePhoto\(id, expectedRevision/);
  assert.match(context, /readAuthoritativeMotorcycle\(id\)/);
  assert.match(context, /imageUri: undefined/);
});

test("new Garage strings have EN, AR, TR, and Saudi Arabic translations", () => {
  const keys = [
    "garage.edit.title", "garage.edit.save", "garage.edit.unsavedTitle",
    "garage.photo.add", "garage.photo.change", "garage.photo.remove",
    "garage.photo.camera", "garage.photo.library", "garage.photo.preview",
    "garage.photo.uploadFailed", "garage.photo.retry",
  ];
  for (const key of keys) {
    const escaped = key.replaceAll(".", "\\.");
    assert.equal([...base.matchAll(new RegExp(`"${escaped}"\\s*:`, "g"))].length, 3, `base locales missing ${key}`);
    assert.match(saudi, new RegExp(`"${escaped}"\\s*:`), `Saudi locale missing ${key}`);
  }
});