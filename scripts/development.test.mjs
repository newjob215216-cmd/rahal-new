import assert from "node:assert/strict";
import test from "node:test";
import { commandFor, root } from "./development.mjs";
import path from "node:path";

const frontend = {
  EXPO_PUBLIC_API_URL: "http://localhost:5000",
  EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY: "pk_test_fixture",
};
const api = {
  DATABASE_URL: "postgresql://localhost/isolated_fixture",
  CLERK_PUBLISHABLE_KEY: "pk_test_fixture",
  CLERK_SECRET_KEY: "sk_test_fixture",
};

test("frontend owns its dependencies and explicitly targets the Development API", () => {
  const plan = commandFor("frontend", { ...frontend, EXPO_PUBLIC_DOMAIN: "old.example.test", CLERK_SECRET_KEY: "not-forwarded" });
  assert.equal(plan.cwd, path.join(root, "motorcycle-competition"));
  assert.equal(plan.env.EXPO_PUBLIC_API_URL, frontend.EXPO_PUBLIC_API_URL);
  assert.equal(plan.env.EXPO_PUBLIC_DOMAIN, undefined);
  assert.equal(plan.env.CLERK_SECRET_KEY, undefined);
  assert.deepEqual(plan.steps[0], ["--filter", "expo-location", "run", "build"]);
  assert.equal(plan.steps[1].at(-1), "8080");
});

test("API owns its dependencies and refuses inherited qualification/provider settings", () => {
  const plan = commandFor("api", { ...api, RAHAL_QUALIFICATION_DATABASE_URL: "not-forwarded", AWS_ACCESS_KEY_ID: "not-forwarded" });
  assert.equal(plan.cwd, path.join(root, "rahal-development"));
  assert.equal(plan.env.RAHAL_DB_TARGET, "default");
  assert.equal(plan.env.RAHAL_QUALIFICATION_DATABASE_URL, undefined);
  assert.equal(plan.env.AWS_ACCESS_KEY_ID, undefined);
  assert.equal(plan.steps[0].at(-1), "../../.development-output/api/index.mjs");
});

test("missing settings fail explicitly before any service or build is spawned", () => {
  assert.throws(() => commandFor("api", {}), /DATABASE_URL is required/);
  assert.throws(() => commandFor("frontend", {}), /EXPO_PUBLIC_API_URL is required/);
  assert.throws(() => commandFor("frontend", { EXPO_PUBLIC_API_URL: frontend.EXPO_PUBLIC_API_URL }), /PUBLISHABLE_KEY is required/);
});

test("development launcher refuses production, qualification, remote DB and malformed origins", () => {
  assert.throws(() => commandFor("api", { ...api, NODE_ENV: "production" }), /development-only/);
  assert.throws(() => commandFor("api", { ...api, RAHAL_DB_TARGET: "qualification" }), /qualification/);
  assert.throws(() => commandFor("api", { ...api, DATABASE_URL: "postgresql://remote.example.test/db" }), /loopback-only/);
  assert.throws(() => commandFor("api", { ...api, CLERK_SECRET_KEY: "sk_live_fixture" }), /test tenant/);
  assert.throws(() => commandFor("frontend", { ...frontend, EXPO_PUBLIC_API_URL: "http://localhost:5000/api" }), /without credentials or a path/);
  assert.throws(() => commandFor("frontend", { ...frontend, FRONTEND_PORT: "0" }), /1 to 65535/);
});

test("build commands are scoped and carry no private application credentials", () => {
  for (const command of ["build-api", "build-frontend"]) {
    const plan = commandFor(command, { ...api, ...frontend });
    assert.equal(plan.env.DATABASE_URL, undefined);
    assert.equal(plan.env.CLERK_SECRET_KEY, undefined);
    assert.equal(plan.env.CI, "1");
  }
  const plan = commandFor("build-frontend", frontend);
  assert.equal(plan.env.EXPO_PUBLIC_API_URL, frontend.EXPO_PUBLIC_API_URL);
  assert.equal(plan.steps[1].at(-1), "web");
  assert.throws(() => commandFor("unknown", {}), /Usage/);
});
