# Local Health purge workflow integration qualification

## Verdict

**PASS — LOCAL PURGE WORKFLOW PROTOTYPE QUALIFIED**

This verdict applies only to the completed disposable experiment and its stated
assertions. **H4 and Health V9 remain OPEN. H0–H20 are unchanged.**

The completed command exited **0** and produced **43 named case records**,
**six subsequent dispatcher observations**, and **two independent terminal
reconciliations**. Earlier partial runs are retained separately and are not
added to those counts.

## 1. Execution boundary and provenance

- Reused the existing PostgreSQL **17.11** binary, private-cluster provisioner,
  reviewed 64-migration runner, grant codec, and private consumption-sequence
  mechanism. Did not rerun the original 79-test suite or standalone HMAC suite.
- Each native attempt used a fresh, SCRAM-authenticated Unix-socket-only cluster,
  with a different system identifier. No application database or hosted service
  was contacted.
- Imported the existing `createD1TransactionExecutor` directly, not the
  application database bootstrap. The executor and production source were not
  edited. Test-only Drizzle projections exercised ORM `select`, `insert`,
  `delete`, and raw `execute` paths, including raw UPDATE. The ORM UPDATE
  builder itself was not exercised; full callback equivalence remains open.
- The original public triggers and constraints were captured before setup and
  compared after the completed experiment. They remained unchanged. No trigger
  was disabled, no constraint was weakened, and no existing migration changed.
- The completed run's cluster system identifier was `7700370813062475901`.
  Its directory and all backend processes were subsequently removed.

Reproduction, only with the same separately authorized disposable scope:

```sh
node artifacts/api-server/src/test/health-local-lab/preflight.mjs \
  --bin /verified/postgresql-17.11/bin --workflow
```

The mode enables Node's experimental TypeScript transformation in its isolated
worker to load the unchanged executor's parameter properties. No dependency or
toolchain configuration was changed.

## 2. Separate application admissions and database authorization

The existing API server is the owner-selected trust root for further design.
The local model uses non-exported admission/issuance closures:

- **Owner:** a fixture session must be present in a private WeakMap; an object
  containing an owner ID is insufficient. Admission requires exact `DELETE`
  and an integer expected revision of at least 1. An immutable, private
  capability carries the admitted identity and intent into the transaction.
- **Retention:** the internal dispatcher creates a separate capability from a
  globally selected candidate. No triggering GET user is passed to the grant
  issuer. There is no client revision parameter.
- Each issuer accepts only its own admitted capability and action/authority
  class. There is no exported general-purpose signing endpoint.
- Keys are fresh local random bytes, retained only in memory and the disposable
  verifier table. The previous fixture key and fixed authority were not reused.

`workflow-grant.sql` implements two distinct operations:

| Operation | Admission class | Protected lifecycle conditions |
|---|---|---|
| `OWNER_PERMANENT` | `LOCAL_OWNER_ADMISSION` | Matching motorcycle and admitted owner; tombstone; expected revision matches. No expiry requirement. |
| `RETENTION_EXPIRED` | `LOCAL_RETENTION_ADMISSION` | Matching persisted candidate owner; tombstone; non-null expiry at or before database transaction `now()`. No client revision. |

The challenge stores the server-read parent identity, revision, tombstone and
expiry. Consumption independently revalidates that context. The MAC binds the
action, motorcycle target, authority, transaction, backend, fresh nonce,
representation version and database invoker. Consumption advances a private
sequence; the existing savepoint-resistant utility is reused, not requalified.

The protected function derives **all** target snapshots by motorcycle ID,
without filtering to the current ownership epoch. Both synthetic epochs and
their categories must disappear together. It accepts no snapshot-ID list.

The database privilege checks showed:

- The ordinary caller cannot directly delete either Health table or read the
  verifier key.
- The Health definer cannot delete motorcycles, ownerships, history or accounts.
- Its parent-column UPDATE privilege exists only to permit PostgreSQL row-lock
  SELECT; it receives no Health UPDATE/TRUNCATE privilege from this fixture.
- Health-only invocation leaves the parent, ownerships, history and accounts
  present. The surrounding callback—not the grant—enqueues cleanup work.

**Not implemented:** real Clerk session verification/revocation, deployed
dispatcher authentication, production key custody/rotation, exclusive deployed
issuer admission or deployed privilege enforcement.

## 3. Single transaction and tested locking order

The unchanged leased-client executor owns connection acquisition, BEGIN,
terminal commands and disposal. The callback receives its restricted ORM facade.
Challenge creation, protected verification, Health deletion, cleanup-job insert,
representative teardown and parent deletion all use that same facade/backend.

Tested order:

1. Owner operation: existing owner-state row coordination, then parent lock.
2. Retention: parent lock, without adding owner-state coordination.
3. Both: protected category DELETE, snapshot DELETE, remaining representative
   teardown, parent DELETE, terminal outcome.

The parent is locked with `FOR UPDATE NOWAIT`. A test-only transaction-local
150 ms lock timeout bounds other waits; this is not a proposed production value.
Competing lifecycle mutation used an independent 100 ms local observation budget.

Observed concurrency:

- Owner holds parent: retention rejects with native `55P03`, issues no grant,
  rolls back; owner can commit.
- Retention holds parent: owner rejects with `55P03`, issues no grant, rolls
  back; retention can commit.
- Existing owner-state conflict: owner yields, while retention can complete
  without that coordination lock.
- A competing restore can win first, making purge yield without issuance.
- Once purge holds the parent, the tested competing lifecycle mutation cannot
  alter its protected input.

This is not universal writer-safety, exact-T exclusion, mixed-deployment or
deadlock-freedom qualification. Implicit foreign-key/index locks are not fully
inventoried by these cases.

## 4. Atomicity and terminal outcomes

Independent observer queries checked parent, both snapshots, both categories,
both ownership rows, history, cleanup-job presence, revision, tombstone and
unrelated accounts. Uncommitted deletions remained invisible to that observer.

Successful full callbacks committed all represented effects. Confirmed rollback
restored all represented effects, including the cleanup enqueue. A Health-only
permission probe deliberately omitted broader teardown to establish grant scope.

The actual seeded teardown coverage is ownership rows, a history event, a
cleanup job and the motorcycle parent. Other production-route children are
unpopulated; full callback equivalence, HTTP response/error mapping, owner
initialization, receipts and every attachment/history dependency are **not
qualified** by this prototype.

The category failure is a temporary DELETE-permission fault on the experimental
definer, restored afterward. It fails before category row mutation/trigger
invocation; it is not a mid-trigger or partially processed DELETE fault.
The separate post-Health failure proves rollback after both Health tables have
already been deleted inside the transaction.

The executor distinguishes acknowledged commit/rollback from infrastructure
uncertainty. A successful DELETE statement is never substituted for terminal
commit acknowledgment. `release(true)` is recorded as `REMOVAL_REQUESTED`,
not proof of backend termination.

## 5. UNKNOWN and later timer/GET admission

Two native outcomes were exercised:

| Modelled fault | Independently committed state | Original result |
|---|---|---|
| COMMIT executed, terminal ACK withheld from executor | Entire represented purge committed | `COMMIT_UNKNOWN`; no success result |
| ROLLBACK executed, terminal ACK withheld from executor | Entire represented purge rolled back | `TERMINATION_UNPROVEN`; no success result |

**Exact injection boundary:** PostgreSQL executed the terminal command and the
driver received its result. A test-only leased-client shim then rejected instead
of delivering that result to the unchanged executor. This models executor
uncertainty; it does not qualify a real network partition or driver protocol loss.

After each UNKNOWN:

- The original capability was invalidated and no grant was reissued from that
  execution. There was no automatic operation retry.
- A documented, test-only **ephemeral** map withheld admission for an unresolved
  target. No durable hold table or reservation mechanism was introduced.
- Timer and recently-deleted GET were invoked separately using global selection.
- After unknown commit, the absent motorcycle was not selected; this absence did
  not itself clear the unresolved record.
- After unknown rollback, both invocations selected the eligible motorcycle but
  returned `HELD`, issuing no replacement grant.
- A separate trusted fixture observer established disappearance of the **exact
  backend PID plus backend-start timestamp** from `pg_stat_activity`, then read
  the current lifecycle independently. Only that separate reconciliation cleared
  the local hold.
- For the rolled-back target, a separately initiated later timer invocation
  obtained a fresh transaction/backend challenge, revalidated current owner,
  tombstone and database-time expiry, issued one new grant and committed.
- For the committed target, reconciliation found no parent; a later GET
  dispatcher issued no target grant.

**Remaining production mechanism:** the ephemeral map is not restart-safe.
Restart/multiple-process recovery of unresolved operation identity and a trusted,
authoritative terminal-reconciliation path have not been implemented or qualified.
Losing memory must never be treated as evidence that an old transaction ended.
If termination cannot be established, the local reconciliation function leaves
admission closed; the completed cases establish termination, not every possible
failure of the observer. A later production design must fail closed without that
proof. No undocumented durable mechanism is assumed.

## 6. Case coverage and evidence interpretation

The completed log contains all **43 named records**, including:

- Both valid operation grants and all-epochs Health deletion.
- Live parent, forged identity object, confirmation, invalid/stale revision,
  owner mismatch, pre-expiry retention and persisted-owner mismatch.
- Both directions of cross-operation substitution.
- Changed target, operation, authority, transaction, backend and nonce.
- Consumed-grant reuse and reuse after original transaction termination.
- Protected lifecycle corruption after challenge.
- Category permission failure and post-Health/pre-parent failure.
- Confirmed rollback and commit.
- Health-only grant scope; direct DELETE/UPDATE/TRUNCATE and marker-only attacks;
  genuine challenge plus claimed owner and forged tag.
- Both concurrent purge orders, owner-state conflict and lifecycle races.
- Commit/rollback ACK suppression.

The six dispatcher events and two reconciliation events separately record later
invocation behavior. They are not silently added to a combined test count.

**OBSERVED:** successful SQL responses, exact native SQLSTATEs extracted through
Drizzle's error cause, executor results, protected-function return roles on
acceptance, grant counts, independent committed rows, backend disappearance,
completed runner exit and cluster cleanup.

**INFERRED:** the definer execution role on rejected function calls follows its
installed SECURITY DEFINER ownership; internal lock stages before a rejected
challenge returns are not exhaustively observed. Log lock arrays represent
successfully returned stages. Concurrent loser records are emitted after the
winner completes, so their final committed-state field shows the winner's state;
the separate intact-state assertion was made before releasing the winner.
Admission-denied records labelled “see case” are owner-operation requests with
no database transaction started. The direct missing-grant function call executes
under the definer, although that record's outer effective-role field names the
ordinary caller; distinguish caller role from function execution role.

**UNRESOLVED:** deployed identity/issuer enforcement, restart-safe reconciliation,
real transport-loss behavior, full production callback equivalence and universal
writer safety. The raw records' `OBSERVED` tag classifies the case outcome, not
those unresolved properties.

## 7. Retained attempts and completed-command evidence

All files below are in this test-lab directory:

| File | Result |
|---|---|
| `workflow-preparation-failure.log` | Exit 2; zero case records. Fixture incorrectly defaulted both ownership epochs to CURRENT; existing uniqueness constraint rejected setup. |
| `workflow-error-observation-failure.log` | Exit 2; two completed records. Harness expected SQLSTATE on Drizzle's outer wrapper instead of its native cause. |
| `workflow-injection-order-failure.log` | Exit 2; 22 completed records. ORM projection assertion ran after intentional revision corruption, preempting the intended protected revalidation check. |
| `workflow-qualified.log` | Exit 0; 43 records, six dispatcher observations, two reconciliations, all final assertions passed. |

Corrections preserved the existing constraint, exact rejection-code assertions
and revision assertions. The corruption control additionally requires revision
2 before protected consumption rejects it. Assertion failures are rethrown,
never accepted as expected domain rollback.

Every attempt reported stopped server/backends, removed cluster directory and
unchanged protected files. The completed run compared **585 protected files**.
Earlier failed commands are not reported as passing or combined with the final
command's count.

Completed log SHA-256:
`2a93b5d5dac81c64affd4994b171f8801eb631cf80f7ba1d79746a5c1573c10b`

## 8. Production prerequisites — separate authorization required

1. Integrate real authenticated request identity and exact owner confirmation
   with non-public issuance, preserving current route/error precedence.
2. Integrate trusted timer/GET dispatch without deriving global authority from
   the triggering GET user.
3. Define and verify production key custody, narrowly scoped function ownership,
   permissions, hardened search paths and alternate-issuer exclusion.
4. Establish restart-safe and multi-process UNKNOWN admission/reconciliation
   without assuming a hold table or inventing an unapproved reservation system.
5. Qualify full existing callbacks, every child/attachment dependency, ordinary
   writer interactions, receipt/response compatibility and mixed deployments.
6. Separately qualify real transport failure and terminal/backend observations.

The selected API trust root is not reopened by these prerequisites.

## 9. Work performed, results, changes and cleanup

**Work performed:** built the two local admissions, protected workflow functions,
same-lease callback composition, concurrency/fault controls, independent state
observations and explicit later-operation reconciliation experiment.

**Results:** final command passed the stated local assertions. Three unsuccessful
development attempts remain visible. No H4 or Health V9 gate was advanced.

**Changes:** added `workflow-grant.sql`, `workflow-qualification.mjs`, this report
and four evidence logs under the test lab. Extended only the existing lab's
`preflight.mjs` with `--workflow` routing and its isolated TypeScript-loader flag.
Updated the existing project-memory entries with the owner's explicit trust-root
decision; it is not an application change. No production source, migrations,
schema, roles, grants, permissions, dependencies or application configuration
were modified. Only disposable local database security state was created.

**Cleanup:** all four private clusters, synthetic database data, local roles,
verifier tables, keys and cluster directories were removed. Fresh in-memory keys
were zeroed, no issuer child process was created, no experimental process
remained, and temporary evidence copies were removed after retaining the logs
here. No real credential values were accessed or displayed. No application
startup, hosted database access, Git operation, commit, push, deployment or
Apply to Main occurred.
