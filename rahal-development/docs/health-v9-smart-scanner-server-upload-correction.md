# Smart Scanner server-controlled upload acceptance

Date: 2026-10-25. Isolated workspace implementation and focused verification only. No Main application, publication, production migration, account deletion, privacy eligibility, source detachment, Health recalculation or broader qualification.

## 1. Correction implemented

Purpose remains `smart_scanner_external_ai_processing`; disclosure version remains `2026-10-25.1`. Consent persistence and the independent persisted-consent check immediately before AI dispatch are unchanged.

Previously, the scanner received a provider-signed PUT capability whose acceptance did not consult RAHAL after withdrawal. New scanner uploads now use:

1. Existing scanner action and fresh client permission check.
2. Authenticated `POST /api/storage/uploads/smart-scanner/request-url`. Despite the compatibility URL name, it returns **only** `{claimId, uploadPath, expiresAt}`. No provider URL or object path is returned. This operation does not call the signer.
3. Authenticated binary `PUT /api/storage/uploads/smart-scanner/:claimId`.
4. Server-controlled, create-only object write through the existing configured private-storage adapter.
5. A completed scanner claim returned to the client, followed by the existing `/api/ai/media/image` processing request and its independent consent recheck.

There is no fallback to generic signed PUT, generic completion, vision, chat or another AI route. Generic private uploads keep their previous signer and completion path.

## 2. Acceptance and authorization

`artifacts/api-server/src/routes/scannerUpload.ts` owns the scanner-only endpoints. Both use existing trusted authentication and persisted consent. Neither trusts client consent, identity, purpose or target-object assertions.

Before application-level media reading or storage writes, acceptance establishes:

- Authenticated account and exact server-selected purpose/current disclosure version.
- UUID claim identity; account ownership; scanner purpose; `PENDING`, unused and unexpired state.
- Current motorcycle/ownership-epoch and garage access.
- Exact matching MIME/declared byte length, an image-only allowlist and a 5 MiB limit.
- A server-generated random object path rather than a client-selected storage target.

Only the new binary PUT bypasses the global JSON/form parsers. All other parser behavior remains unchanged. The scanner handler is the first application body consumer for this path; authentication, claim and consent checks occur before its data listeners are attached. Network/proxy/Node buffering or framework discard of a rejected request is not represented as preventable receipt of TCP bytes.

Headers require JPEG, PNG or WebP and a positive bounded `Content-Length`; chunked/unknown-length media is rejected. Actual bytes are counted, checked against declared size, and validated with the existing receipt signature/dimension validator before forwarding.

Generic completion explicitly refuses scanner-purpose claims. Receipt processing requires a completed, unconsumed, unexpired scanner-purpose claim. A generic/legacy claim cannot gain that purpose through supplied metadata or by being attached to an old maintenance record. Existing proposal replay remains a no-new-dispatch operation; existing proposal confirmation/history is not reinterpreted. Re-extracting legacy media requires a new authorized scanner upload.

## 3. Withdrawal, failure and bounded work

All acceptance authority uses the existing account-row `FOR NO KEY UPDATE` lock and explicit `READ COMMITTED`, in the same ordering as consent decisions.

There are two transactions:

1. Recheck authority and **durably consume the one-shot claim**, storing `REJECTED` with `consumedAt`. This is a fail-closed terminal marker, not permission to retry. Commit before reading or forwarding media.
2. Reacquire the account lock and independently recheck current consent/access. Hold it while reading the bounded body, awaiting the abortable provider write and finalizing the claim. Only successful completion changes the claim to `COMPLETED`, clears consumption and records size, MIME, checksum and provider generation where available.

If withdrawal wins between transactions, the second check refuses media and the one-shot claim remains terminal. If an upload wins admission, withdrawal waits for that bounded operation before acknowledgement. After acknowledged withdrawal, later admission and AI dispatch fail.

The absolute upload deadline is **30 seconds**; database lock/statement waits use **5-second** local limits. The GCS nonresumable request additionally has a **10-second** timeout. The client has a 35-second cancellation timer. These are execution controls, not a demonstrated wall-clock SLA under arbitrary database, operating-system or provider failure.

The request deadline/client disconnection aborts reading/provider work. Code awaits provider settlement/stream destruction; it does not use a timeout race that releases the consent lock while an application-owned upload promise continues. The provider write has no automatic retry. Pending database acquisition/commit and provider crash/failover behavior were not failure-injected.

After a failed, interrupted or rolled-back second transaction, the first transaction's terminal marker remains. A cleanup job is created in the same transaction as initial claim issuance, **before any provider bytes**. Its initial due time is claim expiry plus 30 seconds, avoiding cleanup during admitted work. It uses the existing reference-aware, bounded-retry cleanup lifecycle, not upload retries or a new reservation table. Failed/unknown provider writes may therefore leave quarantined bytes pending cleanup; immediate deletion, eventual deletion through every terminal worker failure, or provider erasure is not promised.

## 4. Provider operations and evidence limits

No scanner provider-signed PUT URL is issued, including internally as the write mechanism.

- **Replit/GCS:** installed `@google-cloud/storage` supports authenticated `File.createWriteStream`. The scanner uses the same sidecar ADC credential integration as existing private reads/copies, in a separate no-retry client. Nonresumable upload uses `ifGenerationMatch: 0`, 10-second timeout and an abortable Node pipeline. The installed SDK sets final metadata before successful completion; the handler retains its generation. No assumption is made about conditional headers on the old sidecar signer.
- **R2:** installed S3 client uses `PutObjectCommand` with exact bucket/key, body/MIME/length and `IfNoneMatch: "*"`, a dedicated `maxAttempts: 1` client and the request abort signal. It returns `VersionId` only if actually supplied; absent generation remains null, not an invented ETag identity.

The private target is server-only/create-only; it never has a client writer capability, so generic signed-staging sealing is not invoked. The completed claim, private namespace and cleanup lifecycle are reused. Existing generic staging/copy behavior is unchanged.

Tests exercise real Node stream cancellation and mocked SDK command contracts. They establish neither live provider IAM permissions, remote conditional-write enforcement, deployed timeouts nor remote cancellation/retention behavior. No live AI/storage provider was called. Provider cancellation can leave uncertain remote state; the terminal claim and pre-existing durable cleanup intent prevent that uncertainty from becoming a reusable processing authorization.

## 5. Additive persistence and compatibility

New migration: `lib/db/migrations/0065_scanner_upload_acceptance.sql`.

It adds a constrained `purpose` column to `private_upload_claims`. Existing rows default to `generic_private_upload`; only new server-issued scanner claims receive `smart_scanner_external_ai_processing`. No historical row is promoted to scanner acceptance and no old SQL migration is rewritten.

No new reservation table, global mutex, consent framework or privacy ledger was introduced. Consent migration `0064` and its purpose/disclosure remain unchanged. New migration application/reapplication ran only against fresh disposable local PostgreSQL databases. Existing development/qualification/production databases were not migrated; authorized runtime migration is still required.

The scanner response contract intentionally changes; old scanner clients must update alongside an authorized server rollout. No compatibility signer/fallback is provided. Unrelated generic upload clients keep their existing response contract.

## 6. Exact changed files

Seventeen previously tracked files changed; seven files are new, including this report.

| File | Reason |
|---|---|
| `artifacts/api-server/src/app.ts` | Exempt only the new binary PUT from JSON/form parsing and generic content-type rejection; its own authenticated bounded reader handles it. |
| `artifacts/api-server/src/routes/scannerUpload.ts` | New server claim issuance, one-shot acceptance, consent serialization, limits, cancellation and completion. |
| `artifacts/api-server/src/routes/index.ts` | Register scanner-only upload endpoints. |
| `artifacts/api-server/src/routes/storage.ts` | Remove scanner from generic signed issuance; prohibit generic completion of scanner claims. |
| `artifacts/api-server/src/routes/aiReceipt.ts` | Require actual completed scanner-origin claim for new extraction; retain independent provider consent check. |
| `artifacts/api-server/src/lib/objectStorage.ts` | Narrow scanner write delegation and private path/MIME/size/abort checks. |
| `artifacts/api-server/src/lib/storage/types.ts` | Optional scanner-only server-write contract; existing adapter implementers/generic methods unchanged. |
| `artifacts/api-server/src/lib/storage/replitAdapter.ts` | Abortable, create-only, nonresumable GCS server write with isolated retry configuration. |
| `artifacts/api-server/src/lib/storage/r2Adapter.ts` | Abortable, create-only S3 server write with one attempt. |
| `artifacts/api-server/src/lib/storage/replitScannerWrite.test.ts` | New GCS stream/options/cancellation tests. |
| `artifacts/api-server/src/lib/storage/r2Adapter.test.ts` | New server-write/error assertions; preserve existing adapter tests. |
| `artifacts/api-server/src/test/scannerUpload.integration.test.ts` | New real-database/HTTP acceptance, failure, race, cancellation and deadline tests. |
| `artifacts/api-server/src/test/scannerConsent.integration.test.ts` | Existing dispatch fixtures explicitly represent completed scanner objects; issuance asserts zero signer calls. |
| `artifacts/api-server/src/test/healthIntegrityGate.integration.test.ts` | One existing lifecycle fixture line supplies completed scanner-origin prerequisites; existing lifecycle assertions unchanged. |
| `artifacts/api-server/tsconfig.scanner-consent.json` | Include new route/tests in inherited strict scoped checking. |
| `artifacts/rahal/lib/privateUpload.ts` | Scanner-only authenticated upload branch before unchanged generic signed transport. |
| `artifacts/rahal/lib/scannerUploadTransport.ts` | New bounded single-attempt scanner transport; validate same-origin claim path and completion. |
| `artifacts/rahal/lib/scannerUploadTransport.test.ts` | New no-fallback/no-retry, failure, target and media-limit client tests. |
| `lib/db/src/schema/rahal.ts` | Declare constrained claim purpose/default. |
| `lib/db/migrations/0065_scanner_upload_acceptance.sql` | New additive claim-purpose migration. |
| `lib/db/migrations/meta/_journal.json` | Append new migration only. |
| `lib/api-spec/openapi.yaml` | Replace scanner ticket response and describe authenticated binary acceptance/errors. |
| `scripts/test-scanner-consent-local.sh` | Include new acceptance/adapter tests in disposable local runner. |
| `docs/health-v9-smart-scanner-server-upload-correction.md` | This separate report; previous reports retained. |

## 7. Executed verification

New output directory: `generated-artifacts/scanner-upload-correction/`. All command results below are actual completed runs. Counts are separate scopes, not a claimed combined qualification.

| Command | Result | Evidence |
|---|---|---|
| `bash scripts/test-scanner-consent-local.sh` | Final **exit 0, 90 passed, 8 files**. Includes 16 new real-DB acceptance cases, 15 consent cases, 49 adapter cases and 10 media unit cases. | `backend-final.log`, `.exit` |
| `bash scripts/test-scanner-consent-local.sh src/test/healthIntegrityGate.integration.test.ts src/test/storageHealth.integration.test.ts -t 'replays Scanner request\|rejects stale provider results\|requests a generation/upload ticket\|staging replacement cannot replace sealed bytes'` | **Exit 0, 10 passed, 32 skipped**. Eight selected scanner lifecycle cases and two generic storage cases. No broad Health/B1/V2 campaign. | `affected-existing.log`, `.exit` |
| `pnpm --filter @workspace/api-server exec vitest run --no-cache src/lib/privateHistory.test.ts` | **Exit 0, 34 passed**. Directly affected parser/history-payload regression check. | `body-parser-regression.log`, `.exit` |
| `cd artifacts/rahal && node --experimental-strip-types --test lib/scannerUploadTransport.test.ts lib/smartScannerConsentPolicy.test.ts lib/privateUploadTransport.test.ts tests/ai-phase21-ux.test.ts` | **Exit 0, 26 passed** including nine new scanner transport tests. | `mobile-1.log`, `.exit` |
| `pnpm --filter @workspace/api-server exec tsc -p tsconfig.scanner-consent.json --noEmit` | **Exit 0**, inherited strict scoped API check. | `api-types-final.log`, `.exit` |
| `pnpm --filter @workspace/rahal exec tsc -p tsconfig.json --noEmit` | **Exit 0**, package-local compiler; no strictness weakening. | `mobile-types.log`, `.exit` |
| `pnpm exec tsc -b lib/db/tsconfig.json` | **Exit 0**, dependency declaration build. | `db-build.log` and captured command exit. |
| `pnpm --filter @workspace/api-server run build` | **Exit 0**. | `api-build.log`, `.exit` |
| Existing installed YAML parser + `git diff --check` | Parsed new API contract; **exit 0** diff check. | Captured command output. |

The initial backend run had **88 passed / 2 failed** (`backend-1.log`, `.exit`). Both failures were new test fixtures accidentally constructing `/api/api/...`, not acceptance failures; corrected paths produced the final 90-pass run. First scoped API/mobile typechecks also passed; no failure is omitted.

### Required security matrix

1. **Missing consent:** valid issued claim plus absent persisted decision rejects PUT and new issuance; zero writes/AI.
2. **Refusal:** DENIED blocks PUT, zero writes/AI.
3. **Withdrawal:** WITHDRAWN blocks PUT, zero writes/AI.
4. **Forged claims of permission:** true-valued client header does not override the first four persisted-state cases. Forged generic purpose/consent metadata remains generic and cannot authorize scanner processing.
5. **Account isolation:** another granted account cannot use the owner's claim; unauthenticated request rejects; zero writes.
6. **Claim validation:** malformed UUID, expired, completed, rejected, consumed and generic claims reject.
7. **Media limits:** wrong MIME, excessive length, mismatched length and invalid image bytes reject before provider writes. Malformed admitted media leaves a terminal claim.
8. **Generic/legacy bypass:** generic completed object cannot dispatch extraction even with current scanner grant; generic completion cannot finalize scanner claims.
9. **Race:** `pg_stat_activity` witnesses actual withdrawal lock waiting during held admitted write; withdrawal is not acknowledged early.
10. **After acknowledgement:** another previously issued claim, new issuance and AI extraction all deny; only the admitted upload wrote once, zero AI calls.
11. **Failure/cancellation:** injected partial provider write leaves REJECTED/unfinalized claim plus one durable cleanup job; repeated PUT rejects without another write. Real HTTP partial-body disconnection also leaves no reusable/completed claim.
12. **Independent dispatch guard:** successful server acceptance followed by grant can dispatch once; acceptance followed by withdrawal cannot dispatch.
13. **No retry/fallback:** one provider attempt, no signed scanner capability; client offline/refusal/withdrawal/expiry/interruption/denial tests have no fallback or retries.
14. **Unrelated upload preservation:** existing generic signing/finalization and staging-replacement tests pass, as do existing R2 behavior and media/voice/vision controls.
15. **Sensitive media:** fixed provider-write errors never echo the synthetic private marker; final backend/regression logs contain neither media Base64 nor protected input markers.

Additional deadline evidence: a real 30-second timeout aborts the held mock write before releasing the operation, returns 408, preserves the terminal claim and allows subsequent withdrawal. GCS abort tests await stream close; R2 tests verify abort-signal forwarding and one-attempt SDK options. These are not live remote cancellation claims.

## 8. Integrity and historical evidence

Before edits, a SHA-256 manifest captured **4,112 tracked files**. Final comparison: **17 intended changed tracked files, 4,095 byte-identical, zero missing**. Seven new source/test/migration/report files are listed above.

An existing selected storage test has an unconditional `afterAll` manifest writer. It temporarily regenerated `docs/evidence/storage-health-manifests.json`. Its new-run output was saved separately as `affected-storage-new-manifest.json`; the original file was restored exactly from read-only Git content after verifying that content matched the pre-edit SHA-256. No checkout/reset/commit or other Git mutation occurred. Final hash matches the historical baseline; this side effect is disclosed rather than misrepresented as “never touched.”

The **29 pre-existing consent/verification output files** also match their captured pre-edit hashes. The previous implementation report, verification evidence, consent migration `0064`, Health calculation, offline-owner policy, account deletion, conversational AI route, voice, privacy/purge authorities and roadmaps are unchanged. Evidence: `before-hashes.json`, `historical-output-hashes.json`, `integrity.json` in the new output directory.

## 9. Runtime, UI and residual limitations

API and mobile preview workflows each restarted once after the runtime changes. API logs confirm port 5000 listening; Metro reports readiness on 8080. The existing optional native DevTools helper still lacks `libglib-2.0.so.0`; no unrelated environment change was made.

Fresh `/ai` screenshot: `generated-artifacts/scanner-upload-correction/public-preview-only.jpg`. It shows **Preparing RAHAL**, not a signed-in consent screen. A supported signed-in preview was not launched; the preceding supported browser-runner attempt reported an unavailable testing configuration. No authentication/session fabrication was introduced. Actual rendered interactions and native-device Blob/header behavior remain unverified. Client execution here is automated transport/policy testing, not a device demonstration.

Previously issued provider URLs remain outside this correction's guarantee until their provider-enforced expiry (previous requested lifetime: 900 seconds). No provider revocation, remote recall or deletion was claimed or attempted. New code does not reinterpret old claim timestamps as proof that such a URL has expired. Old/generic claims cannot authorize new scanner acceptance or extraction, including after withdrawal.

Existing runtime databases still require authorized migration. Live IAM, provider enforcement, remote retention/deletion, distributed failover and process-crash behavior were not qualified. No production DB, live AI/storage provider, B1/V2 campaign, account-deletion work, Main application, deployment or publication.

The bounded correction meets the source/focused-test completion criteria and is ready for independent adversarial review with these limits. Signed-in UI sign-off, live-provider qualification and administrative task completion are separate.

**F1 NON-AUTHORIZING · B1 PARTIAL · B2 SEPARATELY UNAUTHORIZED · HEALTH V9/H4 OPEN · H0–H20 AND OFFLINE-OWNER POLICY UNCHANGED · MAIN APPLICATION UNAUTHORIZED.**
