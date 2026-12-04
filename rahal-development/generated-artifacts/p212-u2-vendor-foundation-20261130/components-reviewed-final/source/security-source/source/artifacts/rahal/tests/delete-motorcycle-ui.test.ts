import assert from "node:assert/strict";
import { test } from "node:test";
import fs from "node:fs";

test("motorcycle details expose the server-authoritative delete flow", () => {
  const detail = fs.readFileSync("app/bike/[id].tsx", "utf8");
  const context = fs.readFileSync("context/GarageContext.tsx", "utf8");
  assert.match(detail, /testID="delete-motorcycle"/);
  assert.match(detail, /Alert\.alert/);
  assert.match(detail, /motorcycle\.revision \?\? 1/);
  assert.match(context, /deleteMotorcycleRequest/);
  assert.match(context, /expectedRevision/);
  assert.match(context, /@rahal\/deleted-motorcycle/);
});