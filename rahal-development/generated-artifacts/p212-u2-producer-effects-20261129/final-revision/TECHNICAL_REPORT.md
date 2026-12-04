# RAHAL P2.12 U2 — connected producer effects and shared receipt lifecycle

## Delivery state and baseline

This is actual production-source construction, not U2 closure. U1 remains CLOSED;
U2 OPEN; U3/U4 NOT ACTIVATED; application admission CLOSED; native materialization
REFUSED; external capacity NOT_RESERVED; accounting incomplete.

Entry and final HEAD: `090989d2315ed58604162f5451061242c774ab1d`; parent `661532997904c8625cc237b0f47e33186c3cf4c7`. Branch `chore/dev-workspace-auth-hardening`.
Head tree `931314fefb79f1c740498f3e80f892eb083d7dd3` and index SHA-256 `74d2faf78cc47f0bd640abf1ad13b25e9fb93712cc6e90ad2967fa852f19206c` stayed unchanged.
All 4,835 entry source facts exactly match the accepted previous delivery.
The current manifest has 4,837 eligible files: 16 changed paths,
including 2 new development-test files. This package does not restore an archive.

The complete incremental diff is `INCREMENTAL_FULL.diff`; the cumulative review
diff from `b67ce9af78cfbdd0c2965334c04129eee22c10cf` is `CUMULATIVE_FULL.diff`. Both were independently
reconstructed in memory and every resulting source byte compared with live files.
Actual incremental changed files and read-only original before-images are included,
as are cumulative before-images and all relevant U2 source and scripts.
`CHANGED_FILES.json` contains original/current hashes, modes and paths.

## Production construction

### Actual storage creator and callback continuity

The existing named and SQLite temporary creators now recheck the actual retained
R39 hold after durable intent and object-created callbacks, before open and physical
preallocation. The source-owned object, epoch, category, token and complete native
pathname must remain unchanged. An otherwise valid reservation cannot legitimize a
changed category or name. A callback quarantine cannot be bypassed using an earlier
ticket. Existing uncertain-object preservation and full charges remain in force.
The actual Guardian named/temp gateways also verify their existing runtime-memory
dimension before invoking the creator. No MAIN/Backup reconstruction or new issuer
was introduced.

### Local metadata, Registry and CleanupJournal

The real four journal creators and Scratch directory consumer use the existing
native metadata slots and R39 obligations immediately before effects. Bootstrap
journal images retain their existing physical identity: Registry is a separately
charged region of the same paired images, not a fabricated second file or double
charge. Actual Registry writes check both replica metadata obligations.

The frozen namespace, reference and bootstrap journal inline callers are connected
to a checked I/O wrapper at their existing compilation boundary. Frozen A402,
A403 and A418 header bytes/layouts were not edited. The wrapper requires the exact
owned FD, inode, mount, regular-file identity, fixed extent, namespace and generation,
and separately verifies CleanupJournal and Registry dimensions. Reads retain the
existing recovery behavior.

New growth authorization remains HELD-only and policy-complete. A distinct retained
predicate permits only an already held/quarantined resource's bounded fixed use;
it issues/releases nothing. This supports existing in-place error/quarantine journal
work and fixed decode workspace without authorizing creation, extension or new
reservation. Existing provider/identity checks surrounding those callers remain.
The provider journal implementation itself and its accepted replay identity are
unchanged.

### RecoveryMetadata and native terminal observations

The actual Guardian marker, baseline memfd and refusal-marker paths now check their
canonical RecoveryMetadata obligation plus the existing Guardian workspace before
creation, subsequent writes and marker rename. No positive production session ran.

The existing terminal observation path distinguishes one physical object mirrored
in two existing native pools from two objects, but still merges both pools' open,
copy, RPC and uncertainty flags. It checks the actual canonical obligation, rejects
quarantine or contradictory destruction, and permits a genuinely destroyed local
observation only after its local released phase and no retained local handles.
The already existing pending metadata plan remains an explicit unknown. No new
terminal registry, release proof, refund or JS-as-kernel authority was introduced.

### Actual shared runtime consumers

The accepted RuntimeObserverBudget remains the only family implementation. Its
new synchronous workspace operation charges attempts and encoded bytes before the
actual callback, retains charges on partial failure, rejects reentrant work, and
detects closure during a callback. It is logical prevention, not an allocator meter.

The real trace collector is a fifth family consumer: both fixed byte arenas,
decode/parse work and collector-owned maps are now charged in the same root as
the four existing mapping/descriptor/transport/runtime observers. A supplied
parent is retained rather than closed by the collector.

The final failure-path review added an outer failure boundary around collector
startup, admission, allocation, descriptor acquisition and parsing. Any such
failure poisons the retained family, including failures before the inner cleanup
scope exists. Two additional regression cases prove startup byte exhaustion and
missing-input failure cannot leave charged workspace in a reusable family.
The earlier internal source package remains preserved in the parent output
directory; it was not delivered or reused as current-source acceptance.

The actual retained launcher creates one family across trace collection, the real
Owner-receipt decoder and both real streaming publication passes. The real decoder
checks the family before opening, charges the bounded input before Buffer allocation,
and preserves both primary and cleanup errors. Streaming charges its reusable chunk
and actual scalar fragments before allocation/output; failures poison the family.
Trace-finish counters describe that phase, not later self-serialization or physical
whole-process memory. No cross-process or kernel memory claim is made.

### Descriptor/mapping causal projection

The existing descriptor observer records actor/table/FD generation at actual mmap
entry. Later close/reuse cannot retroactively bind an old mapping to a new file
description. Unknown donors remain explicit obligations. Shared/inherited tables,
exec and mapping state continue through the existing observer path. These are
receipt-derived causal associations, not kernel OFD, device/mount or COW proof.
The existing exact-backing-unknown exclusion is unchanged. No raw device mismatch
was normalized away.

### Source review and current build identity

The existing semantic crosswalk was extended to the actual wrapped producers and
five new consumer/container sites. It reviews 115 sites, not the
entire discovered allocation inventory. Literal/hash/call-span and duplicate-site
checks remain strict; no allocation approval, finite whole-engine bound or inventory
closure was asserted.

The retained development source-binding table was not treated as current authority.
Its same 40 row identities were refreshed against actual current
files; 18 hash facts changed. A documented canonical-row
aggregate binds the new development builds. Inventory-reviewed remains zero.
This is hash-fact derivation, not inventory/Owner approval or frozen qualification.
All four current native targets were compiled against that exact table and their
full dependency hashes are included.

## Focused verification and preserved failures

* Twelve new JavaScript cases passed on development Node v22.23.5.
* One maintained collector case was updated and selected because its projection
  changed. No unchanged historical JavaScript batch was rerun.
* Thirty-four new native assertions passed, invoking the real scoped creator,
  real TEMP_DB/native file I/O, fsync/readback, callback quarantine and category-swap
  refusal, actual fixed-image I/O wrapper and actual retained-holder observation code.
  The linked Guardian entrypoint was renamed and never invoked.
* Guardian executable, combined reader DSO, lease DSO and the component executable
  compiled with strict warnings and current binding/dependency receipts.
* TypeScript 5.9.3 strict no-emit compilation: zero diagnostics.
* Semantic source review and git diff --check passed.

The prior twenty JavaScript cases and 83 C assertions were not repeated. The prior
five physical development SQLite cases, their retained SQL and all historical
receipts are available verbatim in the included accepted baseline ZIP. This wave
opened no SQLite engine: its new physical witnesses are actual native producer
file effects, not a substitute SQLite/Guardian/provider engine or acceptance suite.

All first-attempt failures remain as raw stdout/stderr and command receipts:
two new test-fixture/expectation errors; strict changed-source indentation failure;
generated review import error; semantic call-span error; duplicate semantic-site
identity; and the separately corrected SDK capability boolean. Assertions and
checkers were not weakened. See `FAILED_ATTEMPTS_AND_DISPOSITIONS.json`.

## Same-engine allocator boundary and evidence correction

The actual extension registration receives an already-open connection. The actual
SDK API struct exposes `db_config`, not global `sqlite3_config`; per-connection
configuration is not equivalent to a safe pre-initialization global allocator hook.
A supported same-process pre-init entrypoint and source-bound Owner allocator
authority were not established. No shutdown, second engine, vendor patch, pinned
runtime alteration or fabricated allocator grant was attempted.

The first generated SDK flag missed its SQLITE_CDECL calling-convention macro and
incorrectly marked db_config absent. Its original record remains intact. The
corrected record includes the actual declaration and parsed API members, explicitly
supersedes only that flag, and preserves the narrower unchanged conclusion about
global allocation installation. Development headers are not a frozen runtime load
receipt.

## Remaining work and exact dependencies

This delivery does NOT claim all independent U2 source work is complete. Full
whole-engine implicit allocator coverage and finite maxima remain unproved; the
source-scoped WorkerFiles/Other paths have no newly established positive producer
acceptance; actual actor/loader/OFD/VMA/COW/backing and terminal closure are not
qualified; and all ten category lifecycles and physical catalog acceptance remain
open. They are not misclassified as only provider blockers.

`RESIDUAL_DEPENDENCY_MATRIX.json` gives every identified boundary's exact current
source lines, engineering solution, missing work/input and gate impact.
`RESOURCE_MATRIX.json`, `CATEGORY_LIFECYCLE_MATRIX.json` and
`PRODUCTION_CONNECTION_MATRIX.json` are populated with actual paths and evidence
limits. The provider still requires its real authenticated reservation/release
contract and trust provenance; local files/counters cannot satisfy that dependency.
No Guard Oracle approval or Owner-governed semantics were invented.

## Preservation

No stage, commit, push, merge, branch switch, Git internal workaround, source restore,
deployment, migration, hosted CI, live provider/R2/database access or API restart
occurred. No Guardian/Owner entrypoint, positive production session, SQLite open,
UFFD retry or integrated/frozen unit acceptance was launched.
Health V9/V2, Task8, APIs/mobile, SQL/Guard definitions/approvals, runtime pins,
workflows, accepted MAIN/Backup/provider-journal implementation and frozen layouts
remain byte-preserved outside the explicitly listed authorized integration changes.

All current-source manifests, raw command logs, build inputs, identities,
preservation results, diffs and original/current file hashes are actual package
contents, not links to unavailable evidence. No stream, R3/R4/R5 or U2 acceptance
is asserted. U3 and U4 have not been activated.
