# PARTIAL — BASIC ONE-SHOT BEHAVIOR WORKS, LIFECYCLE SAFETY OPEN

## Scope and status

This is a disposable local PostgreSQL experiment, not production authorization.
The selected API trust-root model and one protected attempt per logical lease
are retained. **H4 and Health V9 remain OPEN. H0–H20 are unchanged.**

The targeted runner **failed**, exited 2, and was not retried. Its observed
subcases are not a completed qualification PASS. Only the first fresh cluster
ran; the planned second independent fresh cluster was never reached.

## Delivered files

All executable additions/changes are under
`artifacts/api-server/src/test/health-local-lab/`:

- `lease-guard.sql`: private owner, experimental verifier, controlled committed
  setup, one-shot apply and synthetic effect table.
- `lease-guard-qualification.mjs`: fresh fixture issuer, actual pg Pool reuse,
  negative SQL probes, database witnesses and UNKNOWN-disposal scenario.
- `preflight.mjs`: new `--lease-guard` mode using the existing provisioning
  utility and existing migration-runner path; planned two fresh clusters.
- `lease-guard-run.log`: unmodified raw output, including runner failure.
- `lease-guard-report.md`: this report.

No application was started or imported. No production source, production
migration, dependency, schema, role, grant, permission or configuration was
changed. Existing migrations were executed only against the disposable cluster.
No hosted database or external infrastructure was contacted. No Git operations,
deployment, Apply to Main, reservation table, durable UNKNOWN record, protected
operation retry or automatic continuation occurred.

## Exact execution

```text
node artifacts/api-server/src/test/health-local-lab/preflight.mjs \
  --bin /nix/store/75j5gfpk6889ziq91cx86pvkicq18khs-postgresql-17.11/bin \
  --lease-guard
```

The local server reported PostgreSQL **17.11 / 170011**. It used a fresh
0700 socket/data directory, SCRAM credentials, no TCP listener, and the existing
64-entry migration chain through `lib/db/src/phase2.ts migrate`.
The first cluster system identifier was `7700458051885836127`.
Its postmaster PID was 1895; tested ordinary backend PIDs included 2000 and 2001.
The cluster directory was removed during cleanup.

## Mechanism actually exercised

The fixture API issuer generates a fresh random key for this cluster only.
It issues distinct SETUP/APPLY HMAC authority in the versioned representation:

```text
lease-v1|purpose|lease|family|backend|xid|nonce|guard-oid|target
```

The family and target are synthetic. No real Clerk/provider/operator admission
or production dispatcher identity is claimed.

The same exclusively checked-out backend performs a SETUP transaction. Only
after COMMIT acknowledgement, ReadyForQuery `I`, and an independent admin
`pg_stat_activity` observation of idle/no transaction does protected BEGIN
occur. APPLY checks purpose, backend, XID, lease, family, nonce, guard OID and
actual ownership before consuming the guard. Only `nextval() = 1` permits a
synthetic protected write. Failure after that point does not unspend the guard.

The issuer refuses new setup while its prior lease is ACTIVE or UNKNOWN.
Reinitialization has no caller-supplied reset flag. The database still trusts
this issuer's clean-disposition decision; it does not independently establish
that decision merely from a valid signature. Fixture state is process-local,
not a restart-safe production authority implementation.

## Ownership and effective authority

The guard sequence was owned by **lease_guard_owner**, a NOLOGIN,
non-superuser role. Its `relacl` was NULL (owner-only default sequence
privileges); effective `qual_app` sequence USAGE and UPDATE were both false.
No ordinary-role membership in that owner was granted.

SETUP and APPLY were SECURITY DEFINER, owned by `lease_guard_owner`, with
`search_path=pg_catalog, pg_temp`. Their function ACLs were:

```text
{lease_guard_owner=X/lease_guard_owner,qual_app=X/lease_guard_owner}
```

The internal verifier had owner-only EXECUTE. A separately declared read-only
`observe` function was a test oracle, not a proposed production API.
SQL references to private state were schema-qualified.

Admin sessions independently observed catalogs, committed synthetic effects
and backend activity. Sequence contents were observed through a separate
read-only statement on the owning backend, not inferred from APPLY's return
value. **This is not an independent-backend read of temporary sequence
contents.** Its narrower witness boundary is recorded in the raw log.

## Required lifecycle cases

Raw evidence is indexed by the exact `lease_case.name` strings.

| Required case | Observed result / limit |
|---|---|
| 1. First authorized attempt | SETUP COMMIT independently observed before BEGIN. Guard initially `is_called=false`; first APPLY returned and a separate observation showed `is_called=true`, value 1. Admin saw no uncommitted effect. A later independently authorized operation committed target 7, independently observed by admin. |
| 2. Second protected attempt | Replay rejected with **42501**; sequence advanced to 2. A validly signed different-family operation was also rejected with **42501**. |
| 3. Savepoint before consumption | Rollback removed business effects but retained the spent sequence; subsequent APPLY rejected with **42501**. |
| 4. Savepoint after consumption | Spent sequence survived rollback to the later savepoint. This row alone does not prove first-operation effects committed; the operation was subsequently fully rolled back. |
| 5. Rollback before challenge | Challenge was an observation, not creation of authority state. Rollback to the earlier savepoint did not restore the committed-bootstrap guard. Replay rejected with **42501**. |
| 6. Failed operation, second challenge/attempt | Injected post-write failure returned **P0001**. Independent admin effect query showed no committed write; separate sequence observation remained spent. A freshly signed same-lease attempt returned **42501**; fixture issuer refused active-lease setup. |
| 7. New lease, same physical backend | An actual Pool release/checkout reused the same PID after confirmed clean ROLLBACK. New lease identity and guard OID differed. Old grant rejected with **42501**. A fresh operation committed target 7, independently observed. |
| 8. UNKNOWN disposal | **UNRESOLVED.** The scenario was entered after the last recorded case, but an assertion stopped the runner before its `lease_case` record. Raw output retains only `ERR_ASSERTION`, not a failing assertion location. It does not establish whether the disposal-specific backend/OS checks completed. Later whole-cluster cleanup and PID absence do not substitute for disposal proof. |
| 9. Direct manipulation/session reset | Direct DROP, ALTER/RESTART, rename, setval, nextval and direct SELECT returned **42501**. **DISCARD TEMP succeeded (00000) and removed the private guard.** Old authority failed closed afterward. Literal guard nondestruction was not established. |
| 10. Setup/cleanup authority | Unsigned setup, old SETUP in a later XID, APPLY-as-SETUP, SETUP-as-APPLY and private-verifier invocation returned **42501**. No cleanup entry point exists; calling it returned **42883**. This is absence, not a qualified authorized-cleanup API. |
| 11. Collision/replacement | CREATE TEMP sequence/context attempts while objects existed returned **42501**, not the fixture's expected 42P07. Attempts after DISCARD TEMP also returned **42501**. Existing context DROP/UPDATE/TRUNCATE returned **42501**. Broader hostile-namespace replacement permutations are not claimed qualified. |
| 12. Distinct backend PIDs | Cross-backend authority rejected with **42501**; fresh authority on the distinct PID executed and committed. This is within one cluster, not a substitute for the unexecuted second fresh cluster. |

Additional valid-MAC wrong-nonce and wrong-OID probes returned **42501**
without consuming the unused guard. Direct protected-table INSERT and SET ROLE
to the private owner returned **42501**. A hostile session search path did not
make old authority usable.

## Material failure and evidence limits

### 1. TEMP ownership/ACL is not a nondestruction boundary

The decisive record is:

```text
name: 9 DISCARD TEMP session-level destruction
sqlstate: 00000
catalog: []
state: { exists: false }
```

This follows independently catalogued private ownership and denied direct
DROP/ALTER/nextval/setval probes. Ordinary session-level cleanup can therefore
remove the supposedly protected temporary object.

The subsequent old APPLY and old SETUP both returned **42501**. No successful
reset, second protected effect or scope re-entry was observed. Destruction
caused fail-closed unavailability, not a demonstrated mutation bypass.
Nevertheless, the literal requirement to prevent ordinary dropping/removal is
not met by TEMP ownership and ACLs.

### 2. Runner failure means no complete qualification

The retained output ends with cleanup, `verdict=FAIL`, `reason=ERR_ASSERTION`.
There is no completed `lease_verdict` record and no second cluster.
The exact failed UNKNOWN assertion cannot be recovered from the retained
generic error record. No test rerun or source repair was attempted.

### 3. Two collision expectations were wrong

The fixture expected duplicate-name 42P07 when ordinary TEMP creation was
actually denied with 42501. Those are oracle mismatches, not evidence that
ordinary callers could create a replacement. They must be corrected explicitly
before a newly authorized run; this run is not retroactively relabelled passing.

### 4. Protected-file check is not a passing integrity attestation

The outer preflight reported `protected_files.unchanged=false`.
Its hash walk includes this campaign's `lease-guard-run.log`, whose contents
grew under the hashed API test tree during execution. The output log therefore
invalidates that broad comparison. The retained output does not provide a
per-file baseline from which to independently attest every protected file.

The actual edits were confined to the test lab plus a short project-memory
note; no production edits were made. That scoped action record is distinct
from a passing hash attestation. The existing retained `restart-blocked.log`
was independently rechecked unchanged:

```text
9309c7dd32710f7f11e42396114867801bff81f4c33c2254d356e1385f1c3fec
```

## Cleanup

The runner's `finally` paths ended the pool, zeroed the fixture key buffer,
stopped the disposable postmaster and removed the data/socket directory.
The preflight cleanup record reported:

```text
serverStopped=true
backendsStopped=true
directoryRemoved=true
failures=[]
```

A later OS check independently found PIDs 1895, 2000 and 2001 absent, and no
remaining disposable PostgreSQL process or `/tmp/rhp-*` directory was found.
The cluster's verification key, roles, credentials, synthetic data and objects
were removed with its directory/processes. This final cleanup observation
does not establish UNKNOWN-disposal timing or causality.

## Smallest necessary next decision

The owner must choose whether **ordinary destruction that fails closed** is
acceptable, or whether ordinary roles must be unable to remove the authority
object at all.

- If fail-closed destruction is acceptable, explicitly relax the literal
  nondestruction requirement. Keep missing-state rejection and the trusted
  issuer's no-reinitialization-during-ACTIVE/UNKNOWN rule mandatory.
- If nondestruction is mandatory, TEMP ownership/ACL alone is insufficient.
  A separately approved authority mechanism outside ordinary session cleanup,
  or an enforceable command/session authority restriction, is needed. No such
  replacement is implemented or qualified here.

Separately authorize fixture-only diagnostic correction and a fresh run if
desired: preserve assertion locations and pre-disposal observations; exclude
only declared generated output from the integrity baseline; correct the two
collision SQLSTATE expectations; qualify UNKNOWN termination and both fresh
clusters. That would be a new campaign, not continuation of UNKNOWN.

**No production writer boundary, mixed-version activation, authentication
integration, Health semantics/history or roadmap gate is qualified by this
experiment.**
