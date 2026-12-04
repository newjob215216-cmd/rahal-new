import assert from "node:assert/strict";
import { test } from "node:test";
import fs from "node:fs";

test("Saudi Arabic is a distinct selectable RTL locale with biker wording", () => {
  const content = fs.readFileSync("localization/index.ts", "utf8");
  assert.match(content, /code: "ar-SA", nativeName: "العربية السعودية".*rtl: true/);
  assert.match(content, /isRTL = \(locale: LocaleCode\) => locale === "ar" \|\| locale === "ar-SA"/);
  assert.match(content, /"garage\.empty": "الكراج فاضي"/);
  assert.match(content, /"bike\.delete": "حذف الدباب"/);
  assert.match(content, /"ride\.start": "ابدأ الفَرّة"/);
});