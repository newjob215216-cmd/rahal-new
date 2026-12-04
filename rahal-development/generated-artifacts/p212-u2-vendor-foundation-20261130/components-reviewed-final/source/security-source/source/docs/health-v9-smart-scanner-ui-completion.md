# Smart Scanner: targeted consent UI completion

## Result and limits

**Source and focused automation: PASS. Authenticated browser/native visual sign-off: BLOCKED, not verified.** This completes the feasible bounded UI/test slice, not full privacy qualification, store compliance, Health closure or operational rollout.

The purpose remains `smart_scanner_external_ai_processing` and disclosure version remains `2026-10-25.1`. Backend authorization, upload transport, API endpoints, migrations, storage, unrelated AI routes, Health calculations and subscription behavior were not modified. No Git state manipulation, reconciliation repair, commit, push, deployment or Main application was performed.

## Implemented UI corrections

* Explicit approval, refusal, withdrawal and dismissal retain their original semantics. Dismissal writes nothing. Approval saves a decision only; it does not automatically select/upload/process an image.
* Status presentation distinguishes absent/refused/withdrawn/current grant and a grant requiring review. An outdated or disallowed grant no longer appears as current permission.
* Loading and saving states disable conflicting controls and expose accessible disabled/busy/expanded properties. All buttons have explicit accessible labels; status has polite live-region/alert semantics. Controls have a minimum 44-unit height. Actual screen-reader announcements and native touch behavior remain unverified.
* Approval/refusal are blocked while loading, saving, unavailable or missing a current disclosure. A known grant still exposes withdrawal. Unknown required versions cannot submit the client's older approval.
* Arabic and Turkish disclosure translations supplement the exact known versioned English server disclosure. The canonical server text remains visible verbatim. An unknown/revised server disclosure is not replaced by an older translation. Arabic translated text/status use RTL direction and right alignment; the canonical English body retains LTR direction. Saudi Arabic inherits the Arabic presentation.
* Before a new receipt scan, missing/refused/withdrawn permission opens the disclosure and now explains that explicit approval is required and closing/refusing grants nothing.
* Structured server consent denial is recognized through the existing API error body as well as the original error message.
* Status errors no longer assert “nothing was uploaded.” Receipt-processing errors explain that upload/processing may already have started, that previously sent data cannot be recalled, and that retry is explicit—not automatic fallback.
* A decision response failure now says the choice could not be **confirmed**, rather than claiming that the server definitely did not save it. The existing fresh server-status reconciliation remains.
* Latest-read invalidation prevents older GET responses from overwriting newer reads, account resets or acknowledged decisions. An immediate interaction guard prevents duplicate decision submissions before a state rerender. These are presentation/race protections, not server authority.

## Security wiring retained

The existing client still uses:

* `GET /api/account/consents/smart-scanner` for fresh status.
* `PUT /api/account/consents/smart-scanner` with explicit state and the unchanged disclosure version.
* The protected scanner ticket and binary PUT, not generic signed uploads.
* The intended receipt OCR endpoint, with no denial fallback to conversational vision.

Fresh permission is checked before receipt selection and again before reading/uploading selected media. Local/cached display state cannot create authority. The server remains the authorization boundary. Neither `privateUpload.ts` nor `scannerUploadTransport.ts` changed. Refusal and failed processing preserve the selected image/draft under the existing screen behavior.

## Supported browser investigation

The previous evidence file `generated-artifacts/scanner-consent-verification-20261025-nRr4z4/verification-results.json` records a prelaunch **`Unknown config kind: testing`** error, no synthetic account session and no mocked consent responses.

This slice retried the documented supported testing callback with `config.$kind = testing`. It failed at the same boundary:

```text
ModelCallbackError: Unknown config kind: testing
```

The new result is preserved in `generated-artifacts/scanner-ui-completion/browser-runner.json`. It is a runner-launch failure, not evidence that a scanner interaction failed. No unsupported browser installation, fabricated signed-in session, auth-claim override or substituted consent response was used.

The managed mobile preview was restarted after the implementation and then after the final localized retry-label/test-ID adjustment, because its CI mode disables reloads. Metro successfully bundled and served the application. The optional native DevTools helper still reports its existing missing `libglib-2.0.so.0`; that warning did not prevent Metro serving the web app. No unrelated dependency fix was attempted. API and Control Center workflows were not restarted or reconfigured.

The fresh `/ai` capture at port 8080 shows **Preparing RAHAL / Loading**, not authenticated scanner controls. The capture browser reported no application exception at that point; this is not proof that startup finishes or that the consent journey renders. Screenshot: `generated-artifacts/scanner-ui-completion/public-ai-preview-only.jpg`.

**Exact remaining prerequisites:** a working supported browser runner that accepts the testing configuration; a genuine authorized synthetic Clerk test session without fabricated claims; and an isolated preview backend with the existing consent/upload schema and mocked provider boundaries. Then verify the actual mounted journey—inspect, approve, refuse, dismiss, withdraw, offline/denied/interrupted behavior, EN/AR/TR layout, keyboard/focus and screen-reader behavior. Real native picker/Blob/header behavior needs a native-device test separately. No real authenticated journey or native UI sign-off is claimed here.

## Executed tests and TypeScript

New evidence is isolated under `generated-artifacts/scanner-ui-completion/`. The runner records exact shell-escaped commands, combined stdout/stderr and exit codes in `.command`, `.log`, `.exit` files.

| Command | Evidence prefix | Final result |
|---|---|---|
| `cd artifacts/rahal && node --experimental-strip-types --test tests/smart-scanner-consent-ui.test.ts lib/smartScannerConsentPolicy.test.ts lib/scannerUploadTransport.test.ts lib/privateUploadTransport.test.ts tests/ai-phase21-ux.test.ts` | `client-tests-final-3` | **45 passed; 0 failed/skipped/cancelled; exit 0** |
| `pnpm --filter @workspace/rahal exec tsc -p tsconfig.json --noEmit` | `mobile-types-final-3` | **Exit 0**, no diagnostics, unchanged strict configuration |
| `git diff --check` | `diff-check` | **Exit 0** |

Versions: Node 22.23.4, pnpm 10.26.1, **mobile package-local TypeScript 6.0.3** (`versions.*`). The root/API compiler was not substituted.

The combined command includes **19 new UI/presentation tests** and 26 existing permission/transport/AI-UX checks. The new tests execute the actual TSX component function, real React element creation and actual locale resources, substituting native host elements/theme only. They inspect rendered element properties and invoke actual component callbacks. They are **component-tree/callback tests**, not a mounted browser/native renderer or authenticated API test.

Coverage includes:

* Explicit grant/refusal; dismissal with zero decisions or scan events.
* All four consent statuses and the withdrawal callback.
* Loading/saving/unavailable announcements and disabled decision handlers.
* Missing disclosure, retry, closed panel and obsolete grant/required version.
* EN/AR/AR-SA/TR labels, translated disclosure, RTL/LTR styles and accessibility properties.
* Unknown disclosure preserved verbatim; known canonical text checked against the unchanged server source.
* Production latest-read guard behavior and structured denial recognition.
* Actual client consent API module executed with a synthetic transport to verify endpoint, method, version and failure propagation.
* Existing executable fresh-permission and one-attempt scanner transport tests still deny offline/stale/refused/withdrawn processing and automatic fallback.

Full AI-screen hook mounting and asynchronous account-switch/decision races are not browser-tested. Their screen wiring is source-checked; the production read guard and component callbacks are executable-tested. Localization resource/style assertions are not a visual Arabic typography or legal translation sign-off.

Earlier attempts remain preserved: the initial 45-test run passed; `mobile-types-1` failed on a new test-harness index typing, corrected without weakening configuration. The next test run had 44 passes/1 failure because an existing source assertion expected the literal consent error code directly in the screen after it moved behind the tested denial helper. That assertion now checks the real helper wiring. Subsequent completed runs pass 45/45; final names above identify the acceptance evidence. Counts are not summed across reruns.

No backend, production, live AI/storage, B1/V2 qualification or side-effecting historical storage suite was run. No sensitive image fixtures or media logs were added.

## Exact changed-file list

### Four modified existing files

1. `artifacts/rahal/app/(tabs)/ai.tsx` — presentation race/decision guards, structured denial and explicit approval/error copy, localized consent props.
2. `artifacts/rahal/components/SmartScannerConsentControl.tsx` — truthful status, version-bound translated disclosure, accessible labels/states, loading/decision interaction protections and retry/dismiss selectors.
3. `artifacts/rahal/localization/index.ts` — scanner-only EN/AR/TR disclosure/status/approval/save/error strings; no unrelated dictionaries redesigned.
4. `artifacts/rahal/lib/smartScannerConsentPolicy.test.ts` — update one existing screen-wiring assertion to the extracted, executable-tested denial helper.

### Three new repository files

5. `artifacts/rahal/lib/smartScannerConsentPresentation.ts` — pure presentation/version/denial helpers and latest-read invalidation; no persistence, network call or authorization grant.
6. `artifacts/rahal/tests/smart-scanner-consent-ui.test.ts` — 19 focused component-tree/presentation/API-contract checks following the existing node:test conventions.
7. `docs/health-v9-smart-scanner-ui-completion.md` — this separate report, consistent with the preceding bounded scanner reports; no historical report overwritten.

Ignored outputs: fresh baseline/integrity records, supported-runner failure JSON, command/log/exit artifacts, public-only screenshot and mobile workflow log. Agent memory received a topic/index note recording why translated client text must not replace unknown server policy; these are ignored collaborator-memory files, not runtime implementation.

## Preservation and program status

A trustworthy pre-edit SHA-256 baseline captured **4,252 existing tracked/protected files**. Final comparison reports **4,248 identical, exactly the four authorized modifications, zero missing**. All **126 historical files** in the consent, consent-verification, upload-correction, adversarial-review and F-01–F-03 evidence directories remain unchanged. The older supplied historical-output hash manifest is also checked separately. Previous reports remain byte-identical. Final changes are limited to the seven repository paths above; no backend, transport, migration, F1, subscription or Health file changed.

**F1 remains non-authorizing. B1 remains PARTIAL. B2 remains separately unauthorized. Health V9/H4 remain OPEN. H0–H20 and the offline-owner policy remain unchanged. Main application remains unauthorized.** The pending reconciliation guard is not repaired or bypassed; formal closure is separate from these test results.
