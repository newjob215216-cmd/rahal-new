# One-Shot Guard — Bounded Corrective Qualification

## 1. Verdict: FAIL

**The bounded qualification did not pass.** Both fresh PostgreSQL 17.11
clusters completed 58 case-level observations, UNKNOWN-disposal evidence,
cleanup and protected-file integrity checks. Each cluster retained four
TEMP-creation **reason-oracle mismatches**. The overall command exited **2**.

The per-cluster runner classified its observations PARTIAL; the campaign
correctly classified the aggregate FAIL. No individual failed protected
operation or campaign was retried. Successful observed subcases are not
reported as a successful overall qualification.

**Health V9 and H4 remain OPEN. H0–H20 are unchanged.**

## 2. Precise harness changes

All executable changes were confined to
`artifacts/api-server/src/test/health-local-lab/`.

### `lease-guard-qualification.mjs`

- Changed the two known duplicate-name SQLSTATE expectations from `42P07` to
  `42501`, retaining explicit denial checks. Added a more specific message
  oracle; that oracle proved incorrect in this campaign and remains failed.
- Captured PostgreSQL error messages, expected SQLSTATE/reason, and `matched`
  for every negative probe. Mismatches are retained as issues rather than
  discarded or converted to success.
- Added explicit case/assertion, expected, observed and available evidence
  diagnostics, plus a catch record containing stack and last database witness.
- Distinguished logical checkouts using a fresh checkout identity. The fixture
  issuer now requires both acceptable prior disposition and a genuinely new
  exclusive Pool checkout; CLEAN alone on the same checkout is insufficient.
- Added exact issuer-denial code and unchanged issuance-count checks, rather
  than accepting any thrown exception as proof of admission denial.
- Added an unused-guard destruction probe, ACTIVE and UNKNOWN same-XID
  missing-guard probes, stale-SETUP rejection and replacement-authority denial.
- Extended the read-only same-backend oracle with local protected-effect count
  to distinguish rollback of effects from merely invisible uncommitted rows.
- Recorded native COMMIT truth separately from the fixture issuer's UNKNOWN
  state. The fixture does not reclassify UNKNOWN as success.
- Replaced the single immediate OS-liveness assertion with bounded,
  timestamped database-session and OS-process observations. The loop performs
  only read-only observations; it never retries a protected operation.
- Required both witnesses to establish termination before a separate new
  checkout/setup lifecycle. Added old-authority rejection on that lifecycle.
- Independently observed all fixture Pool backend PIDs absent before stopping
  each cluster; key buffers were zeroed and pools ended.

### `lease-guard-integrity.mjs` — new

Defines an explicit per-file SHA-256 baseline, includes the preflight source
itself, records missing/added/changed paths, and excludes only five declared
generated outputs. Prior logs/reports and all harness sources remain protected.

### `preflight.mjs`

- Establishes the corrective baseline before launching the isolated worker.
- Records integrity after each cluster's cleanup and after worker completion.
- Collects both independent clusters even after a safe first-cluster
  qualification failure. Unsafe cleanup or integrity failure stops escalation.
- Requires distinct cluster system identifiers/directories, both successful
  verdicts and unchanged protected files for overall PASS.
- Preserves detailed cluster failures; returns a failing exit code otherwise.

`lease-guard.sql`, production application code, migrations, dependencies and
production configuration were not changed. A short project-memory policy note
was updated to reflect the owner's explicit fail-closed-destruction acceptance.

## 3. Independent cluster identities and environment

| Observation | Cluster 1 | Cluster 2 |
|---|---|---|
| PostgreSQL | 17.11 / 170011 | 17.11 / 170011 |
| System identifier | `7700559649069491061` | `7700559667806524405` |
| Started, UTC | 2026-10-25 11:04:20.985 | 2026-10-25 11:04:24.382 |
| Private directory | `/tmp/rhp-wjN4F6` | `/tmp/rhp-AZaUw3` |
| Postmaster PID | 893 | 1021 |
| Fixture Pool backend PIDs | 1001, 1002 | 1079, 1080 |
| UNKNOWN backend | 1001 | 1079 |
| Completed case records | 58 | 58 |
| Retained mismatches | 4 | 4 |
| Per-cluster verdict | PARTIAL | PARTIAL |

Both used new data directories and new experimental keys. Neither reused the
previous interrupted cluster. Each used Unix sockets only, no TCP listener,
0700 private directories/socket permissions, SCRAM authentication and OS UID
1000. The existing local provisioning utility and existing
`lib/db/src/phase2.ts migrate` path installed the reviewed 64-entry chain into
each disposable database. No application startup occurred.

## 4. Required cases, separately observed in each cluster

“Observed” below is not an overall qualification PASS.

| Required criterion | Cluster 1 | Cluster 2 |
|---|---|---|
| 1. Valid new guard permits the intended single attempt | Observed: setup COMMIT acknowledged and independently idle; first APPLY created one local effect and consumed the guard. A separately admitted lease committed intended target 7. | Same observations independently obtained. |
| 2. Consumed lease rejects a second attempt | `42501`, **Attempt spent**, including savepoint rollback and post-failure probes. Wrong family returned **Scope rejected**. | Same SQLSTATE and reasons. |
| 3. Guard removal fails closed | Both unused and consumed guard loss were exercised. Valid original-XID APPLY returned `42501`, **Missing guard**. Unused-guard loss produced no committed protected effect. | Same observations independently obtained. |
| 4. ACTIVE missing guard cannot be reinitialized/resumed | Stale SETUP returned `42501`, **Authority rejected**; fixture issuer returned `LEASE_NOT_DISPOSED_OR_NOT_NEW` without increasing issuance count. Ordinary replacement DDL was denied, but its reason oracle failed as detailed below. | Same results and same oracle defect. |
| 5. Same prohibition during UNKNOWN | With original transaction still active and issuer UNKNOWN, original APPLY returned `42501`, **Missing guard**; stale SETUP returned **Authority rejected**. Replacement issuance was denied before and after actual COMMIT. | Same observations independently obtained. |
| 6. Unproved disposal cannot receive replacement authority | Denial was explicitly observed while ACTIVE, after failure, after CLEAN without a new checkout, during UNKNOWN, after native COMMIT and immediately after client release but before termination proof. Issuance count did not change. | Same observations independently obtained. |
| 7. Separate new lease after confirmed termination | Only after both termination witnesses settled: fresh exclusive checkout on PID 1002, distinct lease, old UNKNOWN authority rejected, new intended target 9 committed. Predecessor issuer outcome stayed UNKNOWN. | Same lifecycle on PID 1080 after termination of 1079. |
| 8. Denial must be the intended property, not an object error | Direct mutation denials and missing-state checks recorded exact reasons. Four CREATE TEMP probes returned schema authorization denial, not duplicate-name error. Their narrower expected message was wrong: **criterion not fully satisfied by the harness**. | Same unresolved oracle condition. |
| 9. Exact outcomes and evidence recorded | All 58 records retained; failed reason assertions appear as `matched=false` and retained issues. Final cluster and campaign verdicts are nonpassing. | Same complete recording independently obtained. |

No replacement signature was issued to continue an ACTIVE or UNKNOWN
operation. Adversarial replay probes intentionally called denied entry points;
they were not automatic retries by the application state machine.

## 5. SQLSTATE and security-reason outcomes

The following exact results were the same in both clusters:

| Probe | Actual SQLSTATE and reason | Assertion interpretation |
|---|---|---|
| Repeated APPLY; replay after savepoint rollback; fresh same-lease signed attempt after injected failure | `42501` / `Attempt spent` | Guard consumption denial observed; not merely request failure. |
| Valid MAC, wrong nonce/OID/family | `42501` / `Scope rejected` | Bound scope rejected. |
| SETUP/APPLY purpose confusion, stale SETUP, cross-backend/old authority | `42501` / `Authority rejected` | Verifier rejection. Does not prove a later missing-state branch was reached. |
| Original-XID APPLY after actual guard loss | `42501` / `Missing guard` | Correctly reaches missing-state rejection, not stale-XID rejection. |
| Injected failure after protected write | `P0001` / `Injected failure after protected write` | Deliberate failure reached. Guard remained spent; local rollback and replay denial observed. |
| DROP/ALTER/rename guard | `42501` / `must be owner of sequence lease_guard_once` | Ordinary caller lacks ownership. |
| setval/nextval/direct sequence read | `42501` / `permission denied for sequence lease_guard_once` | Ordinary sequence privileges denied. |
| DROP context | `42501` / `must be owner of table lease_guard_context` | Context ownership denied. |
| UPDATE/TRUNCATE context | `42501` / `permission denied for table lease_guard_context` | Context write authority denied. |
| SET ROLE | `42501` / `permission denied to set role "lease_guard_owner"` | No owner-role assumption. |
| Private verifier invocation | `42501` / `permission denied for function verify` | Internal helper EXECUTE denied. |
| Unsigned SETUP | `42501` / `Authority rejected` | No valid setup authority. |
| Protected direct INSERT | `42501` / `permission denied for table effects` | Direct effects denied. |
| Nonexistent cleanup function | `42883` / function does not exist | Absence only; not qualification of an authorized cleanup API. |
| DISCARD TEMP | `00000`; same-backend oracle showed guard absent | Destruction occurred; acceptable only with the observed fail-closed checks. |
| CREATE TEMP shadow/replacement sequence/context | `42501` / `permission denied for schema pg_temp_4` | Actual schema authorization denial, but **does not match the harness's expected message**. |

### Exact failing assertions

Each cluster retained these four mismatches:

1. `9/10/11 create shadow sequence`
2. `9/10/11 create shadow context`
3. `11 replacement sequence after DISCARD TEMP`
4. `11 replacement context after DISCARD TEMP`

Expected SQLSTATE was correctly `42501`, but the new reason oracle expected
`permission denied to create temporary tables`. Actual reason was
`permission denied for schema pg_temp_4`.

The observed preconditions were database TEMP privilege=false and both
existing protected names present. Those facts **did not establish that the
database-level TEMP check would be the first rejection point**. PostgreSQL
instead rejected access to the already-created private temporary namespace.
After DISCARD TEMP it again rejected schema access.

These results are evidence of denied DDL, not proof of duplicate-name collision
handling. No `42P07` result or successful replacement occurred. The report
does not mechanically convert these mismatches into passing assertions.

The smallest remaining correction is a separately reviewed harness oracle that
checks the actual temporary-schema authorization boundary and its effective
preconditions. No such post-campaign source change or rerun was performed.

## 6. UNKNOWN disposal — actual evidence and limitations

The fixture deliberately withheld terminal command completion from its issuer
state machine. It marked the issuer UNKNOWN while retaining the raw driver as
an independent fixture observer. This is **a suppressed-result model**, not a
real network-loss or production executor test.

In each cluster:

1. First authorized protected work executed; guard loss then occurred.
2. Missing-state and replacement-authority denials were observed during ACTIVE
   and original-XID UNKNOWN states.
3. The raw driver completed COMMIT, but did not deliver success to the issuer.
4. Admin independently observed committed target 8. A suppressed
   acknowledgement therefore did **not** mean the operation failed to commit.
5. Immediately before disposal, admin observed the precise backend idle and
   present; `/proc` showed its process present with a recorded start identity.
6. `release(true)` was called, but was not treated as termination proof.
   Replacement authority was still denied before independent proof.
7. Read-only observation waited for **both** session absence and OS-process
   absence. Only then was a separate new lease evaluated.

| Evidence | Cluster 1 | Cluster 2 |
|---|---|---|
| Backend PID / start, UTC | 1001 / 11:04:23.338286 | 1079 / 11:04:25.894718 |
| Before disposal | Session present, idle, no transaction; OS `S`, startTicks `202791` | Session present, idle, no transaction; OS `S`, startTicks `203047` |
| First sample, 1 ms | Session absent, OS still present as `Z` | Session absent, OS still present as `R` |
| Later sample, 12 ms | Session absent **and OS absent** | Session absent **and OS absent** |
| Issuer outcome after disposal | UNKNOWN, not rewritten | UNKNOWN, not rewritten |
| New independently authorized backend | 1002 | 1080 |

This establishes the tested disposal condition, not merely a stopped wrapper
or released JavaScript object. It also directly demonstrates why a single
immediate OS check was insufficient. It does not retrospectively locate the
generic assertion from the prior interrupted run.

Unproven: real transport faults; production pool/executor behavior; real
authentication; issuer restart recovery; every timing permutation; deployed
writer exclusion; mixed-version activation.

## 7. Protected-file baseline and prior evidence

The pre-execution baseline enumerated **601 protected paths**, each with its
SHA-256. It is not merely an aggregate “unchanged” flag.

Protected roots were:

```text
artifacts/api-server/src
lib/db/src
lib/db/migrations
artifacts/rahal/context
artifacts/rahal/lib
package.json
pnpm-lock.yaml
pnpm-workspace.yaml
artifacts/api-server/package.json
lib/db/package.json
.replit
```

The explicit baseline includes `preflight.mjs`, every qualification source,
and all existing logs/reports under those roots. It is an attestation for this
declared corpus, not an assertion that every filesystem path was hashed.

Only these exact generated filenames were excluded, all under the test lab:

| Filename | Reason |
|---|---|
| `lease-guard-corrective-run.log` | Dynamically growing campaign stdout/stderr |
| `lease-guard-corrective-baseline.json` | Generated baseline itself |
| `lease-guard-corrective-integrity.json` | Generated comparison results |
| `lease-guard-corrective-report.md` | Generated report |
| `lease-guard-corrective-SHA256SUMS.txt` | Generated artifact digest index |

No source exclusion was added. Differences include added, removed and changed
paths. The recorded comparisons were:

| Comparison | Protected count | Unchanged | Differences |
|---|---:|---|---|
| Cluster 1, after cleanup | 601 | true | [] |
| Cluster 2, after cleanup | 601 | true | [] |
| Parent, after worker completion | 601 | true | [] |

Previous evidence remained unchanged, including:

```text
lease-guard-run.log
d904dda0101ed1fec29fc86e77fc702be3fe9ff1504162d38bac487c0535e1d6

lease-guard-report.md
15d12d1b2d898d79a4b3805ae9e3e80e0a08f8bf8b3253089dc8025d78a9a6ce

restart-blocked.log
9309c7dd32710f7f11e42396114867801bff81f4c33c2254d356e1385f1c3fec
```

## 8. Cleanup and remaining artifacts

Each fixture ended its Pool, zeroed the fresh key buffer and independently
observed every Pool PID absent from both PostgreSQL activity and `/proc`
before whole-cluster shutdown:

- Cluster 1: PIDs 1001 and 1002, remaining=[].
- Cluster 2: PIDs 1079 and 1080, remaining=[].

Each outer cleanup recorded:

```text
serverStopped=true
backendsStopped=true
directoryRemoved=true
failures=[]
```

The postmasters stopped, both private data/socket directories were removed,
and a later OS/directory inspection found no remaining PostgreSQL process or
`/tmp/rhp-*` directory. Cluster credentials, verification keys and synthetic
database contents were removed with the processes and directories.

Remaining intentional artifacts are test harness sources, generated baseline,
raw log, integrity receipts, this report and its digest index. They contain no
credential or signing-key values. Existing Nix PostgreSQL binaries were reused;
no new production dependency or extension was introduced.

## 9. Commands and exit codes

Pre-campaign syntax checks, each exit **0**:

```sh
node --check artifacts/api-server/src/test/health-local-lab/preflight.mjs
node --check artifacts/api-server/src/test/health-local-lab/lease-guard-qualification.mjs
node --check artifacts/api-server/src/test/health-local-lab/lease-guard-integrity.mjs
```

Single campaign invocation, exit **2**:

```sh
node artifacts/api-server/src/test/health-local-lab/preflight.mjs \
  --bin /nix/store/75j5gfpk6889ziq91cx86pvkicq18khs-postgresql-17.11/bin \
  --lease-guard
```

It was executed with noclobber redirection, preserving prior evidence:

```sh
set -o noclobber
node artifacts/api-server/src/test/health-local-lab/preflight.mjs \
  --bin /nix/store/75j5gfpk6889ziq91cx86pvkicq18khs-postgresql-17.11/bin \
  --lease-guard \
  > artifacts/api-server/src/test/health-local-lab/lease-guard-corrective-run.log 2>&1
result=$?
tail -n 10 artifacts/api-server/src/test/health-local-lab/lease-guard-corrective-run.log
printf '\nCAMPAIGN_EXIT_CODE=%s\n' "$result"
exit "$result"
```

The existing provisioning utility ran initdb/pg_ctl and the existing migration
runner inside each fresh cluster. Both migration executions succeeded; the raw
log retains their migration manifests and ledger results. Earlier cryptographic
and workflow suites were not run. Read-only evidence parsing, SHA-256 and
process/directory inspections succeeded; they were not additional qualification
attempts.

## 10. Artifact paths and SHA-256

All paths below are relative to
`artifacts/api-server/src/test/health-local-lab/`.

| Artifact | SHA-256 |
|---|---|
| `lease-guard-corrective-run.log` | `e56db86a44eb3e8fa2f5559b184bb7972aa7b7592faa75ff62774555694a70a1` |
| `lease-guard-corrective-baseline.json` | `e7a495110bd68e32b863773e17fd0d12107f5a43ef5d5a5344da65fff6a452e1` |
| `lease-guard-corrective-integrity.json` | `b9a1f5fd557052e919aa34df3fe1c4f67e46f629a47e758f7bea5c266f6a4d5b` |

This report's own SHA-256 is recorded in
`lease-guard-corrective-SHA256SUMS.txt` after report creation, avoiding an
impossible self-referential report digest. That index also repeats the three
digests above.

## 11. Final statement

- **The bounded One-Shot Guard qualification did not pass.** The completed
  two-cluster campaign exited 2 with retained reason-oracle mismatches.
- Evidence proves the specifically observed local one-shot, rollback,
  fail-closed guard-loss, unresolved-lease issuance-denial, dual-witness
  disposal and separate-new-lease behaviors described above.
- A correct, fully passing TEMP-creation authorization oracle remains
  unproven. Production readiness, real authorization equivalence, transport
  failure behavior, mixed-version safety and Health closure remain unproven.
- **No production code, hosted database, deployment, Main branch or Git history
  was changed.** No Git operation, commit, push, publish or Apply to Main was
  performed.
- **H4 and Health V9 remain OPEN. H0–H20 are unchanged.**
