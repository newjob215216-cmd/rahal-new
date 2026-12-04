# Account-deletion targeted corrections — second pass

## 1. Disposition and scope

The six items in the attached second-pass BUILD brief were implemented in the
assigned checkout. This is not whole-account erasure, production qualification,
Health closure, purge authorization, or evidence of application to platform Main.

H0–H20 is unchanged. Health V9/H4 remain OPEN; F1 remains non-authorizing;
B1 remains PARTIAL; B2 remains separately unauthorized. No database migration,
schema change, billing-policy change, transfer change, replay minimization,
Health publication change, or global lock-helper default change was made.

The last completion attempt before this BUILD returned `reconcile_in_progress`.
This report does not claim task completion or resolve that condition.

Evidence directory throughout this report:

`generated-artifacts/account-deletion-second-pass/` (**E/**).

Historical reports and evidence were not overwritten. In particular,
`docs/account-deletion-corrective-pass.md` and its evidence appendix retain
their original findings and results.

## 2. Precise changed-file inventory

Paths are repository-relative.

| File | Change |
|---|---|
| `artifacts/api-server/src/routes/scannerUpload.ts` | Existing sync-owner lock before consent's account-row lock in ticket, claim-consumption and provider-write transactions. All existing checks remain in their transactions. |
| `artifacts/api-server/src/routes/aiMedia.ts` | Move existing sync-owner acquisition before consent in dormant image entry path; preserve early Scanner-claim rejection. |
| `artifacts/api-server/src/lib/aiCredits.ts` | Only `increaseReservation`: opt into the existing protected owner check. Refund, recovery, reserve/replay and commit logic are unchanged. |
| `artifacts/api-server/src/routes/aiReceipt.ts` | Authoritative deletion check after finalization's existing Scanner access/owner boundary and before OCR fields are written. Existing catch/refund/cleanup remains intact. |
| `artifacts/api-server/src/lib/accountDeletion.ts` | Return status from the processing transaction rather than querying again after it commits. |
| `artifacts/api-server/src/routes/accountDeletion.ts` | Distinguish confirmed acceptance with unavailable details from unconfirmed acceptance. |
| `artifacts/api-server/src/routes/garage.ts` | Check pending deletion after the permanent-delete handler's existing owner lock; return controlled 423. No other purge logic changed. |
| `artifacts/rahal/lib/accountDeletion.ts` | Typed acknowledgement union; EN/AR/TR known-acceptance/unavailable copy and state application helper. |
| `artifacts/rahal/app/account.tsx` | Use acknowledgement helper; preserve prior status when details are unavailable. |
| `lib/api-spec/openapi.yaml` | Document truthful 202 branches and unconfirmed 503, including nullable details and correlated response shapes. |
| `artifacts/api-server/src/test/accountDeletionSecondPass.integration.test.ts` | New 12-case disposable PostgreSQL suite, real HTTP handlers and native lock observations. Uses existing real-capacity harness option. |
| `artifacts/rahal/tests/account-deletion-ui.test.ts` | Add known-acceptance/unavailable client-state regression, including all three languages. |
| `scripts/account-deletion-second-pass-evidence.cjs` | New pass-specific baseline and integrity inventory utility. Never writes earlier evidence directories. |
| `docs/account-deletion-second-pass.md` | This report; new file, not a historical report replacement. |

Generated-only files include per-command logs/exit records, compiler config/caches,
hash manifests, extracted per-case events, `suites.json`, the web export and one
public-preview screenshot. They remain under the already-ignored E/ directory.
The API build writes the existing ignored API dist output.

## 3. Defect-by-defect implementation and test matrix

Test source for the twelve names below:
`artifacts/api-server/src/test/accountDeletionSecondPass.integration.test.ts`.
Every case passed in the retained combined runner, E/`regression.log`, exit 0.

| Item | Exact new test name(s) | Demonstrated result and boundary |
|---|---|---|
| A: ordering | `Scanner waits on S without holding U; queued deletion wins without an opposing-lock cycle` | Native S waiters plus independent U NOWAIT acquisition; deletion queued first commits; Scanner fails consent and issues no claim. |
| B: upgrade fence | `evidence-bearing retrieval cannot upgrade after acceptance; refund remains exactly once` | Actual chat retrieval returns a nonempty evidence array, reaches `increaseReservation` exactly once, rejects 423 without upgrade debit/ledger entry, invokes no provider, then refunds only original reservation. |
| B: normal control | `normal reservation upgrades debit only the delta and a repeat upgrade does not debit twice` | Real PostgreSQL normal upgrade debits 1 additional credit, reserves it, and repeated upgrade leaves amounts unchanged. |
| C: late OCR | `OCR finalization loses to accepted deletion and refunds without content` | Deletion wins S before finalization. No extracted invoice content reaches the proposal; existing failure path records controlled error, refunds 5 exactly once, reserved becomes 0, available balance is restored, cleanup is invoked. |
| C: normal control | `OCR normal control preserves a PENDING proposal and reservation` | Normal extraction returns 201 with PENDING content and 5 credits still reserved; no premature success/credit commit. |
| D: old read point | `returns its transaction snapshot without the old post-commit status query; GET and duplicate keep identity` | A throwing trap is armed at the old top-level execute point. It is never called. Transaction snapshot returns 202, later GET and duplicate POST retain the same request ID and nonterminal state. |
| D: known acceptance | `reports known acceptance when the later processing/status transaction is unavailable` | Acceptance commits; injected later transaction failure yields 202, accepted true, statusAvailable false, null details. GET finds REQUESTED; retry preserves identity. |
| D: rollback control | `definite pre-commit failure rolls back acceptance and does not claim accepted` | Inject after actual acceptance callback work but before COMMIT; real transaction rolls back. HTTP does not assert acceptance; GET is null and withdrawal count is 0. |
| D: ambiguous acknowledgement | `lost acceptance COMMIT acknowledgement is unconfirmed, never guaranteed rollback or success` | Real acceptance transaction commits; test seam rejects its returned acknowledgement. HTTP says UNCONFIRMED, not rollback or success; GET finds the request and retry preserves identity, with one withdrawal receipt. |
| E: permanent fence | `permanent delete rechecks pending state after its existing owner boundary without expanding purge authority` | Already-admitted request waits behind acceptance and returns 423; root owner/revision unchanged. Nonpending active-bike control retains 404/trash-first behavior. |
| F: exhaustion | `pending-deletion recovery denies exhausted capacity atomically` | Existing included slot occupied; explicit recovery denied 409; owner, revision, deleted timestamp and audit/sync counts unchanged. |
| F: successful recovery | `pending-deletion recovery restores once and does not duplicate audit/sync on repeat or stale revision` | Stale attempt changes nothing; valid recovery restores once with exactly +1 audit and +1 sync; repeat/stale-after-success attempts return 404 without new events. |

No assertion treats a helper's presence as qualification of every route.
The normal permanent-delete control checks the unchanged trash prerequisite; it
does not claim a successful purge with source/ownership/history guards. Those
authorities were neither weakened nor bypassed for a destructive control.

## 4. Exact controlled schedules and observations

S = existing sync-owner row lock. U = existing account-row lock.

### A. Opposing Scanner/deletion schedule

1. Independent native client holds S.
2. Start real `acceptDeletion`; observe its native S lock waiter.
3. Start real Scanner ticket HTTP request; observe its S lock waiter.
4. Independent native client takes U `FOR NO KEY UPDATE NOWAIT`, then rolls back.
5. Release S. Queued deletion obtains S then U and commits.
6. Scanner continues after S, sees withdrawn/deletion-blocked consent, returns 403.
7. Assert zero claims.

The old U→S path would hold U at step 4 and fail the independent NOWAIT oracle.
E/`regression.log` records `LOCK_WITNESS` with PIDs, waiting SQL, wait events and
`pg_blocking_pids`, plus the `ORDER` events. Example from that execution:
deletion PID 10819 blocked by 10816, Scanner PID 10820 queued behind 10819.
This is a deterministic lock-order witness, not a claim of live-load qualification.

### B. Upgrade

1. Real HTTP chat reserves TEXT_SIMPLE and pauses retrieval.
2. Snapshot balance/reserved; acceptance commits under S→U.
3. Retrieval returns nonempty evidence, requiring TEXT_MANUFACTURER upgrade.
4. Guarded upgrade reaches the real function and rejects; snapshot before/after
   rejection matches, and no additional RESERVE ledger entry exists.
5. Existing chat failure handling refunds the original 1 credit once.
6. Repeated refund remains a no-op.

The final refund legitimately changes available/reserved amounts. “No upgrade
change” does not mean refund/recovery was disabled.

### C. OCR

1. Existing upload authority/claim/reservation succeeds; fake extractor pauses.
2. Consent intentionally holds U through extraction. Start acceptance: it owns S
   and waits for U; native PostgreSQL observations establish that wait.
3. Release extraction. Consent releases U; acceptance gets U and commits.
4. Finalizer must wait behind acceptance's S, then rejects before payload write.
5. Existing failure transaction records FAILED/error code and refunds. Existing
   cleanup runs; no private-invoice OCR content is persisted.

It would violate preserved consent semantics to claim deletion acceptance can
acknowledge while the extractor still holds U. This test deliberately respects
that boundary rather than moving provider checks or weakening consent.

### D. Acknowledgement fault models

The old-read test arms a throwing trap and proves that the removed read point
is not reached; it does not pretend a now-absent query actually failed.

The pre-COMMIT case throws inside the actual transaction after its callback
work, establishing rollback and database absence.

The ambiguous-acknowledgement case runs the actual PostgreSQL transaction to
completion, then rejects at the transaction-promise acknowledgement seam.
This tests the API's response to committed-but-unacknowledged work. It is
**not** a TCP packet-loss, backend-termination or driver/pool recovery qualification.

### E. Permanent delete and F. recovery

Permanent-delete schedule: hold S; queue acceptance first; start already-admitted
delete and observe S wait; release; acceptance commits; handler's new D check
returns 423. No purge/source trust root is changed.

Capacity fixture uses `createPhase1Database({ enforceBillingCapacity:true })`:
create A, trash A, create B to fill the included active slot, accept deletion,
attempt explicit recovery of A. Denial leaves root and effect counts unchanged.
The separate within-capacity case checks stale, successful and repeated requests.
There are no fabricated purchased slots or changed harness defaults.

## 5. Acknowledgement contract and client

Normal accepted response:

```json
{"accepted":true,"statusAvailable":true,"request":{"id":"...","status":"BLOCKED","deletionComplete":false,"operations":[]}}
```

Known durable acceptance, unavailable processing/status:

```json
{"accepted":true,"statusAvailable":false,"request":null,"code":"DELETION_STATUS_UNAVAILABLE"}
```

Both are HTTP 202. The latter does not assert a processing outcome or erase an
already-loaded client status. Client copy explicitly says accepted, details
temporarily unavailable, refresh/retry, deletion not complete.

When acceptance does not return successfully, HTTP 503:

```json
{"code":"DELETION_REQUEST_UNAVAILABLE","acceptance":"UNCONFIRMED"}
```

This deliberately includes ambiguous COMMIT. The API does not infer rollback
from an exception. Definite early authentication/confirmation/identity refusals
retain 401/400/403. A new pre-COMMIT database failure is conservatively unconfirmed
at the HTTP boundary; the test separately proves that particular injected
transaction rolled back. No response claims there cannot already be a prior
idempotent request. GET/retry establishes identity when available.

The processing status snapshot is read inside its existing locks and is returned
only when the transaction promise resolves after COMMIT. Controlled processing
failure still uses its existing savepoint and FAILED state. Account-level
COMPLETED remains prohibited by existing schema and tested lifecycle behavior.

## 6. Commands, working directories, counts and retained failures

All shell commands below were launched from `/home/runner/workspace`.
Each `pnpm --filter ... exec/run` uses that package's directory internally.
The disposable runner moves to repository root, creates its own Unix-socket
PostgreSQL cluster, overrides database targets and unsets qualification/provider
environment variables, then runs Vitest in `artifacts/api-server`.
No migration command targeted an existing workspace/qualification/production DB.

Exact expanded launch strings and cwd are in each E/`*.command`; raw outputs in
matching `*.log`; numeric results in `*.exit`.

### Database commands

Focused runs 1 and 2, same command:

```sh
CLERK_TELEMETRY_DISABLED=1 DO_NOT_TRACK=1 bash scripts/test-scanner-consent-local.sh src/test/accountDeletionSecondPass.integration.test.ts --reporter=verbose
```

| Evidence | Actual result | Exit |
|---|---|---|
| `focused-1.*` | 10 passed, 2 failed, 0 skipped | 1 |
| `focused-2.*` | 12 passed, 0 failed/skipped | 0 |

Both first-run failures were test expectations of 200 for the existing trash
endpoint; actual contract is 204. Only the new assertions were corrected.
The failed log was preserved; it is not counted as a passing suite.

Combined retained run:

```sh
CLERK_TELEMETRY_DISABLED=1 DO_NOT_TRACK=1 bash scripts/test-scanner-consent-local.sh src/test/accountDeletionSecondPass.integration.test.ts src/test/accountDeletionCorrections.integration.test.ts src/test/accountDeletion.integration.test.ts src/test/scannerConsent.integration.test.ts src/test/scannerUpload.integration.test.ts src/test/ownership-transfer-privacy.integration.test.ts --reporter=verbose
```

E/`regression.*`: **6 files, 62 passed, 0 failed/skipped, exit 0**.

| Suite under `artifacts/api-server/src/test/` | Executed cases |
|---|---:|
| `accountDeletionSecondPass.integration.test.ts` | 12 |
| `accountDeletionCorrections.integration.test.ts` | 13 |
| `accountDeletion.integration.test.ts` | 5 |
| `scannerConsent.integration.test.ts` | 15 |
| `scannerUpload.integration.test.ts` | 16 |
| `ownership-transfer-privacy.integration.test.ts` | 1 |

Every actual per-case name is retained in verbose `regression.log`, extracted
`test-events.txt`, and grouped `suites.json`. Existing names also remain in the
historical appendix. These totals are one executed combined command, not sums
of the focused retries.

All identities/media are synthetic. OCR, storage and chat provider seams are
fake; database migrations, SQL locks and HTTP handler logic are real. The older
correction suite's SDK test uses a synthetic key/origin and intercepts transport.
No real Clerk, payment, object-storage deletion or model-provider qualification
is claimed.

### Client tests and scoped builds

| Command | Evidence stem | Actual result |
|---|---|---|
| `pnpm --filter @workspace/rahal exec node --experimental-strip-types --test tests/account-deletion-ui.test.ts` | `mobile-tests` | 3 passed, 0 failed/skipped, exit 0; fetch is fake, client source transpiled by existing harness |
| `pnpm --filter @workspace/api-server exec tsc -p ../../generated-artifacts/account-deletion-second-pass/tsconfig-api.json --tsBuildInfoFile ../../generated-artifacts/account-deletion-second-pass/api-second-pass.tsbuildinfo` | `api-types-1`, `api-types-final` | Both exit 0 |
| `pnpm --filter @workspace/api-server run build` | `api-build` | Exit 0 |
| `pnpm --filter @workspace/rahal exec tsc --noEmit --incremental --tsBuildInfoFile ../../generated-artifacts/account-deletion-second-pass/mobile-second-pass.tsbuildinfo` | `mobile-types` | Exit 0 |
| `CI=1 EXPO_NO_TELEMETRY=1 pnpm --filter @workspace/rahal exec expo export --platform web --output-dir ../../generated-artifacts/account-deletion-second-pass/mobile-web` | `mobile-export` | Exit 0 |

The API typecheck is explicitly scoped to the real app production import graph
and new integration suite, not a claim that every historical test/docs fixture
passes package-wide TypeScript. Original package strict options, Node type roots
and app augmentation are retained in E/`tsconfig-api.json`. Both API and mobile
compiler caches are pass-specific; earlier caches were not reused.

Client test output includes the existing Node module-type warning. Web export
contains ordinary Expo/plugin diagnostics; no new package changes were made.

### Preview observation

The existing Mobile Preview workflow was restarted once after client changes.
The `/account` screenshot at port 8080 is E/`account-public-preview.jpg` and shows
the unsigned browser's “Preparing RAHAL / Loading…” screen, not the signed-in
deletion panel. Signed-in rendering/interactions remain unverified.

Mobile workflow logs reported a React Native DevTools installation failure from
missing `libglib-2.0.so.0`, while Metro bundled and served the page. No unrelated
environment/package repair was attempted. API runtime tests used new disposable
databases, not the long-running workspace API process. The latter was not
restarted or used for authenticated mutation validation.

## 7. Protected integrity and historical preservation

Before production edits:

```sh
node scripts/account-deletion-second-pass-evidence.cjs baseline
```

Captured 4,264 current files, including tracked source and the retained review
and correction evidence directories. E/`baseline.json` is never overwritten.

After changes:

```sh
node scripts/account-deletion-second-pass-evidence.cjs
git diff --check
```

E/`integrity.json`, `integrity.log`, `integrity.exit` retain results. No protected
baseline files differ. Health, odometer, consent, upload-acceptance primitives,
private cleanup, maintenance authority/engine, migrations and historical deletion
reports/evidence remain unchanged.

The independent comparison with the earlier authorized correction baseline
checks 1,225 protected entries. Its sole difference is
`lib/db/migrations/meta/_journal.json`, which already differed at this pass's
capture because the first correction registered migration 0067. This pass did
not change the journal. The current pre-edit/post-edit comparison verifies that;
the earlier baseline is neither rewritten nor falsely reported identical.

The new utility also inventories new files and hashes pass-generated outputs.
No old log, report, manifest or named compiler cache was overwritten. The
first-pass integrity script was not rerun because it would overwrite its own
historical manifest.

## 8. Remaining gaps and unresolved boundaries

- The acknowledgement fault is an explicit API-boundary simulation after a real
  PostgreSQL commit, not native packet-loss or leased-client recovery evidence.
- Only Scanner ticket admission has the new independent opposing-lock witness.
  Other affected Scanner entrypoints retain source checks and existing upload/
  consent regressions, not separate deletion race qualification for every phase.
- No universal route/worker/webhook race qualification is claimed.
- No successful permanent purge/source-detachment qualification was added.
- Signed-in UI, real identity, live providers/storage, device copies, external
  processors/backups, production multi-process behavior and production readiness
  remain unqualified.
- Replay responses, transcripts, OCR/media content already retained, grounding
  audits, ledger/credit records and billing policies are not minimized or changed.
- Existing reads' classification effects, billing notifications/refunds/recovery,
  transfer resolution and already-admitted Health behavior are untouched.
- Local branch name `main` and committed history do not establish platform Main
  application. No push, reset, rebase, branch change, deployment or manual commit
  was performed. This report makes no unsupported platform-Main claim.
- Pending reconciliation was not repaired or bypassed. Formal completion cannot
  be claimed while `reconcile_in_progress` remains active.
