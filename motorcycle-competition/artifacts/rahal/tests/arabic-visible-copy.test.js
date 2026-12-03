const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

const appRoot = path.join(__dirname, "..");
const read = (file) => fs.readFileSync(path.join(appRoot, file), "utf8");

test("shared Guest screens render localized copy and Arabic map empty states", () => {
  const map = read("app/(tabs)/map.tsx");
  const banner = read("components/guest/GuestDataBanner.tsx");
  const home = read("app/(tabs)/index.tsx");
  assert.match(map, /useLocalization\(\)/);
  assert.match(map, /t\(searchSubmitted \? 'map\.empty' : 'map\.nearbyEmpty'\)/);
  assert.match(map, /'نعمل على تجهيز طرق ذهبية موثقة للانطلاق\.'/);
  assert.match(map, /'لا توجد طرق ذهبية منشورة في هذه المنطقة حاليًا\.'/);
  assert.match(map, /direction: rtl \? 'rtl' : 'ltr'/);
  assert.match(banner, /t\('guest\.temporaryNotice'\)/);
  assert.match(banner, /t\('guest\.exit'\)/);
  assert.match(banner, /direction: rtl \? 'rtl' : 'ltr'/);
  assert.match(home, /useLocalization\(\)/);
  for (const source of [map, banner, home]) {
    assert.doesNotMatch(source, /RAHAL EXPLORE|Explore without an account|Public Explore is read-only\./);
  }
});

test("guest route catalog has Arabic copy, including the verified-roads empty state", () => {
  const localization = read("localization/index.ts");
  const arabic = localization.match(/const guestRouteTranslations:[\s\S]*?ar: \{([\s\S]*?)\n  \},\n  tr:/)?.[1];
  assert.ok(arabic, "Arabic guest-route catalog should exist");

  for (const key of [
    "guest.title",
    "guest.intro",
    "guest.mapTitle",
    "guest.searchPlaceholder",
    "guest.goldenRoads",
    "guest.goldenRoadsEmpty",
    "guest.passportTitle",
    "guest.passportDescription",
    "guest.localStorageError",
    "guest.footer",
  ]) {
    assert.match(arabic, new RegExp(`"${key}":\\s*"[\\u0600-\\u06FF]`), `${key} should be Arabic`);
  }
  assert.ok(arabic.includes('"guest.localStorageError": "تعذر حفظ وضع الضيف على هذا الجهاز. حاول مرة أخرى."'));
  assert.match(localization, /Object\.assign\(commonTranslations\["ar-SA"\], guestRouteTranslations\.ar\)/);
  assert.match(localization, /home\.statusReady/);
  assert.match(localization, /home\.statusNeedsAttention/);
});

test("home and garage cards localize motorcycle status and manufacturer accessibility labels", () => {
  const home = read("app/(tabs)/index.tsx");
  const garage = read("app/(tabs)/garage.tsx");
  assert.match(home, /t\('home\.statusReady'\)/);
  assert.match(home, /t\('home\.statusNeedsAttention'\)/);
  assert.doesNotMatch(home, /\{selectedMotorcycle\.status\}/);
  assert.match(garage, /t\('addBike\.manufacturer'\)/);
  assert.doesNotMatch(garage, /countryName\} manufacturer/);
});