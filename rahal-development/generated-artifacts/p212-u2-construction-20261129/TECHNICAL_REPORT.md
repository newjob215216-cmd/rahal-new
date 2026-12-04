# RAHAL P2.12 U2 construction — actual source delivery

## Formal status

| Status | Result |
|---|---|
| SOURCE COMPLETE | **NO** |
| BUILD VERIFIED | **SCOPED ONLY**: changed Guardian linked; not a complete U2 build/qualification |
| TEST VERIFIED | **SCOPED ONLY**: deterministic native contracts and source-model checks |
| UNIT CLOSED | **NO** |

U2 OPEN; U3/U4 NOT ACTIVATED. All six maxima UNKNOWN/null. Application admission
CLOSED, materialization REFUSED, capacity NOT_RESERVED, accounting incomplete.
**The complete campaign requested by the Owner has not been achieved.**
Independent local production work remains; it is not all an external blocker.

## Accepted descendant and immutable continuity

Owner named `c0684e867876caac2a318da54595ad0a73271a4d`. The live clean descendant was `dbebc64bc4fce5ce5f1cf1fb405053d38163db2c`, whose parent is
that exact commit; branch `chore/dev-workspace-auth-hardening`, tree `e2adaca4109e279f9f6ab275ce5121d25d484d10`.
All 4,813 captured eligible entries exactly matched the last accepted
delivery's after-manifest. Its actual ZIP (6,141,838 bytes)
rehashes to `b327392d031053afc1b46ab0124973e48af8465f95c46727c54c74ebaa7363d1`. No archive restored.

HEAD/branch/refs/graph, index SHA `2ac126b793fc1d7836e9b82d12b7ac8d692699ae69cab6297f1ffd3ee00681e4`, staged entries/flags
and empty staged diff stayed unchanged. 9 paths changed: 5
modified and 4 added, zero deleted; 4,808 baseline
entries unchanged. Protected Health V9/V2, Task 8, API/mobile/SQL/Guard definitions
and approvals, workflows, runtime pins and A403/A402/A418 layouts were not changed.
No Git write, push, hosted CI, API restart, database/R2/provider operation, actor
launch, SQLite open, deployment, migration or unit acceptance ran.

## Production implementation

### Cold provider intent state machine

The accepted request/idempotency/quantity/release model was extended, not replaced.
Actual Guardian admission and its explicit cold recovery branch call the native
restorer only when private local-journal functions exist. Restoration:

- accepts only one authenticated, nonzero-sequence canonical intent;
- validates all ten quantity dimensions and full request identity;
- preserves the exact idempotency key across lost-response lookup and retry;
- reconstructs pending/uncertain state WITHOUT submitting automatically;
- independently re-verifies original provider-signed reservation/release bytes;
- refuses conflicting expected receipt hashes before publishing the outcome;
- restores linked release intent against the original reservation and key;
- permits expired authentic grants only for cleanup, not renewed admission;
- retains uncertain checkpoint outcomes in quarantine;
- blocks reentrancy across provider objects using one bounded decoding arena;
- never reanimates an old actor's resource grant: recoveryOnly forbids
  production new-effect admission even when the old receipt is authentic.

This is a **native authenticated-journal decoder/reconciler**, NOT a completed
durable storage backend. The actual local reader/writer/authenticator are still
NULL, as are real provider callbacks. The decoded structure is not a new on-disk
format, provider API, receipt, registry or alteration of frozen persisted layouts.
The pre-provider durability/bootstrap dependency remains explicit in the matrix.
Claiming actual durable process-restart recovery is not supported by these fixtures.

### Existing Owner-to-Guardian original descriptor path

The real A27 SCM_RIGHTS handler now checks one-use custody against the retained
baseline source identity, accepted baseline checkpoint, canonical held root,
authenticated metadata/provider gates and a read-only incoming FD before
replacing its original pin. It records both descriptors BEFORE consuming either.
The real close syscall result now controls whether the new pin/count/mask can
be published. On uncertainty, both identities remain recorded and no ACK/retry
is allowed. Actual final Guardian source close updates the custody record only
on unambiguous success; it does not assert Owner wrapper/global closure.

The original code ignored close failure. `before-close-witness.c` contains its
EXACT pre-edit statement, replayed with an inert close returning -1; it published
the replacement and incremented count/mask anyway. This is a bound statement
counterexample, not original actor execution or qualification.

This advances descriptor custody, **not** completed authenticated original
MAIN issuance, SQLite engine/file-role association, positive Owner opener or
Backup handoff. Those remain LOCAL unfinished production work.

### Raw cold holder reconstruction

Before normalization, the existing accepted raw base/reference pair now feeds a
tuple- and sequence-bound inventory of sessions, refs/OFD obligations, in-flight
operations, observations, shared descriptors/pages/mappings, quarantines,
unreaped actors, original-wrapper uncertainty and four still-retained journal
aliases. The actual local terminal scan consumes these retained obligations.
No journal FD/PID becomes a live capability. Local table emptiness cannot erase
old kernel/Owner obligations. `terminal_authority424` remains non-authoritative.
New static recovery/custody payloads are included in actual native root sizeof
admission requests. Allocator, callback, kernel and global lifetime costs remain
UNKNOWN; no finite whole-engine proof was invented.

## Checks and evidence scope

- Current Guardian compiled C11/O2 `-Wall -Wextra -Werror -mtls-dialect=gnu`,
  linked with `-Wl,-z,defs` against current source binding; **never executed**.
- New provider recovery contract: **49** counted checks, plus the changed-
  dependency retained provider contract. No live backend, file durability,
  provider receipt or external reservation was demonstrated.
- New raw-holder contract: **13** counted checks; source-custody transitions:
  **20** counted checks. Existing changed-dependency local-holder/storage
  predicates passed. No actual source-authority/actor/SQLite qualification.
- Current semantic/source-model tests: **8/8**, including fully populated
  payload/catalog/runtime binding consumer and unchanged canonical refusal.
- TypeScript was NOT rerun: every source/compiler/executable byte in the previous
  zero-diagnostic scoped receipt was rehashed and matched. Exact reuse evidence
  is included. No unchanged broad runtime, catalog, Guard or UFFD batch replayed.
- 1,192 source sites, 107 semantically reviewed, zero promoted to admissible,
  1,085 outside that review. Reused the existing generator, did not rebuild it.
- Both full patches independently reconstruct live bytes. `git diff --check`
  passed. All new raw stdout/stderr, commands, input bindings and compiler
  identities included. Initial hardcoded test count labels were replaced with
  real counters; superseded transcripts retained and not used as final counts.
- The first counterexample helper failed because C's 1U is not JavaScript.
  Its original stderr is preserved; the correction compiled the unchanged C
  statement rather than modifying production assertions or the old source.
- No approved Node26/support runtime executed. Node22 tooling and inert API
  predicates are NOT Native Qualification, positive production inspection,
  integrated U2 acceptance or physical kernel/storage evidence.

## Current system crosswalk, matrices and original evidence

`CURRENT_PRODUCTION_CALLER_CROSSWALK.json` binds new real callers to exact current
source SHA/line/offset. `model-current/` contains populated six-category, phase,
disk, metadata/recovery, ten-category, semantic and reachability matrices. Its
inherited evidence-label prose refers to prior source context; it is NOT new
test provenance. New authoritative receipts are `all-command-receipts.json`.
Previously accepted comparator, Backup body, Guard definitions and successful
fixture work were preserved, not reopened or replayed.

The retained complete 76-candidate Guard decision register carries its ORIGINAL
historical HEAD/generator metadata. `guard-review-continuity.json` rechecks its
specific source inputs; this does not fabricate new generation or Owner approval.
Historical Permit editions/naming conflict and unresolved operational approvals
remain unchanged.

## Remaining construction and precise dependencies

| Area | Classification | Current exact location | Missing work/input |
|---|---|---|---|
| ORIGINAL_MAIN_AUTHORITY | LOCAL | `artifacts/rahal/lib/rawEvidence/persistence/originalSourceCustodyA431.node.h:19` | Complete authenticated original logical namespace, SQLite engine/file-role association, actual Owner read-only opener, Reader source authorization and Backup binding. Custody is NOT that completed issuer. |
| PROVIDER_DURABLE_BACKEND | LOCAL_AND_EXTERNAL | `artifacts/rahal/lib/rawEvidence/persistence/providerReservationA40.node.h:15` | Actual approved durable journal reader/writer and authentication backend remain absent. Initial pending intent must be durable before provider submission, while bootstrap journal provisioning requires provider evidence. Establish a legitimate durable control-plane location without changing frozen journals or waiving that dependency. This is not solved by credentials. |
| PROVIDER_EXTERNAL_CONTRACT | EXTERNAL | `artifacts/rahal/lib/rawEvidence/persistence/providerReservationA40.node.h:358` | Authenticated actual provider endpoints/operations, signed canonical format and trust roots, quantity/lease/object guarantees, idempotency, reconciliation and release contract. No actual backend installed or provider receipt fabricated. |
| ALL_HOLDER_TERMINAL | LOCAL_AND_KERNEL | `artifacts/rahal/lib/rawEvidence/persistence/guardianHoldersA428.node.h:30` | Connect real Owner/Inspector/Worker/Broker/loader and SQLite-wrapper close observations, inherited OFDs/VMAs, mappings, in-flight operations, journal aliases and revalidation. terminal_authority424 remains NULL; no synthetic ACK. |
| TEN_CATEGORIES | LOCAL | `artifacts/rahal/lib/rawEvidence/persistence/inspectionGuardianA27.node.c:158` | Finish outstanding producer/metadata/alias/holder/recovery/terminal integrations from populated ten-category matrix. WorkerFiles and Other remain denied absent legitimate producers; no new placeholder producer. |
| L6_BACKUP | LOCAL_AND_ADMISSION | `artifacts/rahal/lib/rawEvidence/persistence/productionBackupA426.node.h:92` | Positive original MAIN/engine/Owner association and resource admission still absent; native_binding still refuses and actual Backup route remains incomplete. |
| RESOURCE_R3 | LOCAL_AND_RUNTIME | `artifacts/rahal/lib/rawEvidence/persistence/runtimeAllocationProof.node.ts:47` | Complete reachable/implicit producer multiplicity, payload, allocator/kernel overhead, overlap and terminal lifetime proofs; no numeric maximum invented. |
| MAPPING_AND_COW | KERNEL_AND_LOCAL | `artifacts/rahal/lib/rawEvidence/persistence/inspectionGuardianA27.node.c:200` | Exact runtime/support/DSO/backing-object/mm/OFD identity and COW resource qualification under the approved runtime remain required. |
| PHYSICAL_R5 | LOCAL_AND_APPROVAL | `artifacts/rahal/lib/rawEvidence/persistence/productionBackupA426.node.h:199` | Full connected original-to-Scratch topology/Backup/catalog, file-backed failure/recovery/owned cleanup and final mandatory evidence; physical Guard equality remains approval-dependent. |
| GUARD_R3 | OWNER | `artifacts/rahal/lib/rawEvidence/persistence/guardAuthority.node.ts:2` | Exact outstanding definition decisions, historical Permit conflict/original authority evidence; never infer operational approval from source or fixture equality. |

These are remaining engineering/authority dependencies, not new L-level gates.
Full integrated changed-group and mandatory final U2 acceptance were NOT run:
the source is incomplete and positive runtime/resource/authority preconditions
are unproved. U3/U4 cannot activate. Existing source and accepted progress were
not discarded to manufacture a clean result.

## Package contents and exact changed source

460 complete relevant source/input files; all 9 new changed
paths and 57 cumulative changed paths included as actual source bytes.
`SOURCE_DIFF.patch` starts at `dbebc64bc4fce5ce5f1cf1fb405053d38163db2c`.
`CUMULATIVE_FROM_APPROVED_PARENT.patch` starts at `b67ce9af78cfbdd0c2965334c04129eee22c10cf`.
Every original modified file is included as a sealed before-image; additions
have explicit absence records. Source hashes, eligible manifests, raw commands,
build/test inputs, preserved first helper failure, state/protection comparisons,
all populated matrices and this report are included. This is not the unrelated
whole app/dependency/database checkout, nor merely a hash manifest.

- `artifacts/rahal/lib/rawEvidence/persistence/guardianHoldersA428.node.h` — `ffdbed26d2f55fe54552a1c458fea05d14ec7983cc4aae19d2076a363845b51b`
- `artifacts/rahal/lib/rawEvidence/persistence/inspectionGuardianA27.node.c` — `6cc3a7717648e46daa005ae77dea5e365e3a8585dc230350e14260132ca610c3`
- `artifacts/rahal/lib/rawEvidence/persistence/originalSourceCustodyA431.node.h` — `a9305047af4c2922e0bef95e77d4b451724b06072b479bc21b4022d18bb16361`
- `artifacts/rahal/lib/rawEvidence/persistence/providerReservationA40.node.h` — `78a14901719e2886beef7b5e6f57acebf6c0f36b1b2349bca7a82ea02f284079`
- `artifacts/rahal/lib/rawEvidence/persistence/recoveryHandoffWave4.node.h` — `c8e662fac70f974db4d09c38e982eb0afda6f99874e656cbf3fde0792630d439`
- `scripts/p212/guardian-holder-retainers.test.c` — `41d0a6a39bfc960cb101869c10ab5847680393da491ce85337d1f36af66afe55`
- `scripts/p212/original-source-custody.test.c` — `3acaa801778775a1dd21b94478b6ee002580930dbf66dbd74b4002ebf968ed2c`
- `scripts/p212/provider-recovery-contract.test.c` — `893010d8779e78b39403fb530a97caf4c5ca3917b8b9fa24f94e85f69ec50d06`
- `scripts/p212/recovered-holder-obligations.test.c` — `0f77beffe9ab835abca5216a2f55d16560b1048e5f9cb0e77ff54fc848c2a0eb`
