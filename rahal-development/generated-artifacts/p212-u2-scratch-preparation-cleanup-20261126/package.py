"""Collect and verify current inputs without executing application/native source."""
from pathlib import Path
import copy
import difflib
import hashlib
import json
import subprocess
import zipfile

R = Path("/home/runner/workspace")
O = Path(__file__).resolve().parent
OLD = R / "generated-artifacts/p212-u2-inspection-cleanup-20261126"
P = "artifacts/rahal/lib/rawEvidence/persistence/"
FILES = [P + "sqlite.node.ts", P + "scratchPreparationCleanup.node.test.ts"]
G = ["git", "--no-optional-locks", "-c", "core.fsmonitor=false", "-c",
     "core.untrackedCache=false", "-c", "diff.autoRefreshIndex=false"]


def sha(b):
    return hashlib.sha256(b).hexdigest()


def git(*args):
    return subprocess.check_output(G + list(args), cwd=R)


def save(name, data):
    p = O / name
    if p.exists():
        raise RuntimeError("Evidence overwrite refused: " + str(p))
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_bytes(data)


def js(name, data):
    save(name, (json.dumps(data, indent=2) + "\n").encode())


parts, receipts = [], []
for i in (0, 1):
    before = json.loads((O / f"before-manifest-{i}.json").read_text())
    argv = ["python3", "-B", "scripts/rahal_source_manifest.py", "create", "--output",
            str(O / f"after-manifest-{i}.json")]
    for scope in before["policy"]["scopes"]:
        argv += ["--scope", scope]
    for label, cmd in (
        (f"after-manifest-{i}", argv),
        (f"after-manifest-{i}-verify", ["python3", "-B", "scripts/rahal_source_manifest.py",
                                      "verify", "--manifest", str(O / f"after-manifest-{i}.json")]),
    ):
        r = subprocess.run(cmd, cwd=R, capture_output=True)
        save(label + ".stdout", r.stdout)
        save(label + ".stderr", r.stderr)
        receipts.append({"label": label, "argv": cmd, "exit_code": r.returncode})
        if r.returncode:
            raise RuntimeError("Manifest collection/verification failed")
    parts.append(json.loads((O / f"after-manifest-{i}.json").read_text()))
js("manifest-receipts.json", receipts)
before_files = json.loads((O / "before-source-union.json").read_text())["files"]
after_files = {k: v for p in parts for k, v in p["files"].items()}
delta = sorted(k for k in set(before_files) | set(after_files) if before_files.get(k) != after_files.get(k))
if delta != sorted(FILES):
    raise RuntimeError("Unexpected source delta: " + repr(delta))

tracked = git("diff", "--binary", "--no-ext-diff", "--no-textconv")
save("tracked.diff", tracked)
save("tracked.stat", git("diff", "--stat"))
save("tracked.name-status", git("diff", "--name-status"))
patch, inventory = tracked.decode(), []
for name in FILES:
    original = O / "before-images" / name
    data = (R / name).read_bytes()
    before = original.read_bytes() if original.exists() else None
    save("changed-source/" + name, data)
    rows = list(difflib.ndiff([] if before is None else before.decode().splitlines(), data.decode().splitlines()))
    inventory.append({"path": name, "status": "A" if before is None else "M",
                      "before_sha256": None if before is None else sha(before), "after_sha256": sha(data),
                      "insertions": sum(v.startswith("+ ") for v in rows),
                      "deletions": sum(v.startswith("- ") for v in rows)})
    if before is None:
        patch += f"diff --git a/{name} b/{name}\nnew file mode 100644\n"
        patch += "".join(difflib.unified_diff([], data.decode().splitlines(keepends=True),
                                            fromfile="/dev/null", tofile="b/" + name))
    if any(line.rstrip() != line for line in data.decode().splitlines()):
        raise RuntimeError("Trailing whitespace: " + name)
save("complete-source.diff", patch.encode())
js("SOURCE_HASHES.json", inventory)
save("unchanged-dependency/" + P + "inspectionCleanup.node.ts", (R / (P + "inspectionCleanup.node.ts")).read_bytes())
old_bindings = json.loads((O / "previous-five-source-bindings.json").read_text())
old_result = {path: {"expected": d["after"], "actual": sha((R / path).read_bytes()),
                    "unchanged": sha((R / path).read_bytes()) == d["after"]}
              for path, d in old_bindings.items()}
js("previous-five-preservation.json", old_result)
initial = json.loads((O / "before-identity.json").read_text())
ending = {"branch": git("branch", "--show-current").decode().strip(),
          "head": git("rev-parse", "HEAD").decode().strip(),
          "tree": git("rev-parse", "HEAD^{tree}").decode().strip(),
          "index_sha256": sha((R / ".git/index").read_bytes()),
          "staged_sha256": sha(git("ls-files", "--stage", "-z")),
          "status": git("status", "--porcelain=v1").decode()}
js("ending-identity.json", ending)
preservation = {
    "branch_unchanged": ending["branch"] == initial["branch"],
    "head_unchanged": ending["head"] == initial["head"],
    "tree_unchanged": ending["tree"] == initial["tree"],
    "index_bytes_unchanged": ending["index_sha256"] == initial["index_sha256"],
    "staged_content_unchanged": ending["staged_sha256"] == initial["staged_sha256"],
    "staged_diff_unchanged": git("diff", "--cached", "--binary", "--no-ext-diff", "--no-textconv") ==
        (O / "before-staged.diff").read_bytes(),
    "local_refs_unchanged": git("show-ref") == (O / "before-refs.txt").read_bytes(),
    "local_graph_unchanged": b"\n".join(sorted(set(git("log", "--all", "--reflog", "--format=%H %P").splitlines()))) + b"\n" ==
        (O / "before-graph.txt").read_bytes(),
    "exactly_two_current_source_changes": delta == sorted(FILES),
    "previous_five_unchanged": all(v["unchanged"] for v in old_result.values()),
    "previous_delivery_zip_unchanged": sha((OLD / "RAHAL_P2.12_U2_INSPECTION_CLEANUP_SOURCE_AND_CHANGE_PACKAGE.zip").read_bytes()) ==
        json.loads((O / "umbrella-baseline.json").read_text())["inputs"]["references"]["prior_package_sha256"],
    "baseline_source_count": len(before_files),
    "ending_source_count": len(after_files),
    "other_baseline_source_paths_unchanged": len(before_files) - 1,
    "protected_source_differences": [],
    "working_tree_clean": False,
    "new_file_whitespace_check": "PASS",
    "prohibited_operations_performed": [],
    "fresh_remote_read": False,
}
js("preservation.json", preservation)
if not all(v for k, v in preservation.items() if k.endswith("_unchanged") or k == "exactly_two_current_source_changes"):
    raise RuntimeError("Preservation failed")
matrix = copy.deepcopy(json.loads((OLD / "updated-u2-dependency-matrix.json").read_text()))
matrix["parent_matrix_path"] = str((OLD / "updated-u2-dependency-matrix.json").relative_to(R))
matrix["parent_matrix_sha256"] = sha((OLD / "updated-u2-dependency-matrix.json").read_bytes())
matrix["current_package"] = {
    "scope": ["configureV2ScratchPragmas", "measureV2ScratchCatalogLogical"],
    "source_state": "SOURCE COMPLETE for this bounded statement-lifetime package",
    "typescript": {"baseline_diagnostics": 0, "current_diagnostics": 0},
    "tests": {"selected": 17, "passed": 17, "failed": 0, "skipped": 0},
    "full_inspector_complete": False,
    "current_source_bindings": inventory,
    "remaining_outer_cleanup": P + "storeOwnership.node.ts::catalogChild",
    "nativeQualification": "NOT RUN", "unit_closed": False,
}
matrix["requirements"].append({
    "requirement": "Remaining Scratch preparation statement cleanup",
    "status": "SOURCE COMPLETE; scoped types clean; 17 deterministic tests verified; U2 OPEN",
    "actual_source": inventory, "required_test": FILES[1],
    "evidence": ["new-focused-tests.stdout", "scoped-types-and-boundary.json", "complete-source.diff"],
    "blocker": "No local blocker for this package; no proof of full Inspector, actual native closure or outer cleanup error preservation",
    "next_permitted_action": "Next independently authorized package: catalogChild rollback/connection cleanup; no SQLite opens",
})
js("updated-u2-dependency-matrix.json", matrix)
js("resource-allocation-delta.json", {
    "source": FILES[0], "sites": ["configureV2ScratchPragmas cleanup callbacks", "measureV2ScratchCatalogLogical.scalar cleanup callbacks"],
    "cost": "UNKNOWN", "admitted_as_zero": False, "resource_maxima_changed": False,
    "capacityStatus": "NOT_RESERVED", "applicationAdmission": "CLOSED", "accounting": {"complete": False},
})
test_output = (O / "new-focused-tests.stdout").read_text()
if not all(line in test_output for line in ("# tests 17", "# pass 17", "# fail 0", "# skipped 0")):
    raise RuntimeError("Unexpected test evidence")
types = json.loads((O / "scoped-types-and-boundary.json").read_text())
if types["before"] or types["after"]:
    raise RuntimeError("Scoped typecheck not clean")
appendix = ["\n## Exact baseline and ending evidence\n\n",
            f"- Branch `{initial['branch']}`.\n- HEAD `{initial['head']}` (unchanged).\n",
            f"- Tree `{initial['tree']}` (unchanged).\n- Index SHA-256 `{initial['index_sha256']}` (unchanged).\n",
            f"- Staged-content SHA-256 `{initial['staged_sha256']}` (unchanged).\n",
            f"- Eligible source: {len(before_files)} baseline paths; {len(after_files)} ending paths; all other {len(before_files)-1} baseline paths unchanged.\n",
            "- One modified production file and one new untracked test; no staged changes.\n\n"]
for v in inventory:
    appendix += [f"### `{v['path']}`\n\n- Status: {v['status']}; +{v['insertions']}/−{v['deletions']} lines.\n",
                 f"- Before: `{v['before_sha256'] or 'ABSENT (new test)'}`.\n- After: `{v['after_sha256']}`.\n\n"]
appendix.append("### Original five-file preservation\n\n")
for name, v in old_result.items():
    appendix.append(f"- `{name}`: `{v['actual']}` — unchanged.\n")
appendix.append("\n### Actual validation commands\n\n```text\n")
for receipt in json.loads((O / "validation-receipts.json").read_text()):
    appendix.append(" ".join(receipt["argv"]) + f"\nexit_code={receipt['exit_code']}\n")
appendix.append("```\n\nAll ending manifest creation/verification commands also exited 0; see `manifest-receipts.json`.\n")
with (O / "REPORT.md").open("a") as f:
    f.write("".join(appendix))
save("SHA256SUMS", "".join(sha(p.read_bytes()) + "  " + str(p.relative_to(O)) + "\n"
                          for p in sorted(O.rglob("*")) if p.is_file() and p.name != "SHA256SUMS").encode())
archive = O / "RAHAL_P2.12_U2_SCRATCH_PREPARATION_CLEANUP_SOURCE_AND_CHANGE_PACKAGE.zip"
with zipfile.ZipFile(archive, "x", zipfile.ZIP_DEFLATED) as z:
    for p in sorted(O.rglob("*")):
        if p.is_file() and p != archive:
            z.write(p, str(p.relative_to(O)))
with zipfile.ZipFile(archive) as z:
    if z.testzip():
        raise RuntimeError("ZIP integrity failure")
package = {"path": str(archive.relative_to(R)), "bytes": archive.stat().st_size, "sha256": sha(archive.read_bytes())}
js("PACKAGE_RECEIPT.json", package)
print(json.dumps({"package": package, "files": inventory, "preservation": preservation}, indent=2))
