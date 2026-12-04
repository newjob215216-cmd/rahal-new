# RAHAL P2.12 engineering integration — actual delivery

## Exact state
Entry/final HEAD `800bdf2ab19e999efe856a10ee74ce811f865d87`, parent `b8260ec48027ad7460ed4f5bd57b034719c18ff9`, branch `chore/dev-workspace-auth-hardening`.
Configured origin: `https://github.replit.internal/newjob215216-cmd/rahal.git`.
Source baseline: 4,874 eligible files exactly matched the previous verified
archive, SHA-256 `cbc1f22481d9fb5357a10a2ec6b5f9b90c0aa69f23c2b9782fb3b7477968d587`.
No archived source was restored. Final source count: 4884.
25 changed/new paths: 5 production source/binding files, 10 maintained
fixture/worker files, 7 verification files, one new concurrency fixture,
one test-only workflow and one engineering document. Original versions of
all 15 modified files and absence records for all 10 new files are included.

## Actual connected production correction
Both actual native adapters called a pinned quarantine callback with mutable
supplier output. A callback could therefore quarantine the wrong reservation.
Before fixes, the newly strengthened Core and resource controls each aborted
on the original-hold assertion. Raw failing commands, signals and logs remain.
The Core adapter now chooses the original authenticated operation/custody
contract (or the reported partial acquisition when no authenticated original
exists), copies it privately, and calls the pinned callback with that copy.
The resource adapter likewise copies its pinned original binding. Supplier
mutation cannot replace the original hold; UNKNOWN custody remains charged.
No public ABI, journal layout or production admission semantics were weakened.

## Current-source verification
All **16** canonical local groups passed: strict Guardian/Reader/Host builds,
unmangled supplier ABI compile/link-symbol evidence, TypeScript, Node controls,
same-engine file-backed SQLite, R39 custody, canonical storage, actual holder
tables, mapping/loader negatives, provider cold replay, retained-schema R5,
ASan/UBSan, independent-ledger threads/TSan and compiler/static checks.
See TEST_AND_BUILD_RECEIPTS.json for actual per-command evidence, dependency
closures and raw exits. The populated consumer retained the exact original
130 semantic IDs (fingerprint checked) and 28 terms. Inventory/physical
accounting remain incomplete, not zero-cost and not qualified.

The new verification layer acquires only existing pinned public inputs;
verifies executable and SQLite headers; discovers actual compiler/TypeScript
dependencies; records source/runtime/compiler identities; sanitizes test
environments; retains raw output and failed attempts; and refuses invalid,
empty, null, mismatched or corrupt cache evidence. SHA-256 checks include the
original recorded raw digest, not only a replacement cache digest. Git reads
retain ordinary workspace guard context.

Fixture corrections preserve current production invariants rather than accepting
arbitrary failures: an unready reference journal remains unknown; descriptor
closure cannot settle a fabricated SHM reservation lacking its actual graph;
installed terminal adapters are not confused with absent native authority.
The current pinned Node development child receives only its verified support
library and private owned-file root, never credentials. ASan executables do not
inherit Node's library preload. All original failures remain separately recorded.

## Hosted CI — NOT RUN
The new workflow has sixteen separate matrix jobs and an aggregate job, pinned
action revisions verified through authenticated GitHub reads, read-only job
permissions, dedicated validation-branch triggers and no deployment/release.
Only logs/JSON/dependency/stack evidence is uploaded, not application binaries.
Existing workflow triggers and all twenty outgoing ancestor commits were audited.

Ordinary `git switch -c ci/p212-u2-validation-800bdf2a-20261130` was denied by the
workspace Git write guard (tool exit 254) at the new ref lock. No suggested
override, alternate index, API-created substitute commit or other workaround
was used. Staging, commit and push were never reached. Authenticated REST reads
work. Final remote evidence proves the branch is absent and has zero runs.
GitHub Main remains `f53eabb3c6a552b603d9d169a146281a765d2f86`; remote development
remains `965c5c3d323e53bf4c3f5e74ef2c9e568ad49ef5`. No synchronization claim.

Supported next publication action: use the native Replit Git pane to create that
dedicated branch from the existing HEAD, include exactly CHANGED_FILE_INVENTORY,
review the staged diff and commit/push **only** that validation branch. No Main
push or deployment is authorized by this instruction. The exact 25-path scope
and reviewed triggers are included. Hosted logs/artifacts cannot be supplied
because no hosted run exists.

## Security is not clean
Actual dependency audit found 5 critical, 25 high, 24 moderate and 12 low findings.
Critical packages include handlebars, proxy-addr and tinypool; the latter needs
a major upgrade according to the audit. SAST returned three findings in existing
historical/tooling fixtures; the privacy/dataflow scan returned zero. Original
reports are included. Global application dependency upgrades and frozen evidence
rewrites were not silently mixed into this scoped candidate.

## Remaining work and authority — no unconditional completion certificate
The eleven residual groups retain full exact source locations, missing inputs
and impacts in RESIDUAL_DEPENDENCY_MATRIX. Source hashes/locations are refreshed.
The five required classification names are used; no row is marked closed.
The genuine Core/resource/terminal suppliers remain uninstalled; source-level
interfaces and compile controls are not falsely described as production bodies.
Whole-engine VM/allocator/kernel admission and complete ownership/mapping/COW
qualification remain unproven. Provider reserve/release authority is UNKNOWN.
The final durable root evidence specification needs the precise Owner decision
in the attached record. Physical catalog component evidence is not operational
Guard Oracle approval. Development validation is not the mandatory integrated
acceptance procedure, and the old hardcoded qualification sentinel is not
misrepresented as a complete acceptance runner.

Thus there is **no** unconditional assertion that every local implementation
requirement or all eleven residual groups are complete. Missing trust inputs,
governed decisions, real native bodies and qualification evidence are stated
explicitly rather than reclassified as PASS. Final U2 acceptance was not run
under unsatisfied prerequisites. U2 remains OPEN; U3/U4 NOT ACTIVATED;
admission CLOSED, materialization REFUSED, capacity NOT_RESERVED.

## Preservation and packaging
HEAD, parent, tree, branch, logical index entries/flags, refs, graph and staged
diff are identical before/after. **Raw index bytes are NOT identical**:
before `4b3f496d03f1825234f9cbded5de45b161d0cb04b77bccd66cb91d04c8075c6d`, after `9276317273228718355a07819c4f137a8c0aa89a1e52c995a86b122cc1017708`. All 579,162 bytes of
the recorded logical index listing and 345,184 bytes of flags listing match,
and the staged diff is empty. The cause of the raw-byte change is not proven;
no index restoration or Git-internal modification was attempted. This is
disclosed rather than described as complete index-byte preservation.
All source outside the exact 25 paths is unchanged.
Health V9/V2, Task #8, Phase 1/2, accepted/frozen layouts and historical receipts
were not modified. No provider/R2/live-database operations, migrations,
deployments, production actor launches or API restarts occurred.
The original complete source and change packages remain intact.

The ZIP contains complete current source; changed sources; exact before-images;
incremental and cumulative diffs independently reconstructed against live bytes;
hash inventories; actual new raw command logs, failures and fixed receipts;
runtime/compiler identities; matrices; workflow; SDK/header inputs and this
report. It deliberately excludes executable application candidates and mutable
test databases. No success, receipt, hosted ID, operational approval or closure
was fabricated.
