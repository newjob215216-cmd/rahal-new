# RAHAL — approved Health concurrency correction

## Outcome and authority

The Owner explicitly approved the narrow correction in this conversation.
Implemented documentation and the two maintained tests, with local helpers;
production locking, calculations, retry policy and authoritative history did
not change. The accepted disposition is recorded in the updated decision memo.
The original delivered proposal and failure receipts were not rewritten.

| Requirement | Authority | Result |
|---|---|---|
| Existing 503 documentation | Approved narrow Health decision | Recalculation OpenAPI response now names HEALTH_UNAVAILABLE and fail-fast contention; does not claim every 503 is a lock conflict. |
| Two current contention tests | Same decision, specifically named current Phase 9 cases | Replaced unconditional all-200 assumptions with real held-lock witnesses and preserved postconditions. |
| No protected runtime redesign | Same decision; master stabilization directive | No production Health source changed; no wait/retry/serialization added. |
| Preserve source and Git boundaries | Owner master directive | Preserved latest live descendant, all other tracked source, staged entries and refs. |

## Exact source identity and changes

- Branch: `chore/dev-workspace-auth-hardening`
- HEAD: `eafb09b3af0de70f43a509ceca9e14ab2404568d`
- Parent: `e51498a0003fb4eb7605cd7b02c810fbd0a82d8e`
- Tree: `0aa140d8aff2d9a00457940544431bca64a00204`
- Sanitized configured origin: `https://github.replit.internal/newjob215216-cmd/rahal.git`
- Existing prior delivery was already committed at this newer HEAD before this
  work began. Its clean source was preserved, not restored from an archive.
- Current work remains uncommitted and unstaged. No commit/push was attempted.

```text
M	artifacts/api-server/src/test/phase9.integration.test.ts
M	docs/engineering/HEALTH_CONCURRENCY_OWNER_DECISION_MEMO.md
M	lib/api-spec/openapi.yaml
```

```text
 .../api-server/src/test/phase9.integration.test.ts | 123 +++++++++++++++++++--
 .../HEALTH_CONCURRENCY_OWNER_DECISION_MEMO.md      |  44 +++++++-
 lib/api-spec/openapi.yaml                          |   1 +
 3 files changed, 159 insertions(+), 9 deletions(-)
```

The ZIP includes actual current source for every changed path, exact
before-images, full unified diff, before/after hashes and source manifests.
The first unscoped baseline snapshot safely refused its aggregate size;
two disjoint in-budget snapshots and their union capture the full eligible
baseline. A pre-edit fingerprint assembly key-name error was corrected using
the manifest's actual head_commit/head_tree keys; it did not change source.

## Actual contention evidence

The tests run real HTTP handlers and real PostgreSQL transactions. The lock
spy is pass-through: it invokes the unchanged production function and records
its actual settled promises; no query, result, lock or response is substituted.

1. Hold the existing owner's row through one checked-out PostgreSQL session.
2. Issue five concurrent POST recalculations in the first case. The observed
   burst shared one production lock failure: actual SQLSTATE **55P03**.
   All five returned the exact 503 / HEALTH_UNAVAILABLE body.
3. In the context/rate case, one controlled explicit request also witnessed
   actual **55P03** and the exact response. One request intentionally gives a
   deterministic rate-slot count rather than assuming six requests coalesce.
4. Both cases compare snapshots, categories, ownership rows, owner state,
   motorcycle history, maintenance and manufacturer facts while the lock is
   held and after release. No abandoned contender transactions remained.
5. Fresh requests succeed after release. The first case requires exactly one
   snapshot, all ten unique categories, the current epoch and calculation
   version, identical public replay DTOs and no private snapshot ID. Snapshot
   and category updates must fail their immutable guards; cross-owner access
   remains 404 and unauthenticated access 401, without changing stored state.
6. The context/rate case requires four successful POSTs after the one failed
   attempt, then 429 with positive Retry-After, normal GET success, identical
   persisted state and unchanged history/view isolation.

This proves the controlled scenarios, not that every generic 503 is contention
or that the original uncontrolled CI symptom is a production race.

## Validation — fresh and source-bound

| Check | Actual outcome |
|---|---|
| Current application TypeScript | PASS: 132 roots, zero diagnostics |
| Current test TypeScript | PASS: 294 roots, zero diagnostics |
| Two changed Phase 9 cases | PASS: 2/2; remaining 15 tests intentionally skipped |
| Generated client/validator verification | PASS; generator ran only in scratch and checkout output was identical |
| Eight canonical local mirrors | PASS; eight exact matches, source unchanged |
| Current input source manifest | EXACT MATCH: 606 scoped input files |
| git diff --check | PASS |
| Full application/CI suites | NOT RUN; no Actions dispatch/rerun |
| Frozen historical/native qualification | NOT RUN this wave; prior historical compilation FAIL retained, not suppressed |
| Account deletion / protected output suites | Unchanged previous results retained; not rerun |
| Lint | Previous zero errors/133 warnings retained for unchanged lint inputs; no new lint claim |

Exact integration command:

```text
pnpm --filter @workspace/api-server exec vitest run --no-cache --testTimeout=120000 --hookTimeout=120000 src/test/phase9.integration.test.ts -t AB–AC: duplicate and concurrent|keeps request view context off history
```

Execution used Node v22.23.5, pnpm
10.26.1, postgres (PostgreSQL) 16.10.
The new network namespace differed from the host namespace; only loopback was
up. Nonlocal IPv4 returned ENETUNREACH and IPv6 was unavailable (EAFNOSUPPORT).
The child environment was allowlisted; live secrets/database credentials were
not inherited. The cluster bound only loopback, used a new fixture database,
and was stopped after tests.

The existing fixture applies the committed migration chain to its newly
created disposable database and starts a private test HTTP server. This is
not a migration of any development/production database or a project API
service restart. No live DB, provider, R2, deployment or native runtime used.

## Preservation and previous evidence

Compared 4733 eligible source entries against the pre-edit baseline:
only the three approved paths changed. All 914 frozen docs/health
paths, production Health code, Task #8, Phase 1/2, Account Deletion, mobile,
schema/migration source, dependency lockfile, workflows, canonical skills
and generated API output remained byte/mode-identical. Private agent memory
is excluded by the source-manifest policy and only indexes the accepted
Owner scope; it is not application source.

Index bytes, semantic staged entries, empty staged diff, HEAD/tree, branch
and local refs were unchanged. No Git state was rewritten. No remote refs
were refreshed during this focused repair and no GitHub operation was made.
This report does not infer current remote synchronization from local state.

Original hosted run 45628924359 remains the last previously verified receipt:
359 integration tests passed and these two old assertions failed on its older
source. That historical result has not been replaced with a fabricated green
run. Publication/matching hosted evidence remains blocked until supported Git
write access is restored. The exact support case was previously prepared;
no support ticket has been submitted by this session.

The existing deletion implementation still has its prior 56 PostgreSQL and
four mobile results, not a new full-erasure claim. External processor
confirmation, lawful-retention decisions/deadlines and verified backup
expiry/restoration evidence remain separately blocked.

## Remaining status

The approved correction is SOURCE_CHANGED, COMPILED and
FOCUSED_INTEGRATION_TESTED. It is **not newly hosted-CI-verified**.

Historical source retirement is unchanged: no archived source deleted and no
accepted qualification dependency removed. The historical TS2578 remains an
honest separate failure. The Git restoration/publishing and external retention
gaps are not solved by this test correction.

**U2 OPEN; U3/U4 NOT ACTIVATED. GitHub Main and production were untouched by
this session.** No unsupported PASS, qualification or completion claim.
