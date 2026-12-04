# A40.13 source delivery — incomplete implementation

This does NOT complete the Owner directive or U2. Independent local production
work remains. The actual authenticated Owner/Guardian/VFS/SQLite chain does not
work yet. No synthetic authority, alternate engine, default-VFS replacement,
live DB access, API restart, deployment, migration or Git write was used.

source/ is the complete relevant rawEvidence/P2.12 source slice, all P2.12
scripts, required unchanged build manifests, and all fifteen changed/new files.
The exact path hierarchy and complete modified-file contents are preserved.
complete-source.diff is the entire delta from the verified live starting
descendant, including new files. changed-files.csv and source-sha256.json bind
all source bytes; before-images/ contains complete entry bytes for modifications.
No historical archive was restored over the workspace.

Implemented source: registration-only memory-anchor lifecycle; strict URI
encoding and explicit Owner/backup selectors; real registration call after the
new native binding boundary; target named-VFS/no-mmap checks; positive mmap
request refusal; removal of pre-authorization backup wx creation; separately
identified Scratch physical pool and native object adoption before FD handoff;
source-policy entries for added unknown resource owners. Combined initializer
authenticates before publishing capture callbacks.

Critical limitation: guardianRegistrationA413.node.h declares a hidden native
transport supplier ABI but DOES NOT implement that supplier. No caller has been
fabricated. The REAL approved engine correctly returns AUTH when it is absent.
This is NOT complete Guardian authentication or production integration.
The retained before-open trusted catalog/Inspector gate was NOT removed.
Explicit URI selection alone does NOT prove native file backing identity.
The modified backup caller remains the retained qualification ownership path,
NOT the actual application Inspector. inspection.sqlite's native Scratch site
and its full lifecycle still need implementation. allowExtension=false targets
also need the correct native/automatic reader installation, not an extension
loading escape. These are local gaps, not all external platform blockers.

BUILD VERIFIED: Reader, Combined, actual Guardian native translation units.
TEST VERIFIED: 32 changed URI/real missing-transport anchor cases only.
TypeScript validation was syntax/transpilation diagnostics, NOT typechecking.
No fake host was used to exercise successful registration or positive opens.
No unchanged A408/A409/A411/A412 batch was rerun. No mandatory U2 acceptance.
Raw command logs retain the initial C name-collision build failure and its fix.
All new build/targeted validation subprocesses have full stdout/stderr.
Early interactive source-inspection transcripts are in chat, not fully exported.

Reproduction: use the approved executable/support pins in build-results.json.
Build native source with the exact command flags in build-commands.json,
substituting reference-inputs/sqlite-sdk for the retained SDK path. No SQLite
engine source is compiled or linked. Required SQLite headers are provided.
The original runtime binary is not redistributed. To reproduce all JS checks,
install unchanged manifest dependencies in your own review environment, retain
the directory hierarchy, supply the exact approved runtime, and run the
source/scripts/p212/build-a413.py harness from its corresponding source root
with the supplied entry.json copied into an isolated generated-artifacts output.
Do not run historical qualification scripts as current acceptance.

Existing source at entry exactly matched the prior A40.12 persistence snapshot,
but Git had advanced by one legitimate descendant checkpoint; entry/ending
identities bind that boundary. The index, HEAD, tree, history and every other
tracked file remained unchanged, including protected areas and old receipts.
Only the current ignored delivery/build directory and the private memory note
were additionally written; the private note's contents are excluded.

Named VFS and zero SQLite DB-file mmap do not prove whole-process VMA or COW,
nor provider capacity/release. Unit status remains U1 CLOSED, U2 OPEN,
U3/U4 NOT ACTIVATED, official 25%, admission CLOSED, capacity NOT_RESERVED,
nativeMaterialization REFUSED and accounting incomplete.
