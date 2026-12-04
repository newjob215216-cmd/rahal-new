import assert from "node:assert/strict";
import { test } from "node:test";
import fs from "node:fs";

const source = fs.readFileSync("localization/index.ts", "utf8");

test("add bike form requires register and color keys in EN/AR/TR", () => {
  const keys = [
    "catalog.register",
    "catalog.registering",
    "catalog.initialService",
    "catalog.noResults",
    "catalog.color.black",
    "catalog.color.white",
    "catalog.color.red",
    "catalog.color.blue",
    "catalog.color.green",
    "catalog.color.silver",
    "catalog.color.gray",
    "catalog.color.yellow",
    "catalog.color.orange",
    "catalog.mileagePlaceholder",
    "catalog.mileageRequired",
    "catalog.vinHelp",
    "catalog.nicknamePlaceholder",
    "catalog.datePlaceholder",
  ];
  
  for (const key of keys) {
    const regex = new RegExp(`"${key.replace(/\./g, "\\.")}"\\s*:`, "g");
    const matches = source.match(regex);
    assert.ok(matches, `Key ${key} not found`);
    assert.equal(matches.length, 3, `Key ${key} must exist exactly 3 times (for EN, AR, TR)`);
  }
});

test("add bike copy keeps mileage required and VIN guidance optional", () => {
  assert.match(source, /"catalog\.mileage": "Current mileage \(KM\)"/);
  assert.match(source, /"catalog\.mileageRequired": "Enter a valid current mileage in KM\."/);
  assert.match(source, /"catalog\.vin": "VIN \/ chassis number \(optional\)"/);
  assert.match(source, /"catalog\.vinHelp": "The VIN is the 17-character vehicle identification number\."/);
});
