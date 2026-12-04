import difflib
import hashlib
import json
import pathlib
import re
import subprocess
import zipfile

root = pathlib.Path.cwd()
out = root / "generated-artifacts/workflow-correction-20261125"
ci = root / "generated-artifacts/ci/task16-workflow-correction-20261125"
previous = root / "generated-artifacts/stabilization-20261125"

def git(*args):
    return subprocess.check_output([
        "git", "--no-optional-locks", "-c", "core.fsmonitor=false",
        "-c", "core.untrackedCache=false", "-c", "diff.autoRefreshIndex=false", *args,
    ])

def digest(data):
    return hashlib.sha256(data).hexdigest()

def write_json(name, value):
    (out / name).write_text(json.dumps(value, indent=2) + "\n")

head, tree = git("rev-parse", "HEAD", "HEAD^{tree}").decode().splitlines()
parent = git("rev-parse", "HEAD^").decode().strip()
assert head == "b4ede99290c0a30f80857e175eedcc9a9f6fa871"
assert parent == "e36ae373a86c7c9bacd32a7eb0aba2ad1199db46"
branch = git("branch", "--show-current").decode().strip()
assert branch == "chore/dev-workspace-auth-hardening"
assert git("diff", "--cached") == b""
assert git("ls-files", "--stage", "-z") == (out / "before-index").read_bytes()

reviewed = json.loads((previous / "CHANGED_FILE_INVENTORY.json").read_text())
old_paths = reviewed["unpublished_repair_paths"]
old_hashes = {row["path"]: row["sha256"] for row in reviewed["cumulative_paths"]}
assert sorted(git("diff-tree", "--no-commit-id", "--name-only", "-r", head).decode().splitlines()) == sorted(old_paths)
for file in old_paths:
    assert digest(git("show", f"{head}:{file}")) == old_hashes[file]

status = git("status", "--porcelain=v1", "-z", "--untracked-files=all").decode()
entries = [entry for entry in status.split("\0") if entry]
new_paths = sorted(entry[3:] for entry in entries)
expected = sorted([
    "artifacts/api-server/package.json",
    "artifacts/api-server/scripts/qualificationDb.d.ts",
    "artifacts/api-server/scripts/typecheck.mjs",
    "artifacts/api-server/scripts/typecheck.test.mjs",
    "artifacts/api-server/src/test/health-local-lab/boundary/r2-population.test.ts",
    "artifacts/api-server/src/test/healthProtectedOutput.test.ts",
    "artifacts/api-server/src/test/qualificationDependencies.d.ts",
    "artifacts/api-server/src/test/qualificationModules.d.ts",
    "docs/engineering/HISTORICAL_HEALTH_COMPILATION.md",
    "replit.md",
])
assert new_paths == expected, new_paths
before = json.loads((out / "before-source-manifest.json").read_text())
modified = sorted(file for file, value in before.items()
                  if not (root / file).is_file() or digest((root / file).read_bytes()) != value)
assert modified == sorted(entry[3:] for entry in entries if entry[:2] == " M")
assert len(modified) == 4
assert sum(entry.startswith("?? ") for entry in entries) == 6
assert set(modified).issubset(expected)
frozen = [file for file in before if file.startswith("docs/health-v9")]
assert all(digest((root / file).read_bytes()) == before[file] for file in frozen)

development = subprocess.check_output([
    "gh", "api", "repos/newjob215216-cmd/rahal/git/ref/heads/" + branch,
    "--jq", ".object.sha",
], text=True).strip()
main = subprocess.check_output([
    "gh", "api", "repos/newjob215216-cmd/rahal/git/ref/heads/main",
    "--jq", ".object.sha",
], text=True).strip()
assert development == head
assert main == "f53eabb3c6a552b603d9d169a146281a765d2f86"

report = json.loads((ci / "verified-report.json").read_text())
assert report["identity"]["commit"] == head
assert report["issues"] == []
assert report["overall"] == "FAIL"
historical_log = re.sub(r"\x1b\[[0-9;]*m", "", (out / "typecheck-stable.log").read_text())
assert "[application and current tests] 426 root files; 0 diagnostics" in historical_log
assert "[historical Health qualification] 2 root files; 1 diagnostics" in historical_log
assert "TS2578" in historical_log
current_log = (out / "current-source-delivery.log").read_text()
assert "426 root files; 0 diagnostics" in current_log
assert "# pass 11" in (out / "typecheck-regressions-stable.log").read_text()
assert "91 passed" in (out / "protected-output-focused.log").read_text()

inventory = []
complete = git("diff", "--binary")
for file in new_paths:
    content = (root / file).read_bytes()
    old = subprocess.run(["git", "--no-optional-locks", "show", f"HEAD:{file}"],
                         stdout=subprocess.PIPE, stderr=subprocess.DEVNULL)
    inventory.append({"path": file, "status": "M" if old.returncode == 0 else "A",
                      "sha256": digest(content), "bytes": len(content)})
    destination = out / "source" / file
    destination.parent.mkdir(parents=True, exist_ok=True)
    destination.write_bytes(content)
    if old.returncode == 0:
        destination = out / "before-images" / file
        destination.parent.mkdir(parents=True, exist_ok=True)
        destination.write_bytes(old.stdout)
    else:
        complete += "".join(difflib.unified_diff(
            [], content.decode().splitlines(keepends=True),
            fromfile="/dev/null", tofile="b/" + file,
        )).encode()
(out / "COMPLETE_LOCAL.diff").write_bytes(complete)
(out / "PUBLISHED_EIGHT_FILE.diff").write_bytes(git("diff", "--binary", parent, head))
(out / "published-name-status.txt").write_bytes(git("diff", "--name-status", parent, head))
(out / "published-stat.txt").write_bytes(git("diff", "--stat", parent, head))
(out / "final-status.txt").write_bytes(git("status", "--short", "--untracked-files=all"))
write_json("CHANGED_FILE_INVENTORY.json", inventory)
write_json("PRESERVATION.json", {
    "head": head, "tree": tree, "parent": parent, "branch": branch,
    "development_ref": development, "github_main": main,
    "outgoing_commits": [], "ahead": 0, "behind": 0,
    "staged_diff_empty": True, "staged_entries_unchanged": True,
    "index_lock_exists": (root / ".git/index.lock").exists(),
    "eight_reviewed_hashes_match_committed_source": True,
    "published_candidate_paths": old_paths,
    "tracked_modifications": modified, "new_local_paths": new_paths,
    "other_tracked_file_bytes_unchanged": True,
    "frozen_health_files_verified_unchanged": len(frozen),
    "new_commit_created_by_this_session": False,
    "new_push_by_this_session": False,
    "git_write_attempt": "ordinary staging refused, exit 254; no bypass",
    "native_git_pane_ui_access": "unavailable",
    "pane_displayed_repository_or_main_version_label": "not directly observable",
    "worktree_count": 1,
    "runtime_repl_id": "e0469e2b-4c13-4b94-ac4c-3e1f92019150",
    "runtime_slug": "workspace",
    "main_version_workflow": "Owner-designated workspace preserved; no branch/task copy",
    "runtime_launches_migrations_deployments_live_access": "none",
})
write_json("BLOCKER_MATRIX.json", [
    {"item": "Current application and test compilation", "status": "PASS",
     "evidence": "current-source-delivery.log", "diagnostics": 0},
    {"item": "Historical qualification compilation", "status": "BLOCKED / FAIL",
     "diagnostics": 1, "location": "docs/health-v9-final-temporal-implementation/b/artifacts/api-server/src/test/phase1Harness.ts:13",
     "missing": "Authority to disposition the frozen archive's obsolete @ts-expect-error without weakening compilation"},
    {"item": "Automated Git publication of the new batch", "status": "BLOCKED",
     "evidence": "git-write-refusal.txt", "missing": "Supported platform Git write access; safeguard override prohibited"},
    {"item": "Protected concurrent Health response expectations", "status": "BLOCKED / FAIL",
     "locations": ["artifacts/api-server/src/test/phase9.integration.test.ts:354",
                   "artifacts/api-server/src/test/phase9.integration.test.ts:555"],
     "missing": "Accepted Owner contract for concurrent responses versus existing NOWAIT/no-retry disposition"},
    {"item": "Final external account erasure", "status": "BLOCKED",
     "missing": "Provider-specific authenticated contracts/confirmations, lawful custody authority/deadlines, verified backup expiry/restore evidence"},
    {"item": "Native qualification", "status": "BLOCKED / NOT RUN",
     "evidence": report["qualification"]},
])

technical = f"""# RAHAL development workflow correction — technical delivery

## Result

Source progress, NOT full stabilization. The already-reviewed eight-file repair
was committed and published before this session. The new ten-file compilation
repair is local and unstaged because an ordinary staging attempt was refused by
Replit's Git write safeguard. No override, alternate index or Git-internal edit
was used. No new commit or push was issued.

## Exact source/publication identity

- Repository: newjob215216-cmd/rahal
- Sanitized configured origin: https://github.com/newjob215216-cmd/rahal.git
- Branch: {branch}
- Current HEAD and remote development ref: {head}
- HEAD tree: {tree}
- HEAD parent: {parent}
- Actual existing subject: Add build scripts and update API server dependencies and test harness
- GitHub Main, unchanged: {main}
- Outgoing history: empty; development ahead/behind 0/0.
- Existing commit contains exactly six modifications and two new declarations.
  Every committed file SHA-256 equals the reviewed repair inventory.
- No duplicate commit was created and no history was rewritten to change its subject.

## Why the original eight changes are not pending in Git Pane

They are already in HEAD and in the authenticated GitHub development ref. At
initial inspection the working tree and staged diff were empty. All eight paths
exist, are tracked and match the reviewed hashes. No stale index lock existed.
The single local worktree is /home/runner/workspace, also the repository root.
Runtime REPL_ID is e0469e2b-4c13-4b94-ac4c-3e1f92019150; slug is workspace.
That generic slug does not independently prove the Main Version UI label.

The Agent cannot inspect or operate the native Git Pane UI with its available
tools, so its displayed repository/context is UNKNOWN, not proven identical.
The Owner-designated existing workspace was preserved, with no task copy,
worktree, branch switch or Main promotion.

The later new repair has four modified and six untracked files. A normal
`git add -- <exact ten paths>` was refused with exit 254 mentioning index.lock;
this is a platform command guard, not proof that a lock exists. Staged entries
remain semantically byte-identical to the captured baseline and no paths are
staged. Full raw refusal: git-write-refusal.txt.

Supported resolution: use Replit Help (?) → Contact Support to investigate the
Agent Git write safeguard for this app, providing the sanitized refusal and
workspace identity. Restore a supported automated Git path; do not remove a
nonexistent lock or enable an override. No manual per-file staging is requested.
Documentation consulted: https://docs.replit.com/features/workspace-tools/git-interface
and https://docs.replit.com/help/troubleshooting/overview .

## Matching hosted evidence (not a newly triggered run)

- Run: 45628924359, attempt 1, RAHAL Development CI.
- URL: https://github.com/newjob215216-cmd/rahal/actions/runs/45628924359
- Exact commit/tree: {head} / {tree}.
- Evidence reconstruction: complete, remote tip verified, no evidence issues.
  Read-only handoff has no session-recorded push base; it does not authorize
  an automatic repair or claim this Agent performed the earlier push.
- Fast: FAIL; original raw API diagnostics exactly 757.
- Selected Component: 54/54 tests passed; overall component BLOCKED because
  approved native runtime coverage was NOT RUN.
- Integration: 359 passed, 2 failed, total 361.
- Same protected Health concurrency fingerprint as the prior run; no rerun or
  further automatic CI-triggering push was attempted to evade that stop.
- Map Provider/Phase 13 remains passing in the original matching run.
  Maintenance query logs retain the six-query bound; no map/query source changed.

## New local implementation

The ten source paths and hashes are in CHANGED_FILE_INVENTORY.json; full contents,
before-images, COMPLETE_LOCAL.diff and the published eight-file diff are included.

- Replaced the API typecheck command with a no-emit, two-program compiler entry.
  The original tsconfig and inherited strictness remain unchanged.
- All original API root files are assigned exactly once: 426 current roots and
  two historical qualification drivers. Historical transitive imports are still
  checked; there is no diagnostic filter or file-wide suppression.
- Current compilation retains current DB/schema dependencies. Historical
  compilation resolves the archived schema plus the actual installed API/DB
  dependency context. Relative archived source imports are never redirected.
- Added a declaration for the immutable qualification DB adapter's real
  Pool/NodePgDatabase exports; no adapter execution or database open occurs.
- Added precise pg processID and query-suffixed module declarations.
- Changed two current test fixture annotations only. Their emitted JavaScript
  token streams are identical to committed HEAD; no assertion changed.
- Permanent Main workspace automation policy is explicit in replit.md; all
  eight canonical skill mirrors continue to match.

## New local checks

| Check | Result |
|---|---|
| Stable combined API compiler | FAIL, exit 1: current 0, historical 1 |
| Final delivery current-source program | 426 roots, 0 diagnostics |
| New compiler-boundary regression suite | 11/11 passed |
| Changed protected-output test suite | 91/91 passed |
| Fixture emitted-runtime-token comparison | Identical for both edited fixtures |
| Canonical skill mirrors | 8 exact matches |
| CI/skill-routing static configuration validation | Passed |
| Node syntax checks for the new scripts | Passed |
| Final source manifest | 10 files, exact scoped match |
| git diff --check | Passed |

The inherited full application check remains connected: its existing API
typecheck script now runs BOTH current and historical programs and fails on
either. Nothing reports green by dropping the historical program.

The single remaining error is TS2578 at the frozen historical phase1Harness.ts:13:
its old `@ts-expect-error` is now unused because pg declarations resolve.
The directive forbids editing archived source. It was neither deleted nor
filtered. A narrow accepted disposition of that frozen annotation/maintained
qualification boundary is needed; full stabilization remains blocked.

First intermediate check retained 43 historical diagnostics, then the real
typed qualification DB facade and DB-package dependency fallback reduced them
to one. Two ad-hoc current-only inspection invocations failed from incorrect
compiler/package contexts (missing package-local TypeScript, then missing Node
ambient types); raw logs are retained. The compiler host is now explicitly
anchored to the API package and a regression covers workspace-root invocation.
An initial runtime token comparison noticed a formatting-only trailing comma;
the original object initializer formatting was preserved and comparison passed.
These are tooling findings, not product-test failures.

## Protected Health concurrency

The unchanged assertions at phase9.integration.test.ts:354 and :555 demand all
concurrent responses be 200. healthPublicationOwner.ts:15-29 explicitly specifies
existing-owner FOR UPDATE NOWAIT with no retry. The route's generic Health
failure path returns 503. Original matching raw logs record 503 and the owner
lock query. A contract/expectation conflict is supported; exact PostgreSQL
SQLSTATE remains unproven. No locking, calculations, serialization, retry,
timeout, assertion or frozen oracle changed. Owner disposition remains required.

## Account deletion and qualification

The 30-day recovery lifecycle was not rebuilt. Prior source-bound PostgreSQL
56/56 and mobile 4/4 receipts are reused, not represented as new local reruns.
Matching hosted integration evidence remains available; no account-deletion
implementation source changed. Final erasure remains BLOCKED only for missing
provider confirmation/contract, lawful retention and backup evidence.
The activity board parks local deletion implementation pending those records.
Task #16 is not falsely marked complete; its accepted task record is not edited.

U2 OPEN; U3/U4 NOT ACTIVATED. Native Runtime Failure / BLOCKED / NOT RUN.
No tests were run against live services. No live databases, R2, provider calls,
migrations, deployments, application launches, API restarts or Main promotion.

## Preservation

All tracked files outside the four explicitly changed existing paths retain
their before-image SHA-256. All {len(frozen)} frozen Health documentation/source
files in the baseline are byte-identical. Lockfile, workflows, Actions,
canonical skills, database schema/migrations, mobile, production Health logic,
Task #8, U2 source and historical receipts retain their bytes.
The two fixture edits preserve emitted JavaScript tokens exactly.
Staged entries are unchanged; no staged paths. Working tree is intentionally
NOT clean: four modifications plus six new files. No Git write guard bypass.

BLOCKER_MATRIX.json separates the remaining archived-source Owner authority,
platform write access, protected concurrency, external erasure and native gates.
"""
(out / "FULL_TECHNICAL_REPORT.md").write_text(technical)

package = out / "RAHAL_WORKFLOW_CORRECTION_SOURCE_AND_EVIDENCE.zip"
hash_lines = []
for file in sorted(out.rglob("*")):
    if file.is_file() and file.stat().st_size and file != package and file.name not in ("SHA256SUMS", "PACKAGE_RECEIPT.json"):
        hash_lines.append(digest(file.read_bytes()) + "  " + str(file.relative_to(out)))
(out / "SHA256SUMS").write_text("\n".join(hash_lines) + "\n")
with zipfile.ZipFile(package, "w", zipfile.ZIP_DEFLATED) as archive:
    for file in sorted(out.rglob("*")):
        if file.is_file() and file != package and file.name != "PACKAGE_RECEIPT.json":
            if file.stat().st_size:
                archive.write(file, "delivery/" + str(file.relative_to(out)))
    for file in sorted(ci.rglob("*")):
        if file.is_file() and file.suffix != ".zip":
            archive.write(file, "matching-github-evidence/" + str(file.relative_to(ci)))
    for file in old_paths:
        archive.writestr("published-eight-file-source/" + file, git("show", f"{head}:{file}"))
        prior = subprocess.run(["git", "--no-optional-locks", "show", f"{parent}:{file}"],
                               stdout=subprocess.PIPE, stderr=subprocess.DEVNULL)
        if prior.returncode == 0:
            archive.writestr("published-eight-file-before-images/" + file, prior.stdout)
    for file in ("PRESERVATION.json", "repair-command-receipts.json",
                 "repair-additional-receipts.json", "FULL_TECHNICAL_REPORT.md"):
        archive.write(previous / file, "prior-validated-repair/" + file)
    for file in sorted((previous / "repair-deletion").glob("*.log")):
        archive.write(file, "prior-validated-repair/deletion/" + file.name)
    archive.write(previous / "repair-deletion/receipt.json",
                  "prior-validated-repair/deletion/receipt.json")
with zipfile.ZipFile(package) as archive:
    assert archive.testzip() is None
    count = len(archive.infolist())
receipt = {"file": str(package.relative_to(root)), "bytes": package.stat().st_size,
           "sha256": digest(package.read_bytes()), "members": count, "zip_integrity": "PASS"}
write_json("PACKAGE_RECEIPT.json", receipt)
print(json.dumps(receipt, indent=2))
