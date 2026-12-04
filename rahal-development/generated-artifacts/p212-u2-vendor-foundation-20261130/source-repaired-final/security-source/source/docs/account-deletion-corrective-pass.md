# Account deletion — targeted corrective pass

## 1. Scope and disposition

This report implements the later **BUILD — TARGETED ACCOUNT-DELETION CORRECTIONS** brief, not the original Health architecture-audit assignment. It describes the isolated task workspace only. It does not authorize Main, deployment, publication, Git mutation, reconciliation changes, source detachment, B1, B2 or complete erasure.

**Bounded corrections are ready for independent adversarial review**, subject to the limitations below. They are not production, store, real-Clerk or authenticated-UI qualification. Account-level `COMPLETED` remains unavailable. F1 remains non-authorizing; B1 remains PARTIAL; B2 remains separately unauthorized; Health V9/H4 remain OPEN. H2 and H0–H20 are not redefined.

Earlier materials are not rewritten:

- `docs/account-deletion-first-lifecycle.md`
- The existing independent review/probes under `generated-artifacts/account-deletion-review/`

New evidence lives under `generated-artifacts/account-deletion-corrections/` (abbreviated **evidence/** below). These are ignored generated outputs, not deployment payloads. Only disposable native PostgreSQL, synthetic identities/media and mocked provider/storage transports were used. No existing workspace/qualification/production database was migrated or queried for these checks.

## 2. Original findings and corrective behavior

### A. Express route consistency

`middlewares/accountDeletion.ts:8–34` classifies `req.path` after lowercasing and removing trailing slashes; query strings are not part of that path. Resource IDs are not changed in the actual request. This agrees with the mounted non-strict, case-insensitive Express routing used here.

Optional AI/storage/map operations are not exempt just because they are GET/HEAD. Effectful authenticated GET families—motorcycle/garage access reconciliation, billing, ride, passport and sale/public-share handlers—are classified explicitly. Existing deletion/bootstrap and transfer-resolution paths remain separate. Pure deletion-status and sync-pull reads remain accessible. This is conservative at route-family granularity: it does **not** promise that every otherwise-pure endpoint inside a blocked family remains accessible.

Mounted-application tests cover mixed/upper case, trailing slash, query strings, GET, HEAD, `/sync/mutate`, conversation creation and generic ticket creation. No provider dispatch is necessary to reject these requests. Anonymous public views are not silently removed; retained shared/public data is not represented as erased.

Health calculation/authorization modules are unchanged. Pending-deletion gating blocks newly admitted effectful Health GETs; it does not stop or retroactively roll back a Health handler already admitted before acceptance.

### B. Writes and truthful conversation receipts

`lib/accountDeletionState.ts:4–36` reuses `sync_owner_state`—not a global mutex or a new dispatch-reservation system. `lockGarageOwner` can request a protected-write deletion recheck **after** taking that existing owner lock. Actual non-probe sync mutation/clear transactions do the equivalent check under their existing lock.

Acceptance and processing take the sync-owner lock **before** the account row (`lib/accountDeletion.ts:37–64`). Protected writers retain their owner lock to transaction end. Therefore either a protected write finishes before acceptance, or acceptance wins and the write rejects; an earlier middleware admission is not retained permission.

Conversation creation, user-message persistence and final reply/audit persistence recheck under the owner lock. New credit-account setup and credit commitment are protected; refunds and pre-existing reservation recovery are not indiscriminately disabled. Generic upload ticket/completion transactions recheck before requesting a new ticket or changing claims. Tickets created before acceptance are not recalled and may remain valid until their existing expiry.

Real HTTP race tests queue acceptance first behind a held PostgreSQL sync-owner row, then queue an already-admitted conversation/upload/sync mutation. After release, acceptance returns 202, each writer fails, conversation/claim counts remain zero and the sync nickname does not commit. PostgreSQL `pg_stat_activity` lock waiters establish the schedule; no in-memory lock substitutes for database serialization.

The selected H2 offline replay policy is unchanged for normal accounts. Deletion-pending writes are deliberately denied. The old nonexistent `/sync/push` test was corrected to `/sync/mutate`; a real admitted `/sync/mutate` race is also exercised.

### C. Optional provider start, not merely a preflight check

`startAccountDispatch` invokes the transport-start function while holding the same owner boundary as acceptance, then returns a **plain envelope containing its response promise**. The transaction commits without waiting for the provider response. Synchronous initiation is serialized; response delivery is not held under a database transaction.

Conversation AI is checked after asynchronous retrieval and bounded-context preparation. The production `OpenAIProvider` also supplies the SDK a guarded `fetch`: dynamic integration import and SDK preparation happen before that last transport guard. SDK retries are disabled on this guarded client. A high-level test double is fenced too. OpenMeteo fetches, authenticated map transports and the non-scanner vision/transcription OpenAI clients use the same transport guard. Existing purpose-specific Smart Scanner consent/admission and scanner upload transport code are unchanged.

Evidence includes:

1. An actual authenticated chat loads private history, pauses at retrieval, deletion accepts/processes conversations, then the chat resumes: HTTP denial, provider invocation count **zero**.
2. The production adapter with the genuine OpenAI SDK, synthetic credentials/origin and intercepted native fetch pauses at its dispatch guard: deletion wins, permission is checked once, native transport count **zero**. No integration credentials or live provider are used.
3. An actual chat whose fake dispatch has already started permits deletion acknowledgement while the provider response remains pending. Its late reply cannot recreate messages. A separate start-envelope check also proves acceptance does not wait for the response.

Previously transmitted data cannot be recalled. A response started before acceptance may arrive later; application persistence is denied and reserved credits follow the existing refund path. Provider retention, deletion APIs, backups and transmission ambiguity are not resolved. SDK/transport initiation is qualified with the installed SDK and mocked transport, not with a real network provider.

### D. Exact, durable cleanup accounting

`0067_deletion_cleanup_candidates.sql` adds only the selected cleanup-candidate set, keyed by `(request_id, object_path)`, and backfills existing linked jobs. It is **not** a personal-data classification/privacy-review ledger. The earlier lifecycle migration and cleanup worker are unchanged. This additive migration must accompany the code; it was applied only in disposable fixtures here.

Processing preserves every expired, unused selected claim path in that set before attempting enqueue. Invalid references are retained rather than silently removed by the enqueue filter. Later claim removal—such as an existing ownership lifecycle removing private claim metadata—cannot make an unresolved candidate disappear on retry.

Completion requires all selected candidates to have correctly owner-scoped linked jobs, no invalid/unlinked candidate, and jobs in `COMPLETED` with non-null `completed_at`. Pending/processing jobs mean WAITING; invalid, missing, wrong-scope, terminal failure or malformed success receipts mean BLOCKED. Claim metadata is removed only for a valid canonical private upload path with an appropriately scoped successful receipt, still expired and unconsumed.

The existing worker still performs its existing live-reference checks and is fail-closed on uncertain references. A live motorcycle image reference prevents deletion, leaves `LIVE_REFERENCE`, retains metadata and keeps the category WAITING. Scheduling, missing database rows and fabricated metadata absence are not storage-erasure receipts.

Disposable tests cover missing-job insertion, invalid legacy paths, a wrong-owner success job, candidate survival after metadata disappearance, pending jobs, terminal failure, `COMPLETED` without a timestamp, worker-written successful receipts and a live reference. Actual deletion is mocked; the tests establish receipt/accounting behavior, not physical live-provider erasure.

### E. Trashed-current-owner recovery

The existing restore endpoint accepts an explicit `deletionRecovery: true` only for an account with its own pending deletion request. Within its original owner lock it still requires current `motorcycles.owner_id`, a trashed row, matching revision, unexpired recovery period and existing garage capacity. Its existing restoration, sync-change and audit behavior is retained (`routes/garage.ts:754–790`).

No transfer is automatic; ownership events, manufacturer sources and shared history are not detached/deleted. The gate exception matches only POST restore with that exact boolean. A general motorcycle PUT carrying the same flag is still rejected.

Deletion status exposes the authenticated current owner's recoverable trashed IDs/revisions/models in the same status query. The account panel offers an explicit localized restore action using the existing restore endpoint. This makes restoration available without relying on the blocked ordinary garage GET. It does not add a new ownership-transfer UI or bypass existing transfer authorization.

Tests cover current owner, historical owner, non-owner, another owner's unrelated trashed bike, no pending request, omitted explicit flag, already restored, stale revision, expired recovery period, attempted general-write bypass, and successful creation of an existing transfer credential after restore. The other owner's bike remains trashed and ownership remains with the restoring owner. Full signed-in restore-to-transfer UI operation and production capacity combinations remain unqualified.

### Status/failure and freshness safeguards

Processing uses a savepoint **inside the retained owner/request locks**. A failing attempt rolls back its work and records FAILED before releasing those locks; it cannot subsequently overwrite a successful queued retry. A real PostgreSQL trigger/sequence makes exactly one deletion fail while a second resume runs concurrently; the final status is BLOCKED, with no stale error and the conversation operation completed.

Status is one SQL statement with JSON aggregation of operations and recovery metadata (`lib/accountDeletion.ts:14–28`), not independently read request and operation generations. The returned state may reflect a later completed retry, but the statement is one database snapshot.

Freshness now requires a nonempty session ID and an exactly two-element finite numeric `fva` tuple; the existing first-factor age bound is preserved and the second value must be at least -1. Missing, truncated, extra, string/nonfinite and invalid-negative tuples fail closed. This is narrow local contract validation, **not** tenant session/reauthentication qualification.

## 3. Changed/new files and affected invariants

Paths below are relative to the repository. API paths use prefix `artifacts/api-server/src/`.

| File | Exact bounded purpose |
|---|---|
| `lib/accountDeletionState.ts` (new API module) | Authoritative lookup/denial, existing owner-lock acquisition, short transport-start transaction and fetch wrapper. |
| `lib/accountDeletion.ts` | Ordered acceptance/processing, one-statement status, locked savepoint failure, durable candidate reconciliation and narrow recovery metadata. |
| `lib/accountDeletionIdentity.ts` | Session-ID and two-value finite freshness tuple validation only. |
| `lib/garageAccess.ts` | Optional protected-write recheck after the existing sync-owner lock; default remains unprotected for unrelated readers/recovery. |
| `middlewares/accountDeletion.ts` | Express-consistent path classification and narrow recovery exception. |
| `routes/ai.ts` | Locked conversation/message/reply guards; post-retrieval and actual transport admission; pending-deletion errors remain denials. |
| `lib/aiGrounding.ts` | Optional typed dispatch callback in the provider interface; no prompt/scoring redesign. |
| `lib/openAiProvider.ts` | Guard the SDK's fetch invocation and disable SDK retries on that guarded client. |
| `lib/aiCredits.ts` | Deny new account setup/commit under pending deletion; preserve refund/recovery value paths. Replay-response text is not erased. |
| `routes/aiMedia.ts` | Guard non-scanner vision/transcription transport starts; no scanner permission relaxation. |
| `routes/map.ts` | Request-scoped guarded authenticated map fetches; anonymous provider behavior is not redesigned. |
| `routes/storage.ts` | Locked generic ticket/completion checks and explicit 423 handling for deletion denials. |
| `routes/sync.ts` | Recheck actual mutation/clear final transactions under existing owner serialization; probes remain rollback-only. |
| `routes/account.ts` | Username mutation and migration rechecks under their existing transaction boundaries. |
| `routes/garage.ts` | Protected ordinary sync-owner writes; separately checked explicit restore using the original ownership/capacity/revision/audit contract. |
| `routes/components.ts` | Protected write use of its existing owned-bike locker, without component algorithm/authority changes. |
| `routes/history.ts` | Protect manual history-event creation under its existing owner transaction. |
| `routes/maintenance.ts` | Protect the existing maintenance route locker; no calculation changes. |
| `routes/ride.ts` | Protect final, non-probe ride writer transactions; no mileage-authority changes. |
| `routes/passport.ts` | Guard owner-scoped share/preview transactions; anonymous public-access accounting is not blanket-disabled. |
| `routes/saleListing.ts` | Guard owner-scoped create/update/transition transactions; public/accounting behavior is retained. |
| `test/accountDeletion.integration.test.ts` | Replace nonexistent sync-push route with real sync-mutate coverage. |
| `test/accountDeletionCorrections.integration.test.ts` (new) | Thirteen focused real-PostgreSQL correction tests, deterministic barriers, mocked external transports. |
| `artifacts/rahal/lib/accountDeletion.ts` | Add typed recovery metadata and explicit restore request helper. |
| `artifacts/rahal/app/account.tsx` | Explicit owner-directed restore affordance in the deletion panel; no automatic transfer. |
| `lib/api-spec/openapi.yaml` | Describe recovery metadata, explicit restore flag and restore denial. |
| `lib/db/migrations/0067_deletion_cleanup_candidates.sql` (new) | Durable selected candidate accounting and existing-link backfill only. |
| `lib/db/migrations/meta/_journal.json` | Register only the additive candidate migration. |
| `docs/account-deletion-corrective-pass.md` (new) | This report; earlier reports remain unchanged. |
| `.agents/memory/api-scoped-typecheck.md` | Record that `--noEmit` still writes incremental caches; give future verification passes separate cache paths. |

`evidence/integrity.json` lists each changed baseline path and before/after SHA-256, new deliverables, every generated evidence/build file's path/size/hash, missing-file results and protected-file comparisons. The generated directory includes baseline, commands, logs/exit files, isolated compiler config/caches, restoration-attempt evidence, integrity script/manifest, mobile web export and the disposable smoke scripts/capture. Generated caches and bundles are not application source or additional authority features.

## 4. Focused commands and results

Working directory: repository root. Toolchain: Node **v22.23.4**, pnpm **10.26.1**, Vitest **3.2.7**, PostgreSQL **16.10**, API TypeScript **5.9.3**, mobile TypeScript **6.0.3**.

Successful final database command:

```sh
CLERK_TELEMETRY_DISABLED=1 DO_NOT_TRACK=1 bash scripts/test-scanner-consent-local.sh \
  src/test/accountDeletionCorrections.integration.test.ts \
  src/test/accountDeletion.integration.test.ts \
  src/test/ownership-transfer-privacy.integration.test.ts \
  src/test/scannerConsent.integration.test.ts \
  src/test/scannerUpload.integration.test.ts
```

**Exit 0; 5 files / 50 tests passed**, no failed/skipped tests in that command. Evidence: `pg-verified.log`, `pg-verified.exit`.

Separate targeted retained-contract command:

```sh
CLERK_TELEMETRY_DISABLED=1 DO_NOT_TRACK=1 bash scripts/test-scanner-consent-local.sh \
  src/test/phase1.integration.test.ts \
  -t 'covers the real PostgreSQL ownership transfer lifecycle and retention guard|retains immutable source history|replays a reloaded offline outbox'
```

**Exit 0; 3 passed / 23 skipped**, not a complete Phase 1 qualification. Evidence: `pg-retention.log`, `pg-retention.exit`. Do not call these two commands a single 53-test execution.

Type/build commands:

```sh
pnpm --filter @workspace/api-server exec tsc \
  -p ../../generated-artifacts/account-deletion-corrections/tsconfig-api.json --noEmit
pnpm --filter @workspace/rahal exec tsc -p tsconfig.json --noEmit \
  --tsBuildInfoFile ../../generated-artifacts/account-deletion-corrections/mobile-final.tsbuildinfo
pnpm --filter @workspace/api-server run build
CI=1 EXPO_NO_TELEMETRY=1 DO_NOT_TRACK=1 pnpm --filter @workspace/rahal exec expo export \
  --platform web --output-dir ../../generated-artifacts/account-deletion-corrections/mobile-web
```

Each exited **0**. Evidence: `api-types-final.*`, `mobile-types-final.*`, `api-build.*`, `mobile-build.*`. The API check preserves strict package options, includes the production app graph and new correction tests, and supplies package type roots; it is a **scoped** check, not a claim that unrelated existing fixtures pass a full repository check. Expo export is a web bundle build, not a native device/store build or an invocation of the custom deployment build script.

Earlier attempts are preserved rather than replaced:

- `pg-first.log/.exit`: 13 passed / 1 failed; sync race fixture initially omitted required `clearEpoch`, so its request failed validation before reaching the lock. Corrected to the real endpoint contract.
- `pg-second.log/.exit`: 14 passed across the earlier two-file scope.
- `pg-third.log/.exit`: 48 passed across the earlier four-file scope.
- `pg-combined.log/.exit`: 49 passed / 1 failed; the additional live-reference fixture used `photo_url` instead of the existing motorcycle `image_url` column. Fixed the fixture, not the worker.
- `pg-final.log`: launch failed without a completed runner/exit record; no pass is claimed.
- `types-first.*`: successful initial scoped check, with the cache-side-effect exception below.

No broad Health/H4 qualification or security scan was run or claimed.

## 5. Database, concurrency and operational evidence

The runner creates a new native PostgreSQL cluster using a private Unix socket and creates/migrates fresh fixture databases. It unsets ambient external/qualification database and OpenAI targets, uses test-scoped authenticated identities and destroys the databases/cluster afterward. The retained-contract suite also exercises its existing fresh/repeated migration behavior. No existing application startup worker is started by these tests.

The concurrency tests exercise actual mounted HTTP handlers and actual PostgreSQL row locks/visibility. Held-lock barriers demonstrate admitted writes waiting behind acceptance. Trigger/sequence failure injection tests rollback/failure/retry ordering. The cleanup worker runs with mocked removal but real database claims, leases, reference checks and success/failure updates.

This does not qualify multi-process production deployment, connection loss during commit, indefinite pool starvation, all historical candidate backfills, large request batching or full end-to-end operational recovery. Candidate selection is durable, but processing remains the existing explicitly retried bounded slice; no new automatic coordinator is introduced.

The existing workspace services are not restarted against an unmodified workspace database: the new table has been migrated only in disposable tests. A separate disposable API smoke fixture is used for the public authentication-boundary capture. That capture cannot verify the signed-in mobile account panel.

Smoke command: `bash generated-artifacts/account-deletion-corrections/smoke.sh`. The first launcher attempt exited 254 because `tsx` is not installed (`smoke.log`); the corrected launcher uses the installed `vite-node` runtime (`smoke-second.log`). The disposable app served `/api/account/deletion` on port 8099 and the browser capture `api-auth-boundary.jpg` showed the expected HTTP 401 / `AUTHENTICATION_REQUIRED`, with no authentication bypass. The fixture was intentionally stopped afterward, not counted as an exit-0 test execution.

## 6. Protected-file integrity

Before the first edit, `evidence/baseline.json` captured SHA-256 for **4,208 explicitly named files**. This is the trustworthy pre-edit baseline, not a baseline invented after correction. `integrity.json` records comparisons and the exact covered paths; it does not claim to cover ignored files absent from that baseline.

The original first-lifecycle report, independent review/probe files, existing SQL migration files, Health/odometer calculation files and scanner consent/upload/cleanup-worker files in the protected comparison set remain byte-identical. The migration journal has the disclosed additive entry; earlier migration SQL is not rewritten. Authority-adjacent route files changed only for the documented pending-deletion boundaries and narrow restore path; their unchanged authority/calculation behavior is supported by the focused tests, not asserted from hashes of modified files.

Comparison result: **1,206 protected paths checked; zero mismatches; zero missing baseline files**. There are 26 changed baseline paths: 25 disclosed source/spec/journal/test paths and the disclosed generated compiler cache. New files and the project-memory addition are enumerated separately in the manifest and file map.

**Explicit generated-cache exception:** the first typecheck reused the earlier `generated-artifacts/account-deletion/tsconfig-api-scope.json`, which regenerated `generated-artifacts/account-deletion/api-scope.tsbuildinfo` despite `--noEmit`. This is not a review/probe execution log, but its pre-edit hash no longer matches. Read-only HEAD source reconstruction attempts were tested in the new evidence directory; neither candidate matched the baseline bytes, so no guessed cache replacement was made. `restore-cache.cjs`, `cache-restoration.json` and `reconstructed-cache.tsbuildinfo` preserve that attempt. Do not claim every historical generated byte is intact. Subsequent checks use the new pass's own cache paths.

No Git state, pending reconciliation, Main code, deployment, publication or task-history state was manually changed. The reconstruction script only reads HEAD and refuses to replace the cache unless the baseline hash matches; its `matches: false` result did not perform replacement.

## 7. Remaining personal-data and provider dispositions

- **AI credit replay records can retain assistant response text.** They were not erased or silently exempted; classification and precise authorized disposition remain required.
- Canonical motorcycle identity, manufacturer sources, shared history/evidence, ownership events, audit, consent and billing records were not deleted to make counts appear complete. Historical personal data is not a blanket retention exemption.
- Current ownership still needs the established transfer path; restore does not relinquish ownership or create an unowned motorcycle.
- Clerk identity deletion, external processor copies, backups, prior transmissions, billing obligations and device/local/offline copies remain unresolved. Accepted requests and withdrawn future consent are not erasure receipts.
- Request middleware does not automatically cover background workers, billing notifications, already queued work, anonymous public accesses or an already-admitted Health snapshot computation. Those existing recovery/accounting/read paths are not blanket-stopped or described as erased. The new guards apply to the specifically documented writer/dispatch boundaries, not to all possible future code paths.
- Scanner purpose/version consent and upload ownership/size/type/sealing/deadline security remain separate authorities. Passing mocked provider tests does not qualify actual provider deletion or a real Clerk tenant.
- The candidate table retains object references to support truthful unresolved cleanup accounting; it is not a retention-policy authorization or a mechanism to classify/delete arbitrary shared records.

Account-level completion is still forbidden by the original database check, and `deletionComplete` remains false. Required shared/profile/provider/identity/device categories still report BLOCKED; a private conversation category being complete cannot release the whole account.

## 8. Review readiness and explicit limitations

The bounded patch is ready for independent adversarial review against the listed evidence. In particular, review should challenge lock ordering in existing multi-owner/Scanner flows, SDK request preparation, response/commit loss, candidate ownership changes, capacity/recovery combinations and retained replay text.

Not qualified here: real-Clerk freshness/reauthentication, authenticated signed-in recovery/transfer screens, native devices, screen-reader/localization acceptance, live AI/map/weather/storage services, provider deletion, production migrations/rollout, Main, H4 or store readiness. The account-panel affordance builds/types successfully, but the authenticated UI was **not visually or interactively verified**.

Any existing reconciliation/completion guard must remain in force. This report is not permission to repair, abort, resume or bypass it. Formal task completion, if rejected by that guard, remains pending even though the bounded code/report is prepared.
