import { builtinModules, createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { build as esbuild } from "esbuild";
import { createHash } from "node:crypto";
import { cp, rm, mkdir, readFile, writeFile, symlink } from "node:fs/promises";
import { pathToFileURL } from "node:url";

// Plugins (e.g. 'esbuild-plugin-pino') may use `require` to resolve dependencies
globalThis.require = createRequire(import.meta.url);

const artifactDir = path.dirname(fileURLToPath(import.meta.url));

async function buildAll(developmentOutput = false) {
  const { default: esbuildPluginPino } = await import("esbuild-plugin-pino");
  // The consolidated export retains dist/ as historical source evidence.
  // Opt-in development builds must not overwrite those tracked export bytes.
  const distDir = developmentOutput
    ? path.resolve(artifactDir, "../../.development-output/api")
    : path.resolve(artifactDir, "dist");
  await rm(distDir, { recursive: true, force: true });

  await esbuild({
    entryPoints: [
      path.resolve(artifactDir, "src/index.ts"),
      path.resolve(artifactDir, "src/lib/vpicCatalogImporter.ts"),
      path.resolve(artifactDir, "src/lib/catalogQuality.ts"),
      path.resolve(artifactDir, "src/lib/provisionAdmin.ts"),
    ],
    platform: "node",
    bundle: true,
    format: "esm",
    outdir: distDir,
    outExtension: { ".js": ".mjs" },
    logLevel: "info",
    // Some packages may not be bundleable, so we externalize them, we can add more here as needed.
    // Some of the packages below may not be imported or installed, but we're adding them in case they are in the future.
    // Examples of unbundleable packages:
    // - uses native modules and loads them dynamically (e.g. sharp)
    // - use path traversal to read files (e.g. @google-cloud/secret-manager loads sibling .proto files)
    external: [
      "*.node",
      "sharp",
      "better-sqlite3",
      "sqlite3",
      "canvas",
      "bcrypt",
      "argon2",
      "fsevents",
      "re2",
      "farmhash",
      "xxhash-addon",
      "bufferutil",
      "utf-8-validate",
      "ssh2",
      "cpu-features",
      "dtrace-provider",
      "isolated-vm",
      "lightningcss",
      "pg-native",
      "oracledb",
      "mongodb-client-encryption",
      "nodemailer",
      "handlebars",
      "knex",
      "typeorm",
      "protobufjs",
      "onnxruntime-node",
      "@tensorflow/*",
      "@prisma/client",
      "@mikro-orm/*",
      "@grpc/*",
      "@swc/*",
      "@aws-sdk/*",
      "@azure/*",
      "@opentelemetry/*",
      "@google-cloud/*",
      "@google/*",
      "googleapis",
      "firebase-admin",
      "@parcel/watcher",
      "@sentry/profiling-node",
      "@tree-sitter/*",
      "aws-sdk",
      "classic-level",
      "dd-trace",
      "ffi-napi",
      "grpc",
      "hiredis",
      "kerberos",
      "leveldown",
      "miniflare",
      "mysql2",
      "newrelic",
      "odbc",
      "piscina",
      "realm",
      "ref-napi",
      "rocksdb",
      "sass-embedded",
      "sequelize",
      "serialport",
      "snappy",
      "tinypool",
      "usb",
      "workerd",
      "wrangler",
      "zeromq",
      "zeromq-prebuilt",
      "playwright",
      "puppeteer",
      "puppeteer-core",
      "electron",
    ],
    sourcemap: "linked",
    plugins: [
      // pino relies on workers to handle logging, instead of externalizing it we use a plugin to handle it
      esbuildPluginPino({ transports: ["pino-pretty"] })
    ],
    // Make sure packages that are cjs only (e.g. express) but are bundled continue to work in our esm output file
    banner: {
      js: `import { createRequire as __bannerCrReq } from 'node:module';
import __bannerPath from 'node:path';
import __bannerUrl from 'node:url';

globalThis.require = __bannerCrReq(import.meta.url);
globalThis.__filename = __bannerUrl.fileURLToPath(import.meta.url);
globalThis.__dirname = __bannerPath.dirname(globalThis.__filename);
    `,
    },
  });
  // Readiness hashes the committed migration files at runtime. Keep an exact
  // copy beside the production bundle so deployment does not depend on the
  // workspace source tree being present.
  await cp(
    path.resolve(artifactDir, "../../lib/db/migrations"),
    path.join(distDir, "migrations"),
    { recursive: true },
  );
  if (developmentOutput) {
    // External ESM imports resolve from the relocated entry, not the launch cwd.
    // Keep dependency ownership in the API package; this is local dev output,
    // not a self-contained deployment artifact. Rebuilding recreates the link.
    await symlink(
      path.relative(distDir, path.join(artifactDir, "node_modules")),
      path.join(distDir, "node_modules"),
      "dir",
    );
  }
}

export const diagnosticProjectInputs = [
  "artifacts/api-server/src/diagnostics/postgresIdentity.ts",
  "artifacts/api-server/src/diagnostics/postgresIdentityConfiguration.mjs",
  "lib/db/src/index.ts", "lib/db/src/databaseConfig.ts",
  "lib/db/src/transactionDisposition.ts", "lib/db/src/healthTransactionDisposition.ts",
  "lib/db/src/migrationReadiness.ts", "lib/db/src/schema/index.ts",
  "lib/db/src/schema/rahal.ts", "lib/db/src/schema/scannerConsent.ts",
];
const workspace = path.resolve(artifactDir, "../..");

export function assertDiagnosticGraph(metafile) {
  const allowedPackages = new Set(["drizzle-orm", "drizzle-zod", "zod", "pg", "pg-pool", "pg-cloudflare",
    "pg-connection-string", "pg-protocol", "pg-types", "pg-int8", "pgpass", "split2",
    "postgres-array", "postgres-bytea", "postgres-date", "postgres-interval", "xtend"]);
  for (const input of Object.keys(metafile.inputs)) {
    const normalized = path.relative(workspace, path.resolve(workspace, input)).replaceAll("\\", "/");
    if (!normalized.includes("node_modules/")) {
      if (!diagnosticProjectInputs.includes(normalized)) throw new Error("DIAGNOSTIC_PROJECT_IMPORT_REJECTED");
    } else {
      const dependency = normalized.split("node_modules/").at(-1);
      const name = dependency.startsWith("@") ? dependency.split("/").slice(0, 2).join("/") : dependency.split("/")[0];
      if (!allowedPackages.has(name)) throw new Error(`DIAGNOSTIC_DEPENDENCY_REJECTED: ${name}`);
      // Node's pg export resolves this optional dependency to an inert empty
      // module. The actual Workers/provider implementation is never permitted.
      if (name === "pg-cloudflare" && dependency !== "pg-cloudflare/dist/empty.js") {
        throw new Error("DIAGNOSTIC_PROVIDER_DRIVER_REJECTED");
      }
    }
  }
  for (const output of Object.values(metafile.outputs)) {
    for (const imported of output.imports) {
      // pg-native is a dormant optional getter in pg, not installed or selected.
      if (imported.external && imported.path !== "pg-native" &&
        !imported.path.startsWith("node:")) {
        // Standard-library bare imports are checked below using Node's module list.
        if (!builtinModules.includes(imported.path)) throw new Error("DIAGNOSTIC_EXTERNAL_IMPORT_REJECTED");
      }
    }
  }
}

export async function buildPostgresIdentity() {
  const outdir = path.join(workspace, "generated-artifacts/postgres-identity");
  const hash = createHash("sha256");
  for (const source of [...diagnosticProjectInputs, "artifacts/api-server/build.mjs",
    "artifacts/api-server/scripts/runPostgresIdentity.mjs"].sort()) {
    hash.update(source).update("\0").update(await readFile(path.join(workspace, source))).update("\0");
  }
  const sourceIdentity = hash.digest("hex");
  const result = await esbuild({
    absWorkingDir: workspace,
    entryPoints: ["artifacts/api-server/src/diagnostics/postgresIdentity.ts"],
    outfile: path.join(outdir, "postgresIdentity.mjs"),
    platform: "node", target: "node22", format: "esm", bundle: true,
    write: false, metafile: true, logLevel: "silent", external: ["pg-native"],
    define: { __POSTGRES_IDENTITY_SOURCE_ID__: JSON.stringify(sourceIdentity) },
    banner: { js: 'import { createRequire as __diagRequire } from "node:module"; const require = __diagRequire(import.meta.url);' },
  });
  assertDiagnosticGraph(result.metafile);
  if (result.outputFiles.length !== 1) throw new Error("DIAGNOSTIC_OUTPUT_REJECTED");
  await mkdir(outdir, { recursive: true });
  await writeFile(result.outputFiles[0].path, result.outputFiles[0].contents);
  await writeFile(path.join(outdir, "metafile.json"), JSON.stringify(result.metafile, null, 2));
  await writeFile(path.join(outdir, "build.json"), JSON.stringify({
    sourceIdentity,
    bundleSha256: createHash("sha256").update(result.outputFiles[0].contents).digest("hex"),
    projectInputs: diagnosticProjectInputs,
    optionalExternal: "pg-native (dormant; native mode is rejected by runner)",
  }, null, 2));
}

if (process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url) {
  const args = process.argv.slice(2);
  if (args.length === 1 && args[0] === "--postgres-identity-only") {
    buildPostgresIdentity().catch(() => {
      console.error("DIAGNOSTIC_BUILD_FAILED");
      process.exitCode = 1;
    });
  } else if (args.length === 0) {
    buildAll().catch((err) => {
      console.error(err);
      process.exit(1);
    });
  } else if (args.length === 1 && args[0] === "--development-output") {
    buildAll(true).catch((err) => {
      console.error(err);
      process.exit(1);
    });
  } else {
    console.error("BUILD_ARGUMENTS_REJECTED");
    process.exitCode = 1;
  }
}
