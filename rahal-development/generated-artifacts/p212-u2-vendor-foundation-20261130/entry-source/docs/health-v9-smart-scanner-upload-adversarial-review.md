# Independent adversarial review: Smart Scanner server upload correction

## 1. Scope, method and exact changed-file inventory

**Verdict: FAIL for the bounded correction's complete security contract.** The new canonical upload and receipt paths enforce substantial protections, but an alternate AI route accepts scanner-origin claims after acknowledged withdrawal, and the installed GCS SDK's upload wrapper can settle on cancellation while its underlying HTTP operation remains active. These are production-code issues, not merely missing live-provider qualification. A separate accepted-object integrity check is also missing.

This is a read-only review of the implementation, not a fix or a closure of Health. No application code, existing tests, migrations, previous reports, historical evidence, Git state, runtime database, Main application or deployment was changed by this review. New review-only probes/output are under `generated-artifacts/scanner-upload-adversarial-review/`; this document is a separate report. PostgreSQL probes used a newly initialized disposable Unix-socket cluster and real migrations. Storage/AI were mocked, except for a real installed GCS SDK cancellation probe whose authentication and destination were replaced with synthetic values and a loopback HTTP server. No live AI/storage or production database call was made.

The working-tree diff was initially empty: the correction already exists in the current repository snapshot. Read-only comparison of `HEAD^` with `HEAD` yields exactly the implementation inventory below. Every one of the 4,112 captured pre-edit baseline hashes matches the corresponding parent-tree blob, including the Unicode-named archive pointer when Git paths are decoded with NUL separators. This establishes a usable comparison base rather than assuming that an empty working-tree diff means “no implementation changes.”

`M` means changed relative to that verified baseline; `A` means absent from it and added by the correction. The review itself did not create these implementation changes.

| State | Exact file | Inspected change |
|---|---|---|
| M | `artifacts/api-server/src/app.ts` | Narrow binary-parser/content-type exception. |
| M | `artifacts/api-server/src/lib/objectStorage.ts` | Optional server-write delegation and validation. |
| M | `artifacts/api-server/src/lib/storage/r2Adapter.test.ts` | Scanner command/options/error assertions. |
| M | `artifacts/api-server/src/lib/storage/r2Adapter.ts` | Dedicated conditional server PUT. |
| M | `artifacts/api-server/src/lib/storage/replitAdapter.ts` | Dedicated nonresumable GCS write/pipeline. |
| A | `artifacts/api-server/src/lib/storage/replitScannerWrite.test.ts` | Mocked SDK stream contract/cancellation tests. |
| M | `artifacts/api-server/src/lib/storage/types.ts` | Optional `writeScannerObject` contract. |
| M | `artifacts/api-server/src/routes/aiReceipt.ts` | Require completed scanner-purpose claims; remove attached-legacy shortcut. |
| M | `artifacts/api-server/src/routes/index.ts` | Mount new router before receipt/media routers. |
| A | `artifacts/api-server/src/routes/scannerUpload.ts` | Ticket and binary PUT handlers. |
| M | `artifacts/api-server/src/routes/storage.ts` | Remove scanner signer alias; reject scanner generic completion. |
| M | `artifacts/api-server/src/test/healthIntegrityGate.integration.test.ts` | One completed scanner-origin fixture prerequisite. |
| M | `artifacts/api-server/src/test/scannerConsent.integration.test.ts` | Scanner-origin fixtures and zero-signer expectations. |
| A | `artifacts/api-server/src/test/scannerUpload.integration.test.ts` | Sixteen acceptance cases. |
| M | `artifacts/api-server/tsconfig.scanner-consent.json` | Include new route/tests, retain inherited strictness. |
| M | `artifacts/rahal/lib/privateUpload.ts` | Scanner branch before unchanged generic transport. |
| A | `artifacts/rahal/lib/scannerUploadTransport.test.ts` | Nine transport-contract tests. |
| A | `artifacts/rahal/lib/scannerUploadTransport.ts` | One-attempt authenticated upload orchestration. |
| A | `docs/health-v9-smart-scanner-server-upload-correction.md` | Previous implementation report, not edited. |
| M | `lib/api-spec/openapi.yaml` | New scanner ticket/PUT contract. |
| A | `lib/db/migrations/0065_scanner_upload_acceptance.sql` | Constrained purpose with generic default. |
| M | `lib/db/migrations/meta/_journal.json` | Append migration entry. |
| M | `lib/db/src/schema/rahal.ts` | Matching purpose declaration/check. |
| M | `scripts/test-scanner-consent-local.sh` | Include new acceptance/adapter cases. |

**Total: 17 modified baseline files and seven added files.** This is the correction inventory, not a claim that these were uncommitted changes at review time.

## 2. Verified authorization boundaries and route/transition map

All paths below are under `/api`. Router order is `artifacts/api-server/src/routes/index.ts:34–41`; the app mounts it at `artifacts/api-server/src/app.ts:223–228`. Trusted identity is `artifacts/api-server/src/lib/authenticatedUser.ts:11–24`: production uses Clerk; test identities require signed headers in test mode; the existing developer identity is limited to the nondeployed development mode (`lib/developmentMockAuth.ts:8–15`, relative to the API source directory). This review did not fabricate a signed-in preview or qualify real Clerk authentication.

| Entry/transition | Source evidence | Actual boundary |
|---|---|---|
| `GET /account/consents/smart-scanner` | `routes/scannerConsent.ts:12–25` | Authenticated account, no-store; read-only persisted status. |
| `PUT /account/consents/smart-scanner` | `routes/scannerConsent.ts:7–10,28–39`; `lib/scannerConsent.ts:50–55` | Strict state/current-version input; server selects account and purpose; decision saved under account-row lock. |
| Latest decision → allowed | `lib/scannerConsent.ts:3–5,25–47`; `lib/db/migrations/0064_scanner_consent.sql:2–11` | Latest account decision by ID must be GRANTED with version `2026-10-25.1`; DB constrains the only purpose to `smart_scanner_external_ai_processing`. Absence, refusal, withdrawal and old version deny. Omitting a purpose filter from the read is not itself a bypass under this single-purpose DB constraint. |
| `POST /storage/uploads/smart-scanner/request-url` | `routes/scannerUpload.ts:37–68` | Auth, bounded image metadata, persisted consent/account lock, current access, random claim and object path; insert claim and cleanup in one transaction. Returns claim ID/path/expiry, never a provider URL. |
| `PENDING → REJECTED + consumedAt` on binary PUT | `routes/scannerUpload.ts:97–130` | Auth and UUID/header validation; locked current consent; exact owner, purpose, pending state, unused/expiry/MIME/size and motorcycle access. First transaction commits one-shot consumption before body reading. |
| Terminal marker → read/write/finalize | `routes/scannerUpload.ts:131–150` | Second READ COMMITTED transaction reacquires account lock and access; checks abort/expiry; bounded body and image validation; server write; update only a REJECTED, not-completed row. Success clears consumption and persists actual size, MIME, hash and generation. Response follows transaction completion. |
| `POST /storage/uploads/request-url` | `routes/storage.ts:17–34` | Generic signer remains available without scanner consent. Default purpose remains generic even if client supplies scanner-purpose/consent fields. This is deliberately not a general ban on uploading receipt-shaped bytes through other private features. |
| `POST /storage/uploads/complete` | `routes/storage.ts:37–83` | Exact owner/claim; rejects anything except generic purpose before idempotent completion; generation-seals generic objects. Cannot complete scanner claims. |
| `POST /ai/media/image` — primary receipt handler | `routes/aiReceipt.ts:75–120,135–160` | Auth/current access and initial persisted-consent check; completed, unexpired, unused scanner-purpose claim for exact account/bike/path; atomic consumption; independent locked consent check immediately before one no-retry OCR dispatch. |
| Duplicate `POST /ai/media/image` | `routes/aiMedia.ts:177–246,273` | Mounted after primary handler, which returns responses rather than falling through. Independently mounted duplicate checks scanner consent at line 190. It does **not** require scanner purpose/completed state, but currently only records/refunds UNAVAILABLE and has no provider call. Therefore no extraction bypass through this duplicate was found in its present implementation; it is unsafe to treat its claim predicate as a reusable scanner-processing guard. |
| `POST /ai/media/vision` | `routes/aiMedia.ts:282–292,302–365,377–403` | **Bypass: checks account/bike/path/unused/unexpired claim, but not purpose, completion or scanner consent. Calls OpenAI outside scanner-consent serialization.** Independent probe reproduced dispatch of a newly accepted scanner claim after WITHDRAWN acknowledgement. |
| Document/sound/transcribe/chat | `routes/aiMedia.ts:82–86,177–246,446–448`; `routes/ai.ts:679–711,1045` | Separate features, not an authorized scanner fallback. Document/sound generic handlers are unavailable rather than receipt extractors. Conversational vision is a real provider-dispatch path and thus cannot be dismissed as harmless “separate AI” when it accepts scanner claims. No claim is made that content classification can stop an owner copying the same pixels into an unrelated text/voice interaction. |
| Existing receipt replay, get, cancel, commit | `routes/aiReceipt.ts:109–114,135–137,193–277` | Replay returns an existing proposal, never new OCR; initial image replay still checks consent/access. GET/cancel/commit require owner and current ownership epoch but do not require a new scanner grant, because they operate on already extracted results. Commit is explicit owner confirmation with existing authority/mileage checks, not another media dispatch. |
| Private object GET | `routes/storage.ts:86–125` | Requires authorized attached reference/current access; generation check is passed for this read. A bare scanner claim is not alone an attachment granting generic object download. |

Here and below, `routes/...` and `lib/...` shorthand refers to `artifacts/api-server/src/` unless a full workspace path is given.

The client itself has no automatic generic/vision fallback: `artifacts/rahal/lib/privateUpload.ts:26–35`, `scannerUploadTransport.ts:12–30`, and `artifacts/rahal/app/(tabs)/ai.tsx:475–503`. `lib/api-client-react/src/custom-fetch.ts:368–418` attaches authentication and makes one fetch; it has no retry loop. The alternate vision defect is reachable through direct authenticated HTTP, independent of this well-behaved client.

New upload errors are fixed/allowlisted (`routes/scannerUpload.ts:25–34,151–155`), scanner adapter write exceptions are fixed (`storage/replitAdapter.ts:73`, `storage/r2Adapter.ts:87`), and OCR provider exceptions are sanitized (`routes/aiReceipt.ts:151–159`). Pino request serialization omits body/headers/query (`app.ts:125–147`) and logger redaction protects common sensitive error fields (`lib/logger.ts:5–18`). Known synthetic protected markers/Base64 are absent from the four inspected final logs. This is not a proof about every possible external SDK error; the unrelated vision error path still forwards errors with status/code (`routes/aiMedia.ts:433–442`).

## 3. Concurrency and withdrawal schedules

There are **two distinct locks**: consent uses `rahal_users ... FOR NO KEY UPDATE` (`lib/scannerConsent.ts:17–22`), while garage access uses `sync_owner_state ... FOR UPDATE` (`lib/garageAccess.ts:178–181`). New ticket/PUT transactions acquire consent/account first, then garage through `lib/scannerAccess.ts:9–28`. READ COMMITTED is explicit on both PUT transactions (`routes/scannerUpload.ts:118–149`). This is not a global mutex, reservation table or protected-operation retry.

| Schedule | Source-established result | Executed evidence / qualification |
|---|---|---|
| **A. Upload starts before withdrawal** | Merely starting PUT or committing the terminal marker does not guarantee admission. If transaction 2 gets the account lock and confirms grant first, it holds account + garage through read/write/finalization. Withdrawal waits. If withdrawal wins the transaction gap, transaction 2 denies. | Existing acceptance test `scannerUpload.integration.test.ts:142–159` observes an actual PostgreSQL lock waiter while the mocked write is held. Transaction-gap branch has source support, no direct barrier test. |
| **B. Withdrawal wins first** | Later account-lock acquisition observes WITHDRAWN and denies before body listeners/provider write; an already-issued ticket is not authority. | Existing cases `scannerUpload.integration.test.ts:75–83,155–159`. |
| **C. Upload deadline while withdrawal waits** | Timer aborts reader/provider signal. Handler awaits its adapter promise; transaction rollback then releases locks. With the existing abort-aware mock, terminal consumption survives. **Real GCS wrapper settlement is not underlying request settlement: see F-02.** | Existing deadline test `:184–197` completes around 30 seconds, then withdraws; it does **not** start withdrawal before timeout. Concurrent waiting withdrawal + deadline is a coverage gap, not an executed case. |
| **D. Storage failure/cancellation after admission** | Transaction 2 rolls back; transaction 1's REJECTED/consumed marker remains. Pre-issued cleanup remains. No upload retry. | Existing partial-provider failure `:162–170`, actual partial-body disconnect `:173–181`; real-GCS local transport probe qualifies the weaker cancellation behavior separately. |
| **E. Object written; completion/cleanup recording fails** | Claim-completion failure rolls transaction 2 back to terminal state. Cleanup was committed at ticket issuance, not appended after writing. If issuance cleanup insert fails, entire issuance rolls back and no ticket is returned. | Independent real-DB trigger fault after successful mocked write produced 503, terminal REJECTED/consumed, no completedAt, one pre-existing cleanup job, replay 409. A lost COMMIT response/process crash/connection disposition was not injected. |
| **F. Reuse after failure** | Canonical PUT rejects REJECTED/consumed claims. Generic completion rejects scanner purpose. Primary OCR rejects noncompleted scanner claims. | Existing failure replay and independent completion-fault replay both verify one write only. |
| **G. Two PUTs consume one claim** | Same owner/account lock serializes reads/updates. Second caller observes committed rejection or completion, not the old pending state. | Independent simultaneous HTTP PUTs returned 201/409 with exactly one mocked write. Existing suite only had sequential success replay. |
| **H. Admitted upload + new AI + withdrawal** | Canonical upload and OCR dispatch independently serialize on account. OCR initial setup uses garage lock, then releases it before dispatch's account lock. Work that obtains account before withdrawal may run; work after acknowledged withdrawal denies. No FIFO guarantee or instantaneous recall is established. **Vision does not join this ordering.** | Existing tests separately witness upload/withdrawal and direct `withScannerConsent`/withdrawal; no combined three-way route schedule. Independent vision probe demonstrates the exclusion failure. |
| **I. Decision changes before media reading** | Recheck inside transaction 2 closes the transaction gap. During body reading, withdrawal cannot commit/acknowledge because account lock is held; after withdrawal has committed, subsequent admission denies. | Source `scannerUpload.ts:131–140`; ordinary withdrawal-first test exists, no instrumented first-commit/second-lock barrier test. |

Locks leave the transaction on ordinary success/error through awaited Drizzle transactions; `finally` clears only timer/listener, not an abandoned upload promise. There is no catch-and-retry in the new route. However:

* A 30-second AbortSignal is not an end-to-end database deadline. `@workspace/db` uses a shared pool (`lib/db/src/index.ts:11,54`); default database configuration only provides connectionString (`lib/db/src/databaseConfig.ts:11–17`). Pool acquisition, transport failure, COMMIT/ROLLBACK and multiple individually bounded statements are not cancelled by that signal. The 5-second SQL settings (`scannerUpload.ts:21–24`) bound individual server statements/lock waits, not all request work. A timer expiring during the final update/COMMIT is not followed by another abort check before 201 (`:139–150`). Fail-closed admission is stronger than a wall-clock response SLA.
* Reverse ordering remains in the independently mounted duplicate image handler: garage first, then account (`aiMedia.ts:187–190`), versus new upload account first, then garage. A schedule with each holding its first lock can deadlock; PostgreSQL detection or the scanner's 5-second lock timeout breaks the cycle by failing a request. This is a source-established availability/ordering risk, not a demonstrated consent bypass in the normally mounted primary handler. No deadlock test was run and no broader deletion operation was exercised or changed.
* The existing OCR `withScannerConsent` helper itself sets no SQL/pool deadline (`scannerConsent.ts:62–69`); its real OpenAI operation is configured with no retries and a 30-second provider timeout (`aiReceipt.ts:37–42`). Do not generalize upload-specific limits to all account-lock users.

## 4. Upload validation, storage integrity and cleanup

**Before media reading:** for the canonical PUT spelling, JSON/form parsers are skipped (`app.ts:78–94`). Authentication and claim/consent/access checks occur before `readBody` subscribes to data (`scannerUpload.ts:118–136`). This is application-level body consumption, not a promise that a proxy/kernel receives zero bytes. The exemption regex is case-sensitive/strict about a trailing slash, unlike ordinary Express route matching; alternate spellings can encounter generic pre-auth JSON parsing or content-type rejection rather than this exact binary path. No alternate spelling was shown to cause an authorized storage write.

**Limits:** exact allowlisted MIME, positive numeric Content-Length and maximum 5 MiB (`scannerUpload.ts:103–109`); declaration must match claim (`:125–126`); reader counts actual bytes and enforces both declaration and MAX (`:71–94`). Unknown/chunked length denies. The existing signature/dimension validator checks JPEG/PNG/WebP header signatures and at most 25 million pixels (`aiReceipt.ts:57–72`). This is not a complete decoder, malware scan, authenticity certification or proof against all image polyglots.

**Target:** claim and `/objects/uploads/<random UUID>` are generated server-side (`scannerUpload.ts:52–57`). Service boundary validates the narrow private namespace and image/size/abort (`lib/objectStorage.ts:11,40–46`). No client-provided bucket/path or signed credential is forwarded. Namespace privacy ultimately also depends on real bucket policy/IAM; mocks do not establish it.

**Provider contracts:**

* Replit uses separate ADC-configured no-retry Storage client, nonresumable write, create-only `ifGenerationMatch:0`, timeout 10 seconds, and stores returned generation (`storage/replitAdapter.ts:51–73`). Existing mocked test checks these options but replaces the real SDK stream with a plain Writable (`replitScannerWrite.test.ts:5–23,31–43`). That mock cannot establish transport cancellation.
* R2 uses a separate one-attempt client, exact bucket/key/body/MIME/length, `IfNoneMatch:"*"`, abortSignal, and destroys the client (`storage/r2Adapter.ts:75–89`). Tests verify command/options and one call (`r2Adapter.test.ts:43–60`), not actual SDK transport cancellation, remote conditional enforcement or IAM. Null VersionId is preserved honestly; generic R2 completion's missing sealing capability is pre-existing and was not introduced by this correction.
* **Accepted-object identity is not rechecked for OCR.** Although upload saves hash/size/MIME/generation (`scannerUpload.ts:142–145`), OCR calls `file(objectPath)` without saved generation and never compares hash/actual length (`aiReceipt.ts:143–150`). `ObjectStorageService.file` already supports expectedGeneration (`lib/objectStorage.ts:53–60`), and attached-object GET uses it (`storage.ts:114–123`). Independent storage-substitution probe supplied a valid image with generation 2/different bytes against generation-1 claim; new OCR dispatched those replacement bytes. No client capability to overwrite a new scanner object was demonstrated: random server-only/create-only identity mitigates the attack, but is not the same as verifying the captured identity. R2's unversioned read (`r2Adapter.ts:104–126`) makes a byte-hash check especially important.

**Durable cleanup:** issuance inserts the claim and job in the same transaction before any provider work (`scannerUpload.ts:55–64`). SHA-256-of-path job identity, unique path/upsert, validated namespace and owner metadata are in `lib/privateObjectCleanup.ts:18–65`. Initial due time is claim expiry + 30 seconds, so failures are not necessarily immediately erased.

The worker's claim/lease and maximum-five-attempt lifecycle is `privateObjectCleanup.ts:6–9,78–106,149–186`. Reference probing covers all listed attachments and unexpired unused claims (`:118–147`); failures defer rather than delete. Default deletion calls `cleanupObject`, which independently locks tracked owners in sorted order, rechecks references and live claims, then deletes (`routes/storage.ts:127–159`). The redundant under-lock check matters; the worker's earlier query alone is not race safety. No new way to select/delete an unrelated object was found. Terminal worker failures/live references, provider uncertainty and old jobs already COMPLETED/TERMINAL do not imply eventual erasure; enqueue only reschedules existing PENDING jobs.

Transfer deletes the issuing owner's unconsumed claims (`routes/ownership.ts:525`), while acceptance rechecks current bike/access (`scannerAccess.ts:13–28`). Thus absence of an ownership-epoch column on the claim alone is not proof of a transfer/reacquisition bypass.

## 5. Migration and mixed-version compatibility

`lib/db/migrations/0065_scanner_upload_acceptance.sql:1–4` adds NOT NULL purpose with generic default and a two-value check. It does not upgrade old records. Existing primary key, unique object path, owner/bike FKs, owner-bike index, state/positive-size/checksum checks remain (`lib/db/src/schema/rahal.ts:990–1014`). ID lookup plus existing unique keys suffice for this single-claim route; no new purpose index or unique active reservation is required by the implemented predicate.

The migration does **not** enforce valid claim transitions, scanner-specific completed metadata, 5 MiB, matching MIME/hash, paired owner-bike ownership, current consent, or provenance of a direct SQL purpose change. Those are application trust boundaries. A database writer with sufficient privileges can forge scanner/completed rows; neither this migration nor the fixtures prove deployed issuer exclusion or least-privilege roles. The review's fixture-only completion trigger is not a proposed production migration.

Reapplication evidence means **migration-ledger replay**, not raw SQL idempotence. `phase1Harness.ts:59–68` runs the committed migrator twice; preserved backend log contains completed migrations and successful test footer. Independent probes also executed that apply/reapply chain against a new disposable database. Raw `ALTER TABLE ADD COLUMN` is not safe to rerun manually, and an upgrade populated with actual legacy rows was not separately rehearsed. No existing runtime DB was inspected or migrated.

Mixed-version behavior:

| Combination | Consequence |
|---|---|
| New client + old server | Old scanner issuance returns signed URL/object path, not required claimId/uploadPath. New transport rejects before PUT (`scannerUploadTransport.ts:21–24`), but the old server still minted the unwanted capability. No new guarantee while an old issuing replica is reachable. |
| Old client + new server | Ticket no longer contains provider URL; old direct-PUT client cannot complete the scanner flow. Intentional fail-closed incompatibility; no compatibility signer. |
| New server + migration absent | Purpose references in inserts/selects are invalid; scanner operations fail. Schema-driven generic claim operations may also fail. This is not a zero-downtime compatible rollout. |
| Migration installed + old server still reachable | New column defaults old writers' claims to generic, but old signer/receipt code remains old behavior. DB check alone does not fix a mixed replica fleet. |
| New client + migrated new server | Canonical path works within focused evidence, subject to the findings here; native Blob/header execution and live storage remain unqualified. |

**Minimal rollout prerequisite, not authorization:** fix the blocking findings first; install an authorized migration, exclude old issuing/processing servers, coordinate client cutover and retain the explicit legacy capability-expiry interval. Do not infer that any of this is installed.

## 6. Legacy signed-URL residual risk

The verified parent diff shows that `routes/storage.ts` formerly mounted both generic and scanner issuance paths to the same `storage.uploadUrl()` handler. Parent source called scanner consent once before signing. Current scanner path no longer invokes a signer; generic issuance deliberately still does.

The actual code requests a 900-second capability: Replit passes an absolute `expires_at = Date.now()+900000` (`storage/replitAdapter.ts:76–92`); R2 presigns with `expiresIn:900` (`storage/r2Adapter.ts:91–97`). The claim's DB expiry is a separately computed timestamp, not proof of a particular signed URL's provider-enforced expiration. No historical URL, signature timestamp, provider clock/policy, credential validity or live revocation was examined; actual surviving-URL expiry cannot be stated from this code alone.

Legacy/default-generic claims can still use generic completion if unused/pending/unexpired and metadata/sealing succeed (`storage.ts:47–76`); a completed generic receipt may be replayed. Completing/sealing does not revoke the original signed staging path. That is why generic cleanup delays staging removal, and a valid old signed capability could recreate staging after a deletion. The correction makes no provider recall/revocation claim.

Primary new receipt extraction blocks generic/legacy claims even if attached to maintenance (`aiReceipt.ts:80–87`), and independently blocks dispatch after withdrawal (`:151–160`). **This downstream guarantee is not complete across routes:** vision still accepts an unused, unexpired claim without purpose/completed/consent checks, including new scanner claims and eligible generic/legacy claims (`aiMedia.ts:342–355`). A newly accepted scanner object was independently dispatched through vision after withdrawal; an old signed URL was not exercised.

The new server-controlled upload guarantee applies to newly issued scanner claims handled by the new code, not old signed URLs, generic upload semantics or old server replicas. Regrant is new explicit authority; withdrawal is not recall of previously sent data.

## 7. Existing test and integrity evidence assessment

These are inspected historical executions, not rerun qualification:

| Reported command | Evidence under `generated-artifacts/scanner-upload-correction/` | Independent assessment |
|---|---|---|
| `bash scripts/test-scanner-consent-local.sh` | `backend-final.log`, `backend-final.exit` | Footer: eight files, **90 passed**, recorded exit 0. File breakdown: scanner upload 16, consent 15, R2 47, GCS 2, receipt 3, vision 2, voice 2, media cleanup 3. Counts match. |
| `bash scripts/test-scanner-consent-local.sh src/test/healthIntegrityGate.integration.test.ts src/test/storageHealth.integration.test.ts -t 'replays Scanner request\|rejects stale provider results\|requests a generation/upload ticket\|staging replacement cannot replace sealed bytes'` | `affected-existing.log`, `.exit` | Footer: **10 passed, 32 skipped**, two files, recorded exit 0. Not 42 executed passes. |
| `pnpm --filter @workspace/api-server exec vitest run --no-cache src/lib/privateHistory.test.ts` | `body-parser-regression.log`, `.exit` | Footer: **34 passed**, one file, recorded exit 0. Includes parser/history tests, not a new binary-route parser-variant test matrix. |
| `cd artifacts/rahal && node --experimental-strip-types --test lib/scannerUploadTransport.test.ts lib/smartScannerConsentPolicy.test.ts lib/privateUploadTransport.test.ts tests/ai-phase21-ux.test.ts` | `mobile-1.log`, `.exit` | TAP: **26 passed**, zero failed/skipped/cancelled, recorded exit 0. Nine new transport cases use injected transports, not a native device. |
| `pnpm --filter @workspace/api-server exec tsc -p tsconfig.scanner-consent.json --noEmit` | `api-types-final.log`, `.exit` | Empty stdout and recorded exit 0, consistent with successful scoped checking. No independently retained shell trace proves exact invocation; source config inherits rather than weakens strictness. |
| `pnpm --filter @workspace/rahal exec tsc -p tsconfig.json --noEmit` | `mobile-types.log`, `.exit` | Empty stdout and recorded exit 0; consistent with reported package-local check, same invocation-provenance limit. |
| `pnpm exec tsc -b lib/db/tsconfig.json` | `db-build.log` | Empty log, **no separate db-build.exit**. Previous report says command exit was captured in conversation; these filesystem artifacts alone do not establish that exit. Do not upgrade that statement into independent executed proof. |
| `pnpm --filter @workspace/api-server run build` | `api-build.log`, `.exit` | Named build script, output list and successful completion footer; recorded exit 0. Does not demonstrate live service behavior. |
| YAML parsing / `git diff --check` | Previous report; current diff check also exit 0 | No standalone preserved YAML parse transcript found in this directory. These assertions are not security proofs. |

`backend-1.log`/`.exit` retains the earlier **88 passed / two failed, exit 1** run. The two error locations are `/api/api` fixture URL construction and cancellation setup, consistent with the report; the later completed run is separate evidence, not grounds to erase the earlier failure.

**Fresh reproducible integrity comparison:** `generated-artifacts/scanner-upload-adversarial-review/integrity-check.cjs` recomputes SHA-256 from the supplied manifests and read-only Git blobs. Its `integrity-check.json` records:

* Original manifest: 4,112 entries; **4,095 identical, 17 changed, zero missing**, exact changed paths match section 1.
* Parent repository tree: 4,112 files; **zero mismatches against the captured original manifest**. No missing baseline was invented. An initial newline/quoted-path check falsely flagged the Unicode archive path; rerunning with `ls-tree -z` removed the representation artifact, not a content difference.
* Historical output manifest: **29 entries, all 29 identical**, zero changed/missing.
* Historical storage manifest: matches captured baseline and parent blob today. This substantiates restoration, not “never touched.” The prior test's regenerated manifest remains separately preserved as `affected-storage-new-manifest.json`.
* Current repository-tracked files match their current HEAD blobs; the implementation report and source/tests remain unchanged by this review. A newly authored review report is separate.

The script also records current hashes of correction-run outputs for future comparison. It does not retroactively prove their creation time or provide tamper-proof provenance. Separate scopes are not summed into a fictitious combined qualification run.

## 8. Ranked findings and minimal corrective recommendations

### F-01 — HIGH — VERIFIED DEFECT: scanner-purpose objects can bypass withdrawal through vision

**Evidence:** `routes/aiMedia.ts:342–355` loads/consumes any unused unexpired owner/bike claim; no purpose, status or scanner consent predicate. `:389–403` calls OpenAI without `withScannerConsent`. `routes/index.ts:39–41` mounts this real alternate route. Independent probe `probe.test.ts:80–95` accepted a new scanner upload, received WITHDRAWN acknowledgement, then POSTed its path to vision: HTTP 201 and exactly one mocked provider call.

**Impact:** server-issued scanner provenance is reusable as another AI dispatch authority after withdrawal. The canonical client choosing not to fallback does not protect direct HTTP callers. This is pre-existing permissiveness in a shared consumer, exposed by the new scanner-purpose contract; it is not newly added vision code and cannot be excused from the correction's “no alternate processing path” claim.

**Minimum remedy (proposal only):** exclude scanner-purpose and noncompleted/terminal claims from non-scanner consumers such as vision, or explicitly route scanner-origin operations through their required purpose/consent guard with account serialization immediately before dispatch. Preserve unrelated generic vision behavior. Audit all shared claim consumers by purpose, not just `/ai/media/image`. Add authenticated route tests for scanner COMPLETED, PENDING, REJECTED and generic claims across grant/withdrawal; no provider call on denied scanner reuse. No broader AI redesign is authorized here.

### F-02 — HIGH — VERIFIED DEFECT: GCS abort closes the wrapper, not its underlying upload request

**Evidence:** production `storage/replitAdapter.ts:64–73` awaits Node pipeline into GCS `createWriteStream`, then treats rejection/closure as settlement. Installed `@google-cloud/storage@8.0.1` `build/cjs/src/file.js:3528–3545` starts the authenticated simple request without exposing/awaiting its request handle through that pipeline. Its wrapper error/close teardown destroys internal streams (`file.js`, `createWriteStream`, around lines 1500–1540), but this is not equivalent to aborting the callback-owned HTTP request.

**Executed native SDK observation:** `gcs-cancellation.cjs:25–65` uses the exact installed nonresumable stream/options/pipeline pattern, with synthetic auth and a loopback HTTP destination. After `AbortError` and wrapper `closed:true`, the local response socket was **not destroyed**, response unfinished. Sending a later local HTTP success updated `file.metadata.generation` to `"123"` **after the pipeline had already rejected**. Command completed exit 0; output is `gcs-cancellation.log`. This is an SDK-transport probe, not an end-to-end authenticated route/provider test, and does not assert remote Google commit/deletion behavior.

**Impact:** cancellation at client disconnect or the absolute deadline can let route transaction 2 unwind/release the account lock while an application-originated HTTP operation is still active. The existing mock only observes a plain Writable closing. The terminal claim and cleanup intent prevent subsequent primary OCR authorization, but do not prove the required in-flight-operation termination or full 30-second bound. Data already transmitted is not retroactively recalled.

**Minimum remedy (proposal only):** use an upload primitive whose actual authenticated HTTP request is abortable and whose transport termination is awaited before releasing the account lock; include credential preparation as well as the upload request. Qualify with the installed SDK and a local held-response transport, not just a replacement Writable. Do not substitute a Promise.race or a longer cleanup delay for request disposition.

### F-03 — MEDIUM — VERIFIED DEFECT: OCR does not verify saved accepted-object identity

**Evidence:** saved hash/generation/size at `scannerUpload.ts:142–145` are ignored at `aiReceipt.ts:143–150`. Independent probe `probe.test.ts:97–114` substituted different valid image bytes and generation at the storage seam; OCR dispatched them and returned 201. Expected-generation API exists at `lib/objectStorage.ts:53–60`.

**Impact:** a changed provider object can silently change what gets processed relative to the server-accepted claim. Exploiting provider replacement by an untrusted client was **not** demonstrated; new random create-only server targets significantly reduce that possibility. This is a verified missing integrity enforcement boundary, not proof that signed PUT can overwrite a newly accepted scanner object.

**Minimum remedy (proposal only):** carry the claim's captured generation and checksum to the read; generation-pin/check where supported, and verify actual read size/MIME/SHA-256 against the completed claim for both providers before dispatch. Add replacement, wrong-size and wrong-hash tests. Fail closed where identity is unavailable rather than inventing R2 VersionId.

### F-04 — MEDIUM — VERIFIED LIMITATION: 30 seconds is cooperative, not an absolute database/response deadline

**Evidence:** `scannerUpload.ts:110–155`, default pool configuration `lib/db/src/databaseConfig.ts:11–17`, and final update/response ordering `scannerUpload.ts:139–150`. Existing report already distinguishes controls from a wall-clock SLA. Individual lock/statement timeouts do not cover pool acquisition, stalled client transport or all transaction disposition.

**Impact:** slow database acquisition/failure or finishing update/commit can outlast the timer; there is no verified universal withdrawal-acknowledgement latency bound. F-02 is the separate concrete GCS transport defect, not merely this documented limitation.

**Minimum remedy:** keep present claims explicitly limited; before qualification require bounded connection/transaction disposition and failure-injection evidence. Do not add a detached timeout race or unapproved retry.

### F-05 — LOW — VERIFIED LIMITATION: reverse lock ordering in the dormant duplicate image path

**Evidence:** `aiMedia.ts:187–190` acquires garage then account, versus scanner account then garage (`scannerUpload.ts:119,127,132–134`). PostgreSQL can break a two-request cycle; current ordinary routing uses the primary handler instead. No executed deadlock reproduction or unauthorized provider call was obtained from that duplicate.

**Impact/remedy:** independently mounting/reusing it can create avoidable request failures. Establish one consistent ordering or retire the duplicate guard before making it an active processor; add a two-lock barrier test. Do not claim deadlock-free behavior from current withdrawal tests.

### F-06 — MEDIUM — TEST COVERAGE GAP: important race/disposition branches remain untested

**Evidence:** existing sixteen acceptance cases `scannerUpload.integration.test.ts:75–197`; four independent probes described in section 9.

**Missing:** withdrawal exactly between transactions; a withdrawal already waiting when deadline fires; combined upload/dispatch/withdrawal schedule; issuance cleanup-insert failure; ambiguous COMMIT and lost connection/next-borrower disposition; request timeout during credential preparation; real R2 transport abort; scanner-purpose exclusion at every alternate consumer. Claim/cleanup fault and simultaneous-claim coverage were added only as separate review observations, not committed regression tests.

**Minimum remedy:** targeted disposable barrier/fault tests for those boundaries when implementation is authorized. Do not rerun B1/V2 or overwrite the historical manifest to obtain them.

### F-07 — MEDIUM — UNVERIFIED EXTERNAL BEHAVIOR: live storage, identity and UI

**Evidence:** adapters issue conditional/authenticated operations, but only mocks/local SDK transport were exercised. Prior screenshot shows “Preparing RAHAL,” not consent interaction (`docs/health-v9-smart-scanner-server-upload-correction.md:152–160`).

**Unknown:** actual IAM/privacy policy, live conditional create enforcement, provider retention/erasure, remote cancellation, distributed crash/failover, real Clerk sessions, native Blob Content-Length/MIME and signed-in rendering. **Minimum remedy:** separate authorized provider/native/UI qualification after defects are fixed. No live call or auth bypass is authorized by this review.

### F-08 — LOW — VERIFIED LIMITATION: evidence is stronger for test counts than every command's provenance

**Evidence:** section 7; empty `db-build.log` with no matching `.exit`; typecheck logs have separate exit markers but no retained shell trace; no standalone YAML parse log.

**Impact/remedy:** do not describe all ancillary command outcomes as independently proven from filesystem artifacts. Future runs should retain the expanded command, tool/compiler version, stdout/stderr and completed exit in a new output directory. This is an evidence-harness issue, not a demonstrated production bug or failed typecheck.

### F-09 — LOW — NO ISSUE FOUND WITHIN INSPECTED SCOPE: canonical one-shot authority and durable cleanup

**Evidence:** canonical gates in section 2, existing test footers, independent concurrent PUT and completion-fault observations. No generic-purpose claim reached primary receipt extraction; no failed canonical PUT became a completed/reusable claim in inspected schedules; cleanup existed before the failed write/completion.

**Recommendation:** preserve these protections while addressing F-01–F-03. This finding is deliberately limited to inspected paths, not a global approval of all claim consumers.

## 9. Independent executions, preservation and limitations

**Why extra probes were warranted:** existing passing suites did not exercise scanner-purpose cross-use through vision, saved-object substitution, concurrent PUTs for one claim, or successful write followed by DB completion failure. Mocked GCS Writable closure also did not answer whether real SDK HTTP work stops. These uncertainties materially affect the requested security contract; broad suites were unnecessary.

New isolated command:

```text
bash scripts/test-scanner-consent-local.sh --root ../.. \
  --config generated-artifacts/scanner-upload-adversarial-review/vitest.config.ts \
  generated-artifacts/scanner-upload-adversarial-review/probe.test.ts
```

Final result: **exit 0, four expected-observation probes passed**, `probe-3.log` and `probe-3.exit`. Passing here includes successful reproduction of two defects; it does **not** mean four security requirements passed. The harness mocks OpenAI before importing routes, provides a synthetic test-only key after the runner unsets ambient provider keys, and mocks storage methods. Real authentication checks use the existing signed test identity seam, not a real Clerk session. Migrations, HTTP routes, claim transactions, consent decisions and completion fault are real on the disposable database.

Earlier probe attempts are preserved: `probe-1.log/.exit` failed during collection because Vitest's mocks API required its canonical module import; no tests executed. `probe-2.log/.exit` completed fixture migrations but skipped all four cases because an overbroad OpenAI alias also rewrote `openai/uploads`. The exact-match alias corrected the harness; neither failed attempt is evidence of a product test failure or success. No historical file was restored or overwritten during this review.

Native installed SDK command:

```text
node generated-artifacts/scanner-upload-adversarial-review/gcs-cancellation.cjs
```

Result: **exit 0**, `gcs-cancellation.log/.exit`; local HTTP remained active and delivered late generation metadata after AbortError. The script uses synthetic auth and local destination rewriting, never provider credentials; it preserves actual SDK HTTP/stream behavior. This does not establish remote GCS semantics, R2 parity or process-crash behavior.

Reproducible integrity command:

```text
node generated-artifacts/scanner-upload-adversarial-review/integrity-check.cjs
```

Output retained in `integrity-check.json`; comparisons and limitations are in section 7. Read-only `git diff --check` returned exit 0. No broad test suites or typechecks/builds were rerun simply to reproduce already preserved successful output. No workflows were restarted: this review changed no runtime code. No new UI screenshot was taken because it cannot resolve signed-in/native behavior, and the prior startup screenshot is not UI verification.

## 10. Final verdict and unchanged program boundaries

**FAIL — bounded correction not ready for security sign-off.**

The canonical server-mediated upload removes newly issued scanner signed PUT URLs, checks persisted consent before application-level media reading, serializes canonical acceptance with withdrawal, and preserves one-shot failure/cleanup behavior in the exercised database schedules. Those gains are verified and should be retained.

However, F-01 demonstrates AI dispatch of a scanner-origin image after withdrawal through an alternate live route. F-02 demonstrates that the installed GCS upload wrapper's cancellation does not establish underlying HTTP termination, contradicting the claimed in-flight disposition guarantee. F-03 leaves the saved accepted-object identity unenforced at OCR. Passing existing tests does not outweigh these observations.

Minimal next action is a separately authorized correction for these findings, with targeted regression and native transport evidence; this review implements none of it. Migration/rollout, legacy capability expiry, real provider behavior and signed-in/native UI remain separate prerequisites. No instantaneous revocation, recall of transmitted bytes, complete privacy qualification or store compliance is claimed.

Formal task completion is not asserted; the existing reconciliation guard is not resolved or bypassed.

**F1 non-authorizing. B1 PARTIAL. B2 separately unauthorized. Health V9/H4 OPEN. H0–H20 and offline-owner policy unchanged. Main application unauthorized.**
