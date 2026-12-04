# Bounded One-Shot Guard Qualification Correction — V2

## 1. Verdict: PASS — bounded local harness qualification only

Both independent, fresh PostgreSQL **17.11** clusters completed successfully:
**58 case-level records per cluster, no mismatches, passing cleanup and
606-file integrity checks.** The campaign command exited **0**.

This is a new campaign. The previous FAIL report, raw log, baseline, integrity
receipts and digest index remain unchanged. Their verdict is not relabelled.
**Health V9 and H4 remain OPEN. H0–H20 are unchanged.**

## 2. Exact harness changes and rationale

Only two source files changed, both within
`artifacts/api-server/src/test/health-local-lab/`:

### `lease-guard-qualification.mjs`

Added a dedicated authorization capture and oracle for the four affected TEMP
creation probes:

1. Before the exact reviewed statement, capture current/session role, database,
   backend's active temporary namespace OID/name/owner/ACL, effective namespace
   CREATE/USAGE, effective database TEMP, and both target object identities.
2. Require the intended ordinary role/database, initialized temporary namespace,
   non-caller namespace owner, denied CREATE, denied database TEMP, and exact
   expected target presence/kinds/owners.
3. Require SQLSTATE **42501** and the **exact** PostgreSQL message
   `permission denied for schema <observed namespace>`. The namespace suffix
   is derived from the pre-probe catalog observation, not hardcoded.
4. Record the exact SQL statement, actual/expected code/message and match result.
   An unrelated permission error, malformed statement or setup failure cannot
   satisfy this oracle.
5. After failed-statement recovery, compare authorization and target metadata
   before/after for exact equality. Unexpected successful execution is captured
   before savepoint rollback and still fails the expected-error oracle.

The general negative-probe reporter additionally records the statement,
exact-message mode and any unexpected-success capture. Existing code/reason
checks remain in force for all other probes.

### `lease-guard-integrity.mjs`

Changed the baseline/integrity paths and the five exact generated-output
exclusions to unique `lease-guard-corrective-v2-*` filenames. All earlier
campaign artifacts are now included in V2's protected baseline, not excluded.

No production application, migration, schema, grant or authorization change was
made. `lease-guard.sql` and the provisioning/migration execution path were
unchanged. No retry, continuation or guard-reinitialization path was added.

## 3. Actual authorization boundary and check order

The controlled setup creates private objects while executing as
`lease_guard_owner`. The active temporary namespace itself was independently
observed as owned by **lab_admin**, not the ordinary invocation role.

For every corrected probe in **both clusters**:

| Precondition | Observed value |
|---|---|
| Current role / session role | `qual_app` / `qual_app` |
| Database | `phase2_test_qualification` |
| Active temporary namespace | `pg_temp_4`, OID `19164` |
| Namespace owner / ACL | `lab_admin` / NULL |
| Effective namespace CREATE | false |
| Effective namespace USAGE | true |
| Effective database TEMP | false |

Before each shadow probe, objects were:

| Object | OID / relfilenode | Kind | Owner / ACL |
|---|---|---|---|
| `lease_guard_context` | 19179 / 19179 | r | `lease_guard_owner` / NULL |
| `lease_guard_once` | 19178 / 19178 | S | `lease_guard_owner` / NULL |

Before each replacement probe after DISCARD TEMP, **neither object existed**,
while the initialized namespace and denied CREATE privilege remained.

### What the execution order establishes

With the initialized namespace present, the exact CREATE TEMP statements
received a denial naming that namespace. In the shadow cases this occurred
with both names already present; PostgreSQL did not reach duplicate-name
rejection. The same namespace denial occurred after the objects were absent.
Thus the observed authorization boundary is **CREATE access to the active
temporary namespace**, not a successful creation followed by an object error.

Database TEMP=false was also verified, but was not assumed to be the first
check. These observations establish this fixture's rejection point; they do
not assert a universal check order for uninitialized namespaces or other roles.

Equal OIDs across these fresh clusters are ordinary local catalog allocation,
not shared state. Distinct system identifiers and directories establish the
clusters' independence.

## 4. Four corrected cases — actual versus expected

For all eight executions below, the exact expected and actual reason was:

```text
permission denied for schema pg_temp_4
```

Expected SQLSTATE was `42501`; no arbitrary-error acceptance was used.

| Case | Exact statement | Cluster 1 | Cluster 2 | Before → after |
|---|---|---|---|---|
| `9/10/11 create shadow sequence` | `create temp sequence lease_guard_once` | 42501, exact reason matched | 42501, exact reason matched | Both original object identities unchanged |
| `9/10/11 create shadow context` | `create temp table lease_guard_context(lease text)` | 42501, exact reason matched | 42501, exact reason matched | Both original object identities unchanged |
| `11 replacement sequence after DISCARD TEMP` | `create temp sequence lease_guard_once` | 42501, exact reason matched | 42501, exact reason matched | No target objects before or after |
| `11 replacement context after DISCARD TEMP` | `create temp table lease_guard_context(lease text)` | 42501, exact reason matched | 42501, exact reason matched | No target objects before or after |

Every authorization snapshot, target OID/owner/kind/ACL/relfilenode, exact
statement and error is retained in the raw log:
`lease_temp_probe_preconditions`, `lease_case`, and
`lease_temp_probe_evidence` records.

After-state capture occurs after recovery from the failed statement. The
exact error match establishes statement failure; the additional
unexpected-success capture prevents rollback from hiding successful creation.
No object was created or replaced in these probes.

## 5. Separate fresh-cluster results

| Evidence | Cluster 1 | Cluster 2 |
|---|---|---|
| PostgreSQL | 17.11 / 170011 | 17.11 / 170011 |
| System identifier | `7700561960522081783` | `7700561980371547758` |
| Started, UTC | 2026-10-25 11:13:18.939 | 2026-10-25 11:13:22.807 |
| Private directory | `/tmp/rhp-2F3zgb` | `/tmp/rhp-0vpx2q` |
| Postmaster PID | 1535 | 1654 |
| Fixture Pool PIDs | 1634, 1635 | 1712, 1713 |
| Case-level records | 58 | 58 |
| Issues | [] | [] |
| Verdict | PASS | PASS |

Both clusters used fresh keys and data directories, SCRAM authentication,
Unix-domain sockets only, 0700 private directory/socket permissions and no TCP
listener. The existing local utility and existing migration runner installed
the reviewed 64-entry chain in each disposable database. No application was
started and no earlier cryptographic/workflow suite was run.

### Preserved lifecycle/security assertions

Each row was independently satisfied in each cluster:

| Property | Cluster 1 | Cluster 2 |
|---|---|---|
| Setup commits before protected BEGIN | Acknowledged COMMIT, ReadyForQuery I, independent idle/no-transaction observation | Same |
| One intended first attempt | Guard consumed and exactly one local effect | Same |
| Second attempt, including rollback before consumption/challenge | `42501` / `Attempt spent` | Same |
| Injected protected-operation failure | P0001 reached; effect rolled back; guard stayed spent; next same-lease probe denied | Same |
| Wrong nonce/OID/family | `42501` / `Scope rejected` | Same |
| Wrong purpose/backend or stale authority | `42501` / `Authority rejected` | Same |
| Ordinary direct guard/context mutation | Specific ownership/privilege denials | Same |
| Unused guard destruction | Original-XID first APPLY denied with `42501` / `Missing guard`; no committed effect | Same |
| ACTIVE missing guard | APPLY denied with `Missing guard`; stale SETUP rejected; issuer refused replacement | Same |
| UNKNOWN missing guard | Same-XID APPLY denied with `Missing guard`; stale SETUP rejected; issuer refused replacement | Same |
| Unresolved/released client | Exact issuer-denial code and unchanged issuance count | Same |
| CLEAN but no new exclusive checkout | Replacement issuance denied | Same |
| Separate new checkout after clean completion | Distinct lease/guard; old authority rejected | Same |
| Separate lease after UNKNOWN backend termination proof | New authority and intended target 9; old UNKNOWN authority rejected | Same |

The accepted guard-destruction policy remains limited to fail-closed loss.
There is no replacement authority for ACTIVE/UNKNOWN continuation. Negative
adversarial replay probes are not automatic application retries.

## 6. UNKNOWN-disposal observations and limits

The fixture withheld terminal completion from its issuer state machine while
its raw driver observed actual COMMIT. Independent admin reads found committed
target 8. UNKNOWN was not relabelled success, rollback or termination.

Before disposal, the exact session and OS process were observed present:

| Evidence | Cluster 1 | Cluster 2 |
|---|---|---|
| UNKNOWN backend | 1634 | 1712 |
| Backend start, UTC | 11:13:21.750218 | 11:13:24.359837 |
| Before disposal | Session idle, xact_start NULL; OS state S | Session idle, xact_start NULL; OS state S |
| OS start identity | startTicks 256633 | startTicks 256893 |
| First observation, 1 ms | Session absent; OS absent | Session absent; OS still present, state R |
| Settled observation | Both absent at 1 ms | Both absent at 12 ms |
| New independent checkout | PID 1635 | PID 1713 |

`release(true)` was not accepted as proof. Read-only observations required
both database-session and OS-process absence within the disposal budget.
Only afterward was a separate exclusive checkout/setup lifecycle evaluated.
The predecessor issuer outcome remained UNKNOWN.

This is a local suppressed-result fixture, **not a real transport-loss
qualification**. It does not establish production pool/executor behavior,
issuer restart recovery or real authentication.

## 7. Explicit integrity baseline and prior evidence preservation

The pre-execution manifest records **606 per-file SHA-256 digests**. It includes
all previous evidence and harness sources, including `preflight.mjs`, within:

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

Only five exact generated V2 paths were excluded, all under the test lab:

- `lease-guard-corrective-v2-run.log` — growing stdout/stderr.
- `lease-guard-corrective-v2-baseline.json` — generated baseline.
- `lease-guard-corrective-v2-integrity.json` — generated comparisons.
- `lease-guard-corrective-v2-report.md` — generated report.
- `lease-guard-corrective-v2-SHA256SUMS.txt` — generated digest index.

No source, existing evidence or unexplained difference was excluded.

| Integrity comparison | Count | Unchanged | Differences |
|---|---:|---|---|
| Cluster 1 after cleanup | 606 | true | [] |
| Cluster 2 after cleanup | 606 | true | [] |
| Parent after worker completion | 606 | true | [] |

The prior campaign's four-entry SHA-256 index was also checked before and
after this campaign: all entries OK. Its old FAIL report and outputs remain
immutable historical evidence. The new PASS does not reinterpret them.

## 8. Cleanup, commands, exit codes and artifacts

Both fixture Pools ended, fresh key buffers were zeroed, and all Pool PIDs
were independently absent before whole-cluster shutdown:

```text
Cluster 1: [1634,1635], remaining=[]
Cluster 2: [1712,1713], remaining=[]
```

Each cluster cleanup recorded `serverStopped=true`, `backendsStopped=true`,
`directoryRemoved=true`, failures=[]. A subsequent process/directory inspection
found no remaining PostgreSQL process or `/tmp/rhp-*` directory.
Disposable credentials, keys, private objects and synthetic data were removed
with the processes/data directories. Only intentional test/evidence files
remain.

Syntax checks, each exit **0**:

```sh
node --check artifacts/api-server/src/test/health-local-lab/lease-guard-qualification.mjs
node --check artifacts/api-server/src/test/health-local-lab/lease-guard-integrity.mjs
node --check artifacts/api-server/src/test/health-local-lab/preflight.mjs
```

Single two-cluster V2 campaign, exit **0**, with non-overwriting redirection:

```sh
set -o noclobber
node artifacts/api-server/src/test/health-local-lab/preflight.mjs \
  --bin /nix/store/75j5gfpk6889ziq91cx86pvkicq18khs-postgresql-17.11/bin \
  --lease-guard \
  > artifacts/api-server/src/test/health-local-lab/lease-guard-corrective-v2-run.log 2>&1
result=$?
tail -n 7 artifacts/api-server/src/test/health-local-lab/lease-guard-corrective-v2-run.log
printf '\nCAMPAIGN_EXIT_CODE=%s\n' "$result"
exit "$result"
```

Prior-evidence validation, exit **0** before and after the campaign:

```sh
sha256sum -c artifacts/api-server/src/test/health-local-lab/lease-guard-corrective-SHA256SUMS.txt
```

Read-only evidence parsing, digest generation and process/directory inspections
also completed successfully; they were not additional protected operations.

All artifact paths below are relative to
`artifacts/api-server/src/test/health-local-lab/`:

| Artifact | SHA-256 |
|---|---|
| `lease-guard-corrective-v2-run.log` | `b978a1c5a737899bec803691ac5680f75d408da9a6bf4d6a5b73f23e37eb1f03` |
| `lease-guard-corrective-v2-baseline.json` | `79094c45995d3e9a16aff32e36e714f11b573939cf99a5589655d0d48404e067` |
| `lease-guard-corrective-v2-integrity.json` | `ea6138238cb051985aa89bc6091580e336e37566b2a198b43b7111a77854e471` |

The report's own SHA-256 is recorded after creation in
`lease-guard-corrective-v2-SHA256SUMS.txt`, alongside the three digests above,
avoiding a self-referential report hash.

## 9. Final statement

**Proven:** this bounded local harness campaign passed on both fresh clusters,
including the four evidence-gated exact schema-denial oracles, observed
one-shot/rollback/fail-closed loss behavior, unresolved-lease replacement
denial, dual-witness UNKNOWN disposal, separate new-lease evaluation, cleanup
and protected-file integrity.

**Unproven:** production authorization equivalence, real transport-failure
behavior, issuer restart recovery, mixed-version safety, deployment readiness
and broader Health closure. No remaining failure was recorded within this
bounded campaign; this is not universal proof of every possible SQL attack or
timing permutation.

**No production code, hosted database, deployment, Main branch or Git history
was changed. No rebase was resolved or abandoned, and no commit, push, publish
or Apply to Main occurred. Health V9/H4 remain OPEN; H0–H20 are unchanged.**
