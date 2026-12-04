NATIVE QUALIFICATION · NO ACTIVATION

# Environment, isolation and integrity

## Authority and outcome boundary

Authority: `attached_assets/Pasted-PHASE-4N-D1-NATIVE-QUALIFICATION-QUALIFICATION-ONLY-NO-_1791363181570.txt`, read completely. This phase authorizes qualification, not production correction or activation. Its mandatory defect/unsafe-disposition STOP rule supersedes continued execution of the remaining matrix.

**PASS — private isolation established. Qualification stopped on the required nonfatal rollback-failure fault model.** Full D1 qualification is not complete. Report 04 distinguishes modeled transport input from genuine native PostgreSQL output; report 08 gives the final decision.

## Entry inventory

* HEAD: `374d4bee303d0b06aa446eb7c3223e901cca770c`.
* Working tree: clean.
* Tracked files: 2,762.
* Complete protected baseline: 3,203 per-path SHA256 entries.
* Earlier reports: 109. Existing memory files: 14.
* Schema manifest: two files under `lib/db/src/schema/`.
* Migration manifest: 83 files under `lib/db/migrations/`, including metadata.

Source/schema/installed hashes were captured before any qualification infrastructure was prepared. No live application's database identity/credentials were read. Production database identity is **NOT REQUIRED for this isolated fixture and deliberately not queried**; lack of production metadata is not substituted for isolation proof.

## Exact D1 and shared-bootstrap hashes

| Path | Entry = exit SHA256 |
|---|---|
| `artifacts/api-server/src/routes/sync.ts` | `37056b421ce5bf3f8d643e6bfd7b33d480d333858832f1dcf49a5751c924b982` |
| `artifacts/api-server/src/routes/ride.ts` | `68faf78f74c7474f1de050533f1317a0610906566650594a044ab6380ffaa968` |
| `artifacts/api-server/src/routes/garage.ts` | `7636d31763e025c217d0cfbdb7674ed3507414a28014712c927dd27ef3d6cfaa` |
| `lib/db/src/index.ts` | `49303a24012061d45cb8724cc3e8271d65028db89b78407fa2cbe496236cd64b` |
| `lib/db/src/schema/index.ts` | `f67750086ec20c836ea2a9abac0276b0ffba15930364cae533aaf17e75c7d8cc` |
| `lib/db/src/schema/rahal.ts` | `e79ef15bbfb684085af168e7d2440a2cf7cdd120b2a049b37854d5035d0698eb` |

Sorted manifest definition: for every file, `SHA256 + two spaces + relative path + newline`, concatenate in lexicographic path order, SHA256 the UTF-8 result.

| Entire subtree | File count | Entry = exit manifest SHA256 |
|---|---|---|
| `lib/db/src/schema` | 2 | `fd66be69d7cf1512ddfa50f294996c483818215c25439acba817952deda93576` |
| `lib/db/migrations` | 83 | `97e21a5c4c4c202f3e9b23b14729d6e07c9ff63642a5d9e19ec1126b73aec2d3` |

## Installed native stack

Node `v22.22.0`; PostgreSQL `16.10`, x86_64 Linux, clang 19.1.7; pg `8.22.0`; pg-pool `3.14.0`; Drizzle `0.45.2`; esbuild `0.27.3`; Express `5.2.1`.

Let D = `node_modules/.pnpm/drizzle-orm@0.45.2_@types+pg@8.20.0_pg@8.22.0/node_modules/drizzle-orm/`; G = `node_modules/.pnpm/pg@8.22.0/node_modules/pg/`; P = `node_modules/.pnpm/pg-pool@3.14.0_pg@8.22.0/node_modules/pg-pool/`.

| Installed source, entry = exit | SHA256 |
|---|---|
| D `node-postgres/session.js` | `cfcc5e8c5a4a8c02603905e8fad619981af13a42e3221b58e2878be0a4058855` |
| D `pg-core/session.js` | `57c3a206e679148757e97b2d41159091b4644e5c1aafdb7c01148fa4ce3b7d17` |
| G `lib/client.js` | `86cda0e1fda47e03d27dde65f10c7b9d597f7411f77ed853c8d27d5f150978a2` |
| G `lib/connection.js` | `5c17c585f307518f8369d6162d138c58eef1309128ad2fae2d6b315c8000234e` |
| P `index.js` | `6f304776edaabde2954cbf8c4366fa6d9512bfba0e408e78cc56b3c46c69d058` |

## Actual private database identity

```json
{"database":"phase4n_qualification","role":"qualification",
 "version":"PostgreSQL 16.10 on x86_64-pc-linux-gnu, compiled by clang version 19.1.7, 64-bit",
 "address":"127.0.0.1","port":38883,"observer_pid":5373,
 "data_directory":"/tmp/phase4n-EV5tBg/data","isolation":"read committed"}
```

Native binary directory: `/nix/store/bgwr5i8jf8jpg75rr53rz3fqv5k8yrwp-postgresql-16.10/bin`.

`initdb` created a new cluster with a synthetic role, local trust authentication and UTF-8. `pg_ctl` started it with a loopback-only listener, disposable port 38883 and short socket directory `/tmp/n4n-jQr0wg`. Database creation and all observer SQL used explicitly constructed private `pg.Client` configuration. Child environment was a whitelist, not inherited application credentials: private PATH/HOME/LANG, NODE_ENV=test, a publicly known fixture-only test-auth string and a private database URL through loopback relay port 39077.

The unchanged `lib/db/src/index.ts` constructed its actual Pool from that child-only URL. Default max 10; no reset, timeout, max=1 or pool replacement was introduced. Existing signed test identity in `artifacts/api-server/src/lib/authenticatedUser.ts:11–28` was exercised; no Clerk credentials/network, bootstrap/app entrypoint, published endpoint or workflow was used.

## Fixture limits and effective schema

The explicitly isolated qualification-only runner is `.qualification/phase4n/runner.cjs`. It bundles the actual sync router, actual shared DB bootstrap/schema and installed native libraries to `/tmp/phase4n-EV5tBg/callback.mjs` without altering their files or replacing callbacks/wrapper methods.

This is a **minimal blocking-gate schema**, not a migration-qualified clone of the whole application: synthetic `rahal_users(id)`; actual D1-compatible sync_operations columns, JSONB NOT NULL, owner FK and UNIQUE(owner_id,operation_id); sync_owner_state PK/FK/default fields. Native pg_constraint confirmed those definitions. The optional operation_hash column was absent; only the source's existing compatibility branch was exercised. Whole-domain/full-schema functional qualification remains **BLOCKED**, not inferred.

Private server parameters only enabled statement logging and a PID/timestamp prefix. No production configuration, package, source or schema/migration was changed.

## Preparation failures retained, not product retries

The same runner command, `node .qualification/phase4n/runner.cjs`, had three unsuccessful preparation runs before any target callback:

| Private artifact directory | Runner exit | Exact preparation failure |
|---|---|---|
| `/tmp/phase4n-BVU6wn` | 1 | CJS output rejected top-level await during bundle preparation |
| `/tmp/phase4n-9aQ8Vk` | 1 | CJS transformed import.meta and DB reexport initializer failed with ERR_INVALID_URL |
| `/tmp/phase4n-Yh5RrA` | 1 | Fixture read server.address() before listening, TypeError reading port |

All three clusters stopped cleanly. Only disposable fixture code changed: async entry wrapper, application-compatible ESM/builtin require banner, awaited local HTTP listening. No production callback/case was retried, and failed runner exits are not PASS. The fourth command completed with exit 0, **meaning the fixture successfully recorded the expected blocking counterexample, not that D1 passed**.

## Evidence and teardown

| Artifact | SHA256 |
|---|---|
| Isolated runner | `1af0da520c0d8e0d2a5a6aff58336bfd626dd2d16233ace405b7025df5972efc` |
| `/tmp/phase4n-EV5tBg/evidence.json` | `a86b2eaea72224bb9450c2d38624d030c903f2db5babf1a2a0fc67ecb0395fb9` |
| `/tmp/phase4n-EV5tBg/callback.mjs` | `fb733839dd93fc1edbb1a9ad2da4a371b75621142b5fafb50a7d3b27f33c6592` |
| `/tmp/phase4n-EV5tBg/postgres.log` | `a4db857ac56d74b63fda502cf0c6ea628b52facd23ab06cd81f9dffd92bc3752` |

Command completed; child exit 0. Native server logged fast shutdown and `database system is shut down` at 2026-10-07 09:01:37.325 UTC. No private cluster/callback process remains running. Disposable artifacts are retained for audit; teardown was not a production repair or pre-observation client reset. Runtime deprecated-punycode warning was diagnostic only.

Exactly eight phase reports are created. The isolated runner is the explicit qualification-artifact exception, not a ninth report. One existing memory note records the fault-model/evidence distinction; no previous report or production/test/schema/migration/Health/driver path changes. Complete exit comparison is in report 08.
