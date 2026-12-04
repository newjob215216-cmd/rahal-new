# Health V9: disposable-local unified protection prototype

## 1. Disposition and authority

**Bounded local qualification: PASS for the recorded candidate and schedules. Production protection closure: NOT ESTABLISHED. H4 is not closed.**

This implements the local build brief in `attached_assets/Pasted--RAHAL-HEALTH-V9-BUILD-LOCAL-H4-UNIFIED-PROTECTION-BOUN_1793104330959.txt`, not a new Health architecture or scoring version. The original H0–H20 criteria, H2 policy, ownership and motorcycle identity decisions remain unchanged.

The prototype is deliberately not a journaled production migration. Normal application boot does not configure its issuer. The local SQL depends on the retained local V2 experiment's crypto schema. It is not a standalone production installation package.

Design/readiness disposition: the implemented design has executable local evidence, including the limitations below. This is not an independent architecture approval, production readiness approval, external-platform equivalence finding, or permission to activate it.

Evidence directory: `generated-artifacts/h4-boundary-prototype-20261027/`.

## 2. Exact candidate, isolation and execution

The accepted execution is `final-clean.log`, ending in `COMMAND_EXIT=0`. Its `boundary_candidate` event records SHA-256 for all 520 files in the captured API source, database source, migrations and lockfile scope. The orchestrator checks those bytes again before declaring success. `integrity-final.json` independently confirms they still match.

Native target:

- PostgreSQL 17.11, version number 170011.
- System identifier `7701330420766515502`.
- Database `phase2_test_qualification`.
- Fresh private directory `/tmp/rhp-OBHnlh`, socket permissions 0700.
- `listen_addresses=''`; no TCP listeners.
- SCRAM authentication; READ COMMITTED.
- Postmaster PID 8502; local operating-system UID 1000.

The preflight constructs a clean child environment and a mode-0600, exclusive-created local connection file. Target identity is checked using PostgreSQL-native metadata, not merely a supplied URL. The boundary guard independently rejects non-private transports, unexpected database names and mismatched system identity. The connection file is removed; credentials are not included in the evidence.

The unchanged migration journal still ends at 0067 and contains 68 entries. All journal/migration bytes match the pre-edit baseline. The new SQL is executed explicitly only inside the fresh local campaign, after the baseline and V2 stages.

Reproduction:

```sh
node artifacts/api-server/src/test/health-local-lab/preflight.mjs \
  --bin /nix/store/75j5gfpk6889ziq91cx86pvkicq18khs-postgresql-17.11/bin \
  --h4-boundary
```

This command creates another disposable target; the recorded target has already been destroyed.

## 3. Exact implementation inventory

Four existing source files changed:

1. `lib/db/src/healthTransactionDisposition.ts`: Health-only revocable single-flight facade.
2. `artifacts/api-server/src/routes/healthIntelligence.ts`: optional test-only boundary acquisition/publication; preserves the existing normal path when absent.
3. `artifacts/api-server/src/routes/garage.ts`: the two Health-output deletion blocks call the narrowly scoped compatibility helper.
4. `artifacts/api-server/src/test/health-local-lab/preflight.mjs`: explicit opt-in local boundary campaign.

New application helpers:

- `artifacts/api-server/src/lib/healthPrototypeBoundary.ts`
- `artifacts/api-server/src/lib/healthPurgeCompatibility.ts`

New local harness files under `artifacts/api-server/src/test/health-local-lab/boundary/`:

- `0068_local_health_boundary.sql`
- `authority.ts`
- `executor.config.ts`
- `executor.test.ts`
- `full.config.ts`
- `guard.ts`
- `protection.test.ts`
- `qualification.mjs`

This report and a durable verification note are additional documentation changes. Evidence, compiler caches and deliverable files live in the new generated-artifacts directory. Exact before/after hashes and added-file hashes are in `integrity-final.json`; the historical campaign was not edited.

The shared `lib/db/src/transactionDisposition.ts` is byte-for-byte unchanged. The five existing D1 producer callbacks were not rewritten. Garage changes are confined to Health purge compatibility outside those callbacks.

## 4. Database-enforced L11 source boundary

The SQL creates private G and M guard tables and transactional revision counters. Publication retains the established owner lock O, then acquires shared G followed by exclusive M resources sorted by distinct motorcycle ID. Acquisition uses NOWAIT.

For source mutations, triggers acquire the appropriate G/M resources without relying on an application helper:

| Source | Protection |
|---|---|
| Motorcycle root | M for OLD/NEW IDs; exclusive G for insert/delete and access/owner/identity-affecting field changes |
| Maintenance records | OLD/NEW motorcycle M |
| History events | OLD/NEW motorcycle M |
| Ownership epochs | Exclusive G and OLD/NEW motorcycle M |
| Saved configurations | Exclusive G |
| Manufacturer facts | Exclusive G |
| Manufacturer sources and versions | Exclusive G |
| Fact conflicts | Exclusive G |
| Billing entitlements and subscriptions | Exclusive G |

All 11 source tables receive BEFORE INSERT/UPDATE/DELETE enforcement. Root creation initializes M under exclusive G. Root removal removes its guard. Missing M is an error, not a publication-time repair. Ordinary roles cannot modify the counters. Public acquisition cannot advance them.

The signed witness includes the actual G/M revisions. Publication rechecks them while holding the guards, so even a successful source mutation within the same transaction after witness creation invalidates the earlier authority.

Relevant SQL: `0068_local_health_boundary.sql:22–86,158–179,259–271`.

**Observed schedules**

- Publication first: independent direct writers fail with SQLSTATE 55P03. They do not call the application mutation helper. Publication then commits one snapshot and ten categories, with unchanged protected input.
- Writer first: an independent uncommitted root mutation holds M. Publication aborts with zero output. Native `pg_locks` evidence is recorded. After the writer commits, a separate new operation publishes the updated mileage.
- Same-transaction post-witness mutation: SQLSTATE 42501; rollback leaves no output or source effect.
- Reparenting: a conflicting second motorcycle M prevents a multi-statement operation; rollback removes its earlier first-motorcycle change too. A subsequent uncontended reparent succeeds.
- Global population cases cover source/version/fact/conflict and billing/entitlement changes, including insertion and a previously unselected catalog population.

NOWAIT conflicts are rejections, not long-lived blocked-waiter samples. A per-statement OLD/NEW sorting rule does not prove that every multi-statement business transaction follows a universal order. No deadlock-freedom claim is made.

## 5. Restricted L12 publication and purge authority

The local SQL creates `health_boundary_owner` as NOLOGIN, NOSUPERUSER, NOCREATEROLE, NOCREATEDB, NOINHERIT and NOBYPASSRLS. Private functions use a fixed `pg_catalog,pg_temp` search path with qualified references. No caller-supplied table names are resolved dynamically.

Ordinary `qual_app` retains broad source DML for the adversarial schedules, but loses output INSERT/UPDATE/DELETE/TRUNCATE/REFERENCES/TRIGGER. PUBLIC has no private authority access. Future functions created by the restricted owner do not inherit PUBLIC EXECUTE.

Only five private functions are callable by the ordinary role: `identity`, `acquire`, `setup`, `publish_v9`, `purge_v9`. Mutation/counter advancement, key access, verification and consumption internals are not callable. The catalog receipts include role attributes, membership options, owners, ACLs, effective table/function privileges, trigger definitions and default privileges. Negative execution tests additionally deny owner-role switching, administrative session authorization, replication-role changes, key reads and trigger disabling.

The test-only issuer obtains its key through the isolated privileged fixture, not ordinary credentials. HMAC-SHA256 covers exact UTF-8 token bytes; the signed payload digest covers exact payload bytes. Validation binds protocol, purpose, instance/system ID, database, backend PID, transaction ID, lease, nonce, motorcycle, owner, epoch and G/M witness.

`publish_v9` validates the frozen ten-category set and 9.0.0 calculation version, checks calculation time and native epoch start, inserts the snapshot and categories atomically, and rejects incomplete or malformed existing winners without repairing them. Existing complete winners are reused. The calculator and fingerprint implementation are unchanged.

Source: `authority.ts:6–52`; SQL `88–106,135–228,248–258`.

**One-shot proof:** a restricted-owner TEMP sequence advances before output. Sequence advancement is nontransactional, so ROLLBACK TO SAVEPOINT removes output without resetting consumption. Reuse then fails with 42501. The same-XID SETUP cannot reset it. Old authority is also rejected after full rollback, another transaction, another backend and concurrent replay. A separately admitted fresh lease can succeed.

TEMP namespace ownership and object ownership are checked separately: PostgreSQL's trusted bootstrap-owned namespace is not assumed to have the function owner's identity. The namespace owner is bound at installation, caller CREATE is denied, and the sequence/context objects must belong to the restricted owner. This does not grant ordinary TEMP creation or administrative session authority.

**Purge compatibility:** the helper delegates only Health snapshot/category deletion when the local boundary is configured; otherwise it preserves the existing flag-and-delete path. The explicit and expired garage callers use a signed PURGE purpose. The DB checks owner, deleted target, epoch/legacy zero-epoch consistency, witness and expiration where applicable. Active targets and unexpired retention are rejected. The old purge flag alone cannot authorize direct output DML. Maintenance rows remain intact in the Health-only tests.

No B1 detachment, B2 retention/accounting, root teardown sequence, attachment policy, provider cleanup or ownership authorization was rewritten. These are Health-output compatibility tests, not a qualification of the entire account/garage deletion workflow.

## 6. Health executor lifetime and D1 compatibility

`healthTransactionDisposition.ts:86–131` implements ACTIVE/idle, ACTIVE/busy, CLOSING and CLOSED behavior around the existing leased-client primitive:

- Eagerly consumes the Drizzle thenable and tracks its actual settlement.
- Rejects a second query before invoking the raw executor.
- Poisons the callback after query or admission failure, even if caught.
- Closes admission when the callback settles.
- Treats outstanding SQL at callback completion as a contract violation and drains it before terminal processing.
- Rejects retained facade and method references during closing and after closure.
- Preserves rollback/commit acknowledgment and disposition classification; only COMMITTED exposes a value.

The native tests record raw-driver admission order, native effects, terminal order, rollback, subsequent checkout and clean release. The retained native campaign also exercises backend termination/UNKNOWN handling using the modified adapter. Removal requested is not relabeled termination proved; unresolved infrastructure outcomes remain UNKNOWN.

The adapter does not lint every omitted await after SQL has already finished, sandbox arbitrary server code, authorize business access, or permit transaction-control SQL. No timeout is used as proof of query termination.

Five separately named native D1 API-contract probes cover garage-root, garage-legacy-ride, sync-mutate, sync-clear and ride-command usage styles. They exercise the unchanged shared executor with real ORM reads/writes, rollback of a private probe, receipt insertion and replay. These are supported API-contract checks, not five end-to-end authenticated HTTP business-flow runs. Scoped app typechecking and the API build also pass. This distinction must not be omitted when citing compatibility.

## 7. Results and retained failures

Accepted fresh campaign:

| Stage | Result |
|---|---|
| Health executor plus fake-driver regressions | 28 passed: 13 native and 15 fake-driver |
| Retained campaign, before new SQL installation | 237 passed, 2 explicitly superseded historical characterizations skipped |
| Retained V2 guard experiment | 58 checks passed |
| New restricted-boundary suite | 57 native tests passed |
| Scoped API app typecheck | exit 0 |
| Scoped app + boundary harness typecheck | exit 0 |
| API build | exit 0 |
| JavaScript syntax and preserved V2 checksums | exit 0 |
| Post-run integrity and tested candidate match | pass |
| Native target cleanup | pass |

Do not add these stages and call the result a unique combined-test count: the 15 fake-driver tests execute in both the executor and retained stages. The 70 new native test names and individual PASS results are included in `summary-final.json` and the self-contained HTML report.

The two unchanged historical tests deliberately asserted the vulnerabilities now being prevented:

- `R6 adversarial callback boundary: retained facade can issue late SQL (not a one-shot admission)`
- `R6 adversarial concurrent callback SQL is queued, not rejected by production executor`

The original source and historical results remain intact. Stronger native successor tests reject those operations. This is not a claim that the unfiltered historical command still passes, and it does not waive a canonical acceptance criterion.

Retained attempts:

- `executor-attempt-1.log`: focused 23-test stage passed before adding five D1 contract probes.
- `boundary-attempt-1.log`: final stage 32 passed/10 failed. A real namespace ownership check incorrectly rejected legitimate subsequent leases; a separate reparenting fixture also rolled back its own seed. The failed SQL exposed signed-claim parameters through Drizzle error formatting; subsequent issuer errors preserve only a safe SQLSTATE, without parameters. The failed evidence is retained, not rewritten.
- `boundary-attempt-2.log`: 41 passed/1 failed in the protection stage. Remaining failure was the reparenting seed's multi-statement transaction setup.
- `boundary-attempt-3.log`: earlier 42-case protection suite passed.
- `boundary-attempt-4.log`: expanded suite had 46 passed/7 failed. New catalog seeds lacked exact applicability.
- `boundary-attempt-5.log`: expanded suite had 46 passed/7 failed. Applicability was corrected; canonical evidence layer/level columns then exposed the next seed constraint. Both fields were populated consistently. Neither schema constraint nor product invariant was weakened.
- `final-clean.log`: all final stages above passed with the exact recorded candidate.

All failed clusters were cleaned up. Earlier compiler/build logs are retained alongside final logs.

## 8. Fidelity, integrity, cleanup and remaining limits

The V9 calculator, fingerprint construction and existing decoder semantics remain unchanged. The issuer additionally reads native epoch text under the held guards to avoid rejecting valid microsecond timestamps because of JavaScript Date precision. A native test preserves `2020-01-01 00:00:00.123456` in the source. This does not retroactively improve or reinterpret the frozen V9 decoder's timestamp precision.

Snapshot uniqueness and old history are retained. Test-only malformed/incomplete winners are rejected, not repaired. The local publication function uses snapshot-derived category row IDs for newly created local rows; public category identity remains the frozen category identifier.

Pre/post comparison: 1,551 inventoried existing files; 1,547 unchanged and exactly the four authorized source edits listed above. All old campaign files, canonical gate documents, journal/migrations and the shared D1 executor match their baseline hashes. The final candidate map still matches all 520 captured files. A verification-memory note documents the TEMP namespace ownership lesson.

Cleanup receipts confirm postmaster stopped, backends stopped, and only the run-created `/tmp/rhp-OBHnlh` directory removed. The local issuer key buffer was zeroed. No live credentials or connection file are packaged.

Limitations:

- No RDS, external database or production-equivalent role/bootstrap qualification.
- No mixed-version activation, deploy/cutover, production issuer custody or key rotation qualification.
- Owners/superusers and compromise of the trusted server-side issuer remain outside the threat model.
- Guard coverage is the current calculation/access closure, not every future component/evidence source.
- Broad G invalidation can reject unrelated work; throughput and starvation have not been qualified.
- No universal lock-cycle proof, full purge-workflow proof, arbitrary-code sandbox or transaction-control-SQL support.
- No claim that API-contract probes replace five complete HTTP producer workflow tests.
- Legacy per-case harness text contains its historical schema-receipt label; authoritative installed definitions for the new stage are the same execution's `boundary_installed` receipt, plus its exact migration/candidate hashes.

## 9. Final authority statement

No RDS/external database or production infrastructure was accessed. No production key, role, grant or bootstrap was changed. No cloud resource, security group, deployment or cutover occurred. No Git-history mutation occurred. Nothing was transferred to Main.

The implementation/testing commands do not change task or reconciliation state, and no reconciliation continuation, cancellation or bypass was performed. A higher-priority assigned-task instruction requires a formal completion callback at delivery, despite the brief's prohibition. Consequently this report does **not** certify that no completion action was attempted; the callback result must be disclosed separately. It is not authorization for Main transfer.

The user retains exclusive authority over any future Main transfer or production activation. **Local qualification is not full H4 closure.**
