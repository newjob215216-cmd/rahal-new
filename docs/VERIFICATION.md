# Basic compatibility verification

Observed 2026-12-05 UTC in the isolated task runtime identified in
`CONSOLIDATION.md`, command cwd
`/home/runner/workspace/consolidated-rahal`.

Tooling: Linux x64, Node `v22.23.5`, pnpm `10.26.1`; Companion's scoped compiler
is TypeScript 6.0.3, with root/library tooling still separately versioned.
These are build tools, not qualification evidence.

## Environment boundaries

Install and smoke child processes used an allowlisted environment containing
only tool paths/home/temp/TLS locations and explicitly stated fixture settings.
Real inherited Clerk, qualification, database and provider credentials were
not forwarded to these checks. No real auth provider was contacted by the
smoke. No database, migration, external provider, R2 or native operation was
performed by the verification commands.

The backend smoke imports the **actual full Development Express app**, not its
`index.ts` worker/startup entry. The existing test-only external-auth seam is
enabled with `NODE_ENV=test` and synthetic
`PHASE1_TEST_AUTH_SECRET=consolidation-smoke-only`; route authorization is not
replaced. Some modules eagerly construct a pg Pool, so the smoke requires the
fixed sentinel `postgresql://127.0.0.1:1/consolidation_never_connect` and replaces
pool query/connect methods with throwing guards **before importing the app**.
No database operation can reach a socket through that pool. This is not a
database integration or Clerk-session qualification.

At log inspection, the task copy's three inherited original-source workflows
were already running from task initialization. They were not started by these
checks or used as consolidated-source evidence, and were stopped when observed.
The original runtime was not operated on. Their automatic activity is not
counted as a successful or controlled verification command.

## Results

| Command / check | Exit | Observed result |
|---|---:|---|
| `git ls-remote` authorized integration refs and Main before clone | 0 | Integration refs both `998f45b2…`; Main `5aaf7662…` |
| `git merge-base --is-ancestor` for baseline and both export commits | 0 each | All three ancestors; exact subtree identities matched |
| Complete staged source preservation comparison | 0 | All 105,823 exported paths retained; only six allowlisted files differ; no deletions/mode changes; see `PRESERVATION.md` |
| `pnpm --dir rahal-development install --frozen-lockfile --ignore-scripts` | 0 | Separate Development install, 31.8 seconds |
| `pnpm --dir motorcycle-competition install --frozen-lockfile --ignore-scripts` before compatibility edit | 0 | Separate Companion install, 31.2 seconds |
| `node --experimental-strip-types --test scripts/development.test.mjs motorcycle-competition/artifacts/rahal/lib/runtimeConfig.test.ts` | 0 | 13 tests passed, none failed/skipped |
| `node scripts/development.mjs build-api` with final opt-in output mode | 0 | Existing API plus three utility bundles built in `.development-output/api`; no runtime/database execution |
| Scoped Companion TypeScript command below | 0 | Changed runtime-config source and tests compiled |
| `pnpm --dir motorcycle-competition install --no-frozen-lockfile --ignore-scripts` for declared location dependency | 0 | Existing package versions retained; peer snapshot normalization; 6.6 seconds |
| Final `pnpm --dir motorcycle-competition install --offline --frozen-lockfile --ignore-scripts` | 0 | Lockfile up to date, resolution skipped, already installed; 2.3 seconds |
| Root `api` and `frontend` commands in a tool-only environment | 1 each, expected | Named missing `DATABASE_URL` / `EXPO_PUBLIC_API_URL` before spawning anything |
| `node scripts/development.mjs build-frontend` with compile-only public fixtures | 0 | Existing location fork compiled; Expo web export produced 3 bundles and `dist/index.html` |
| `scripts/interface-smoke.ts` with guarded fixture environment below | 0 | Real generated health client → real API liveness; bearer forwarding; local CORS accepted/untrusted origin 403; bootstrap surfaced real 503 |
| Browser snapshot of Companion started **without API/auth settings** | n/a | Existing “RAHAL is not configured” screen showed missing development API URL and Clerk publishable key; no uncaught browser error |

The web export used only:
`EXPO_PUBLIC_API_URL=http://localhost:5000`,
`EXPO_PUBLIC_WEB_ORIGIN=http://localhost:8080` and
`EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_compile_only`.
That last value is a deliberately inert compilation fixture, **not** a usable
Clerk key or evidence of sign-in. The separate browser snapshot used neither
a key nor an API origin and verified the existing missing-config screen.

Scoped type command:

```sh
pnpm --dir motorcycle-competition --filter @workspace/rahal exec tsc \
  --ignoreConfig --noEmit --target es2022 --module nodenext \
  --allowImportingTsExtensions --skipLibCheck --types node \
  lib/runtimeConfig.ts lib/runtimeConfig.test.ts
```

Smoke reproduction after installing the frozen Development workspace:

```sh
env -i PATH="$PATH" HOME="$HOME" \
  NODE_ENV=test LOG_LEVEL=silent \
  PHASE1_TEST_AUTH_SECRET=consolidation-smoke-only \
  DATABASE_URL=postgresql://127.0.0.1:1/consolidation_never_connect \
  node --import ./rahal-development/node_modules/.pnpm/node_modules/tsx/dist/loader.mjs \
  scripts/interface-smoke.ts
```

The smoke uses the already locked transitive `tsx` loader as verification
tooling; no package was added for it. Five assertions/groups passed. It makes
only loopback HTTP calls to its own ephemeral server, closes that server and
ends the unused pool.

## Initial failures and bounded corrections

These results are retained rather than replaced by later successes:

- First frontend module build: missing inherited `jest` type definitions;
  its compiler entered watch mode and was explicitly stopped. No web export
  ran in that attempt. The source build excludes tests, so `types: []` removes
  only the unused ambient requirement. Root commands now set CI mode.
- Next module build: exit 2, six missing `expo-modules-core` module diagnostics.
  Declared the same `57.0.18` version already in its Expo graph.
- Lock update attempts: the first offline command inherited CI's frozen default
  and exited 1 with `ERR_PNPM_OUTDATED_LOCKFILE`; an explicit non-frozen offline
  attempt exited 1 because registry metadata was unavailable. The ordinary
  non-frozen install then succeeded. No registry/firewall bypass or blanket
  dependency upgrade was used.
- Initial scoped TypeScript command: exit 1, `TS5112` because TypeScript 6
  requires `--ignoreConfig` when supplying explicit files beside a tsconfig.
  Corrected the verification command, not application types.
- Initial smoke launcher: exit 254 because `tsx` is not a declared API-package
  CLI. Used the already locked transitive loader explicitly; no install added.
- Initial full-app import without a database setting: exit 1 with the existing
  `DATABASE_URL must be set` diagnostic. Added the guarded non-connecting
  sentinel only in the smoke process.
- A later smoke expected anonymous bootstrap to reach 401, but got **503
  `RATE_LIMIT_UNAVAILABLE`** because distributed request protection needs the
  database before route auth. The final check preserves and asserts this
  actual missing-database behavior. No server guard was weakened.
- The initial API build used the historical default and regenerated six
  tracked `dist/` files **only in the isolated clone's unstaged worktree**.
  Those generated differences are excluded from the delivery commit. The
  supported root build now uses the opt-in separate output. Remote preservation
  is checked against committed blobs, not misrepresented as a clean build tree.

Remaining warnings: package peer/deprecation notices for native/lint/optional
tooling; Node's pre-existing typeless-package warning for the Companion test;
large API bundle notices; the web/devtools workflow reported missing
`libglib-2.0.so.0` for optional React Native DevTools, a native URI-scheme warning
and package update suggestions. Web compilation and the rendered missing-config
screen still worked. No native cleanup, runtime-library replacement or update
campaign was performed to remove those unrelated warnings.

## Not run / not established

- Real test-tenant sign-in or signed-in UI verification.
- Successful account bootstrap or other database-backed business operation.
- Database setup, schema push, migrations, seeds or live-data access.
- Account deletion or other destructive workflow.
- External storage/provider/R2/maps/billing/AI/live operations.
- Whole-repository type/build/test, E2E, security, device/emulator or native
  qualification campaigns; historical failing diagnostics were not repaired.
- Hosted CI dispatch/reruns, deployment or production-readiness certification.
- P2.12 acceptance/closure, provider authority or later-unit activation.

See `CONSOLIDATION.md` for unsupported paths and the warning about legacy
account deletion. The Owner retains control of broader application testing.
