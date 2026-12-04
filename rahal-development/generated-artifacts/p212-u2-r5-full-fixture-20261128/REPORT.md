# Complete R5 file-backed fixture execution and publication evidence

## Result

**The entire maintained `physicalCatalogFile.node.test.ts` passed on its first
execution: 30 tests, 30 passed, 0 failed, 0 skipped, 0 cancelled, 0 todo.**

No test-name filter was used. No application source was repaired, recreated or
rewritten. The existing eleven-file source candidate is unchanged.

This is disposable fixture verification only. **R3, R4, R5 and U2 remain OPEN;
U3/U4 remain inactive.** No operational Guard approval, A22 admission, production
inspection, provider reservation or unit closure is inferred.

## Authority and baseline reconciliation

The governing attachment is
`Pasted-Continue-from-the-existing-Main-source-checkpoint-Curre_1795894193211.txt`.
It explicitly authorizes the whole fixture file, approved runtime, existing
test-only isolation boundary, post-suite TypeScript checks and evidence
delivery, then requires stopping without shell staging or further work.

| Requirement | Authority / permitted action | Boundary preserved |
|---|---|---|
| Run all R5 file-backed cases | Current attachment, FIRST | No test-name filtering |
| Observe real SQLite behavior | Current capture requirements | Fixture data and private paths only |
| Fix genuine in-scope defects if encountered | Current attachment | None found; no source repair |
| Prepare exact eleven-file publication list | Current attachment | Existing commit retained; no duplicate commit |
| Keep gates open | Current attachment and canonical LOCKSTEP | No acceptance/qualification or later-unit activation |

Requested checkpoint:
`93d4bd30a5da765a8ca7fa7f8beeae4d4613c056`.

The actual live HEAD on entry was its direct descendant:
`965c5c3d323e53bf4c3f5e74ef2c9e568ad49ef5`.
Its parent is exactly the requested checkpoint. It already contains **exactly
the eleven delivered paths**. Every current source hash matches the previous
source/change package, and all **4,784** eligible source entries match its
ending manifest. The working tree was clean on entry and remains clean.

No historical source was restored. No source change was recreated. Commit
metadata establishes a local descendant, not evidence that GitHub received it.
Entry/ending tree, index, refs, staged entries, flags, source manifests and
Umbrella identities are retained in the package.

## Actual command and runtime

The exact suite command, with its unique absolute observer path, is recorded
without abbreviation in `attempt1/full-r5-fixture.json`:

```text
<verified official Node 26.13.0 executable>
  --import ./scripts/p212/sqlite-isolation.mjs
  --import <this evidence directory>/observe.mjs
  --test --test-reporter=tap
  artifacts/rahal/lib/rawEvidence/persistence/physicalCatalogFile.node.test.ts
```

Executable:
`generated-artifacts/p212-a33/runtime-recovery-public-verifier/runtime/node-v26.13.0-linux-x64/bin/node`

SHA-256:
`0adde40d1b7dfa57c8bc83cbc319758c3ec6ebba21363bb2fa752ea6b267ad1b`

Support library:
`/nix/store/55byk2fn6548ni8ibgd2dyzpmk4z180w-gcc-12.2.0-lib/lib/libatomic.so.1`

SHA-256:
`39ee6c3b4cc4ad39b797c561df097360dd4e45b6dfb78fe252910710b810e621`

Before any execution, Python hashing, `sha256sum`, `openssl dgst`, resolved file
identities and ELF headers were checked. After execution, executable and
support hashes were rechecked. The actually loaded support path and hash were
recorded and matched the exact approved resolved file. `LD_LIBRARY_PATH` was
command-scoped only; no global or project runtime configuration changed.

Before the suite, one disposable identity file was opened **through the same
active isolation helper**, queried, closed and removed. The measured runtime
identity was:

* Node `v26.13.0`.
* SQLite `3.54.0`.
* SQLite Source ID:
  `2026-10-09 15:46:58 be8d059e9a49089ab2dce5ed26dd87aaf598fdc5fbe0b107c0dd758464bcd5e3`.

This was a real fixture query, not an SDK literal or unqualified production
opener. The maintained suite separately checks the same identity during each
fixture setup.

## Isolation and observation

One unique `/tmp/rahal-p212-r5-full-*` root was created and verified for:

* Canonical real path.
* Current runner ownership.
* Directory type and exact `0700` permissions.
* No inherited `DATABASE_URL` or `MIGRATION_DATABASE_URL`.
* A nonsecret environment allowlist; other credentials were not inherited.

The exact root, UID, device/inode and environment policy are recorded in
`attempt1/private-root.json` and `environment-policy.json`.

The existing `scripts/p212/sqlite-isolation.mjs` remained byte-identical.
Observation was layered above its guarded classes. Every constructor, exec
and prepare delegated to the unchanged `IsolatedDatabase` boundary. The
observer added no SQL, retry, suppression, successful-admission substitute or
raw native opener. Its source and hash are included.

All 74 observed constructor opens were inside the private root:

| Scope | Count |
|---|---:|
| Actual suite connections | 73 |
| Guarded preflight identity connection | 1 |
| Independent read-only Scratch observer connections, included above | 13 |
| Explicit prepared statements, including identity preflight | 3,097 |
| Explicit statements closed | 3,097 |
| Connections successfully closed | 74 |

There were 61 distinct SQLite main-file paths. Repeated authorization records
are not counted as separate connections. The original helper's ATTACH/VACUUM
refusal remains intact. No production path, Store opener, Production Inspection
Session, Guardian/Owner process, live database, provider/R2 or A22 bypass was
used.

This is constructor/SQL/row and observed-file evidence, not a kernel-wide
filesystem syscall trace or native mapping/COW qualification.

## SQL errors, transactions and retries

All seven observed SQL errors were required negative outcomes independently
checked by the maintained tests:

* Extended error code **787**.
* Message **`FOREIGN KEY constraint failed`**.
* Node error code `ERR_SQLITE_ERROR`.
* Six failures at actual COMMIT.
* One immediate Session/Scope failure at actual INSERT.
* **No unexpected SQL error.**

`analysis-attempt2/SQL_ERROR_MATRIX.json` contains the expected phases and actual
SQL/error records, without treating any arbitrary error as success.

Actual explicit transaction outcomes:

| Operation | Observed outcome | Count |
|---|---|---:|
| BEGIN IMMEDIATE | Succeeded | 29 |
| COMMIT | Succeeded | 22 |
| COMMIT | Failed with required deferred FK error | 6 |
| ROLLBACK | Succeeded | 7 |

These counts describe explicit calls, not inferred counts of implicit SQLite
DDL/autocommit transactions.

The tests demonstrated:

* Deferred Journal/Invocation relationships can be resolved before COMMIT.
* Failed deferred COMMIT leaves pending private changes rather than a published
  state; independent read-only observers retain their previous state.
* ROLLBACK restores the full expected graph.
* Exact retries succeed without duplicate rows/events/publication effects or
  unintended metadata-counter changes.
* All five additional deferred edges execute both resolved-COMMIT and
  failure/rollback/exact-retry paths.
* Immediate FK rejection occurs at INSERT, not delayed until COMMIT.

The five edges are creator adapter, owner active state, owner confirmed phase,
preparation event and publication event. Together with the Journal/Invocation
case, the suite covers the six declared deferred relationships. These are
ordinary SQL fixture constraints, not production invocation/Permit authority.

The full ordered transaction trace, retained pending-FK evidence, rollback
witnesses, committed row counts and retry event identifiers are in
`TRANSACTION_MATRIX.json` and `MAINTAINED_TEST_WITNESSES.json`.

## Physical catalog, observer snapshots and file preservation

The suite verified its actual file/WAL/Scratch baseline and both structural and
bounded comparators, plus incompatible catalog definitions, indexes, metadata,
FK timing/actions and identity-header cases. It also retained consumer-failure
cleanup coverage. All 30 exact test names and counts are in `TEST_RESULTS.json`.

The SQL observer captured **617 completed query snapshots** from the thirteen
independent read-only Scratch observer connections. Their actual yielded rows
are included, not only hashes or expected counts. Raw audit JSONL also contains
the ordered SQL definitions, statement operations and all observed rows.

Across all thirty fixture directories:

* Original snapshots after writer close exactly matched those after all
  Scratch connections closed.
* SHA-256, device/inode, mode, UID/GID, link count, size, mtime and ctime matched.
* Scratch metadata before use and after all connections closed was captured.
  Scratch content is intentionally mutable; equality is not falsely required.
* Owned fixture directories were removed after cleanup.

`SOURCE_SCRATCH_METADATA.json` provides the thirty before/after pairs.
Connection-close snapshots in the raw audit retain the surrounding sidecars.
The authorization log was copied to durable evidence, then its known owned
file was removed. The final private-root inventory was empty and the root was
removed. No unknown object was recursively deleted.

## First failures and post-suite checks

The **fixture suite passed on its first execution** and was not rerun.
No production/test-source repair was necessary.

The first evidence-extraction attempt failed when parsing nested quoted event
identifiers from TAP comments. The frozen TAP reporter doubles backslashes.
This was an **Evidence Failure, confirmed**, not a failing SQLite test.
The original parser source, raw error and partial output were preserved.
The corrected extractor removes exactly the TAP escape layer before JSON
parsing and cross-checks the result against independent SQL JSONL. The suite
was not rerun to repair an evidence parser.

After the suite:

* The eight changed/dependent TypeScript roots passed strict scoped no-emit
  compilation with zero diagnostics.
* `git diff --check` returned zero.
* All source entries and exact eleven candidate hashes were captured and
  compared unchanged.
* HEAD, tree, index, refs, staged/working differences and untracked source
  remained unchanged from this run's entry.

No hosted CI, application suite, U2 integrated acceptance, U3 acceptance or U4
qualification was run. No service was restarted.

## Publication-ready eleven-file list

**All eleven paths are already committed in**
`965c5c3d323e53bf4c3f5e74ef2c9e568ad49ef5`.
Do not stage/recreate that commit or mistake the clean working tree for missing
source. There is no additional source diff from this fixture execution.

Development target remains exactly:
**`chore/dev-workspace-auth-hardening`**.

1. `artifacts/rahal/lib/rawEvidence/persistence/catalogAllocationProof.node.test.ts`
2. `artifacts/rahal/lib/rawEvidence/persistence/catalogAllocationProof.node.ts`
3. `artifacts/rahal/lib/rawEvidence/persistence/physicalCatalogFile.node.test.ts`
4. `artifacts/rahal/lib/rawEvidence/persistence/physicalFixtureIdentity.node.test.ts`
5. `artifacts/rahal/lib/rawEvidence/persistence/physicalFixtureIdentity.node.ts`
6. `artifacts/rahal/lib/rawEvidence/persistence/resourceCatalogProofA34.node.test.ts`
7. `artifacts/rahal/lib/rawEvidence/persistence/resourceCatalogProofA34.node.ts`
8. `artifacts/rahal/lib/rawEvidence/persistence/resourceProofA34.node.ts`
9. `scripts/p212/allocation-inventory-a402.mjs`
10. `scripts/p212/allocation-inventory-a402.test.mjs`
11. `scripts/p212/allocation-review-a402.mjs`

The list is also supplied as JSON and plain text with exact hashes. Existing
candidate source, before-images/addition records and its full parent-to-commit
diff are included. `source-changes-this-run.diff` is intentionally empty:
that documents preservation, not an empty implementation substituted for work.

Authenticated read-only remote evidence:

* Development: `1b6bf883b7704220dec1e290ad1ed99d0e70a72d`.
* GitHub Main/default: `f53eabb3c6a552b603d9d169a146281a765d2f86`.
* Local Development is 29 commits ahead / 0 behind that observed remote tip.
* Complete outgoing identities and path lists are retained: 29 commits,
  77 unique touched paths. A later push would publish this range, not merely
  the eleven-file tip commit; fresh complete-range review is still required.

No shell staging, alternate index, Git write, new commit, push, hosted CI trigger
or GitHub Main change was performed. This directive ends with delivery; it does
not claim synchronization or require a new staging attempt.

## Gate state and residual dependencies

R3, R4, R5 and U2 remain OPEN pending their full acceptance evidence and review.
Application admission remains CLOSED, native materialization REFUSED, capacity
NOT_RESERVED and accounting incomplete. U3/U4 remain inactive.

This result does not resolve whole-engine allocation bounds, the 1,067 remaining
semantic candidate reviews, trusted production actor/topology/cleanup and
provider lifecycle acceptance, operational Guard decisions, runtime authority
reconciliation, kernel backing-object/COW evidence or persisted-settlement
authority. Those remain separate from the approved disposable fixture run.

Stop after these fixture results and publication-ready evidence, as directed.
