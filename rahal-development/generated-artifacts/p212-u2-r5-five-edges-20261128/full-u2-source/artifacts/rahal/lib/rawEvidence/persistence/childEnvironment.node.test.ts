import { test } from "node:test";
import assert from "node:assert/strict";
import { childEnvironment } from "./childEnvironment.node.ts";

test("native environment typing preserves exactly the explicit keys, not Expo or parent variables", () => {
  assert.deepEqual(childEnvironment({}), {});
  assert.deepEqual(childEnvironment({ LD_LIBRARY_PATH: "/isolated", LD_PRELOAD: "/descriptor" }),
    { LD_LIBRARY_PATH: "/isolated", LD_PRELOAD: "/descriptor" });
  assert.equal(Object.hasOwn(childEnvironment({}), "NODE_ENV"), false);
  assert.equal(Object.hasOwn(childEnvironment({}), "PATH"), false);
});
