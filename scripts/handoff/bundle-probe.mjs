import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { readlink, realpath } from "node:fs/promises";
import path from "node:path";

const root = fileURLToPath(new URL("../../", import.meta.url));
const entry = path.join(root, "rahal-development/.development-output/api/index.mjs");
const guard = fileURLToPath(new URL("./network-guard.mjs", import.meta.url));
const dependencies = path.join(path.dirname(entry), "node_modules");
assert.equal(await realpath(dependencies),
  await realpath(path.join(root, "rahal-development/artifacts/api-server/node_modules")));
console.log("Generated dependency link:", await readlink(dependencies));
const require = createRequire(entry);
for (const name of ["@google-cloud/storage", "@aws-sdk/client-s3", "@aws-sdk/s3-request-presigner"]) {
  console.log("Resolved external:", name, path.relative(root, require.resolve(name)));
}

async function run(configured) {
  // Deliberately construct, never spread, the child environment. No inherited
  // credentials, DB settings, preload hooks or provider configuration reach it.
  const env = { PATH: process.env.PATH, HOME: process.env.HOME, NODE_ENV: "development" };
  if (configured) Object.assign(env, {
    DATABASE_URL: "postgresql://handoff:synthetic@127.0.0.1:1/handoff",
    PORT: "15931",
  });
  const child = spawn(process.execPath, ["--import", guard, entry], {
    cwd: root, env, stdio: ["ignore", "pipe", "pipe"],
  });
  let log = "";
  child.stdout.on("data", bytes => { log += bytes; });
  child.stderr.on("data", bytes => { log += bytes; });
  const exit = new Promise((resolve, reject) => {
    child.on("error", reject);
    child.on("exit", (code, signal) => resolve({ code, signal }));
  });
  const deadline = setTimeout(() => child.kill("SIGKILL"), 10_000);
  let listening = false;
  try {
    if (configured) {
      for (let i = 0; i < 60 && child.exitCode === null; i++) {
        if (log.includes("Server listening")) { listening = true; break; }
        await new Promise(resolve => setTimeout(resolve, 100));
      }
      if (listening) {
        for (const endpoint of ["/api/healthz", "/api/readyz"]) {
          const response = await fetch(`http://127.0.0.1:15931${endpoint}`,
            { signal: AbortSignal.timeout(2000) });
          console.log(endpoint, response.status, await response.text());
          assert.equal(response.status, endpoint.endsWith("healthz") ? 200 : 503);
        }
      }
      child.kill("SIGTERM");
    }
    const result = await exit;
    console.log(configured ? "Contained startup" : "Unconfigured entry", result);
    process.stdout.write(log);
    assert.doesNotMatch(log, /ERR_MODULE_NOT_FOUND/);
    if (!configured) {
      assert.equal(result.code, 1);
      assert.match(log, /DATABASE_URL must be set/);
    } else {
      assert.ok(listening, "Generated entry did not reach listen; see exact startup refusal above");
      assert.match(log, /HANDOFF_OUTBOUND_REFUSED/);
    }
  } finally {
    clearTimeout(deadline);
    child.kill("SIGKILL");
  }
}
await run(false);
await run(true);
