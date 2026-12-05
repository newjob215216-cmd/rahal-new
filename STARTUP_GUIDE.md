# Startup guide

Commands below assume a POSIX shell and repository root. Verified tools were
Node **22.23.5**, pnpm **10.26.1**, Linux x64. This is not native qualification.
Do not run from an original Replit project or use its workflows as evidence.

## 1. Obtain source and install independently

```sh
git clone https://github.com/newjob215216-cmd/rahal-new.git
cd rahal-new
git switch handoff/developer-ready
pnpm --dir rahal-development install --frozen-lockfile --ignore-scripts
pnpm --dir motorcycle-competition install --frozen-lockfile --ignore-scripts
```

The two frozen installs were freshly exercised successfully in an isolated
clone. No dependency lifecycle scripts were required for the scoped API/web
checks. Do not use the export roots' broad `build`, recursive typecheck, schema
push, migrations, native prebuild, catalog import or provisioning as shortcuts.
The repository root owns orchestration only: **do not install at root**.

## 2. Build before running

```sh
node scripts/development.mjs build-api
```

Output: `rahal-development/.development-output/api/index.mjs`, worker files,
source maps, copied migrations, and a generated relative dependency link back
to `rahal-development/artifacts/api-server/node_modules`. Keep both directories
and that package's installed dependencies. Root cwd alone cannot resolve the
external ESM packages without the repaired output link.

Configure the frontend public development variables in
[ENVIRONMENT_SETUP.md](ENVIRONMENT_SETUP.md), then:

```sh
node scripts/development.mjs build-frontend
```

This compiles the existing location fork and exports Expo web into
`motorcycle-competition/artifacts/rahal/dist/`. It does not build iOS/Android.
Both builds passed here. The web export used an explicitly synthetic
publishable key and local API origin; this is not proof of functioning Clerk,
backend connectivity or signed-in UI.

## 3. Start the backend

Provisioning a disposable loopback PostgreSQL development database, its expected
schema/migration ledger, and a shared **test** Clerk tenant is a prerequisite.
These were **not provisioned or migrated** by this handoff. Do not point to
valuable data: startup immediately runs cleanup/recovery workers.

Once the server variables are securely configured:

```sh
node scripts/development.mjs api
```

The command runs the built entry, not TypeScript source. It defaults to port
5000, sets development/default DB selection, refuses non-loopback or
qualification databases and live Clerk keys, and filters provider credentials.
It does not build, seed, authenticate, migrate or load `.env` automatically.
Missing configuration is expected to refuse before spawning.

Actual generated-entry loading was freshly checked with no database config
(expected missing `DATABASE_URL` refusal), then with a synthetic loopback
database under test-only outbound transport denial: listener reached,
`/api/healthz` 200, `/api/readyz` 503, worker DB attempts refused. **This was not
a successful configured service startup.** Valid test-tenant server startup and
successful DB-backed requests remain unrun.

## 4. Start Companion web in another terminal

After configuring the client public settings from the environment guide:

```sh
node scripts/development.mjs frontend
```

Defaults to port 8080. It builds `expo-location`, then starts the existing Expo
app with CI mode to prevent an indefinite module-compiler watcher.
Use `FRONTEND_PORT` to avoid conflicts. The command was run on port 8099 in this
isolated task; Metro opened the port and the browser mounted “Preparing RAHAL”.
The optional native DevTools binary failed to load `libglib-2.0.so.0`; this did
not prevent the web listener. No signed-in page was verified.

For a remote browser/device use the actual reachable development API HTTPS
origin rather than loopback; match API `CORS_ORIGINS` to the real frontend
origin. The loopback URLs in local examples describe a local browser only.
Do not guess a production URL or expose a secret key in any client variable.

Root pnpm aliases (`build:api`, `build:frontend`, `dev:api`, `dev:frontend`)
delegate to these same Node commands. In a parent workspace, prefer the
explicit Node commands above to avoid package-name ambiguity.

## 5. Focused checks

```sh
node --experimental-strip-types --test scripts/development.test.mjs \
  motorcycle-competition/artifacts/rahal/lib/runtimeConfig.test.ts
node scripts/handoff/bundle-probe.mjs
node scripts/handoff/tooling-probe.mjs
# Optional focused outgoing-file/build-output secret check:
TMPDIR="$PWD/generated-artifacts" node scripts/handoff/secret-scan.mjs
```

The first command passed 13 tests. The bundle probe requires the API build,
uses fixed port 15931 (must be free), injects only synthetic configuration and
refuses child network/provider/DB connections. It tests real bundle entry
loading, external resolution and limited liveness; never use its guard for
normal app startup. It is a Node transport guard, not an OS sandbox.
The tooling probe writes only `generated-artifacts/tooling/`, reads the local
OpenAPI spec, and checks a ts-jest transform and TypeDoc conversion fixture.
It does not run the source-owning regeneration/typecheck chain or product Jest
suites. Details and failed attempts: [verification](docs/HANDOFF_VERIFICATION.md).

The source-level `scripts/interface-smoke.ts` remains available, but is **not**
the generated-bundle check. Header forwarding is not verified authentication;
liveness is not readiness; readiness failure is not successful business behavior.
