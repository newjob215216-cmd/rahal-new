# Remaining U2 construction — resource producers and ownership lifetimes

## Authority and continuity

Authority: the current **OWNER DIRECTIVE — KEEP BUILDING**, supplied as
`Pasted-OWNER-DIRECTIVE-KEEP-BUILDING-Continue-RAHAL-developmen_1795974096217.txt`.
It authorizes remaining local source construction, focused development-file
checks and affected compilation, not Git writes, live-system operations or
formal gate changes.

Live entry/final HEAD: `661532997904c8625cc237b0f47e33186c3cf4c7`.
Parent: `d75c259cae18a9385db2662112c5cc0b50dc8613`.
Branch: `chore/dev-workspace-auth-hardening`.
Tree: `987fc0ff06be4a028d4c76f37058654e5e95ed7c`.
Cumulative review base: `b67ce9af78cfbdd0c2965334c04129eee22c10cf`.
All 4,831 eligible entry files exactly match the accepted previous package's
after-manifest. This is a preserved live checkpoint descendant, not a restore.

The accepted MAIN, source authority, Owner opener, SQLite/VFS registration,
Backup, source snapshot, close/finalization and provider-journal components
were **not reopened or rewritten**. Their unchanged suites were not rerun.
Source construction continued through resource enforcement, storage effects,
actor/alias/MM lifetimes and physical catalog/recovery cases.

## Production connections implemented

### RESOURCE-U2-R3: actual runtime consumer family

`collectCurrentRuntime28` now creates one `RuntimeObserverBudget` family and
passes branded child scopes to the actual mapping, descriptor, controlled
transport and native supplemental/COW consumers. Four projections can no
longer independently consume four complete trace-byte/event allowances.
Aggregate attempt, encoded-byte and snapshot ceilings are checked before
the affected consumer's graph mutation. Each child retains its independent
revision cache; a cached mapping graph cannot be returned as a descriptor graph.

The four constructors establish their scope **before** allocating their
tracked Maps/Sets/arrays. JavaScript field initializers previously executed
before the first constructor-body check. A witness intercepts Map construction
and proves a closed parent rejects before these collections are created.
Fake/accessor parents are rejected without invoking their callbacks.

The new `apply` boundary is used by all four real `observe` callers. A partial
transition poisons the family rather than allowing a later sibling snapshot to
publish partially mutated state. Failed codec attempts are charged before
their arena attempt, preventing unlimited failed encodes outside the event
attempt ceiling. Successfully encoded bytes are charged before owned
JSON decoding/freezing. There is no refund for a failed mutation or build.
Cross-consumer callback reentrancy is refused before growth.

These are **logical preventive limits and lifetime accounting**, not measured
physical V8/allocator/kernel maxima. Maximum physical memory, process-global
instance count and reclamation remain UNKNOWN. Scope close stops growth;
it does not claim GC, native/provider release or an R39 charge decrement.

### Native resource producer → existing R39 issuer

Added `r39_authorize_effect` inside the existing ledger implementation.
It verifies the actual held reservation's issuer process, finite policy,
reservation/object/actor epoch, distinct category and requested dimensions.
It neither creates a new issuer nor alters any ledger/wire layout. Full
reserved obligations remain charged through idle time, overlap and uncertainty.
Quarantine, wrong scope/category, changed policy and over-budget effects refuse.

The actual Guardian file-effect dispatcher invokes it immediately before the
physical operation, not just when the earlier ticket was issued:

- Object storage endpoints remain within that exact object's category hold.
- The two real RPC frames are checked against the **existing Guardian runtime
  memory hold**, where those frames actually belong. They are not fabricated
  as per-file memory or counted twice.
- Existing progress/operation observations continue recording actual I/O.
- Existing single-close identity checks are retained. CLOSE is a release-only
  descriptor operation and does not acquire new growth capacity; the new
  growth check does not obstruct its established cleanup path.
- The actual SHM backing creator checks its newly issued SHM reservation before
  memfd creation. Existing SHM map/FD offers revalidate the live exact backing
  hold, so a prior reservation cannot authorize a new offer after quarantine.
- No provider receipt or local-to-remote capacity conversion was introduced.

### Holder graph: descriptors, actors, aliases, address spaces and COW

The existing descriptor consumer now projects actor→table membership and
receipt-derived alias groups from its real tables/generations. Fork/dup copies
retain origin and uncertainty; exec TID transitions move the holder rather
than silently losing its identity. Pending descriptor operations remain
obligations when an actor exits. Origin keys now include the observed epoch.

A Linux close error cannot be interpreted as “no descriptor effect.” Its
binding remains uncertain and cannot become a trusted dup donor. Uncertain
donors/SCM rights are not merged into a single supposedly proved OFD group.
Historical tables remain retained after the last observed actor exits.
These are causal receipt relationships, **not an independently proved kernel
OFD inventory or a duplicate terminal registry**.

The existing mapping consumer now tracks actual observed actor/MM lineage
through initial membership, fork/shared MM, exec TID changes and exit.
Private fork retains inherited mapping/COW relationships. Actor exit alone
does not delete a segment or claim COW backing reclamation. An actor dying
with an unresolved mapping operation invalidates that MM's trusted projection.
Actual unmap receipts update the local segment projection; physical/kernel
release remains distinct and unproved.

**Serious integration correction:** raw device/inode mismatch was previously
reported as unresolved after a VMA could already enter the trusted segment
projection. Such a row now remains in the evidence history but invalidates the
trusted MM projection and cannot propagate through fork lineage. No device
translation, pathname equality or digest substitution was added. Frozen
A402/A403/A418 layouts and native kernel checks are unchanged. No UFFD retry
or kernel-specific qualification was attempted.

## Physical R5: new file-backed cases using real retained project SQL

Five new development-file cases use the actual Node SQLite engine, unchanged
retained V2 schema, unchanged production SQL catalog plan, production catalog
stage comparator and production owned-cleanup combinator:

1. A real pinned WAL reader blocks truncating checkpoint. Another connection
   commits a new row while the reader retains its snapshot. WAL/SHM exist;
   after actual reader rollback/close, checkpoint succeeds and WAL truncates.
2. Closing an active uncommitted connection rolls back. Fresh reopening sees
   no uncommitted row; FK checks and retained catalog comparison succeed.
3. A real initially-deferred Journal→Invocation edge fails COMMIT with its
   parent missing, remains invisible to the second connection, rolls back,
   closes and reopens. Exact retry inserts the two real retained rows in their
   required order and commits exactly one invocation/evidence pair.
4. A transactional loss of an actual retained index is incompatible to the
   production comparator. Rollback/close/reopen restores the actual catalog.
5. A real isolated development WAL actor, launched without inherited credentials,
   spills uncommitted rows into actual WAL frames. A second connection sees
   none of them. The parent sends SIGKILL only to its owned child, waits for
   actual process reaping, reopens and verifies zero surviving rows and the
   actual catalog, and successfully truncates the WAL before owned cleanup.
   This is real local process-death recovery, not a production Owner launch or
   proof of complete production actor/OFD/COW closure.

Every case closes its owned connections, or waits for its owned child actor's
actual reaping, before removing only the known files in its fresh private fixture
directory. Uncertain close retains the fixture
rather than claiming safe destruction. Baseline comparison remains
`operationallyAccepted=false`; neither test data nor local cleanup is a
production Inspector session, provider receipt or Guard Oracle approval.
Backup itself was accepted by the directive and was not substituted or retested.

## Verification and failures

- **15 new resource/ownership JavaScript cases passed**, including an actual
  trace-collector adapter run through all four production consumers.
- **Five new real file-backed cases passed**, including actual process death,
  reaping and uncommitted WAL recovery.
- **83 native component assertions passed**, covering all ten category
  identities, exact boundaries, scope mismatches, quarantine/retained charges,
  unknown policy, refusal before actual production open, and preservation of
  the existing close identity route.
- Affected Guardian executable, combined Reader shared object and Owner lease
  shared object built with `-Wall -Wextra -Werror`. The native assertion
  executable also built and ran. No production actor entry point was invoked.
- Affected TypeScript sources **and the new TypeScript tests** compile with
  zero diagnostics. The complete compiler diagnostics/input hashes are retained.
- Existing current crosswalk: 22 source bindings and 110 semantic connections
  validated. Only changed anchors/bindings and three new actual producer sites
  were maintained; no historical allocation inventory was regenerated.
- `git diff --check` passed. Current native include dependencies and exact
  compiler/Node/SQLite identities are packaged.

Development identity: Node 22.23.5 / SQLite 3.53.3. Frozen runtime pins remain
unchanged and were not represented as these development identities.
Native compilation explicitly reuses the retained prior site table as a
compile input, **not current source-complete allocation qualification**.

The first new deferred-file test attempted the reverse FK direction and
correctly failed at INSERT on the retained immediate edge. Its raw receipt
is preserved. The fixture order was corrected to exercise the actual deferred
Journal→Invocation edge; no production SQL, deferral setting or constraint was
weakened. The later four-case and then extended five-case runs passed. No historical failed receipt was
rewritten. Successful unchanged native/file receipts are reused where current
source inputs are unchanged; the final modified observer cases were rerun.

## Remaining live-operation boundaries and status

This increment connects the available local producer/observer/native-effect
hooks. It does **not** claim complete whole-engine per-allocation interception,
finite V8/SQLite parser/VDBE/N-API/native/kernel maxima, actor multiplicity,
kernel OFD/MM/COW closure or production qualification. Public SDK limits and
logical receipt budgets cannot manufacture those missing runtime hooks or
measurements. Unavailable qualified operations remain behind existing gates.

Actual authenticated provider reservation/release and trust provenance remain
unavailable; no live provider/R2 operations were attempted. No positive
authenticated production inspection, Owner/Guardian launch, full unit acceptance,
frozen-runtime substitution, deployment, migration or API restart occurred.
No additional Owner approval cycle or alternative architecture is proposed.

U1=CLOSED; **U2=OPEN**; U3/U4=NOT ACTIVATED.
Application admission=CLOSED; materialization=REFUSED; capacity=NOT_RESERVED;
accounting incomplete. Formal gate records were not changed.

## Preservation and package

Nine production files were modified and four focused test/fixture files added.
Full changed files, read-only before-images, incremental and cumulative unified
diffs, current/baseline source hashes, populated connection/resource/category
matrices, raw successful and failed logs, current-input receipts and native
build inputs are included. Both diffs are reconstructed in memory and compared
to every resulting source byte, without applying anything to Git or the tree.

All unrelated eligible source bytes/modes, original accepted components,
Health V9/V2, Task #8, API/mobile, SQL/Guard definitions, approvals, runtime pins,
workflows and frozen layouts are unchanged. Branch, HEAD, tree, refs, graph,
index bytes/entries/flags and staged bytes are compared against entry evidence.
The previous source ZIP's SHA-256 is reverified. No staging/commit/push/reset,
restore, Git workaround or remote operation was performed.

An ignored project methodology note records constructor evaluation ordering;
it is not application source, an instruction change or gate authority.
See `PRESERVATION.json`, `CHANGED_FILES.json`, `NATIVE_CURRENT_INPUTS.json`,
the complete source manifests and the package identity sidecar for exact facts.
