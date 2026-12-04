# RAHAL GitHub synchronization audit — dry-run only

## 1. Identity and scope reconciliation

| Item | Proven value |
|---|---|
| Branch | `chore/dev-workspace-auth-hardening` |
| Owner-specified baseline | `f11aff5278e7f3a2d4e8426588b926c24db6a0dc` — 41 outgoing commits |
| Actual preserved HEAD | `6de302dafe3882e29c2c60bd48b659d00cd3b58e` — 42 outgoing commits |
| Actual tree | `c3da1f1a884eb9b406a1b15b226ebc801d5063f6` |
| GitHub development tip, before and after dry-run | `8f3e914f54e0fe3b289433235d2bf758c49026db` |
| GitHub main, before and after dry-run | `f53eabb3c6a552b603d9d169a146281a765d2f86` |
| Configured origin | `https://github.com/newjob215216-cmd/rahal.git` |
| Effective authenticated push URL | `https://github.replit.internal/newjob215216-cmd/rahal.git` |
| Ancestry | Remote tip is merge base and ancestor; behind 0, ahead 42 |
| Working tree / index | Clean at entry and exit; index SHA-256 unchanged |

The extra checkpoint is the latest CI preparation, not an audit-created commit.
No historical tree was restored. No local tracking ref/upstream exists for the
matching remote branch; the authenticated GitHub ref and explicit destination
are authoritative here. All 42 outgoing commits are non-merge commits.

## 2. Complete commit inventory

See `COMPLETE_COMMIT_INVENTORY.md`, `commits-final.json` and
`commit-summary.csv` for every full SHA, subject, changed-file count,
insertions/deletions, binary records, A/M/D/R counts and every exact path,
including renamed old/new paths. No commits were rewritten, reordered or made.

Important scope findings:
- `650cff682ad543ca2f1a9e5a6aaea7ea1cf6aa84` introduces the real 43,502,152-byte
  `.rahal-transfer/rahal-probe-only-linux-x64.tar.gz` and empty `E1` sentinel.
- `0d93d9c4be1400d977019520e1db2c4ff46d63be` changes **3,324 files**:
  +5,101,431 / -877 lines. Despite its narrow documentation subject, it carries
  the broad source/evidence import, qualification snapshots, generated proof
  files and additional archive/descriptor placeholders. Its subject alone is
  not an adequate description of its actual scope.
- `85b119e90371d01ab62902ac3a60044d40e1b136` has zero tree delta; the restore-like
  subject does not imply an uninspected merge/reset is needed now.
- The later P2.12 commits contain connected native/source/tooling changes and
  engineering documentation. Their historical source legitimacy or gate closure
  is not established merely by a commit subject. This audit makes no closure claim.
- The final CI checkpoint changes 21 files, +1,357 / -1 lines. It is intended
  automation/configuration source, not an untracked temporary output.

## 3. Cumulative outgoing paths and statistics

| Baseline | New paths absent from remote | Same-path differences | Remote-only paths |
|---|---:|---:|---:|
| Requested 41 commits | 3,504 | 113 | 0 |
| Current 42 commits | 3,524 | 113 | 0 |

Requested cumulative diff: **3,617 files, +5,139,526 / -916 lines**.
Current cumulative diff: **3,637 files, +5,140,882 / -916 lines**.
The 113 same-path count stays unchanged because the Copilot instruction path was
already absent from the remote; its modification in the CI checkpoint does not
create another same-path remote difference.

Full exact `--stat`, `--numstat` and `--name-status` outputs for both ranges are
attached separately. The full path classification is in the final CSV/JSON.
Its primary partition is exhaustive; secondary tags capture overlapping types.

| Classification | Current outgoing paths |
|---|---:|
| Skills and Agent instructions | 15 |
| GitHub Actions workflows/composite actions | 7 |
| Configuration and lockfiles | 9 |
| Engineering evidence and historical receipts | 1610 |
| Historical native probe/archive | 3 |
| Workspace/probe artifact requiring disposition | 1 |
| Engineering documentation | 982 |
| RAHAL application/native source and engineering tools | 648 |
| Tests and test fixtures | 362 |

### Generated, binary and workspace findings

- **1,610** paths are engineering evidence/historical receipts: Phase directories,
  `.qualification`, evidence manifests and API test results. Many are generated
  by historical qualification/builds. They are **not automatically classified as
  accidental or disposable**, and none was removed or excluded. Some documentation
  embeds historical source snapshots, identified with secondary tags.
- No ordinary tracked `node_modules`, cache, dist/build output candidates were
  found by the path/magic audit. This is not a claim that generated historical
  proof JSON is hand-authored source.
- Seven real compressed archives were inspected without extraction to the
  workspace: one native-probe tarball, four gzip traces and two evidence ZIPs;
  **34 archive members** were inventoried and pattern-scanned. Expanded content
  was 348,069,537 bytes, with no encrypted/size/nesting coverage gaps.
- The probe archive contains a **123,405,064-byte Node ELF**, launch/probe scripts,
  build metadata and upstream license notices. It was not executed. Retention
  is a historical-evidence question; its presence does not approve it as the
  current frozen qualification runtime.
- Largest tracked Git blob: 43,502,152 bytes (41.49 MiB). No outgoing blob reaches
  GitHub's ordinary 50/100 MiB warning/block thresholds. This is not a claim that
  the repository's historical size or future server-side checks are guaranteed.
- Four notable empty descriptor/sentinel paths require provenance/disposition:
  `E1`, `Original RAHAL probe archive — verified bytes`,
  `Original reconciliation report — exact existing project file`, and
  `rahal-probe-only-linux-x64 (2).tar.gz`. The final item is **not a valid archive**;
  these names do not prove actual archived bytes/reconciliation. Other empty
  stdout/stderr/.gitkeep files are inventoried normally. Nothing was deleted.

## 4. Safeguards, secrets and private-data review

- All 3,409 unique newly outgoing blobs (284,702,744 bytes), plus 93 reused
  already-remote blobs (1,036,902 bytes) needed to cover every current outgoing
  path identity, were scanned with credential/privacy patterns. Compressed
  archive contents were included; aliases were deduplicated by Git object ID.
- No private-key payload, recognizable GitHub/AWS/Google/secret-key/JWT token,
  SQLite database magic or credential-file path was positively identified.
  There are no outgoing `.db`/`.sqlite` files, credential stores, PEM/key files,
  submodules or symlinks in the inspected trees/archive inventory.
- Initial broad URL/assignment/address hits were reviewed as explicit tests,
  placeholders/environment references, translated password labels, dependency
  selector false positives or upstream license contacts. Review dispositions
  and paths/line numbers are attached; credential/address values are withheld.
- 26 outgoing SQL paths were checked: no PostgreSQL dump header or `COPY ... FROM
  stdin` data dump was found. INSERT-bearing paths are test lab prototypes and
  the application migration listed in `sql-data-dump-checks.json`; committed
  migrations are source, not an operation performed by this audit.
- **Limit:** this is a heuristic audit, not a dedicated full-engine secret-scan
  PASS or proof that no private record can exist. Pinned Gitleaks 8.26.0 was not
  on PATH or in its configured retained cache. No scanner/runtime installation
  was authorized/performed. Semantic absence of all personal data remains
  unproven; no production DB or live secret store was inspected.
- `.gitignore` protects environment/credential files, native credentials,
  dependencies, caches, generated-artifacts, uploads and non-approved `.agents`
  content. The six canonical skills are explicitly allowed; mirrors are not
  ignored. **Zero currently tracked paths match a positive ignore rule.**
- `.gitignore` does **not** generally ignore arbitrary `*.db`, `*.sqlite`, `*.zip`,
  `*.tar.gz` or every log/test-results path. This is a future staging hazard,
  not evidence that such private files are currently included. No rule changed,
  and no excluded file was added to Git.
- Six canonical/mirror pairs are byte-identical; no conflicting navigation stubs
  remain. The drift tool refuses extra canonical files as well as mirror drift.
- No actual pre-push hook exists at the configured hook path. `push.followTags`,
  origin mirror/push overrides and submodule recursion are unset. No force,
  automatic merge or deployment operation is present in the five CI definitions.

## 5. Exact automation source and expected behavior

The complete 23-path automation/skill/tooling inventory is in `exact-automation-paths.txt`.
All these files are in current committed HEAD, not merely the working tree.

| Workflow path | Exact event / branch | Development push? | Expected first eligible behavior |
|---|---|---|---|
| `.github/workflows/rahal-fast.yml` | `push.branches: [chore/dev-workspace-auth-hardening]`; `workflow_dispatch` | YES | Frozen install, ordinary type/lint/architecture/tooling and mapped pure suites; initial application results unknown |
| `.github/workflows/rahal-component.yml` | Same push branch plus `workflow_dispatch` | YES | Storage checks selected; native-source changes produce explicit blocked readiness, not substitute qualification |
| `.github/workflows/rahal-integration.yml` | Same push branch plus `workflow_dispatch` | YES | Guarded disposable localhost PostgreSQL 16; existing integration commands; actual pass/failure unmeasured |
| `.github/workflows/rahal-regression.yml` | `schedule: 23 2 * * 1` and `workflow_dispatch`; no push event | NO | Weekly supported regression checks out development; schedule/manual require default-branch workflow availability |
| `.github/workflows/rahal-u2-qualification.yml` | `workflow_dispatch` only; development job guard | NO | Deliberately fails U2 readiness on unresolved source/runtime/authority prerequisites; never grants closure |

All five declare **contents: read**, no explicit `secrets` expressions, privileged
PR event, deploy permission or production credential binding. Checkout does not
persist credentials; external Actions are immutable SHA-pinned. The automatic
read-only GitHub token is still used by checkout, and static local-only fixture
passwords exist for the service; neither is a production secret supplied to app
checks. Composite actions perform fixed-tool setup/frozen install and bounded
allowlisted evidence export, not production deployment.

No workflow-level push path filters suppress checks. First-push changed paths
span the entire audited difference, so native/storage/integration selection is
not equivalent to a docs-only update. Component is expected to report its native
blocker. The manual U2 workflow is not a completed acceptance workflow.

Authenticated GitHub metadata showed **0 workflows / 0 runs**, and runs remained
0 after the dry-run. Thus Actions is **not observed active**. An eventual real
push can start three workflows, subject to GitHub policy/billing/settings. No
CI execution or application test was performed by this audit.

## 6. Exact dry-run

```sh
git push --dry-run origin HEAD:refs/heads/chore/dev-workspace-auth-hardening
```

Exit **0**. Stdout empty. Exact stderr (no credential redaction was needed):

```text
To https://github.replit.internal/newjob215216-cmd/rahal.git
   8f3e914..6de302d  HEAD -> chore/dev-workspace-auth-hardening
```

Destination is **newjob215216-cmd/rahal**, branch
**chore/dev-workspace-auth-hardening**, not main. Both remote branch SHAs were
independently re-read afterward and remained unchanged. No real push occurred.
Dry-run success is a ref-update/authentication check, not proof of complete pack
upload, server-side secret protection acceptance, future network success or CI.

## 7. Expected tree and remaining decision gates

If separately authorized and if the remote remains an ancestor, a normal
fast-forward of this exact HEAD would set the development ref to
`6de302dafe3882e29c2c60bd48b659d00cd3b58e`, with tree `c3da1f1a884eb9b406a1b15b226ebc801d5063f6`:
**4,660 files**, 299,761,818 logical tracked bytes.
That includes the full current canonical source/evidence plus the CI checkpoint,
not just skills or a 13-file working-tree increment. Remote main is not a target.

There is no observed fast-forward/authentication blocker in the dry-run.
Remaining approval/assurance gaps are:
1. Owner authorization must identify the actual **42-commit HEAD**, not silently
   reuse approval phrased for the old 41-commit baseline.
2. Dedicated full-engine secret scanning and exhaustive private-data semantic
   assurance are not established by the heuristic scan. No security PASS claimed.
3. Empty historical/probe descriptors and the large preserved evidence import
   require conscious content/provenance review, not automatic exclusion.
4. CI activation would have known Component/U2 readiness failures; scheduled and
   manual availability also depends on separately authorized default-branch
   workflow presence. These are CI limitations, not failures of Git ancestry.
5. A future authorized push must revalidate remote tip/state first. Do not force
   through a changed/diverged remote or rewrite the preserved history.

**STOPPED BEFORE REAL PUSH.** Branch, HEAD, tree, index and clean working state
are unchanged. No stage/commit/fetch/pull/merge/rebase/reset/switch, application
change, deployment, migration, service restart, live DB/R2 access, Main promotion
or U3/U4 activation was performed. Only ignored audit reports were created.
