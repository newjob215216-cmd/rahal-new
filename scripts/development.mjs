import { spawn } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";
import path from "node:path";

export const root = fileURLToPath(new URL("../", import.meta.url));

function requireValue(env, name) {
  if (!env[name]?.trim()) throw new Error(`${name} is required. See docs/DEVELOPMENT.md.`);
  return env[name].trim();
}

function port(value, name) {
  const parsed = Number(value);
  if (!/^\d+$/.test(value) || !Number.isInteger(parsed) || parsed < 1 || parsed > 65535) {
    throw new Error(`${name} must be an integer from 1 to 65535.`);
  }
  return value;
}

function origin(value) {
  let url;
  try { url = new URL(value); } catch { /* fixed diagnostic below */ }
  if (!url || !["http:", "https:"].includes(url.protocol) ||
      url.username || url.password || url.pathname !== "/" || url.search || url.hash) {
    throw new Error("EXPO_PUBLIC_API_URL must be an HTTP(S) origin without credentials or a path.");
  }
  return url.origin;
}

export function commandFor(command, input) {
  // Only explicitly relevant development settings reach child services.
  // Inherited production, qualification and provider credentials are not forwarded.
  const env = {};
  for (const name of ["PATH", "HOME", "TMPDIR", "SSL_CERT_FILE", "SSL_CERT_DIR", "NIX_SSL_CERT_FILE",
    "LANG", "TERM", "CI", "BROWSER", "REPLIT_DEV_DOMAIN", "REPLIT_EXPO_DEV_DOMAIN", "REPLIT_DOMAINS"]) {
    if (input[name] !== undefined) env[name] = input[name];
  }
  const plan = (directory, steps) => ({ cwd: path.join(root, directory), env, steps });
  if (command === "build-api") {
    env.CI = "1";
    return plan("rahal-development", [["--filter", "@workspace/api-server", "exec", "node", "build.mjs", "--development-output"]]);
  }
  if (command !== "api" && command !== "frontend" && command !== "build-frontend") {
    throw new Error("Usage: node scripts/development.mjs api|frontend|build-api|build-frontend");
  }
  if (input.NODE_ENV === "production" ||
      (input.EXPO_PUBLIC_APP_ENV && input.EXPO_PUBLIC_APP_ENV !== "development")) {
    throw new Error("These commands are development-only; production/preview configuration is refused.");
  }
  env.NODE_ENV = "development";
  if (command === "api") {
    if (input.RAHAL_DB_TARGET && !["default"].includes(input.RAHAL_DB_TARGET)) {
      throw new Error("The development launcher refuses qualification database targets.");
    }
    const connectionString = requireValue(input, "DATABASE_URL");
    let database;
    try { database = new URL(connectionString); } catch { /* fixed diagnostic below */ }
    if (!database || !["postgres:", "postgresql:"].includes(database.protocol) ||
        !["localhost", "127.0.0.1", "[::1]"].includes(database.hostname) || database.search || database.hash) {
      throw new Error("DATABASE_URL must select an explicitly provisioned loopback-only development PostgreSQL database, without query options.");
    }
    env.DATABASE_URL = connectionString;
    env.RAHAL_DB_TARGET = "default";
    for (const [name, prefix] of [["CLERK_PUBLISHABLE_KEY", "pk_test_"], ["CLERK_SECRET_KEY", "sk_test_"]]) {
      const value = requireValue(input, name);
      if (!value.startsWith(prefix)) throw new Error(`${name} must use a development test tenant.`);
      env[name] = value;
    }
    env.PORT = port(input.PORT ?? "5000", "PORT");
    if (input.CORS_ORIGINS) env.CORS_ORIGINS = input.CORS_ORIGINS;
    return plan("rahal-development", [["--filter", "@workspace/api-server", "exec", "node", "--enable-source-maps", "../../.development-output/api/index.mjs"]]);
  }
  env.EXPO_PUBLIC_APP_ENV = "development";
  env.EXPO_PUBLIC_API_URL = origin(requireValue(input, "EXPO_PUBLIC_API_URL"));
  const key = requireValue(input, "EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY");
  if (!key.startsWith("pk_test_")) {
    throw new Error("EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY must use the backend's development test tenant.");
  }
  env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY = key;
  if (input.EXPO_PUBLIC_CLERK_PROXY_URL) env.EXPO_PUBLIC_CLERK_PROXY_URL = input.EXPO_PUBLIC_CLERK_PROXY_URL;
  if (input.EXPO_PUBLIC_WEB_ORIGIN) env.EXPO_PUBLIC_WEB_ORIGIN = origin(input.EXPO_PUBLIC_WEB_ORIGIN);
  env.EXPO_NO_TELEMETRY = "1";
  // expo-module build otherwise starts an indefinite compiler watcher.
  env.CI = "1";
  const frontendPort = port(input.FRONTEND_PORT ?? "8080", "FRONTEND_PORT");
  return plan("motorcycle-competition", [
    ["--filter", "expo-location", "run", "build"],
    command === "build-frontend"
      ? ["--filter", "@workspace/rahal", "exec", "expo", "export", "--platform", "web"]
      : ["--filter", "@workspace/rahal", "exec", "expo", "start", "--web", "--host", "lan", "--port", frontendPort],
  ]);
}

async function main() {
  const plan = commandFor(process.argv[2], process.env);
  for (const args of plan.steps) {
    const code = await new Promise((resolve, reject) => {
      const child = spawn("pnpm", args, { cwd: plan.cwd, env: plan.env, stdio: "inherit" });
      const stop = signal => child.kill(signal);
      const interrupt = () => stop("SIGINT");
      const terminate = () => stop("SIGTERM");
      process.once("SIGINT", interrupt);
      process.once("SIGTERM", terminate);
      child.once("error", reject);
      child.once("exit", (code, signal) => {
        process.removeListener("SIGINT", interrupt);
        process.removeListener("SIGTERM", terminate);
        resolve(code ?? (signal === "SIGINT" ? 130 : 1));
      });
    });
    if (code) { process.exitCode = code; break; }
  }
}

if (process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url) {
  main().catch(error => {
    // Configuration errors above contain variable names, never configured values.
    console.error(error.message);
    process.exitCode = 1;
  });
}
