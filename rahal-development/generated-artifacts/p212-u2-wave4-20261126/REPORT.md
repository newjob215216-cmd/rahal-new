# RAHAL P2.12 U2 — Wave4 source and evidence report

## Authority and live reconciliation
The attachment calls itself a proposal. Implementation began only AFTER the
Owner explicitly answered “Approve Wave 4 implementation”. All eight canonical
procedures, actual Decision Register and LOCKSTEP were read. See authority hashes.
Work stayed in the Owner-designated Main Version workspace; no independent UI
flag was inferred from branch identity. Entry was CLEAN and exactly matched the
entire Wave3 ending source manifest (4751 files).
Live branch: chore/dev-workspace-auth-hardening
Live HEAD: 68ca06450095a4aee396219d7aa83783ab8b4366
Parent: 68832cb72222b4409f599c2552f7c0b871048b31
Tree: f9b8ea945ccae55472c5d64f8cce2227583afb7f
Wave3 HEAD 68832cb72222b4409f599c2552f7c0b871048b31 is the actual parent.
The newer checkpoint was preserved; no archived source was restored.

## Actual production source
Nine changed paths: five modified, four added; six production files, three tests.
CHANGED_FILES.csv gives exact paths, insertions/deletions and hashes;
complete-source.diff includes added files, and changed-source/ has full bytes.

### Lifecycle
Startup engine_clear39 remains fail-closed. Runtime release_proved now performs
real source/actor checks, requires the retained baseline and invokes a separate
epoch/ns/generation-bound controller. It can retire local original-source FDs
and its baseline mapping/FD while bootstrap and R39 holds remain active.
No terminal callback, provider receipt or r39_destroyed is produced.
Repeated/partial retirement refuses; uncertain close/unmap/checkpoint quarantines.
The marker, exclusive source lease, journals and canonical charges are retained.
The actual final terminal/cleanup controller remains incomplete and blocked.
In particular the legacy terminal tail still needs coherent marker/journal
retirement and canonical settlement ordering; the new local path does NOT claim
to solve that whole graph. No missing callback is installed to hide this.

### Source prelease
The actual Owner and bootstrap Guardian now exchange a bounded correlated
prepare/HELLO sequence tied to peer credentials, exact child/epoch and source
root/path identities. Preparation is explicitly READ-ONLY existing-lock
acquisition permission, not a Source write/capacity capability.
Unchanged storeLease.acquire opens only a pre-existing lock O_RDONLY, without
O_CREAT. The previous claim that it creates a lock was incorrect.
The unreachable Owner marker write is removed: no legacy raw writer re-enabled.
Actual Guardian engine admission, Source-control dimensional/R39 reservation and
accepted durable intent still precede each marker/baseline physical creation,
and final ready ACK follows those operations. Full resource policy remains
unproved, so this is not operational launch or admission success.
NAPI/heap/descriptor/lock and handshake stack costs are NOT newly certified.

### Raw recovery handoff
Read-only base recovery now preserves raw state for reference-pair matching,
then invokes the native evidence consumer BEFORE either image is normalized.
The consumer verifies raw base/reference hashes, versions and exact sequences,
object/reservation/epoch/namespace/generation and separately retained quantities.
It records only independent known bits; cold/missing/legacy/conflicting facts
remain UNKNOWN. Normalization cannot erase already-consumed exact object proof.
Failure reset invalidates stale known masks. No live issuer, descriptor,
provider lease, free space or reusable slot is restored.
Already-retained reference FDs are reused/revalidated instead of overwritten by
new opens. This fixes a custody issue without running physical recovery.

### Producers and resource semantics
Actual producer-by-producer source paths and effects are mapped, including
Owner receipts and native source loader. WorkerFiles/Other declarations still
refer to a post-trace collector, not a proven eligible authenticated production
creator. No fabricated producer purpose, category alias or transport is added.
Their actual native role, plan, independent costs and cleanup transport remain
local engineering gaps—not misreported as a provider-only blocker.
All1053 current discovery records and37 terms have source-context dispositions
with actual creator/expression context and explicit unknown costs/overlap.
Wave2's1047/37 and Wave3's1053/37 inventories and site crosswalks are retained.
This is continued source-context review, NOT an exhaustive semantic proof.
The fixed allowlist is unchanged, with ONE current exact match; generated
dispositions grant no approvals. Node/V8/Promise/Map/Error/IPC, SQLite, loader,
filesystem and kernel hidden costs remain unproved. No finite cap was invented
and no site was marked safe merely because startup currently refuses.

## Current-input checks
* Pure C:244 selected/244 passed/0 failed/0 skipped/0 cancelled, including86
  new Wave4 cases and158 maintained Wave2/3 assertions. Do not sum attempts.
* Static wiring:13 passed,0 failed/skipped/cancelled.
* Strict relevant TypeScript diagnostics:0 (test wiring only).
* Three affected native translation units compiled with -Wall -Wextra -Werror:
  Guardian, Owner lease and Scratch cleanup. Guardian linked but NOT executed.
* Frozen namespace67968/hash offset+1=67897, ledger50072, object240,
  reference62096, legacy reference32912, metadata arena151672: unchanged.
* git diff --check passed;306 current source inputs reverified unchanged.
* Exact commands, stdout/stderr/exit codes, current-input closure and tool/SDK
  identities retained. Node tooling is not approved native qualification.

Original first attempt child checks passed, but the Python evidence driver
failed after them because exec replaced its input dictionary with a set.
harness-issue.json preserves the traceback and correction. A source-review
baseline-presence guard and three new negative assertions justified fresh
current-input checks; the successful attempt is separate, not overwritten.
Initial packaging also stopped on a missing Path import, before ZIP creation.
That original traceback is retained in delivery-attempt1.failure.json.
Packaging resumed by byte-comparing already-generated evidence, refusing any
different existing file; no application source/check was altered or rerun.

## Boundaries and remaining dependencies
SOURCE COMPLETE:NO. BUILD VERIFIED:scoped only. TEST VERIFIED:pure/static only.
NATIVE QUALIFIED:NO. U2 UNIT CLOSED:NO. U2 OPEN. U3/U4 NOT ACTIVATED.
Admission CLOSED, materialization REFUSED, capacity NOT_RESERVED,
accounting.complete=false. No unsupported progress percentage is invented.
Remaining local: final marker/journal/controller settlement choreography,
real WorkerFiles/Other production transport, whole-engine/site cost/enforcement,
full all-holder graph and trusted Catalog/Inspector/Backup/Owner acceptance.
External B03: actual authenticated reserve/verify/release contract and trust
provenance/workspace-volume/metadata/COW guarantees. No provider authority
was fabricated. Owner/environment Oracle/runtime/mapping inputs remain separate.
Cold dimensional facts require evidence unavailable in frozen semantics; any
future persisted semantic change requires explicit Owner authorization.
Exact paths/lines, engineering solutions and missing inputs are in the blocker
matrix. Pure exact-image models do not prove physical recovery or acceptance.

## Preservation and delivery
All 4746 non-target baseline files retain their exact bytes/modes.
All11 Wave1 files, eight canonical skills/mirrors and 8 historical
archives remain byte-exact. Wave2/3 extensions and historical versions are
distinguished, not overwritten. HealthV9/V2, Task8, U1/U3/U4, Phase1/2,
SQL/schema, pins, API/mobile/config remain untouched.
Branch/HEAD/parent/tree/index/staged entries/flags/local refs/graph unchanged.
Index SHA256:6a7236220946e02dac377b582cd2dea7fa69c929f576560cd58a1637b44fa64b.
The ending tree intentionally has nine unstaged changes, not a clean-tree claim.
No staging/commits/push/fetch/reset/merge/rebase/ref updates or Git guard bypass.
No network, provider/R2 calls, database/SQLite opens, application/Guardian/Owner/
Worker launches, cgroups, physical/crash recovery, qualification, service
restarts, migrations, deployments or pin/config changes occurred.
Fresh remote refs were not requested; local tracking refs are observations only.
The ZIP contains full source, complete diff, before-images, absent-before
records, manifests/hashes, entry/ending Git, current-input raw logs, predecessor
comparisons, lifecycle/prelease/producer/recovery maps and full matrices.
Internal files are verified against SHA256SUMS; ZIP checksum/size is outside
the archive to avoid self-reference.
