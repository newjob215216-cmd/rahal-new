# U2 integrated repair checkpoint — implementation delivered, campaign incomplete

## Gate result
**SOURCE COMPLETE: NO. BUILD VERIFIED: changed targets only.
TEST VERIFIED: focused regressions only. U2 UNIT CLOSED: NO.**
U1 stays Owner-recorded CLOSED; its original independent receipt remains NOT
VERIFIED. U2 OPEN; U3/U4 NOT ACTIVATED. Admission CLOSED, materialization
REFUSED, capacity NOT_RESERVED, accounting.complete=false.
This checkpoint is not the requested complete end-to-end U2 result. Independent
local implementation remains; it is not all blocked by the provider.

## Entry and continuity
Workspace: `/home/runner/workspace`; Main Version is Owner-designated, not inferred from Git.
Branch `chore/dev-workspace-auth-hardening`. Entry/ending HEAD `b2ebd403730539759eb3a2065e4b75faba89ca0d`; parent
`743277df2fc14b10c6c741dda5c1c74b702c1be9`; committed tree `2e8d98ec0d6d82ff52cd0841640bac0e1aceff07`.
The prior two unstaged scalar changes are present byte-exactly in the existing
descendant commit; entry was clean. No commit was created in this campaign.
Index `7d052e25f8ac8015eea329961ed424dfee42530340b56c1666b2e0ab3859e577` and staged entries
`fb795c808e308b37a5a19607db11cb366fb9a37efd87613a51f6a77848960e7d` are unchanged. Ending has six modified and five new
unstaged source paths; no staged changes. Full identity/status/graph/local refs
and binary working/staged diffs accompany the package.
Remote refs were read once without fetch. See remote-refs.stdout for exact
GitHub development/Main identities. No remote preservation claim is inferred
from local status, and no synchronization/publication occurred.

## Production changes and real caller connections
1. **Retained Inspector wiring defect**: inspectV2OwnershipFixture now passes
   its existing lease.scratch capability into withOwnedStaging. Previously it
   unconditionally refused with A30_NATIVE_SCRATCH_CLEANUP_REQUIRED before the
   backup body. No new path/credential or weaker identity check was introduced.
2. **Async backup lifetime**: withInspectionAsyncCleanup is called by the actual
   retained Inspector and bounded-copy controller. It awaits backup completion
   before close; falsy primary errors and secondary close failures survive.
   A failed close leaves uncertainty sticky and forbids Scratch/lease release.
   This is still a staging-source fixture route, NOT the complete production
   READONLY-original-to-authorized-Scratch dual-handle Backup.
3. **Copy/descriptor cleanup**: captureBytes preserves read/write/hash/close
   failures, closes only owned FDs, and covers output acquisition followed by
   hash-construction failure. inspectBoundedCore drains both FD groups without
   hiding prior failure, consuming each numeric FD once; no uncertain retry.
4. **Worker/supervisor causal evidence**: source-bound IPC now carries bounded
   error graphs, shared/cyclic cause references, false-valued throws and explicit
   incomplete evidence. Legacy summaries come only from bounded data. Parent
   supervision retains local and remote errors; aggregates are not accepted as
   clean authorization denials. Diagnostics confer no close/reap/release proof.
5. **Registration anchor**: actual registerGuardianAnchor413 preserves every
   load/disable/close failure, including throw undefined/null/false; it cannot
   accidentally report successful registration after such a failure.
6. **Actual Owner factory**: native-create failure closes the acquired wrapper;
   authorizer/limit setup attempts both close and quarantine, preserving errors;
   reads preserve get/close failures. Sticky close failures retain their causes
   and never retry uncertain DB/native closure. The before-open guard and
   ATTACH=0 are unchanged. The factory was not opened against any database.
7. **Guardian native storage boundary**: read-only size-hint growth tickets
   are refused before physical dispatch. Reinitializing a live R40Local cannot
   erase root FD, objects, namespace or charges; overflow validation precedes
   generation consumption. No provider/metadata release is inferred.
8. **R3 registry**: two new connected allocation lifetimes are explicitly
   unproved terms. Current discovery: 1,047 records and 37 terms, not the stale
   1,022/25 historical figures. Entry already had 35 terms. Only one existing
   fixed allowlist match is recognized; this is NOT complete semantic review.
   Unknown allocator/runtime/IPC costs remain unknown, never zero.
9. The fixed SELECT changes() adversary check now preserves use/close errors
   as a subordinate correction, not the campaign's sole deliverable.

No schema/SQL, operational triggers, runtime pins, configuration, API/mobile,
Health V9/V2, Task8 or protected Phase1/2 source was changed. No dependencies
were added. The old synchronous cleanup helper and all previous nine cleanup
files plus scalar regression source are byte-identical.

## Verification on identified inputs
* New final TypeScript mock suite: **47 selected,47 passed,0 failed,0 skipped,
  0 cancelled**. It extracts actual maintained declarations with injected
  DB/lease/actor/FS mocks. It never imports the full SQLite production module.
* Pure C read-only grant policy: **11 selected/passed**; its dependencies did
  not change afterward. No SQLite linkage, filesystem IO or actor launch.
* Pure C namespace lifetime: **3 selected/passed**. It includes actual Guardian
  definitions with its main renamed; it never calls the Guardian entrypoint.
* Scoped TypeScript final baseline/current diagnostics: **0 / 0**.
* Actual affected production target: inspectionGuardianA27.node.c compiled
  and linked with current generated source bindings, -Wall -Wextra -Werror.
  This target was NOT executed. Header closure proves no other production
  root in the selected native root set depends on these changed headers.
* Compile-only before/current layouts: base67968,sha-offset+1=67897,
  object240,reference62096,legacy-reference32912; identical in both.
* Final git diff --check and both final source manifests: passed.
* Current source catalog statically recomputed: 9 tables,46 explicit indexes,
  8 autoindexes,39 foreign keys,6 deferred. No physical engine acceptance run.
* Tooling is Node22.23.5/TypeScript5.9.3 plus the measured C compiler, not an
  approved Node26 qualification substitution. Actual runtime paths/compiler
  version/commands, source bindings, stdout/stderr and exit codes are retained.

Earlier failures were NOT erased. The first loader failure exposed unsupported
strip-only syntax; the next found a missing mock root; the following exposed
the actual missing Scratch capability. Separate source-only reconciliation
harness failures and corrections are retained. The 43-case intermediate pass
is historical to that intermediate source; it is NOT added to the final47.
Previous 14/17/25/35/48 cleanup suites were not rerun or summed as a fresh run.
See failure-disposition.json for exact classifications and raw receipts.

## Preservation
Source inventory: 4741 entry → 4746 ending; exactly 11 source
paths changed. All other 4735 baseline
paths match bytes and modes. All five historical source ZIPs retain their
original hashes. All eight canonical skill/mirror pairs match.
Original scalar/helper/catalog cleanup declarations not intentionally touched
remain preserved; changed enclosing module hashes are freshly rebound.
No stage/commit/push/reset/merge/fetch, service restart, configuration change,
migration/deployment, live DB/R2/provider call, SQLite open, retained runtime
execution, Guardian/Owner launch, UFFD retry, U3/U4 implementation or acceptance.
The only external reads were Git ls-remote and the official documentation search.

## Remaining local work — not excused by external blockers
The complete metadata reserve→release lifecycle, full semantic allocation
registry, all ten storage-category producer/recovery/release paths, temporary
alias/pool completion, actual trusted Inspector controller, original-source
dual-role Backup, Owner predecessor admission, secondary actors/loaders, SHM
terminal graph and mandatory physical/native acceptance remain incomplete.
Exact current source locations, hashes, impact, responsible party and next
actions are in current-blockers.json and u2-completion-matrix.json/csv.
No claim is made that independent local engineering is exhausted.

## Owner/external/runtime inputs
The operational Guard Oracle, authenticated provider reserve/release/trust
provenance, exact admissible backing/COW proof and the pin reconciliation are
distinct open inputs. Current requested executable matches retained 0adde...
bytes, but active declarations select adde...b0; retained support is39ee...
while active A422 selects ee6...139. Two independent file digests and ELF
headers were obtained WITHOUT executing/loading either artifact. Actual SQLite
version/Source ID, native load and loaded support identity were NOT requalified.
OWNER_AND_PROVIDER_INPUT_PACKET.md contains precise missing inputs and
consequences. No support request was submitted and no provider receipt created.

## Contents
full-source/ contains actual relevant source, changed-source/ contains every
changed full file, before-images/ contains reconstructable original source,
ABSENT_BEFORE.json identifies additions, complete-source.diff includes new
files, SOURCE_HASHES.json records exact per-file deltas, and SHA256SUMS binds
the package. Historical references retain their original status; current
matrices never upgrade them to PASS. Preservation.json and the raw command
receipts are the evidence, not this narrative alone.
