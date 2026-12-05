# Fresh bounded handoff verification

Run date: **2026-12-05 UTC**. These are fresh isolated checks, not a relabelling
of the earlier consolidation receipts. Raw credential-free command output is
retained in [handoff-evidence](handoff-evidence/). Scratch/install/bundle outputs
remain ignored; the small evidence text files are intentional documentation.

## Isolation, authority and source identity

Before edits, installs, builds or check launches:

- The platform assigned a background task copy. Replit documentation states
  background tasks run in isolated copies and do not alter Main until applied:
  https://docs.replit.com/core-concepts/agent/task-system.
  The docs do not specify runtime ID suffix semantics.
- Actual task runtime `REPL_ID`:
  `e0469e2b-4c13-4b94-ac4c-3e1f92019150:3fq24xzn`, distinct from original
  Development `e0469e2b-4c13-4b94-ac4c-3e1f92019150`.
  The platform's task isolation, not a sibling directory/branch alone, is the
  isolation basis. No original Companion runtime or workflow was operated.
- Working root `/home/runner/workspace` initially held the old Development
  checkout, sanitized origin
  `https://github.replit.internal/newjob215216-cmd/rahal.git`,
  branch `chore/dev-workspace-auth-hardening`,
  HEAD `425537e3885fd08a17a3d471e9fcddb477649e3f`,
  tree `6093e8bd7f97fb9eb50a2b7b01812b05a7ee1cff`.
  Staged/unstaged/untracked inventories were empty. Observed index SHA-256:
  `c27103ec53cc361fd5ad3fa84d4893f34e4d94a798b28d019ccad6e10881bb50`.
  It also had task-copy `main-repl` / `subrepl-shared` SSH remotes, gitsafe
  backup, and old origin refs. It was not reset, overwritten or used as target.
- A separate clone **inside that isolated runtime** was made at
  `/home/runner/workspace/handoff-target`, sanitized origin
  `https://github.replit.internal/newjob215216-cmd/rahal-new.git`.
  Latest remote `integration/unified-app` was reverified through Git and GitHub:
  `9dc3d2528491836f2ec71f1d002fb62ec2042126`, tree
  `284ce2c6107b7e700b7cf9f77274c6142006406d`.
  `integration/complete-source` was `998f45b2c26f1ebc328793bdc17794b533c5adb1`;
  implementation was one ahead, zero behind. PR #1 was open/unmerged, 20 files.
- Remote `handoff/developer-ready` was absent (`ls-remote` and GitHub 404).
  Clone initially clean; `git switch -c handoff/developer-ready` created it
  from the verified implementation head. Initial target refs were local
  implementation and `origin/integration/unified-app` at that head; handoff
  initially pointed there too. Observed target index SHA-256 after branch
  creation: `8018ba7bba476f27b44effdd5d49c279ae43985c54a9c95462f3d4383bf300d1`.
  Index hashes are observed metadata, not source fingerprints.

Controlling directive SHA-256 (supplied original files read in full):

- **Proceed with a bounded, isolated developer-handoff task**:
  `2a394612bd8e894184ef967411366678942d902673f30598dffea26b8724aafe`
- **RAHAL — Developer Handoff Preparation**:
  `3e8a28ac6dfc2af2ed361d8df7c59dc01aa6bac054af4a36fdaccd05550d9aee`

Earlier exported instructions and historical consolidation delivery targets
remain intact but do not override this later branch-specific authorization.

## Tool and command environment

Node `v22.23.5`, pnpm `10.26.1`, Linux x64. No runtime/toolchain replacement.
For checks below, command environment was constructed with:

```sh
env -i HOME="$HOME" PATH="$PATH" ...
```

No inherited app/provider/qualification secrets were passed. These checks are
ordinary development checks, not the official native qualified runtime.
Commands are from the consolidated clone root.

| Exact command (after environment prefix) | Fresh result / evidence |
|---|---|
| `CI=1 pnpm --dir rahal-development install --frozen-lockfile --ignore-scripts` | Exit 0, 1,647 packages; [output](handoff-evidence/install-api.txt) |
| `CI=1 pnpm --dir motorcycle-competition install --frozen-lockfile --ignore-scripts` | Exit 0, 1,563 packages; [output](handoff-evidence/install-frontend.txt) |
| `CI=1 node scripts/development.mjs build-api` (before repair) | Exit 0, esbuild output generated; [output](handoff-evidence/build-api-before.txt). Build success did not imply load success. |
| `node -e 'import("./rahal-development/.development-output/api/index.mjs")'` (before repair, no DB/keys) | Exit 1, `ERR_MODULE_NOT_FOUND`: Cannot find package `@google-cloud/storage` imported from actual relocated entry; [output](handoff-evidence/bundle-before.txt) |
| `CI=1 node scripts/development.mjs build-api` (after repair) | Exit 0; [output](handoff-evidence/build-api-after.txt) |
| `node scripts/handoff/bundle-probe.mjs` | Exit 0 **for scoped probe assertions**, not successful service readiness; [output](handoff-evidence/bundle-after.txt) |
| `CI=1 EXPO_PUBLIC_API_URL=http://127.0.0.1:15931 EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_aGFuZG9mZi5leGFtcGxlJA== EXPO_PUBLIC_WEB_ORIGIN=http://localhost:8080 node scripts/development.mjs build-frontend` | Exit 0: location compilation + Expo web export; [output](handoff-evidence/build-frontend.txt). Key is synthetic, encodes `handoff.example$`, not a real tenant. |
| `node --experimental-strip-types --test scripts/development.test.mjs motorcycle-competition/artifacts/rahal/lib/runtimeConfig.test.ts` | Exit 0, 13/13 passed; configuration refusal/precedence and command plans; [output](handoff-evidence/compat.txt) |
| `CI=1 node scripts/handoff/tooling-probe.mjs` | Final exit 0; [output](handoff-evidence/tooling.txt), limitations below |
| `CI=1 timeout 25s pnpm --dir motorcycle-competition --filter expo-location exec expo-module test --listTests --runInBand` | Exit 1 (nested command 254): `Command "jest" not found`; [output](handoff-evidence/jest-discovery.txt). No product Jest pass claimed. |
| `node scripts/development.mjs api` with no configuration | Expected exit 1, `DATABASE_URL is required. See docs/DEVELOPMENT.md.`; no child service started |
| `node scripts/development.mjs frontend` with no configuration | Expected exit 1, `EXPO_PUBLIC_API_URL is required. See docs/DEVELOPMENT.md.` |
| `node scripts/handoff/preservation.mjs` | Exit 0, full tracked export path inventory + sole changed export path; [output](handoff-evidence/preservation.txt) |
| `node --check scripts/handoff/*.mjs` | Each file checked separately in shell loop; all parsed |
| `git diff --check` | Passed for outgoing changes |

## Generated entry: loading versus service startup

`index.mjs` statically imports `@google-cloud/storage`, `@aws-sdk/client-s3`
and `@aws-sdk/s3-request-presigner`. The root Development package declares none
of these; launching from the API cwd does not change ESM ancestor resolution.
The repair adds only a generated relative `node_modules` symlink to the owning
API package for opt-in development builds. No default production build,
dependency declarations, provider adapter or runtime guard was changed.

The probe resolves, from the actual output entry:

- `@google-cloud/storage` **8.4.0**
- `@aws-sdk/client-s3` **3.1145.0**
- `@aws-sdk/s3-request-presigner` **3.1145.0**

It then launches that **generated entry**, not `src/app.ts`:

1. No DB configuration: expected exit 1, `DATABASE_URL must be set. Did you
   forget to provision a database?` — module resolution succeeded first.
2. Synthetic DB `postgresql://handoff:synthetic@127.0.0.1:1/handoff`, port 15931:
   entry reached `Server listening`. Parent probe requested `/api/healthz`
   (200 `{"status":"ok"}`) and `/api/readyz`
   (503 `{"status":"not_ready","code":"NOT_READY"}`), then terminated child
   with SIGTERM. Immediate cleanup/recovery workers attempted DB access;
   Node outbound transport denial refused them and existing errors were
   retained. No successful DB operation or provider interaction occurred.

`unshare -n true` was attempted as a containment prerequisite and returned
`unshare: unshare failed: Operation not permitted`. No privilege bypass was
attempted. The checked-in test-only preload denies net/socket/TLS, DNS,
datagram, fetch and child-process outbound paths; it leaves the real listener
and production guards intact. This is **Node-level containment**, not a claim
of OS-level network isolation. Only known generated application code was run,
with no real credentials or data. It is never a production launch technique.

The API root launcher itself was checked for plan/configuration refusal; its
successful real test-tenant/database startup was not possible without those
prerequisites. Header/token forwarding and a listener are not authentication.

## Frontend launch

Temporary workflow **Isolated handoff frontend check** ran only the target:

```sh
cd /home/runner/workspace/handoff-target
env -i HOME="$HOME" PATH="$PATH" CI=1 BROWSER=none \
  EXPO_PUBLIC_API_URL=http://127.0.0.1:15931 \
  EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_aGFuZG9mZi5leGFtcGxlJA== \
  EXPO_PUBLIC_WEB_ORIGIN=http://localhost:8099 FRONTEND_PORT=8099 \
  node scripts/development.mjs frontend
```

Metro opened 8099; HTTP `/` returned 200. Browser snapshot mounted
“Preparing RAHAL / Loading…” with no signed-in verification. A synthetic key
and no running usable backend cannot establish a successful app session.
Optional React Native DevTools failed loading `libglib-2.0.so.0`; the listener
remained up. Expo announced patch availability; no upgrade was made.
[Workflow output](handoff-evidence/frontend-start.txt).
The temporary workflow was removed after the check. Original inherited
workflows were not restarted, used as evidence or changed.

## Actual TypeScript and tooling contexts

Frozen install retained these distinct **actual** resolutions:

| Consumer/context | Actual TypeScript |
|---|---|
| Companion root | 5.9.3 |
| Companion app `artifacts/rahal` | 6.0.3 |
| Development root | 5.9.3 |
| Location package / `expo-module` tsc launcher | 5.9.3 (`pnpm ... exec tsc --version` also confirmed) |
| `expo-module-scripts` 56.0.3 module context | 5.9.3 |
| `orval` 8.33.0 and `@orval/core` module contexts | 5.9.3 |
| `ts-jest` 29.4.13 | 6.0.3 |
| `typedoc` 0.28.20 | 6.0.3 |

The lockfile snapshot labels for Orval/Expo/ts-jest/TypeDoc moved from 5.9.3
to 6.0.3 during consolidation. A peer-labelled pnpm directory is **not proof**
of the compiler resolved by each consumer. Missing direct TS links fall back
through the independent workspace root. The original build/module compiler
uses `pnpm ... tsc` from the location package; it actually selected 5.9.3.
No lockfile, TS policy or dependency version was changed in this handoff.

Inspected consumers:

- `lib/api-spec/package.json`: `orval --config ./orval.config.ts && node
  ./repair-zod3.mjs && pnpm -w run typecheck:libs`. The config cleans and writes
  checked-in API clients/validators. That exact source-owning command was
  deliberately **not run**.
- The focused probe loads the actual config and local spec, redirects both
  output workspaces into ignored scratch, disables formatting only, and runs
  Orval with `throwOnError`. Both projects generated successfully. Orval warns
  about existing `CatalogResolution.configuration` nullable reference syntax,
  normalizing it in scratch; the source spec was not “fixed” without authority.
  Zod repair and broad generated-contract typecheck remain unrun.
- `expo-module-scripts` source build was exercised by the frontend build.
  Its test command delegates to `pnpm jest`; discovery failed because no Jest
  executable is declared/available in that context. No compiler regression
  was proven. Do not add arbitrary Jest dependencies to claim success.
- ts-jest peer range includes TS `<7`; TypeDoc declares `6.0.x`. A ts-jest
  synthetic TS export transform succeeded and TypeDoc converted a tiny TS
  fixture using their actual TS 6.0.3. ts-jest diagnostics were disabled for
  this transform-only check. These are narrow tooling checks, not product
  test/typecheck passes or full API documentation.

### Preserved failed diagnostic attempts

- Initial composite clone/inspection shell returned 1 because it also tried
  to read a nonexistent optional `artifacts.toml`; cloning itself succeeded,
  and the clone identity/status were separately verified. No install depended
  on that optional file.
- Initial tooling harness passed a multi-project map to Orval's single-project
  programmatic API and got `Error: Config requires an input.`
  [Exact output](handoff-evidence/tooling-attempt1.txt). Corrected only the
  new diagnostic helper to iterate projects. Final scoped probe passed; no
  application/config/contracts were changed for this diagnostic mistake.
- Bundle resolution failure, blocked namespace creation, missing Jest and
  optional DevTools library failure are recorded above, not hidden as passes.

## Preservation

Fresh comparison against implementation HEAD retained all **105,823** exported
tracked paths: **2,732 Companion**, **103,091 Development**. No deletions,
renames or mode changes; **only API `build.mjs`** differs within exported trees.
The other **105,822** export paths, including historical manifests/evidence,
protected Health/P2.12 source, native inputs, tests and both lockfiles, are
outside that sole diff. [Reproducible probe and hashes](handoff-evidence/preservation.txt).

The completed earlier review's six-file remote hashes matched the committed
receipt. The fresh probe retains the five unchanged hashes and records both
the original implementation build-script hash and this repaired descendant.
It does not rewrite `docs/PRESERVATION.md` or any historical manifest.
This is Git-path/blob preservation evidence, not remote archival completeness
or proof that excluded historical external archives were uploaded.

## Secret check and explicit unrun areas

`env -i HOME="$HOME" PATH="$PATH" TMPDIR="$PWD/generated-artifacts" node scripts/handoff/secret-scan.mjs`
checks outgoing files (including these guides/probes/evidence) and fresh
API/web build outputs with pinned, checksum-verified **Gitleaks 8.26.0**.
Matched values are never printed; its metadata-only report stays in ignored
scratch. See the separate [scan receipt](handoff-evidence/secret-scan.txt).
The initial scanner bootstrap failed with `EXDEV: cross-device link not
permitted` while renaming its verified executable from `/tmp` into workspace
cache. [Exact output](handoff-evidence/secret-scan-attempt1.txt).
Setting `TMPDIR` to the already ignored workspace scratch directory kept the
download temporary file on the same filesystem; no exported scanner code,
rules or dependency policy was changed.

The first completed raw scan reported five matches (raw exit 1): four uses of
the explicitly synthetic public build key and one OAuth `AccessToken` /
`RefreshToken` enum identifier in bundled third-party code. These are not real
credentials. Once the scanner probe included validation of those enum
identifiers, its own validation expression produced a sixth match; its exact
bounded enum-span hash was also reviewed as non-secret. The probe retains the raw findings, removes only the known
synthetic key from each bounded matched span and rescans the residual, and
allows only the exact reviewed enum-span hash. Any other match remains
unreviewed and fails. No blanket rule, line or file suppression was added.
Unchanged archives/history, installed third-party dependencies, comprehensive
SAST/privacy analysis and broad vulnerability remediation are outside this
focused accidental-secret scan; no full security certification is claimed.

Not run: successful configured/authenticated/database-backed service workflows,
schema creation/migrations, real Clerk sessions, account deletion, live storage
or providers/R2, broad E2E/hosted CI, iOS/Android/prebuild/device qualification,
full historical completeness or production readiness. **U2 OPEN; U3/U4 inactive.**
