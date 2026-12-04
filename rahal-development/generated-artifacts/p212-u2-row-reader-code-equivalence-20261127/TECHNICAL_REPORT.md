# U2 row-reader exact result-code equivalence correction

## Authority and scope

Owner directive: `Pasted-Continue-the-existing-RAHAL-P2-12-U2-row-reader-follow-_1795811511265.txt`,
included verbatim. This is source and focused-check authorization, not Git-write,
runtime-qualification, provider, deployment, migration or closure authorization.
All eight canonical skills were read; all eight mirrors were compared and match.
Required skills were available; none were modified.

| Requirement | Authority | Operation | Unresolved boundary |
|---|---|---|---|
| Exact primary/extended equivalence | Current directive sections 2–3 | One private local predicate correction | No real SQLite mismatch behavior inferred |
| Controlled mismatch cases | Sections 4 and 6 | Extend maintained C fixture, run bounded tests | Controlled callbacks are not engine qualification |
| Preserve live source and Git | Sections 1 and 7; project preservation protocol | Record and preserve actual descendant; keep corrections unstaged | Directive's Git metadata was older than observed entry |

## Baseline reconciliation — explicit difference, no Git write

The directive lists HEAD `2eaba46f2f4fa3f1623f4d558dc0b8041a41d207`,
parent `ccf139bfaf2b49bb590a047a9e5c42e5422da3d8`, committed tree
`7784423e4323f0bb23e949ad947875b8141ba344`, and the two prior corrections
as unstaged. Inspection instead found those exact corrections committed in
one direct descendant, with a clean worktree:

```
branch: chore/dev-workspace-auth-hardening
HEAD: fdbd0aa29347743799cd35a64f2d7a1436de7869
parent: 2eaba46f2f4fa3f1623f4d558dc0b8041a41d207
tree: 3783dea17f8bd2f77d1567c16f5557335bc0e465
subject: Update catalog reader logic and expand row reader test coverage
index SHA-256:
59be5bd1b509e487ce2428aa50af0f940c795f68df098ad19e71c4ac920d531c
refs serialization SHA-256:
8a00a52fcd422c8ee700389f74b76a168c5347a6597fc66f31e831ab0d764e62
staged diff SHA-256 (empty):
e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855
index flags SHA-256:
c3e33e9312023da75a448e3ae866613e14ac01bf5c5a4fe530abbfd2e74b2e9e
```

The new descendant contains exactly the prior two-file correction. All four
row-reader source/test files match the preceding reviewed delivery byte-for-byte.
Prior package digest verified:
`4b0c564e9ce4f7273b4d13b8d825c9838ad864a6f13787b143c36d0a8a5a5e70`.
All 4,757 eligible source files matched the reconstructed preceding inventory.

This was treated as a metadata-only descendant reconciliation, not permission
to restore or rewrite Git. The observation was disclosed before implementation.
No claim is made that the Owner explicitly supplied this newer SHA or that
local Git proves the Replit Main-Version UI identity.

The actual observed branch, HEAD, parent, tree, refs, staged content, flags
and index remained identical through the correction. The older values in the
directive were not recreated. `entry-commit.diff`, entry refs/index records,
`baseline.json`, `ending.json`, and `historical-baseline-difference.json`
preserve the distinction.

## Exact changed paths and source hashes

Only these two paths are modified, both UNSTAGED:

```
artifacts/rahal/lib/rawEvidence/persistence/catalogReaderA28.node.c
artifacts/rahal/lib/rawEvidence/persistence/rowReaderCleanup.node.test.c
```

| File | Before SHA-256 | After SHA-256 |
|---|---|---|
| catalogReaderA28.node.c | df0c62e8f2a7723bbb8aa495ae57de061989941b6266bd6cac75bebff000b628 | a32214695b64f95bdaf87a938e093e87b9073871bb33b82c25f2d391f5367273 |
| rowReaderCleanup.node.test.c | 2e7073d77c07574065938e555d67f5b0c57b1e6b0fcba16ec12c25cf690cbeb0 | 2039db65b5788a7b78f5b9d767d9646137a1a1fada91c435832f84920c15bd28 |

The unchanged JavaScript/TypeScript files retain:

```
catalogAcquireA28.node.ts:
14b81ea1b648e47f3926a2edbc83ba4e072a335a74f4e629088517fc4be4dcd6
rowReaderCleanup.node.test.ts:
e62caa065b0a8822a1ccf2ae1e102243e9beb8f3b8aec31b14011038e6b8d050
```

Full current unstaged diff: `complete.diff`.
Reconstructable before-images and complete current copies of all four files
are included. No history was restored over live source.

## Implementation

`finalize_statement28`, near line 101, now uses the local predicate:

```c
int sameEvaluationError=rc==evaluation||rc==(evaluation&255)||evaluation==(rc&255);
if(rc!=SQLITE_OK&&(!evaluationFailed||!sameEvaluationError)&&
  !s->finalizeError)s->finalizeError=rc;
```

This accepts equality, a primary code paired with its corresponding extended
representation, and the reverse. It does not treat two different extended codes
as equivalent merely because their low eight bits match.

Evaluation status, raw finalization result, unexpected-return status, original
operation error, pointer detachment, finalization ordering, and all Reader state
transitions remain as in the preceding correction. Finalize consumes ownership
even when returning a non-OK status. No allocation-retention inference is made.
Unexpected status is terminal, not proof of an independent real cleanup defect.
The normal-cleanup post-callback validation remains unchanged.

## Maintained C coverage

Existing exact-error, primary/extended, and reverse primary/extended cases remain.
All 22 previous C lifecycle cases remain; two new cases bring the total to 24:

1. Step `SQLITE_IOERR_READ`; finalize `SQLITE_IOERR_WRITE`.
2. Step `SQLITE_CONSTRAINT_CHECK`; finalize `SQLITE_CONSTRAINT_UNIQUE`.

Both families are clearly defined in the existing SDK's `sqlite3.h`.
The new tests assert distinct extended values sharing a primary code; retain the
original operation error; record both raw statuses; require the unexpected
finalization status to remain sticky and terminal through the existing
`A28_STATEMENT_FINALIZE` cleanup path; and prove exactly-once pointer consumption
across repeated abort, finish rejection and repeated destroy.
Neither rejected path publishes a blob, null completion marker or receipt.

These are labelled CONTROLLED MISMATCH CLASSIFICATION. They do not establish
that SQLite naturally produces either pair for one statement.

## Checks and measured toolchain

All maintained checks passed on their first invocation in this task:

| Check | Result |
|---|---|
| Maintained-C callbacks with controlled API | 24 passed; zero SQLite opens |
| Existing JS row-reader lifecycle tests | 20 passed |
| Directly affected JS cleanup/scalar regressions | 62 passed; combined JS total 82, no failures/skips |
| Reader native compilation | exit 0, `-Wall -Wextra -Werror` |
| Combined extension compilation | exit 0, `-Wall -Wextra -Werror` |
| Scoped TypeScript 5.9.3 | current 0 diagnostics, baseline 0 |
| `git diff --check` | exit 0 |
| Fresh canonical source manifest | 254 files, EXACT SCOPED MATCH |

Ordinary tooling Node v22.23.5 and GCC 16.2.0 were used. The retained Node 26
executable was not run; its declarations were compilation inputs only. This
does not establish frozen-runtime ABI compatibility or native loading.
The existing JS module-type warning is preserved in raw outputs; no package
or configuration change was made to suppress it.

`commands-and-results.json` and individual receipts contain exact command arrays,
exit codes, executable identities/hashes, input hashes, stdout/stderr hashes and
Git identities. Raw `*.stdout` and `*.stderr` logs are included.
Current source-binding inventory:
`74a93c3d8151ff2b9edc5cf872192f58504ee81a08265ac803b4199b0f109289`.
Header:
`8fb0ba896cd4125b03073936949ea4b4fef04acd254f3b868388e4618c832cb6`.
The 1,056 inventory sites retain existing admission status; compile bindings
are not resource admission.

## Negative control and first-failure handling

A generated ignored source copy restored ONLY the broad same-primary
comparison. It compiled, then failed at maintained C test line 158:

```
Assertion `active_reader->failed&&active_reader->finalizeError==SQLITE_IOERR_WRITE' failed.
```

Exit -6 / SIGABRT was expected. The maintained tests and assertions were not
changed to accommodate it. The first raw output, exact mutated source,
compiler/executable bindings and reviewed triage record are included.
No rerun or repair followed the expected failure.
This proves detector sensitivity to this injected defect only.

## Preservation and remaining boundaries

- All 4,757 eligible baseline source files checked: 4,755 unchanged, exactly
  two authorized modified paths; no new untracked source or staged changes.
- All 83 checksum-listed files in the preceding evidence directory verified
  unchanged; its ZIP also matched the reviewed digest at entry.
- All eight skill mirrors remain byte-identical.
- Worker transforms, JavaScript lifecycle code, public APIs, persisted formats,
  A403/A402/A418, R39, RESERVED, G1–G10, runtime pins, B03, provider authority,
  protected Health V9/V2, Phase 1/2, Task 8, APIs, mobile, schemas and migrations
  were not modified.
- No commit, stage, fetch, push, merge, workflow dispatch, ref rewrite, Main
  promotion, deployment, migration, API restart, live DB/R2/provider call or
  application launch occurred.
- Actual SQLite behavior, native runtime loading, physical leak measurements,
  approved-runtime qualification and runtime-pin authority remain NOT VERIFIED
  or blocked as previously documented. No live remote-ref evidence was refreshed.

**Bounded source correction and its controlled classification tests complete.
No implementation-gate PASS or CLOSED claim. U2 OPEN; U3/U4 inactive.
Application admission CLOSED; native materialization REFUSED; capacity
NOT_RESERVED; accounting incomplete.**
