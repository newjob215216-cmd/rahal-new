import assert from "node:assert/strict";
import { test } from "node:test";
import fs from "node:fs";

const source = fs.readFileSync("app/add-bike.tsx", "utf8");

test("registration requires mileage without changing the mileage parser", () => {
  assert.match(source, /const parsedMileage = parseMileage\(mileage\)/);
  assert.match(source, /if \(!mileage\.trim\(\) \|\| parsedMileage === null\)/);
  assert.match(source, /setSaveFeedback\(t\('catalog\.mileageRequired'\)\)/);
  assert.match(source, /mileage: parsedMileage,/);
});

test("optional initial service fields are not coupled", () => {
  assert.doesNotMatch(source, /catalog\.serviceIncomplete/);
  assert.match(source, /initialService: service/);
});

test("VIN guidance and red semantic registration styling are used", () => {
  assert.match(source, /helperText=\{t\('catalog\.vinHelp'\)\}/);
  assert.match(source, /backgroundColor: colors\.primary/);
  assert.match(source, /ActivityIndicator color=\{colors\.primaryForeground\}/);
  assert.match(source, /color: colors\.primaryForeground/);
  assert.doesNotMatch(source, /backgroundColor: colors\.warning/);
});