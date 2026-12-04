# Smart Scanner security corrections: F-01–F-03

## 1. Verdict, scope and authorization

**PASS for the bounded source corrections and the executed local regression evidence. Not production qualification, operational rollout, signed-in/native UI qualification or Health closure.**

All three required defects from `docs/health-v9-smart-scanner-upload-adversarial-review.md` have targeted corrections:

| Finding | Implemented outcome | Executed evidence |
|---|---|---|
| F-01 HIGH: scanner-origin claims authorize conversational vision | Unrelated shared media handlers reject non-generic claims before authority-consuming work; vision additionally requires generic purpose at its authoritative claim load. | Authenticated HTTP against real disposable PostgreSQL: granted/withdrawn and invalid-lifecycle scanner claims rejected with zero provider calls; independently mounted duplicate image/document/sound handlers rejected; permitted generic vision still succeeded. |
| F-02 HIGH: upload wrapper cancellation leaves real GCS request active | Scanner writes no longer use the defective GCS upload-stream abstraction. Installed Google Auth prepares headers outside admission; the documented GCS JSON API media upload uses an explicitly owned native request/socket, whose terminal closure is awaited. | Actual installed storage SDK authentication plus a local HTTP destination and native request/socket; real PostgreSQL waiting-withdrawal schedule, consumed claim and durable cleanup assertions. |
| F-03 MEDIUM: OCR does not verify accepted object identity | Bounded download checks saved identity and SHA-256, then signature/dimensions, and sends that same buffer to OCR. Unversioned R2 additionally checks actual GET response metadata. | Matching receipt succeeds; all route-level identity mismatches and invalid image signature cause zero OCR calls; provider-specific read tests include HEAD/GET disagreement. |

Purpose remains `smart_scanner_external_ai_processing`; disclosure remains `2026-10-25.1`. Persisted consent, server-mediated acceptance, account serialization, one-shot claim consumption, pre-existing durable cleanup and the independent pre-OCR consent check remain in place.

No schema/migration, Health calculation, H0–H20 roadmap, offline-owner policy, F1, B1, B2, account-deletion, privacy-review ledger, source-detachment, generic signer or conversational/voice product redesign was implemented. No Git mutation, Main application, push, publication, deployment, production access, live AI/storage operation or migration into an existing runtime database was performed. The pending reconciliation guard was not changed or bypassed.

The original implementation report and adversarial review remain historical documents; neither was rewritten.

## 2. F-01: purpose isolation and shared consumer audit

### Implemented behavior

`artifacts/api-server/src/routes/aiMedia.ts:135–143` loads a claim for the authenticated owner and exact object path and rejects any purpose other than `generic_private_upload`, with fixed `403 UPLOAD_PURPOSE_FORBIDDEN`. It deliberately does not depend on scanner consent, lifecycle state or the requested motorcycle to reject wrong-purpose authority.

The guard runs:

* Before garage locking, persisted-attachment shortcuts, credit reservation, claim consumption or idempotency processing in the shared image/document/sound handler (`aiMedia.ts:195–204`).
* Before equivalent setup in conversational vision (`aiMedia.ts:314–319`). Its later authoritative owner/bike/path claim predicate also requires generic purpose (`aiMedia.ts:356–364`).

The duplicate image handler still has no external OCR dispatch; it cannot consume scanner claims even if independently mounted or if a scanner object has a persisted motorcycle image reference. Generic duplicate-image handling still requires scanner consent, but its account lock now precedes garage locking, matching canonical scanner admission instead of introducing the previously identified reverse ordering.

### Other mounted consumers

| Consumer | Result of inspection |
|---|---|
| Canonical `/ai/media/image` receipt route | Intentionally accepts completed scanner-purpose claims only, with ownership/access/lifecycle checks and independent persisted consent before dispatch; now also verifies accepted identity. |
| Duplicate image, document and sound handlers | Shared wrong-purpose rejection added before persisted-reference shortcuts. They currently record unavailable capability rather than dispatching a provider. |
| `/ai/media/vision` | Wrong-purpose rejection added; valid generic vision remains separate and does not require scanner consent. |
| Voice/transcription/chat | No upload-claim consumption found in these processing paths. Voice uses its own uploaded multipart input, not a scanner claim. No new fallback or content-recognition claim was introduced. |
| Generic completion | Existing scanner-purpose rejection remains unchanged. |
| Private object download | Existing attached-reference/current-access/generation behavior remains unchanged; it is not an external AI dispatch route. |

A user independently uploading identical pixels through a different permitted generic feature is not detectable or prohibited by this claim-purpose correction. Purpose is a server-issued claim boundary, not image-content classification.

### Executed cases

`src/test/scannerSecurityCorrections.integration.test.ts:107–149` exercises seven scanner states: granted/completed, withdrawn/completed, pending, rejected, consumed, expired and incomplete. Every wrong-purpose vision request returns 403 with zero mocked vision/OCR dispatches. Three independently mounted shared-handler cases verify rejection despite a persisted attachment. A generic claim under withdrawn scanner consent still produces a successful mocked vision result.

No claim is made about arbitrary direct database writers changing a claim's purpose; that existing trusted-database boundary was not redesigned.

## 3. F-02: actual upload transport and credential preparation

### Why the old abstraction was removed

The installed `@google-cloud/storage` 8.0.1 upload implementation in `build/cjs/src/nodejs-common/util.js:274–334` constructs its authenticated HTTP request inside `onAuthenticated` without binding that request's lifetime to the outer Duplexify wrapper. The preserved independent loopback probe already demonstrated wrapper rejection followed by a later generation update. Wrapper closure was therefore not reused as a cancellation oracle.

The scanner-only replacement uses the documented [GCS JSON API objects.insert](https://cloud.google.com/storage/docs/json_api/v1/objects/insert) operation:

```text
POST https://storage.googleapis.com/upload/storage/v1/b/<bucket>/o
  ?uploadType=media
  &name=<private server-selected object name>
  &ifGenerationMatch=0
```

The fetched official reference is retained separately as `generated-artifacts/scanner-security-f01-f03/gcs-json-api-reference.md`. Generic uploads, signing, sealing, download and deletion remain on their previous operations. The replacement is not described as the old SDK upload stream becoming fixed.

### Preparation and admission

`src/lib/storage/replitAdapter.ts:50–70` prepares authenticated headers through the storage SDK's own public `authClient.getRequestHeaders` interface. Preparation does not create a protected upload.

`src/routes/scannerUpload.ts:118–151` now executes:

1. Existing first transaction: validate grant/claim/access and commit terminal REJECTED/consumed state.
2. Prepare the per-operation writer outside the transaction/account lock.
3. Existing second transaction: reacquire account lock, recheck current persisted grant, check deadline and current access/expiry, read/validate bounded media, then invoke the prepared writer.
4. Await writer termination, reject if aborted, record successful completed identity only on success, and await transaction completion before returning 201.

Thus a withdrawal can complete while credentials are being prepared; subsequent admission denies without protected provider I/O. Prepared headers alone are not admission. `ObjectStorageService.prepareScannerWrite` retains namespace, MIME, size and signal checks at actual invocation (`src/lib/objectStorage.ts:41–59`).

The storage SDK resolves Google Auth **9.15.1**, while the API package's separate top-level Google Auth is **11.0.2**. Their header/client types differ. Both new GCS fixtures construct synthetic credentials through the consuming Storage instance's own public authentication surface, not a mock of an unrelated version.

### Transport terminal state

`src/lib/storage/gcsScannerTransport.ts:9–70`:

* Owns the actual native Node HTTPS `ClientRequest` and assigned socket.
* Makes one nonresumable media POST, with exact MIME/Content-Length, create-only condition, no redirects, no retries, no signed URL and no alternate upload.
* Uses a dedicated nonpooled connection (`agent:false`, `Connection:close`).
* On caller cancellation or the ten-second transport timer, destroys the actual request.
* Does **not** reject merely because the signal fired: settlement waits for request-close **and**, when assigned, socket-close.
* Bounds the response body to 64 KiB and requires a complete HTTP 200 response with a decimal-string generation for success.
* Rejects when cancellation/failure has occurred even if a response/generation arrives late. It never writes late generation metadata back onto a mutable SDK File.

The route awaits this operation while still inside account-scoped admission. A destroyed socket cannot issue additional local request-body writes after settlement. This is not recall of bytes already sent or proof that the remote provider did not commit them before cancellation.

### R2: specifically identified equivalent settlement defect

Inspection found the conditional authorization to change R2 was met: installed `@smithy/node-http-handler` 4.12.1, `dist-cjs/index.js:368–379`, calls `req.destroy()` and immediately rejects on abort, without awaiting socket close. Destroy requested is not yet destroy completed.

The scanner-only R2 client now owns a dedicated tracked HTTPS agent (`src/lib/storage/settledHttpsAgent.ts:1–24`). Its finalization stops new connections, destroys the agent and awaits every created socket's close event, including when SDK send rejects. `src/lib/storage/r2Adapter.ts:76–95` retains static configured credentials, one attempt, existing bucket/key mapping, exact body/MIME/length, `IfNoneMatch:"*"`, and the original abort signal. No VersionId is invented; unavailable generation remains null. Generic R2 clients and signed uploads do not use this new agent.

## 4. F-02: executed cancellation and withdrawal evidence

### Installed SDK authentication + local native GCS operation

`src/lib/storage/replitScannerWrite.test.ts` now runs real installed Storage/Google Auth preparation and the production native transport against a synthetic loopback HTTP server. Only the destination/HTTP-vs-HTTPS request constructor is redirected; there is no replacement Writable.

The two executed cases verify:

* Preparation alone starts no upload.
* Successful one-attempt media upload has the exact create-only query, private target, synthetic bearer header, MIME/length and generation.
* Successful resolution follows request/socket closure.
* With response held open, cancellation destroys the real request and rejection follows both actual request and socket closure.
* A later local response cannot return accepted generation; received-body count does not grow after settlement; only one request exists.

The new GCS transport is native Node rather than the old GCS SDK upload pipeline. These tests establish the actual installed authentication and **replacement** transport behavior, not repaired cancellation behavior inside the removed SDK pipeline or real GCS enforcement.

### Authenticated HTTP + real PostgreSQL serialization

`src/test/scannerSecurityCorrections.integration.test.ts:182–247` combines the real route/consent/account transactions, installed SDK authentication, production replacement transport and a local held HTTP response:

1. Canonical upload reaches the local server while transaction 2 owns admission.
2. An actual authenticated withdrawal is launched.
3. `pg_stat_activity` witnesses its lock wait on `rahal_users`; no withdrawal acknowledgement or transport settlement has occurred.
4. The uploading HTTP client disconnects.
5. Production transport rejects only after actual request/socket closure. The wrapper's final observation confirms a still-blocked withdrawal with a real PostgreSQL blocker **before** the route can roll back.
6. The route releases the transaction; waiting withdrawal then returns WITHDRAWN and independently asserts transport settlement already occurred.
7. A late local success cannot complete the claim. REJECTED/consumed, null completion/generation, durable cleanup job and replay denial are verified. Regrant does not permit reuse. Exactly one request, zero AI calls.

The separate credential-preparation barrier (`:249–265`) holds preparation outside admission, acknowledges withdrawal while it is held, then releases preparation and verifies 403/no write/terminal claim.

### Installed S3/Smithy + native local TLS

`src/lib/storage/r2ScannerTransport.test.ts` uses the actual installed AWS client, signing, Smithy handler and dedicated agent against a local HTTPS server. A disposable self-signed certificate/key is generated under `/tmp` and deleted afterward. Credentials are synthetic. Only the destination and local certificate trust are overridden in the test.

Both success and held-response cancellation execute one conditional PUT and await actual TLS socket closure before adapter settlement. No extra bytes arrive after settlement and no retry occurs. These two tests do not qualify Cloudflare IAM, remote conditional enforcement or a live R2 deployment.

## 5. F-03: accepted-object identity and exact OCR bytes

`src/routes/aiReceipt.ts:132–151` carries the exact claim loaded/consumed in the setup transaction into `ObjectStorageService.readScannerObject`, validates image signature/dimensions, then passes that same verified Buffer/MIME into the existing locked-consent extractor. It does not verify one object and then send an unpinned URL. Existing replay of an already extracted proposal remains replay, not fresh OCR.

`src/lib/objectStorage.ts:60–94` requires:

* Positive safe integer actual size, at most 5 MiB, equal to declared size.
* Accepted image MIME equal to saved detected MIME.
* A saved lowercase 64-hex SHA-256.
* Saved generation for generation-required providers. Only providers explicitly declaring generation unavailable may use a null generation.
* Matching metadata size/type and matching generation whenever one is recorded.
* For an unversioned read, an actual-GET metadata-verification capability; otherwise fail closed.
* Bounded actual stream length, exact final length and SHA-256 of the resulting buffer.

Identity/read failures return fixed `409 OCR_MEDIA_IDENTITY_MISMATCH`; no media/provider payload is included in this error. Existing image signature/dimension errors still apply before provider dispatch. Existing proposal failure/refund/cleanup behavior remains responsible for post-consumption denial.

### Provider distinctions and time-of-check/time-of-use

* **GCS:** existing adapter `file()` returns a generation-pinned SDK File (`replitAdapter.ts:90–98`). The service passes the saved expected generation and checks returned metadata. If current selection returns a different generation, extraction fails closed; it does not search for an older object version automatically. The actual pinned read, exact length and checksum must all agree before the Buffer is used.
* **R2:** existing metadata exposes no usable generation. The new `createVerifiedReadStream` checks actual GET `ContentType` and `ContentLength` before yielding bytes (`r2Adapter.ts:109–153`). This closes the HEAD/GET metadata disagreement case; SHA-256 verifies the actual bytes delivered by that GET, not an ETag or a HEAD-only assertion. No VersionId capability is implied. If a nonnull generation is recorded but the provider cannot verify it, extraction fails closed.
* **All providers:** changing source storage after the download cannot alter the already verified Buffer sent as inline OCR media. Buffering is bounded by accepted size. Content-type verification and supported-image signatures are integrity checks, not authenticity, malware or issuer-authority certification.

### Executed integrity cases

The route suite executes matching identity success plus eleven denial cases: different equal-length bytes, substituted generation, metadata size, actual length, wrong checksum, wrong MIME, invalid signature with deliberately matching saved hash, missing generation, missing checksum, missing actual size and missing detected MIME. Every denial asserts zero mocked OCR and vision calls. The positive case asserts exact byte equality, MIME and the saved-generation argument.

Six storage identity cases separately exercise null-generation R2 byte verification, unavailable claimed generation, absent actual-GET verification, required-generation omission, actual stream overflow/truncation and unchanged generic streaming semantics. Three new R2 adapter cases prove matching GET metadata succeeds while GET MIME/size mismatches fail even though HEAD agrees. No live provider object replacement was attempted.

## 6. Executed commands, versions and results

All new evidence is under **`generated-artifacts/scanner-security-f01-f03/`**. The evidence runner records shell-escaped command arguments in `<name>.command`, combined stdout/stderr in `<name>.log`, and the child exit code in `<name>.exit`. Successful test-body assertions alone were not counted as successful runner completion.

Environment versions: Node **22.23.4**, pnpm **10.26.1**, GCS SDK **8.0.1**, GCS-resolved Google Auth **9.15.1**, top-level Google Auth **11.0.2**, AWS S3 **3.1145.0**, AWS-resolved Smithy HTTP handler **4.12.1**, Vitest **3.2.7**, TypeScript **5.9.3**. See `versions-final.*`.

### Final completed executions

| Command | Evidence prefix | Actual completed result |
|---|---|---|
| `bash scripts/test-scanner-consent-local.sh` | `focused-final-2` | **126 passed, 11 files, zero failed/skipped; exit 0.** Fresh Unix-socket PostgreSQL, disposable fixture databases, real committed migrations apply/reapply. No runtime database touched. |
| `bash scripts/test-scanner-consent-local.sh src/test/healthIntegrityGate.integration.test.ts -t 'replays Scanner request\|rejects stale provider results'` | `health-receipt-compatibility-final` | **8 passed, 12 skipped, one file; exit 0.** Selected receipt/idempotency/ownership/failure compatibility, not the full Health gate. |
| `pnpm --filter @workspace/api-server exec tsc -p tsconfig.scanner-consent.json --noEmit` | `api-types-final` | **Exit 0**, empty output. Inherits existing compiler strictness; includes new tests/modules. This is the scoped API check, not the unrelated full-workspace typecheck. |
| `pnpm --filter @workspace/api-server run build` | `api-build-final` | **Exit 0**, normal bundle output and completion footer. Existing large-bundle warnings are not test failures. |
| `node generated-artifacts/scanner-security-f01-f03/check-integrity.cjs` | `integrity` | Baseline/source/evidence comparisons described below; exit 0. |
| `git diff --check` | `diff-check` | Exit 0. No Git mutation. |

The 126-test execution comprises: scanner corrections 25; consent 15; canonical upload 16; R2 adapter 50; GCS local transport 2; R2 local transport 2; storage identity 6; receipt parser 3; vision 2; voice 2; media cleanup 3. These are one combined completed command. The separate eight selected compatibility passes are not represented as an executed 134-test combined run.

### Earlier attempts retained, not erased

* `focused-1`: **107 passed / 3 failed**, exit 1. Two legacy consent fixtures still attempted to intercept the removed `stream()` OCR seam; the new lock test checked the wrong last database query before setting its terminal observation. These were fixture/oracle failures, not passing qualification.
* `focused-2`: **101 passed / 2 failed / 13 skipped**, exit 1. Both R2 local tests used an invalid synthetic endpoint hostname and failed configuration validation before transport. No transport evidence is inferred from those failures.
* `r2-transport-1`: **2 passed**, exit 0 after fixing the synthetic hostname.
* `focused-final`: **122 passed**, exit 0 before the additional R2 actual-GET metadata tests. It is superseded by the final 126-test execution, not silently relabeled.
* `api-types-1` and `api-types-2` failed on the initial credential-version/header fixture mismatch and then test fixture/argument typings. Their exact diagnostics remain. `api-types-3` and the final check passed without relaxing compiler settings.
* Initial version discovery could not infer the GCS version from a nearest nested package manifest; the final command resolves the package by its actual name and records both authentication dependency versions explicitly.

Other retained prefixes (`api-build`, `health-receipt-compatibility`, `versions`) are intermediate executions, not extra acceptance gates or grounds to inflate final counts.

## 7. Changed/new file inventory and preservation

### Exactly 14 modified repository files

| File | Bounded reason |
|---|---|
| `artifacts/api-server/src/lib/objectStorage.ts` | Prepare scanner writer outside admission; bounded accepted-identity download. Generic stream/sign/seal behavior retained. |
| `artifacts/api-server/src/lib/storage/types.ts` | Optional preparation, explicit generation capability and verified-read contracts. |
| `artifacts/api-server/src/lib/storage/replitAdapter.ts` | Replace scanner-only defective stream operation with prepared authenticated media POST. |
| `artifacts/api-server/src/lib/storage/r2Adapter.ts` | Await scanner-only transport socket settlement; expose verified actual-GET metadata read. |
| `artifacts/api-server/src/lib/storage/replitScannerWrite.test.ts` | Replace plain Writable mock assertions with installed-auth/native local transport tests. |
| `artifacts/api-server/src/lib/storage/r2Adapter.test.ts` | Add three actual-GET identity cases; retain existing generic/provider contract cases. |
| `artifacts/api-server/src/routes/aiMedia.ts` | Wrong-purpose guard, generic-only vision and duplicate image account-before-garage ordering. |
| `artifacts/api-server/src/routes/aiReceipt.ts` | Carry consumed accepted identity to exact-buffer verification before OCR. |
| `artifacts/api-server/src/routes/scannerUpload.ts` | Prepare outside lock, invoke prepared writer under renewed admission; clarify deadline comment. |
| `artifacts/api-server/src/test/scannerConsent.integration.test.ts` | Give completed fixtures real identity and metadata/byte seams; preserve withdrawal/credit/provider-denial checks. |
| `artifacts/api-server/src/test/scannerUpload.integration.test.ts` | Explicit synthetic preparation seam for existing mocked-provider acceptance tests. |
| `artifacts/api-server/src/test/healthIntegrityGate.integration.test.ts` | Only selected receipt fixture: completed size/MIME/hash/generation and real readable handle. No Health assertions or calculation changes. |
| `artifacts/api-server/tsconfig.scanner-consent.json` | Include new regression files without weakening inherited settings. |
| `scripts/test-scanner-consent-local.sh` | Include new focused regression files in its default disposable run. |

### Exactly six new repository candidates

| File | Reason |
|---|---|
| `artifacts/api-server/src/lib/storage/gcsScannerTransport.ts` | Explicit request/socket-owned GCS media upload. |
| `artifacts/api-server/src/lib/storage/settledHttpsAgent.ts` | Dedicated socket-settlement ownership for scanner R2 SDK writes. |
| `artifacts/api-server/src/lib/storage/r2ScannerTransport.test.ts` | Installed S3/Smithy local TLS success/cancellation tests. |
| `artifacts/api-server/src/lib/storage/scannerObjectIdentity.test.ts` | Provider capability, buffered-byte and generic-read boundaries. |
| `artifacts/api-server/src/test/scannerSecurityCorrections.integration.test.ts` | Authenticated real-DB F-01–F-03 and cancellation/preparation schedules. |
| `docs/health-v9-smart-scanner-security-corrections-f01-f03.md` | This new report; neither previous report changed. |

### Ignored outputs and collaborator memory

The new ignored evidence directory contains the pre-edit baseline, runner and integrity checker, exact `.command/.log/.exit` execution artifacts listed above, final integrity JSON, official API reference, a public-preview-only screenshot, an evidence inventory, and the before-hash of the existing verification memory note. Large bundles remain in the already ignored API `dist` directory. No generated runtime bundle is added to Git.

The ignored `.agents/memory/verification-evidence.md` received one durable lesson about preparing credentials through the SDK's actually resolved dependency and separating preparation from admission. Its prior hash is captured in `memory-before.sha256`. This is not an application or historical-report change.

### Verifiable preservation

Before the first edit, the working-tree status was clean. A fresh SHA-256 baseline captured **4,157 existing files**: repository-tracked files and every existing file in the preceding correction/review evidence directories. This is an actual pre-correction baseline, not an inferred parent-tree comparison.

`baseline.json`, `check-integrity.cjs` and `integrity.json` establish:

* **4,143 byte-identical; exactly the 14 authorized modified files; zero missing; zero unexpected protected-file changes.**
* **All 37 pre-existing files in the correction/adversarial-review evidence directories remain byte-identical.** Previous native cancellation and defect reproduction probes/logs were not rerun or overwritten.
* The older supplied historical-output manifest separately verifies **all 29 entries**, zero failures. The historical generic-storage manifest is unchanged; no side-effecting storage-history suite was rerun.
* Original implementation report SHA-256: `190fe6139ff8f77163cb16b86158ef9eb261235e8bb4bded897bff0d7d63a6d5`, identical before/after.
* Independent adversarial review SHA-256: `ea868fdcd90cb80de58d65fbe4231748f63b4bee9b0f4cdda5cc05616a6a07c8`, identical before/after.
* No schema, migration, Health engine/client, subscription logic, roadmap or offline-policy file changed.

The final diff was inspected, including the new source modules. Its inventory is not a commit or permission to merge.

## 8. Implemented versus mocked, unverified and remaining limits

| Evidence class | What it establishes / does not establish |
|---|---|
| Implemented and tested | Server-issued purpose isolation, accepted-byte identity before OCR, actual local request/socket settlement, admitted-upload/withdrawal ordering, terminal replay denial and durable cleanup intent. |
| Mocked behavior | Vision/OCR responses, most provider writes/downloads/deletes, media substitution and mismatch fixtures. No mocked AI result is a live AI qualification. |
| Installed SDK/local transport | Real consuming Google Auth and replacement native GCS transport against local HTTP; real AWS signing/Smithy/TLS against local HTTPS; real PostgreSQL transactions and lock waiters. Synthetic destination/auth fixtures, not provider IAM or production TLS qualification. |
| Unverified live provider | Actual sidecar token exchange/refresh, deployed GCS media API permissions, bucket privacy, remote create-only enforcement, Cloudflare IAM, external network failure dispositions, provider erasure and real remote commit timing. None was contacted or certified. |
| Signed-in/native UI | No scanner flow executed in a signed-in browser, Expo native device or real Clerk session. Public Control Center landing screen at port 5173 rendered; saved screenshot shows only that unchanged public page and is not scanner evidence. |
| Runtime process | Tests boot fresh app-only HTTP servers in disposable fixtures. The managed API was deliberately not restarted: its `src/index.ts` startup invokes trash/object cleanup and credit recovery against the configured runtime targets. Triggering those side effects would exceed this brief. The built patch is not claimed installed in that existing process. |

Remaining precise limits:

1. The upload's 30-second signal is **not** an absolute deadline for pool acquisition, all SQL work, COMMIT/ROLLBACK, credential preparation, remote cleanup or the total HTTP response. Per-statement/per-lock five-second SQL settings remain separate. The GCS native transport timer requests cancellation; settlement still awaits actual closure rather than releasing authority on a timer alone.
2. Credential preparation can remain pending according to the auth library's own behavior. It holds no admission lock, performs no protected media upload, and a late result cannot skip the subsequent signal/consent checks. The test covers withdrawal during preparation, not an actual live sidecar failure.
3. Destruction closes the local transport; it cannot retract already transmitted bytes or certify the remote provider did not store them. Durable cleanup handles possible orphan objects under its existing retry/reference rules. Eventual physical erasure is not guaranteed by this correction.
4. R2 cannot supply a usable generation in the current read abstraction. Exact downloaded bytes and GET metadata are verified instead; a nonnull unverifiable generation fails closed. GCS current-generation mismatch denies rather than silently selecting/reinterpreting an older object.
5. Image integrity is not authenticity, evidence tier, verified service, manufacturer approval or observed-condition authority. No such authority is assigned.
6. Parser-alternate-spelling handling, broader SQL/connection disposition, deletion semantics, duplicate generic-media product behavior and unrelated conversational error policy were not broadened into this correction.

## 9. Migration, old clients and mixed-version rollout

No new migration is required or added by these corrections. Existing migration `0065_scanner_upload_acceptance.sql` remains a prerequisite for the existing server-mediated claim model. It was applied/reapplied **only to newly created disposable test databases**, never to an existing runtime target.

Operational rollout is not authorized or performed. A future authorized rollout still must exclude older signer/receipt/vision replicas, ensure the existing schema prerequisite, coordinate the fail-closed client/server scanner cutover, and retain the old capability-expiry risk interval. An old replica can retain old processing behavior even when a new replica is fixed; the database's purpose check alone does not solve mixed code versions.

Previously issued signed URLs are not revoked by these source changes. Their actual provider expiry cannot be inferred solely from a database expiry timestamp. Generic/default legacy claims do not become scanner authority. Older completed scanner rows lacking any required accepted identity now fail closed for new extraction; they are not backfilled, promoted or silently reinterpreted. Already extracted idempotent proposal replay does not become a new provider dispatch.

## 10. Final bounded status

* **F-01: corrected and locally regression-tested.**
* **F-02: corrected and locally regression-tested at actual transport closure and real account-lock/withdrawal boundaries.** The specifically identified equivalent R2 settlement issue is also corrected/tested.
* **F-03: corrected and locally regression-tested, including actual R2 GET metadata and exact-buffer OCR.**
* Final focused execution: **126 passed, exit 0**. Separate selected receipt compatibility: **8 passed / 12 skipped, exit 0**. Scoped API TypeScript and build: **exit 0**.
* Prior reports and all inspected protected historical evidence remain unchanged. No operational rollout, Main application or administrative reconciliation action was taken.

**Program status remains:** F1 non-authorizing; B1 PARTIAL; B2 separately unauthorized; Health V9/H4 OPEN; H0–H20 and offline-owner policy unchanged; Main application unauthorized.
