# Smart Scanner purpose-specific consent — implementation and evidence

Date: 2026-10-25. Scope: the existing receipt extraction feature in the isolated workspace. This is not Health closure, a privacy eligibility review, a legal compliance certification, an account-deletion implementation, or Main activation.

## 1. Actual processing path inspected

The existing feature is receipt extraction, not general conversational image analysis:

1. `artifacts/rahal/app/(tabs)/ai.tsx` originally identified receipt-like captions, uploaded a private image and called the generated `analyzeAiImage` client. It now also exposes an explicit Smart Scanner entry and marks that selection as a receipt even without a caption. The existing caption classifier is unchanged in meaning and moved into the tested scanner policy helper.
2. The client requests an upload ticket, PUTs the image to private object storage and completes the upload claim. The existing completion/sealing mechanism remains unchanged.
3. `POST /api/ai/media/image` is handled by `artifacts/api-server/src/routes/aiReceipt.ts`. It checks authenticated identity, forbidden authority inputs, garage/ownership access, object authorization, request idempotency, credits and media validity. Its private `extractReceipt` function sends the receipt image as a data URL to OpenAI `gpt-4o-mini`, parses a structured receipt, and produces a proposal.
4. Receipt confirmation/cancellation and subsequent maintenance commands retain their existing semantics. Scanner permission is not evidence verification, odometer authority or maintenance acceptance.

The route index mounts `aiReceiptRouter` before `aiMediaRouter` (`routes/index.ts:37–39`). `aiMedia.ts` also registers the same image URL later; currently the earlier handler responds without falling through. That downstream handler now also checks scanner permission if mounted independently. Its current image branch reports unavailability rather than dispatching another provider. A real-database test mounts that existing router independently and confirms denial.

Separate paths `/api/ai/media/vision`, `/api/ai/voice/transcribe`, and conversational message routes are not granted this purpose, are not fallback destinations, and retain their previous behavior. This slice is not a claim that those features have a complete purpose-specific consent contract. Generic private uploads remain available for unrelated motorcycle photos/documents; possession of an uploaded object never authorizes receipt extraction.

Source anchors: `routes/aiReceipt.ts:37–55,89–185`; `routes/aiMedia.ts:176–272`; mobile `app/(tabs)/ai.tsx:426–504,528–580`; `artifacts/rahal/lib/privateUpload.ts:27–56`; `artifacts/api-server/src/lib/authenticatedUser.ts:1–30`.

## 2. Exact purpose and disclosure

Purpose: `smart_scanner_external_ai_processing`. No compatible pre-existing general-purpose decision store was established; passport/listing/contact settings do not represent this permission.

Disclosure version: `2026-10-25.1`. The server returns the following text, which the UI renders verbatim:

> Smart Scanner sends your selected receipt image and its contents through RAHAL and private storage to OpenAI to extract service details for your request. Images may contain personal information. This permission is only for receipt extraction, not model training, product improvement, analytics, or other AI features. OpenAI processing and retention are subject to its service terms; no zero-retention guarantee is made. You can refuse and enter service details manually, or withdraw here before future requests. Withdrawal cannot recall data already sent.

The UI offers inspect, explicit grant, refusal, withdrawal and dismissal. Grant does not automatically upload; the user explicitly starts/scans/sends afterward. Refusal leaves manual service entry and unrelated functionality available. Dismissal writes nothing. On a receipt-caption send, missing permission preserves the draft/asset instead of transmitting or converting it to vision.

The consent panel's control/status/manual-entry copy has EN/AR/TR translations, with the existing Saudi-Arabic inheritance. The authoritative disclosure body itself is English in this slice; translated versioned disclosure bodies were not implemented.

The version identifies this exact disclosure contract. A future material change must introduce a new version rather than reuse this identifier. Neither an account, prior scanner use, subscription nor general terms acceptance is a grant.

## 3. Server enforcement and concurrency contract

`artifacts/api-server/src/lib/scannerConsent.ts:3–68` implements only this purpose:

- `GET /api/account/consents/smart-scanner`: authenticated account's state, current required version and disclosure; `Cache-Control: no-store`.
- `PUT` at that URL: exact body `{state: "GRANTED" | "DENIED" | "WITHDRAWN", version: "2026-10-25.1"}`. Extra identity/purpose fields, a Boolean, absent decision or incompatible version are rejected. Identity comes from the existing authenticated-user resolver, not the request body.
- An absent row is `ABSENT`, not an inferred denial record or grant. Absent, denied, withdrawn and old-version states all have `allowed: false`.
- The dedicated scanner ticket URL `/api/storage/uploads/smart-scanner/request-url` checks persisted permission before invoking storage ticket issuance. Ownership and normal upload validation still apply (`routes/storage.ts:18–36`).
- The receipt route first checks permission before reserving/consuming resources. Immediately before `extractReceipt`, it independently rechecks current persisted permission under the account lock (`routes/aiReceipt.ts:106,149–159`). A stale client status cannot dispatch.
- The provider transaction explicitly uses PostgreSQL `READ COMMITTED`. A `FOR NO KEY UPDATE` account lock serializes decisions, ticket admission and provider dispatch, including the no-prior-decision case. This does not require a fake placeholder grant row. The weaker key-lock mode preserves unrelated foreign-key key-share operations.
- The dispatch lock is held through the provider operation. A withdrawal arriving after admission waits; it is not represented as complete until its decision commits. After acknowledged withdrawal, subsequent dispatches fail. This does not recall already sent input.
- Simultaneous explicit grant/withdrawal requests are serialized by lock acquisition; the last persisted decision by sequence ID is authoritative. A later explicit grant is new authority. There is no consent outbox, automatic grant replay, or automatic scanner/provider retry. The scanner OpenAI client has `maxRetries: 0` and a 30-second request timeout; this is not a tested wall-clock bound for all networking/database failures.
- Initial receipt replay admission deliberately does not hold the provider lock. An existing PROCESSING/idempotency receipt may be read without waiting for a provider call. It sends no new input. Actual new dispatch always takes the locked recheck. Existing duplicate-request and lifecycle oracles pass.

Missing permission returns HTTP 403 with `SMART_SCANNER_CONSENT_REQUIRED`. Persistence/lookup failure blocks rather than assuming permission. Provider exceptions are replaced with fixed `OCR_PROVIDER_FAILED` diagnostics so arbitrary echoed media/messages/codes are not forwarded to the client or ordinary logs.

An upload ticket issued before withdrawal can remain usable until its existing expiry; this implementation does not revoke signed storage capabilities immediately. Withdrawal prevents new scanner tickets and subsequent AI dispatch. Already admitted uploads/in-flight sends must not be described as instant revocation or erasure.

## 4. Exact changed-file list and reasons

All paths below are workspace-relative. Twelve existing tracked files changed; twelve files are new, including this report.

| File | Change/reason |
|---|---|
| `artifacts/api-server/src/lib/scannerConsent.ts` | New scanner-only version/disclosure, persisted-state queries, decisions and locked dispatch guard. |
| `artifacts/api-server/src/routes/scannerConsent.ts` | New authenticated self-scoped GET/PUT decision API; strict body validation and no-store responses. |
| `artifacts/api-server/src/routes/aiReceipt.ts` | Admission and actual provider recheck, bounded/no-retry SDK configuration, sanitized provider failures. |
| `artifacts/api-server/src/routes/aiMedia.ts` | Guard the downstream duplicate image handler without gating vision/voice/chat. |
| `artifacts/api-server/src/routes/storage.ts` | Dedicated consent-admitted scanner ticket URL; existing generic URL retained; fixed ticket-failure diagnostic. |
| `artifacts/api-server/src/routes/index.ts` | Register scanner decision endpoints. |
| `artifacts/api-server/src/test/scannerConsent.integration.test.ts` | New real PostgreSQL/HTTP/provider-seam tests. |
| `artifacts/api-server/src/test/healthIntegrityGate.integration.test.ts` | Explicit scanner grants in existing scanner fixtures only; existing lifecycle assertions unchanged. |
| `artifacts/api-server/tsconfig.scanner-consent.json` | Isolated no-emit check over changed server surfaces and their imports; inherited strictness unchanged. |
| `artifacts/rahal/app/(tabs)/ai.tsx` | Scanner entry, disclosure/decision state, fresh permission before picker/read/upload, refusal without fallback, account-stale protection. |
| `artifacts/rahal/components/SmartScannerConsentControl.tsx` | New separate scanner status/disclosure/action control. |
| `artifacts/rahal/lib/smartScannerConsentApi.ts` | New authenticated GET/PUT client calls; no local decision persistence or queue. |
| `artifacts/rahal/lib/smartScannerConsentPolicy.ts` | Tested scanner classifier, version/account/purpose checks, fresh-operation gate, no-write dismissal. |
| `artifacts/rahal/lib/smartScannerConsentPolicy.test.ts` | Executable policy/operation-count tests and source wiring assertions. |
| `artifacts/rahal/lib/privateUpload.ts` | Optional scanner ticket endpoint; default upload behavior unchanged. |
| `artifacts/rahal/localization/index.ts` | Scanner control/status/manual-entry labels only. |
| `artifacts/rahal/tests/ai-phase21-ux.test.ts` | Existing classifier assertions follow its extraction into the tested helper; retained vision/receipt distinctions. |
| `lib/db/src/schema/scannerConsent.ts` | New purpose-constrained decision-history table declaration. |
| `lib/db/src/schema/index.ts` | Export the new declaration. |
| `lib/db/migrations/0064_scanner_consent.sql` | New additive table/index migration, no historical migration rewrite. |
| `lib/db/migrations/meta/_journal.json` | Append the new migration entry; previous entries untouched. |
| `lib/api-spec/openapi.yaml` | Describe decision/ticket APIs and receipt permission response. No broad generated-client regeneration. |
| `scripts/test-scanner-consent-local.sh` | Reproducible native disposable PostgreSQL launcher and focused test command; cleanup on exit. |
| `docs/health-v9-smart-scanner-consent-implementation.md` | This implementation/evidence/limitation report. |

Generated logs, hash manifests and build/declaration outputs are ignored output, not additional source changes. No package/lockfile changes.

## 5. Persistence and migration evidence

`scanner_consent_decisions` is append-by-application decision history, with a server sequence ID, account FK, exact purpose, disclosure version, explicit state and server timestamp. It contains no image, extracted text, filename, location or general raw payload. The database constrains the purpose and decision-state values. Reads choose the latest ID for the authenticated account. There is no cross-purpose authorization table or privacy review/eligibility field.

The FK references `rahal_users` with `ON DELETE CASCADE`. This defines disposal of these permission decisions if an actual account deletion occurs; it does not fix or modify the existing account-deletion flow, establish legal retention, or authorize deleting motorcycle/source evidence. Historical grant/refusal/withdrawal rows are preserved during ordinary decisions. This is not a protected immutable compliance ledger: no administrator/DB-owner tamper-resistance or installed privilege attestation is claimed.

The test launcher creates a new owner-local PostgreSQL cluster under a randomized `/tmp/scanner-consent-*` directory, with Unix-socket-only listening and explicit test identity/target. It overrides the test process database URL and clears external qualification/TLS/provider settings; it does not read or connect to existing application/production databases. The existing `phase1Harness` creates additional disposable fixture databases, applies the complete committed migration chain, reapplies it as a no-op, then destroys its fixtures. The launcher stops and removes its cluster.

No migration was applied to an existing development, qualification or production database. Those environments need their own authorized migration before this feature is usable there. A missing table fails closed; it is not silently synthesized or bypassed.

## 6. Focused mandatory test matrix

These are executed tests, not a proposed test campaign. PostgreSQL authorization is real; AI/storage transport is mocked at existing seams. “Operation count” in mobile tests means entry into the actual production fresh-permission helper's protected picker/read/upload operation, not proof of a rendered device interaction.

| Required scenario | Executed oracle; expected dispatch/state |
|---|---|
| 1. No consent | HTTP scanner and ticket admission reject; 0 provider/ticket calls; ABSENT remains. |
| 2. Explicit refusal | Decision persists; three direct requests reject; 0 provider calls; DENIED remains. |
| 3. Dismissal | Production disclosure-action helper executes DISMISS with 0 writes; repeated GETs add no DB decisions; protected operation count 0. UI wiring/source assertion connects dismissal to this action. |
| 4. Valid narrowly scoped grant | Real grant and scanner ticket succeed; receipt extraction invokes provider once. |
| 5. Forged `consent=true` | Direct HTTP extra Boolean cannot authorize; 0 provider calls without persisted grant. |
| 6. Another account | Other account remains ABSENT and cannot reuse the grant; count remains the one authorized owner call. |
| 7. Withdrawal | Subsequent/repeated calls reject with 0 new provider calls; prior decision evidence remains. A withdrawal during the storage-read window is rechecked before provider dispatch. |
| 8. Superseded disclosure | HTTP old-version grant rejected; persisted old grant has allowed=false and 0 provider calls. Mobile also rejects mismatched required/saved versions. |
| 9. No training/other-AI authority | DB purpose constraint rejects model-training authorization; strict decision body rejects purpose injection; mobile checks exact purpose. This is not a blanket consent gate for existing independent chat/vision. |
| 10. Other authorization fails | Foreign bike, protected domain inputs, invalid media and exhausted credits all prevent provider calls despite scanner grant. Independently mounted downstream handler also rejects withdrawn permission. |
| 11. Raw sensitive input/logs | Provider error deliberately includes a private marker in message/code; result is fixed 503 OCR_PROVIDER_FAILED, not the marker. Captured successful-run logs contain neither marker nor the test image Base64; source logging assertions also run. Provider invocation count is 1 for the injected provider failure. |
| 12. Unrelated functionality | Refusal does not block motorcycle reads or generic upload ticket (1 generic ticket, 0 receipt provider calls). Selected existing general/free-form chat and media/voice/vision unit tests pass. |
| 13. Offline | Production fresh-permission helper rejects failed status read; 0 protected operations and no persistence. No permission cache/outbox is added. |
| 14. Repeated requests | Repeated denied/withdrawn HTTP and mobile attempts stay blocked, 0 provider/protected operations. Existing in-flight duplicate receipt replay does not dispatch again or reserve twice. |
| 15. Concurrency | Native `pg_stat_activity` lock-wait witness proves withdrawal waits during admitted work. After acknowledgement another dispatch is rejected; mock dispatch count exactly 1. Concurrent explicit decisions agree with the final persisted sequence; a scanner request invokes the provider exactly 1 or 0 according to that state. |

### Actual commands, results and output

Run from repository root unless noted. Counts below are separate completed runner results, not a fabricated combined campaign.

| Command | Actual result | Output under `generated-artifacts/scanner-consent/` |
|---|---|---|
| `bash scripts/test-scanner-consent-local.sh` | Exit 0; 5 files, **25 passed**: 15 new DB tests + 10 existing media unit tests. Migration chain applied/reapplied successfully. | `backend-tests-complete.log`, `backend-tests-complete.exit` |
| `bash scripts/test-scanner-consent-local.sh src/test/healthIntegrityGate.integration.test.ts src/test/phase15.integration.test.ts -t 'replays Scanner request\|rejects stale provider results\|supports an owner-scoped general conversation\|supports free-form chat'` | Exit 0; **10 passed, 37 skipped**. Only the selected scanner lifecycle/replay and unrelated-chat controls ran, not whole Health/B1 qualification. | `affected-existing-tests.log`, `affected-existing-tests.exit` |
| `cd artifacts/rahal && node --experimental-strip-types --test lib/smartScannerConsentPolicy.test.ts lib/aiPhase15.test.ts tests/ai-phase21-ux.test.ts tests/ai-phase15-localization.test.ts tests/localization-contract.test.ts tests/ocr-assurance-presentation.test.ts` | Exit 0; **35 passed**, 0 failed. | `mobile-tests.log`, `mobile-tests.exit` |
| `pnpm --filter @workspace/api-server exec tsc -p tsconfig.scanner-consent.json --noEmit` | Exit 0; scoped server surface and imported dependencies, not all repository test files. | `api-typecheck-complete.log`, `api-typecheck-complete.exit` |
| `pnpm --filter @workspace/rahal exec tsc -p tsconfig.json --noEmit` | Exit 0; package-local mobile compiler. | `mobile-typecheck.log`, `mobile-typecheck.exit` |
| `pnpm --filter @workspace/api-server run build` | Exit 0. | `api-build.log`, `api-build.exit` |
| `git diff --check` | Exit 0. Read-only Git inspection; no Git mutations. | Workspace/tool output. |

The initial DB run failed (9 failed/14 passed) because the newly written fixture used `upload_claims` instead of the existing `private_upload_claims`. This was a fixture error before provider assertions, not a passing product result. Its log is retained as `backend-tests.log`/`.exit`. Corrected intermediate runs and the final 25-test run are separate retained outputs, not added together. An optional YAML-parser attempt initially failed because that parser was not exposed directly by the spec package; using the existing installed YAML package subsequently parsed the spec and confirmed both new endpoints and schemas without installing anything.

No live AI, storage-provider, store, native-device, legal or deployed-privilege qualification was performed.

## 7. TypeScript, build and preview observations

The isolated API config extends existing compiler rules and includes the changed routes/helper/new integration test. No strict options or security guards were weakened. The mobile package-local check passed. The API bundle built successfully.

The API and mobile-preview workflows each restarted once after the implementation batch. API logs confirm listening on port 5000. Metro reports readiness on port 8080. The preview's native DevTools helper reports a missing `libglib-2.0.so.0`; that helper issue was not fixed by an unrelated dependency/environment change.

The browser screenshot reached the public “Preparing RAHAL” startup screen, with no application exception in the capture browser log. It did **not** verify the signed-in Smart Scanner control, click grant/refuse/withdraw, or exercise the native picker. No auth bypass or test login was introduced. Runtime UI rendering/interaction remains an explicit verification limitation, not a claimed end-to-end device result.

## 8. Integrity and historical boundaries

Before the first edit for this brief, a SHA-256 manifest captured **4,100 initially tracked files** and Git status was clean. The post-edit comparison found **12 intended changed tracked files, 4,088 byte-identical tracked files, and 0 missing baseline files**. New files are separately listed above. Evidence: `generated-artifacts/scanner-consent/before-hashes.json` and `integrity.json`. This is a genuine implementation-start baseline, not an invented original Health acceptance baseline.

The existing privacy/consent/account-deletion proposal, Health calculator, odometer authority, maintenance command authority, subscription implementation, conversational AI route/provider, source/purge/privacy-review machinery, canonical H0–H20 documents, previous SQL migration files and tracked historical reports/evidence remain byte-identical to that captured baseline. The existing scanner test file changed only to supply the newly required scanner prerequisite, not to weaken lifecycle or evidence assertions. Untracked/ignored pre-existing files were not exhaustively byte-attested.

No rebase, commit, push, reconciliation manipulation, Main application, deployment, publication or task-history alteration was performed. Normal administrative completion must use its existing guard, not bypass it.

## 9. Known gaps and non-claims

- Not a generic consent framework and not consent completion for conversational AI, vision, voice, analytics, training or improvement. None of those purposes is newly authorized here.
- Provider activation, terms/settings/retention, processor deletion, international transfers, launch-jurisdiction lawful bases and store declarations remain unverified. No promise of zero retention, full compliance or store approval.
- Existing upload ticket expiry and storage cleanup remain as before; issued signed tickets are not immediately revoked by withdrawal. This is not data erasure or an upload-capability revocation system.
- Acknowledged withdrawal excludes later server dispatch. Already admitted in-flight provider work can finish; the UI waits for the persisted decision. DB/network crash/failover behavior and provider receipts were not qualified.
- Decision history is application append history, not a protected privacy eligibility ledger. Installed runtime-role and default-privilege inspection was not performed.
- Migration is exercised only in disposable local databases. Existing runtime databases are not asserted to have it. A missing migration makes the optional scanner unavailable, not authorized.
- English disclosure body is current; translated versioned disclosure text and actual signed-in/native interaction evidence remain outstanding.
- No account deletion, source detachment, B1/B2 work, historical Health recomputation, new scoring, TTL, retry queue or UNKNOWN recovery was implemented.

## 10. Next bounded deletion phase and unchanged gates

After independent review of this consent slice, the next bounded phase should define an explicit account-deletion contract and testable lifecycle requirements **before** implementation. Prerequisites include owner/legal decisions on jurisdictions/lawful retention, PII versus legitimate permanent motorcycle facts/shared UGC, all historical ownership cases, provider/object/backup completion and restoration suppression, authenticated app/web initiation/status, interrupted deletion semantics, and the privacy/rights authority boundary.

The existing `docs/health-v9-privacy-consent-account-deletion-policy-proposal.md` remains the unchanged policy/findings reference. This implementation neither removes its ownership-history blocker finding nor treats permanent motorcycle history as an automatic legal basis to retain personal information. No alternate purge or detachment authorization is created.

Administrative completion remains separate from source/test delivery; if the normal completion guard still reports pending reconciliation, report it without resuming, abandoning or bypassing that process.

**F1 NON-AUTHORIZING · B1 PARTIAL · B2 SEPARATELY UNAUTHORIZED · HEALTH V9/H4 OPEN · H0–H20 UNCHANGED · MAIN APPLICATION UNAUTHORIZED.**
