import difflib
import hashlib
import json
import pathlib
import shutil
import subprocess
import zipfile

root = pathlib.Path.cwd()
out = root / "generated-artifacts/stabilization-historical-boundary-20261125"
prior = root / "generated-artifacts/workflow-correction-20261125"
ci = root / "generated-artifacts/ci/task16-workflow-correction-20261125"
old = root / "generated-artifacts/stabilization-20261125"
def git(*args):
    return subprocess.check_output(["git", "--no-optional-locks", "-c", "core.fsmonitor=false",
                                    "-c", "core.untrackedCache=false", *args])
def sha(data):
    return hashlib.sha256(data).hexdigest()
def write(name, value):
    (out / name).write_text(json.dumps(value, indent=2) + "\n")

head, tree = git("rev-parse", "HEAD", "HEAD^{tree}").decode().splitlines()
assert head == "e51498a0003fb4eb7605cd7b02c810fbd0a82d8e"
parent = git("rev-parse", "HEAD^").decode().strip()
assert parent == "b4ede99290c0a30f80857e175eedcc9a9f6fa871"
refs = {}
for name in ("chore/dev-workspace-auth-hardening", "main"):
    refs[name] = subprocess.check_output(["gh", "api",
        "repos/newjob215216-cmd/rahal/git/ref/heads/" + name, "--jq", ".object.sha"],
        text=True).strip()
assert refs["chore/dev-workspace-auth-hardening"] == parent
assert refs["main"] == "f53eabb3c6a552b603d9d169a146281a765d2f86"
assert git("diff", "--cached") == b""
assert git("ls-files", "--stage", "-z") == (out / "before-index").read_bytes()
ten = json.loads((prior / "CHANGED_FILE_INVENTORY.json").read_text())
ten_paths = [row["path"] for row in ten]
assert sorted(git("diff-tree", "--no-commit-id", "--name-only", "-r", head).decode().splitlines()) == sorted(ten_paths)
for row in ten:
    assert sha(git("show", head + ":" + row["path"])) == row["sha256"]

entries = [entry for entry in git("status", "--porcelain=v1", "-z", "--untracked-files=all").decode().split("\0") if entry]
paths = sorted(entry[3:] for entry in entries)
expected = sorted([
    "artifacts/api-server/package.json", "artifacts/api-server/scripts/typecheck.mjs",
    "artifacts/api-server/scripts/typecheck.test.mjs", "replit.md",
    "docs/engineering/HISTORICAL_HEALTH_COMPILATION.md",
    "docs/engineering/GIT_WRITE_SUPPORT_CASE.md",
    "docs/engineering/HEALTH_CONCURRENCY_OWNER_DECISION_MEMO.md",
    "docs/engineering/HISTORICAL_SOURCE_RETIREMENT_REVIEW.md",
])
assert paths == expected
assert sum(entry.startswith(" M") for entry in entries) == 5
assert sum(entry.startswith("??") for entry in entries) == 3
before = json.loads((out / "before-source-manifest.json").read_text())
modified = [file for file, value in before.items() if sha((root / file).read_bytes()) != value]
assert set(modified) == {entry[3:] for entry in entries if entry.startswith(" M")}
frozen = [file for file in before if file.startswith("docs/health")]
assert all(sha((root / file).read_bytes()) == before[file] for file in frozen)
assert all(sha((root / file).read_bytes()) == value for file, value in before.items()
           if "/test-results/" in file)

for name, check in (
    ("current-typecheck.log", "[application] 132 root files; 0 diagnostics"),
    ("current-typecheck.log", "[tests] 294 root files; 0 diagnostics"),
    ("historical-typecheck.log", "[historical] 2 root files; 1 diagnostics"),
    ("historical-typecheck.log", "TS2578"),
    ("typecheck-regressions.log", "# pass 16"),
    ("generated-contract-verification.log", "match the checked-in OpenAPI source"),
):
    assert check in (out / name).read_text(), (name, check)
inventory = []
diff = git("diff", "--binary")
cumulative = git("diff", "--binary", parent)
for file in paths:
    data = (root / file).read_bytes()
    destination = out / "source" / file
    destination.parent.mkdir(parents=True, exist_ok=True)
    destination.write_bytes(data)
    original = subprocess.run(["git", "--no-optional-locks", "show", head + ":" + file],
        stdout=subprocess.PIPE, stderr=subprocess.DEVNULL)
    inventory.append({"path": file, "status": "M" if original.returncode == 0 else "A",
                      "bytes": len(data), "sha256": sha(data)})
    if original.returncode == 0:
        destination = out / "before-images" / file
        destination.parent.mkdir(parents=True, exist_ok=True)
        destination.write_bytes(original.stdout)
    else:
        addition = "".join(difflib.unified_diff([], data.decode().splitlines(keepends=True),
                              fromfile="/dev/null", tofile="b/" + file)).encode()
        diff += addition
        cumulative += addition
(out / "COMPLETE_LOCAL.diff").write_bytes(diff)
(out / "COMPLETE_FROM_PUBLISHED.diff").write_bytes(cumulative)
(out / "TEN_FILE_COMMIT.diff").write_bytes(git("diff", "--binary", parent, head))
(out / "TEN_FILE_NAME_STATUS.txt").write_bytes(git("diff", "--name-status", parent, head))
(out / "TEN_FILE_STAT.txt").write_bytes(git("diff", "--stat", parent, head))
(out / "OUTGOING_HISTORY.txt").write_bytes(git("log", "--format=%H %P %s", parent + ".." + head))
(out / "FINAL_STATUS.txt").write_bytes(git("status", "--short", "--untracked-files=all"))
write("CHANGED_FILE_INVENTORY.json", inventory)
summary = json.loads((out / "HISTORICAL_INVENTORY_SUMMARY.json").read_text())
write("PRESERVATION.json", {
    "head": head, "tree": tree, "parent": parent, "remote_refs": refs,
    "development_ahead": 1, "development_behind": 0, "outgoing_commits": [head],
    "ten_reviewed_files_match_committed_bytes": True, "ten_commit_modifications": 4,
    "ten_commit_additions": 6, "local_modified_paths": modified, "new_working_paths": paths,
    "other_tracked_bytes_unchanged": True, "staged_entries_unchanged": True,
    "staged_diff_empty": True, "index_lock_exists": (root / ".git/index.lock").exists(),
    "frozen_health_paths_unchanged": len(frozen), "historical_receipt_bytes_unchanged": True,
    "retired_paths": [], "consolidated_paths": [], "new_git_write_attempts": 0,
    "new_commits_by_agent_this_request": 0, "new_pushes": 0, "support_submitted": False,
    "support_restoration_verified": False, "U2": "OPEN", "U3": "NOT ACTIVATED",
    "U4": "NOT ACTIVATED", "production_operations": "NONE",
})
write("BLOCKER_MATRIX.json", [
    {"area": "Supported automated Git writes", "status": "BLOCKED",
     "missing": "Supported platform write access; current session cannot submit Support tickets",
     "action": "Owner submits exact prepared support case through official Replit channel"},
    {"area": "Ten-file development publication", "status": "COMMITTED / NOT PUSHED",
     "commit": head, "missing": "Restored supported Git path; no duplicate commit required"},
    {"area": "Historical qualification", "status": "COMPILE FAIL / EXECUTION NOT RUN",
     "missing": "Accepted disposition of frozen phase1Harness.ts:13 TS2578; no silent suppression",
     "routine_current_validation": "PASS; historical source is now explicitly separate"},
    {"area": "Historical source retirement", "status": "INVENTORIED; NO DELETIONS",
     "missing": "Accepted behavioral/contractual qualification and immutable-evidence replacement for candidates",
     "exact_duplicate_candidates": 279, "statically_qualified_duplicates": 42},
    {"area": "Protected Health concurrency", "status": "OWNER DECISION REQUIRED",
     "missing": "Specific approval for proposed API documentation and narrowly controlled test correction"},
    {"area": "External account erasure", "status": "BLOCKED",
     "missing": "Provider contracts/confirmations, lawful retention authority/deadlines, verified backup expiry"},
    {"area": "Combined U2 acceptance", "status": "NOT RUN / OPEN",
     "missing": "Existing native and acceptance requirements; no alternate runtime substituted"},
])
report = f"""# RAHAL engineering stabilization — consolidated report

## 1. Git write guard and Support

**Restoration is NOT verified. Support case is prepared, NOT SUBMITTED.**
The current session supports self-service investigation but cannot submit a
ticket. No native Git Pane operation is exposed. Account-level permissions and
platform guard controls are not inspectable through the available tools.
Owner authorization does not itself prove platform execution permission.

The original exact ten-path staging refusal, exit 254, is retained under
`prior/git-write-refusal.txt`. No stale lock existed and no lock exists now.
No denied write was repeated in this request. No dangerous override, alternate
index, update-ref, Git-internal edit, lock deletion or reset/restore was used.
The official status lookup reported no active incident, not proof this
workspace-specific operation is healthy.

The complete case text and required supported resolution are in
`docs/engineering/GIT_WRITE_SUPPORT_CASE.md`. Submit through Replit's official
? / Get Help entry or https://replit.com/support . Do not ask the Owner to stage
individual repair files. No ticket ID, submission or promised response exists.

## 2. Exact current development identity

- Repository: newjob215216-cmd/rahal
- Sanitized origin: https://github.com/newjob215216-cmd/rahal.git
- Existing workspace/repository root: /home/runner/workspace
- Runtime REPL_ID retained from verified workspace metadata:
  e0469e2b-4c13-4b94-ac4c-3e1f92019150
- Branch: chore/dev-workspace-auth-hardening
- Local HEAD: {head}
- Tree: {tree}
- Parent / current GitHub development ref: {parent}
- GitHub Main unchanged: {refs['main']}
- Complete outgoing history: exactly one commit, {head}.
  Development ahead/behind: 1/0.

No branch switch, task copy, worktree, Main promotion or source restoration.
The native Git Pane's displayed workspace label remains unobservable; the
Owner-designated existing workspace was preserved, not inferred from branch name.

## 3. Ten-file repair commit and push

The exact reviewed candidate is already committed, despite the directive's
older uncommitted-state description. Four modifications and six additions
match every reviewed SHA-256. Subject:
**Implement health check qualification scripts and documentation**.
The actor/mechanism creating this intervening commit was not observed; its
existence does not prove the Agent Git write path was restored.

**NOT PUSHED.** No duplicate commit was made. Publication is conditional on
restored supported Git access, as required. The prior eight-file repair remains
in its unchanged parent commit and all history remains intact.

The independent current repair is eight local files (five modified, three new),
separate from that committed candidate. Nothing is staged. The safe publication
plan must preserve and separately review these edits, not bundle them into a
claim that the original ten-file scope changed.

## 4. GitHub Actions / unified review

Authenticated lookup returned **zero runs** for local commit {head}.
No dispatch, rerun or push triggered new Actions.
The previous exact-commit verified run remains **45628924359**, attempt 1,
source {parent}, with independently reconstructed unified review:

- Fast FAIL: 757 API TypeScript diagnostics on that published source.
- Selected Component tests: 54/54 passed; overall native component BLOCKED.
- Integration: 359 passed, 2 failed, total 361.
- Same two protected Health concurrency findings.
- Native Runtime Failure / BLOCKED / NOT RUN.

New source-local results are not mislabeled as hosted results for the unpushed
commit. A read-only publication preview was refused because this independent
working repair is uncommitted; its safeguard was not bypassed.

## 5–7. Historical inventory, dispositions and dependency preservation

The complete baseline-bound CSV/JSON inventories **1,875 tracked paths**,
including 993 documentation paths and 914 Health documentation paths.
There are 459 Health documentary source-code paths in the stated scope.
Static retention classification: C=102, D=1773; current A/B consumer roles
are listed separately. D is conservative documentary/provenance retention,
including current documentary context; it is not a certification that every
such document is immutable. E/F retirement proof is not established.

The graph records 4,826 resolved static edges, 45,871 literal path references
and 1,118 repository-wide computed/context-dependent reference records.
**279 exact-byte duplicate source candidates** were identified. All have
references; 42 are reached by the historical driver. None was assumed obsolete
from its filename, age, byte equality or absence of a direct import.

**Retired: none. Consolidated: none.** Every original path remains available.
No deletion/consolidation diff was applied. Frozen Health source and receipts
are byte-identical to baseline. Current engineering documentation was updated,
not mislabeled as an untouched frozen artifact.

Concrete fixture/app/schema/migration dependencies and per-candidate replacement
limits are documented in HISTORICAL_SOURCE_RETIREMENT_REVIEW.md and the full
inventory. A complete static path inventory is not complete proof about dynamic
or externally invoked qualification dependencies. No accepted replacement or
immutable archive disposition was invented.

## 8. Current TypeScript and validation

Implemented explicit compilation scopes and package commands:

| Command/result | Observed status |
|---|---|
| Ordinary API `typecheck` | PASS |
| Current application | 132 roots; 0 diagnostics |
| Current tests | 294 roots; 0 diagnostics |
| Explicit `typecheck:historical-health` | FAIL; 2 roots plus transitive source; 1 TS2578 |
| Historical/native execution | NOT RUN |
| `typecheck:all` | Available; failure propagation regression-tested, not rerun as a redundant full batch |
| Combined U2 evidence/acceptance | BLOCKED / NOT RUN; no closure |
| Changed compiler-boundary regression suite | 16/16 passed |
| Generated contracts (non-destructive scratch comparison) | PASS |
| Local mirrors | Eight exact matches |
| GitHub canonical + mirror contents | Eight exact pairs verified against authenticated remote tree |
| Source manifest | Exact scoped match |
| git diff --check | PASS |

All **428** configured roots belong exactly once to application/current-test/
historical partitions. No blanket exclusion, diagnostic filter, broad any,
strictness reduction or new skipLibCheck setting was introduced. Pre-existing
inherited compiler settings remain unchanged. Ordinary checks now reject
transitive docs/ source imports instead of silently compiling archived source.

Frozen phase1Harness.ts:13 still reports its obsolete @ts-expect-error as
TS2578. This diagnostic is not hidden or declared fixed inside historical
qualification. Its accidental effect on routine application checks is resolved
through the explicitly authorized compilation boundary.

Lint comparison reuses the source-bound **0 errors / 133 baseline warnings**.
All tracked Expo-location and shared lint configuration/dependency inputs remain
unchanged; no unchanged lint suite was rerun. Focused integration evidence reuses
the prior matching run; no application integration batch was repeated.
The previously passing 91-test protected-output suite remains source-identical.

## 9. Health Concurrency decision

The complete memo is attached as HEALTH_CONCURRENCY_OWNER_DECISION_MEMO.md.
No production Health logic, calculator, lock, authoritative history, OpenAPI
response or frozen assertion was changed.

Existing NOWAIT/no-automatic-retry behavior and generic 503 disposition conflict
with the unconditional all-200 expectations at phase9.integration.test.ts:354
(five concurrent requests) and :555 (six). OpenAPI currently omits the existing
503 response. Source plus original failures establish an expectation/contract
conflict, not a confirmed race or exact PostgreSQL SQLSTATE.

Recommendation A, **not approved**: document actual 503 behavior and narrowly
correct the two contention expectations only with a controlled two-session
lock witness and strong immutable-publication/rollback/ownership postconditions.
Do not accept arbitrary 503 as a passing outcome. Preserve original receipts.
Alternatives B/C (dedicated busy response or guaranteed-success serialization/
retry) are separate protected implementation decisions, not included.

## 10. Account Deletion preservation

Seventeen deletion-related delivered source paths match the prior validated
hashes. Existing request, fresh-identity verification, session revocation,
30-day recovery, cancellation, bounded private cleanup and motorcycle
Passport/maintenance/ownership protections were not rebuilt or expanded.

Prior PostgreSQL **56/56** and mobile **4/4** receipts are retained, not described
as new executions. Source references and explicit remaining obligations appear
in ACCOUNT_DELETION_PRESERVATION.json.

Final processor erasure, jurisdiction-specific lawful custody/retention and
backup expiry/restore evidence remain distinct **BLOCKED** obligations. No full
DELETED/complete erasure or live-provider confirmation is claimed.
Task #16 is not falsely completed.

## 11. Canonical skills

All eight canonical skills and local mirrors match exactly. Their GitHub
canonical and mirror blob identities match the actual local bytes at the
authenticated published tree. No ECC or third-party skill pack was installed.
The permanent preservation rule is now explicit in replit.md; no second
instruction system or isolated development workspace was created.

## 12–14. Remaining blockers, U2 and preservation

BLOCKER_MATRIX.json separates platform Git restoration/publication, frozen
historical annotation disposition, incomplete semantic retirement certification,
the Health Owner decision, external erasure evidence and native acceptance.
Support submission remains an Owner-only action in this session.

**U2 OPEN; U3/U4 NOT ACTIVATED.** No alternate native runtime substituted,
native qualification executed or acceptance gate closed.

All tracked bytes outside the five authorized existing-file changes are
unchanged. Three new investigation documents are the only additions.
Staged records and HEAD are unchanged throughout this request. No commit,
push, force operation, reset, restore, migration, deployment, API restart,
production startup, live DB/R2 access or GitHub Main modification occurred.
Network activity was limited to authorized GitHub and official Replit
documentation/status inspection. Historical receipts remain intact.
"""
(out / "CONSOLIDATED_REPORT.md").write_text(report)
(out / "prior").mkdir(exist_ok=True)
shutil.copyfile(prior / "git-write-refusal.txt", out / "prior/git-write-refusal.txt")
shutil.copyfile(old / "repair-lint.log", out / "prior/unchanged-lint-baseline.log")
shutil.copyfile(old / "repair-deletion/receipt.json", out / "prior/deletion-56-receipt.json")
shutil.copyfile(old / "repair-deletion/test.log", out / "prior/deletion-56-raw.log")
shutil.copyfile(old / "repair-additional-receipts.json", out / "prior/mobile-and-tooling-receipts.json")
(out / "publication-preview-refusal.txt").write_text(
    "Read-only preview: python3 -B scripts/ci/dev_feedback.py preview --sha " + head +
    "\nObserved: Publication requires a clean committed candidate on the authorized branch\n"
    "Independent working edits were present. No publication, guard bypass or retry occurred.\n")
package = out / "RAHAL_STABILIZATION_HISTORICAL_BOUNDARY_SOURCE_AND_EVIDENCE.zip"
hashes = []
for file in sorted(out.rglob("*")):
    if file.is_file() and file.stat().st_size and file.name not in ("SHA256SUMS", "PACKAGE_RECEIPT.json") and file != package:
        hashes.append(sha(file.read_bytes()) + "  " + str(file.relative_to(out)))
(out / "SHA256SUMS").write_text("\n".join(hashes) + "\n")
with zipfile.ZipFile(package, "w", zipfile.ZIP_DEFLATED) as archive:
    for file in sorted(out.rglob("*")):
        if file.is_file() and file.stat().st_size and file != package and file.name != "PACKAGE_RECEIPT.json":
            archive.write(file, "delivery/" + str(file.relative_to(out)))
    for file in ten_paths:
        archive.writestr("reviewed-ten-file-commit/" + file, git("show", head + ":" + file))
        previous = subprocess.run(["git", "--no-optional-locks", "show", parent + ":" + file],
            stdout=subprocess.PIPE, stderr=subprocess.DEVNULL)
        if previous.returncode == 0:
            archive.writestr("ten-file-before-images/" + file, previous.stdout)
    for name in ("verified-report.json", "handoff-receipt.json",
                 "published/post-push-review.md", "published/post-push-review.json",
                 "fast/fast-00.log", "integration/integration-01.log"):
        archive.write(ci / name, "matching-published-ci/" + name)
with zipfile.ZipFile(package) as archive:
    assert archive.testzip() is None
    count = len(archive.infolist())
receipt = {"file": str(package.relative_to(root)), "bytes": package.stat().st_size,
           "sha256": sha(package.read_bytes()), "members": count, "zip_integrity": "PASS"}
write("PACKAGE_RECEIPT.json", receipt)
print(json.dumps(receipt, indent=2))
