# U2 bounded row-reader follow-up correction

## 1. Authority and disposition

The latest Owner continuation directive accepts the committed descendant as
the immutable starting baseline and authorizes only Issues A and B from the
preceding bounded correction directive. Both documents are included verbatim.

| Requirement | Authority | Permitted operation | Unresolved input / consequence |
|---|---|---|---|
| Preserve committed descendant | Explicit continuation approval | Inspect; edit minimum existing row-reader source/tests unstaged | No Git writes permitted |
| Correct finalize semantics | Issue A and continuation section 3A | Private volatile Reader bookkeeping and controlled API tests | Actual SQLite runtime behavior NOT VERIFIED by these fixtures |
| Recheck normal cleanup | Issue B and continuation section 3B | Post-callback state validation; controlled reentry tests | Valid completed Reader with retained statement is prohibited by the existing invariant |
| Focused checks | Both directives' verification sections | JS/C fixtures, compile-only native builds, scoped TS and manifest | No Node 26 execution, engine qualification, acceptance or closure |

All eight required canonical skills were read and their mirrors compared.
No relevant required skill was unavailable. No skills or CI infrastructure changed.

## 2. Exact source and Git continuity

Starting AND ending:

```
branch: chore/dev-workspace-auth-hardening
HEAD:   2eaba46f2f4fa3f1623f4d558dc0b8041a41d207
parent: ccf139bfaf2b49bb590a047a9e5c42e5422da3d8
tree:   7784423e4323f0bb23e949ad947875b8141ba344
index SHA-256:
ca4b068f84ca4321ff8be16e48d25163a155d00959df07a5d85c11c8eb4b79b3
refs serialization SHA-256:
d5e7df27b9734999d6f621391cf9d2cc2b4694aa2b99115265341a82362a079e
staged diff SHA-256 (empty):
e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855
```

Entry was clean. The four existing files were independently compared byte-for-byte
against the prior ZIP's source entries. Prior ZIP SHA-256 matched:
`79612963d68d134708e596156fc94fdad7e90b864f13fde384d2e5f911230076`.
Its original receipts, source, diff and manifests were not overwritten.
Entry commit's exact four-file diff is `entry-commit.diff`.
Exact current unstaged diff is `complete.diff`.

Only these paths changed in this follow-up:

```
 M artifacts/rahal/lib/rawEvidence/persistence/catalogReaderA28.node.c
 M artifacts/rahal/lib/rawEvidence/persistence/rowReaderCleanup.node.test.c
```

All 4,757 prior eligible source hashes were verified before edits. Ending:
4,755 unchanged, exactly two intentional modifications, no new untracked source.
Staged content, flags, index, refs, branch, HEAD and parent remained unchanged.
This proves preservation against that eligible-source inventory, not a snapshot
of secrets, excluded databases, dependencies or every filesystem object.
Direct-Main workflow was preserved; no independent Main-Version UI assertion
was inferred from the Git branch name.

## 3. Full SHA-256 values

All names below are under `artifacts/rahal/lib/rawEvidence/persistence/`.

| File | Before | After |
|---|---|---|
| catalogReaderA28.node.c | 0a4ed3fb0c3852287e17aa461125901c98a0d1bd5472a14852be291d88a9facd | df0c62e8f2a7723bbb8aa495ae57de061989941b6266bd6cac75bebff000b628 |
| rowReaderCleanup.node.test.c | a2374907b6a4a69e5c63f011fd3ac337e32a88c22aebec1434b17ea03547a580 | 2e7073d77c07574065938e555d67f5b0c57b1e6b0fcba16ec12c25cf690cbeb0 |
| catalogAcquireA28.node.ts (unchanged) | 14b81ea1b648e47f3926a2edbc83ba4e072a335a74f4e629088517fc4be4dcd6 | 14b81ea1b648e47f3926a2edbc83ba4e072a335a74f4e629088517fc4be4dcd6 |
| rowReaderCleanup.node.test.ts (unchanged) | e62caa065b0a8822a1ccf2ae1e102243e9beb8f3b8aec31b14011038e6b8d050 | e62caa065b0a8822a1ccf2ae1e102243e9beb8f3b8aec31b14011038e6b8d050 |

## 4. Issue A — SQLite contract and implementation

The retained SQLite SDK's public `sqlite3.h`, lines 5641–5666, contains the
official API contract: finalize deletes the statement and may return the last
evaluation's error or extended error. This exact text is preserved in
`sqlite-finalize-contract.txt`. No new network document retrieval was performed.

Production locations: Reader declaration; `finalize_statement28`; `fail`; the
statement preparation and step branches in `next`.

- `stepResult` records the retained statement's most recent evaluation status;
  it is reset to SQLITE_OK for a newly prepared, unevaluated statement.
- `finalizeResult` records the actual return from the most recent finalization.
- Ownership is separate: `s->stmt` is detached BEFORE invoking SQLite.
  A return error is never treated as proof of retained allocation.
- A failed evaluation stays failed. Its original `A28_EXTRA_OR_INVALID_ROW`
  operation error is emitted by the unchanged failure route.
- Matching primary/extended forms of an evaluation error do not become a
  second cleanup failure. Abort can return consumed-ownership acknowledgement
  while the Reader remains irreversibly failed.
- An unexpected finalization return remains terminal, including non-OK after
  SQLITE_DONE. `finalizeError` is a sticky unexpected-return status, NOT proof
  of statement-destruction failure. A different error return in a controlled
  fault fixture is not claimed to establish a real independent SQLite cleanup
  defect.
- Repeated abort and destroy never finalize an already consumed statement.

No transaction, connection, lease, VFS, reservation or provider release was added.
No public API or persisted format changed.

## 5. Issue B — reentrant state transitions and exact witness boundary

Production location: `cleanup28`, after `finalize_statement28` returns.
Normal completion now revalidates consistency, failure flag, completed state
and absence of retained statement. The explicit failure check occurs AFTER
profile callbacks return; a callback cannot invalidate the Reader during the
check and still allow success.

Important source finding: normal cleanup already requires state 4 AND a NULL
statement before finalization. Actual `finish` also requires a NULL statement
before setting state 4. Therefore a valid completed Reader cannot simultaneously
own a statement for normal cleanup to finalize. We did not remove that guard or
fabricate a reachable valid-state/finalizing path to satisfy a test description.

Controlled tests distinguish:

1. EOF finalization invokes nested cleanup while finalizing. Nested cleanup,
   finish and next reject; the outer EOF cannot publish completion; finalizes once.
2. A fault-injected state-4 Reader with a stale retained statement enters normal
   cleanup. The pre-existing invariant rejects it, teardown invokes reentrant
   cleanup, and neither outer nor nested operation publishes a receipt/result.
   References remain unchanged. This is explicitly an INVALID-state witness.
3. A valid state-4 Reader with no statement receives nested abort during profile
   readback. The nested abort marks failed. The new post-finalization validation
   rejects outer normal cleanup. No completion receipt is published.
4. Valid completed cleanup without reentry still succeeds, without finalization
   or additional receipt publication.

Thus the literal valid-completed/retained-finalization scenario is UNREACHABLE
under the preserved invariant, not a claimed runtime reproduction. Controlled
reentry covers both finalization callbacks and the reachable validation window.

## 6. Verification and raw evidence

Each `*.json` receipt records exact command, input hashes, Git identity,
executable identity/hash, stdout/stderr hashes and exit code. Matching raw
`*.stdout` and `*.stderr` files are included. Commands are also enumerated in
`commands-and-results.json`.

| Check | Result |
|---|---|
| Existing 20 row-reader JS lifecycle tests plus 62 affected cleanup/scalar regressions | 82 PASS; 0 failed/skipped |
| Maintained-C callbacks under controlled sqlite3 API | 22 PASS; zero SQLite opens |
| Reader native compile, `-Wall -Wextra -Werror` | exit 0 |
| Combined extension compile, `-Wall -Wextra -Werror` | exit 0 |
| Scoped TypeScript 5.9.3 | current 0 diagnostics; baseline 0 |
| `git diff --check` | exit 0 |
| Fresh scoped canonical manifest | 254 files; EXACT SCOPED MATCH |
| Prior source inventory | 4,755 unchanged / 2 authorized modified |
| Canonical skill mirrors | all eight byte-identical |

Tooling: ordinary Node v22.23.5; GCC 16.2.0. These are tooling identities, not
approved frozen runtime qualification. Retained Node 26 headers were compilation
inputs only; its executable was NOT run. Existing TypeScript and JS files were
not changed. The existing module-type tooling warning was retained in raw output;
no package/configuration change was made.

The C fixture now defaults to returning the last step error from finalize,
including extended codes, while always consuming ownership. Explicit overrides
are labelled fault injection. Coverage includes error/error, primary/extended
equivalence, original operation error preservation, abort after ROW, unexpected
finalization after DONE, idempotent abort/destroy, reentry, invalid arguments,
premature completion, inventory-finalization refusal and successful completion.

Two deliberately defective generated source copies compiled successfully and
failed their intended assertions (exit -6 / SIGABRT): restoring duplicate-error
classification, and omitting the postcheck. Their raw FIRST failures, exact
commands and reviewed dispositions are included in the negative-control triage
record. They were not rerun or used to alter maintained assertions.
All maintained checks passed their first invocation in this follow-up.

Source-bound allocation inventory/header were freshly generated for compilation,
not admission. Inventory source digest:
`3d4127377be7752dbc6540101a4921786668f0efba1fbb06f2ed34cbb07378fe`.
Generated header digest:
`7c25ec11e6d97affc373dfdb5cdab99caff655e20fda5ca516921ddda0a3c620`.
All 1,056 sites retain existing admission status; no resource policy was changed.

## 7. Preserved boundaries / NOT VERIFIED

- No stage, commit, fetch, push, ref rewrite, workflow dispatch or Main promotion.
- No deployment, migration, API restart, production startup, live DB/R2/provider call.
- No Worker transforms, public APIs, runtime pins, A403/A402/A418, R39, RESERVED,
  G1–G10, B03, Health V9/V2, Task 8, Phase 1/2, mobile, API or schema changes.
- No U2/U4 acceptance, Node 26 executable run, SQLite engine open/load, actual
  connection-failure injection, leak measurement or physical catalog qualification.
- No independent authenticated provider reservation/release contract established.
- No actual runtime reentrancy or SQLite destruction behavior qualified by these
  controlled callbacks. Official contract review and fixture conformance are
  distinct from runtime evidence.
- The current runtime-pin authority conflict remains unresolved and untouched.

**SOURCE_CHANGED / FOCUSED_TESTED / COMPILED only. U2 OPEN.
U3/U4 NOT ACTIVATED. No PASS or CLOSED claim for any implementation gate.**
