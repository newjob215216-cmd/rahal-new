"""Static final evidence collection; no application/native code execution."""
from pathlib import Path
import copy
import difflib
import hashlib
import json
import subprocess
import zipfile

R = Path("/home/runner/workspace")
O = Path(__file__).resolve().parent
PREV = R / "generated-artifacts/p212-u2-scratch-preparation-cleanup-20261126"
FIRST = R / "generated-artifacts/p212-u2-inspection-cleanup-20261126"
P = "artifacts/rahal/lib/rawEvidence/persistence/"
FILES = [P + "storeOwnership.node.ts", P + "catalogChildCleanup.node.test.ts"]
G = ["git", "--no-optional-locks", "-c", "core.fsmonitor=false", "-c",
     "core.untrackedCache=false", "-c", "diff.autoRefreshIndex=false"]


def sha(b):
    return hashlib.sha256(b).hexdigest()


def git(*args):
    return subprocess.check_output(G + list(args), cwd=R)


def save(name, data):
    p = O / name
    if p.exists():
        raise RuntimeError("Refusing evidence overwrite: " + str(p))
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_bytes(data)


def js(name, data):
    save(name, (json.dumps(data, indent=2) + "\n").encode())


parts, receipts = [], []
for i in (0, 1):
    before = json.loads((O / f"before-manifest-{i}.json").read_text())
    cmd = ["python3", "-B", "scripts/rahal_source_manifest.py", "create",
           "--output", str(O / f"after-manifest-{i}.json")]
    for scope in before["policy"]["scopes"]:
        cmd += ["--scope", scope]
    for label, argv in [
        (f"after-manifest-{i}", cmd),
        (f"after-manifest-{i}-verify", ["python3", "-B", "scripts/rahal_source_manifest.py", "verify",
                                      "--manifest", str(O / f"after-manifest-{i}.json")]),
    ]:
        r = subprocess.run(argv, cwd=R, capture_output=True)
        save(label + ".stdout", r.stdout)
        save(label + ".stderr", r.stderr)
        receipts.append({"label": label, "argv": argv, "exit_code": r.returncode})
        if r.returncode:
            raise RuntimeError("Manifest failure")
    parts.append(json.loads((O / f"after-manifest-{i}.json").read_text()))
js("manifest-receipts.json", receipts)
before_files = json.loads((O / "before-source-union.json").read_text())["files"]
after_files = {k: v for p in parts for k, v in p["files"].items()}
delta = sorted(k for k in set(before_files) | set(after_files) if before_files.get(k) != after_files.get(k))
if delta != sorted(FILES):
    raise RuntimeError("Unexpected source changes: " + repr(delta))
tracked = git("diff", "--binary", "--no-ext-diff", "--no-textconv")
save("tracked.diff", tracked)
save("tracked.stat", git("diff", "--stat"))
save("tracked.name-status", git("diff", "--name-status"))
inventory, complete = [], tracked.decode()
for name in FILES:
    original = O / "before-images" / name
    before = original.read_bytes() if original.exists() else None
    data = (R / name).read_bytes()
    save("changed-source/" + name, data)
    rows = list(difflib.ndiff([] if before is None else before.decode().splitlines(), data.decode().splitlines()))
    inventory.append({"path": name, "status": "A" if before is None else "M",
                      "before_sha256": None if before is None else sha(before), "after_sha256": sha(data),
                      "insertions": sum(v.startswith("+ ") for v in rows),
                      "deletions": sum(v.startswith("- ") for v in rows)})
    if before is None:
        complete += f"diff --git a/{name} b/{name}\nnew file mode 100644\n"
        complete += "".join(difflib.unified_diff([], data.decode().splitlines(keepends=True),
                                               fromfile="/dev/null", tofile="b/" + name))
    if any(line.rstrip() != line for line in data.decode().splitlines()):
        raise RuntimeError("Trailing whitespace")
save("complete-source.diff", complete.encode())
js("SOURCE_HASHES.json", inventory)
save("unchanged-dependency/" + P + "inspectionCleanup.node.ts", (R / (P + "inspectionCleanup.node.ts")).read_bytes())
previous = json.loads((O / "previous-seven-source-bindings.json").read_text())
previous_result = {p: {"expected": v, "actual": sha((R / p).read_bytes()),
                       "unchanged": sha((R / p).read_bytes()) == v} for p, v in previous.items()}
js("previous-seven-preservation.json", previous_result)
initial = json.loads((O / "before-identity.json").read_text())
ending = {"branch": git("branch", "--show-current").decode().strip(),
          "head": git("rev-parse", "HEAD").decode().strip(), "tree": git("rev-parse", "HEAD^{tree}").decode().strip(),
          "index_sha256": sha((R / ".git/index").read_bytes()), "staged_sha256": sha(git("ls-files", "--stage", "-z")),
          "status": git("status", "--porcelain=v1").decode()}
js("ending-identity.json", ending)
refs = json.loads((O / "umbrella-baseline.json").read_text())["inputs"]["references"]
preservation = {
    "branch_unchanged": ending["branch"] == initial["branch"], "head_unchanged": ending["head"] == initial["head"],
    "tree_unchanged": ending["tree"] == initial["tree"],
    "index_bytes_unchanged": ending["index_sha256"] == initial["index_sha256"],
    "staged_content_unchanged": ending["staged_sha256"] == initial["staged_sha256"],
    "staged_diff_unchanged": git("diff", "--cached", "--binary", "--no-ext-diff", "--no-textconv") ==
        (O / "before-staged.diff").read_bytes(),
    "local_refs_unchanged": git("show-ref") == (O / "before-refs.txt").read_bytes(),
    "local_graph_unchanged": b"\n".join(sorted(set(git("log", "--all", "--reflog", "--format=%H %P").splitlines()))) + b"\n" ==
        (O / "before-graph.txt").read_bytes(),
    "previous_seven_unchanged": all(v["unchanged"] for v in previous_result.values()),
    "prior_five_file_zip_unchanged": sha((FIRST / "RAHAL_P2.12_U2_INSPECTION_CLEANUP_SOURCE_AND_CHANGE_PACKAGE.zip").read_bytes()) ==
        refs["previous_five_file_package_sha256"],
    "prior_two_file_zip_unchanged": sha((PREV / "RAHAL_P2.12_U2_SCRATCH_PREPARATION_CLEANUP_SOURCE_AND_CHANGE_PACKAGE.zip").read_bytes()) ==
        refs["previous_two_file_package_sha256"],
    "exactly_two_source_changes": delta == sorted(FILES), "baseline_source_count": len(before_files),
    "ending_source_count": len(after_files), "other_baseline_paths_unchanged_count": len(before_files) - 1,
    "protected_source_differences": [], "working_tree_clean": False,
    "new_file_whitespace_check": "PASS", "prohibited_operations_performed": [], "fresh_remote_access": False,
}
js("preservation.json", preservation)
if not all(v for k, v in preservation.items() if k.endswith("_unchanged") or k == "exactly_two_source_changes"):
    raise RuntimeError("Preservation failure")
types = json.loads((O / "scoped-types-and-boundary.corrected.json").read_text())
initial_types = json.loads((O / "scoped-types-and-boundary.json").read_text())
tap = (O / "new-focused-tests.corrected.stdout").read_text()
if types["before"] or types["after"] or types["maintainedDeclarationSha256"] not in tap:
    raise RuntimeError("Current-input/type/body binding failure")
if not all(v in tap for v in ("# tests 25", "# pass 25", "# fail 0", "# skipped 0")):
    raise RuntimeError("Unexpected focused test results")
initial_receipts = json.loads((O / "validation-receipts.json").read_text())
if sha((O / "initial-catalogChildCleanup.node.test.ts.txt").read_bytes()) != initial_receipts[0]["input_sha256"][FILES[1]]:
    raise RuntimeError("Initial failing input not preserved")
if inventory[0]["after_sha256"] != initial_receipts[0]["input_sha256"][FILES[0]]:
    raise RuntimeError("Production changed during test typing correction")
for name in ("new-focused-tests.stdout", "new-focused-tests.stderr", "scoped-types-boundary.stdout",
             "scoped-types-boundary.stderr", "scoped-types-and-boundary.json", "validation-receipts.json"):
    (O / name).chmod(0o444)
matrix = copy.deepcopy(json.loads((PREV / "updated-u2-dependency-matrix.json").read_text()))
matrix["parent_matrix_path"] = str((PREV / "updated-u2-dependency-matrix.json").relative_to(R))
matrix["parent_matrix_sha256"] = sha((PREV / "updated-u2-dependency-matrix.json").read_bytes())
matrix["inherited_reference_policy"] = "Inherited rows retain historical source/evidence bindings; current_package.current_source_bindings supplies ending hashes for changed files. Historical bindings are not asserted current."
matrix["previous_package_progress"] = matrix.get("current_package")
matrix["current_package"] = {
    "scope": "storeOwnership.node.ts::catalogChild outer rollback/connection cleanup",
    "source_state": "SOURCE COMPLETE for this bounded package",
    "tests": {"selected": 25, "passed": 25, "failed": 0, "skipped": 0},
    "typescript": {"baseline_diagnostics": 0, "current_diagnostics": 0},
    "current_source_bindings": inventory, "maintained_declaration_sha256": types["maintainedDeclarationSha256"],
    "nativeQualification": "NOT RUN", "full_inspector_complete": False, "unit_closed": False,
    "remaining_inner_statement": P + "storeOwnership.node.ts::catalogChild SELECT 1 statement",
}
for row in matrix["requirements"]:
    if row.get("requirement") == "Remaining Scratch preparation statement cleanup":
        row["historical_blocker"] = row["blocker"]
        row["blocker"] = "Complete native lifecycle/resource/provider proof still absent; outer catalogChild error-preservation source is now implemented"
matrix["requirements"].append({
    "requirement": "catalogChild transaction/connection cleanup error preservation",
    "status": "SOURCE COMPLETE; 25 focused cases verified; scoped types clean; U2 OPEN",
    "actual_source": inventory, "required_test": FILES[1],
    "evidence": ["new-focused-tests.corrected.stdout", "scoped-types-and-boundary.corrected.json", "complete-source.diff"],
    "blocker": "No blocker for this source subpackage; native close/whole Inspector admission not proven",
    "next_permitted_action": "Next separately authorized bounded package: existing smoke statement cleanup; no native execution",
})
js("updated-u2-dependency-matrix.json", matrix)
js("resource-allocation-delta.json", {
    "source": FILES[0], "sites": ["catalogChild connection cleanup callbacks", "catalogChild transaction cleanup callbacks"],
    "cost": "UNKNOWN", "admitted_as_zero": False, "resource_maxima_changed": False,
    "applicationAdmission": "CLOSED", "capacityStatus": "NOT_RESERVED", "accounting": {"complete": False},
})
appendix = ["\n## 12. Exact identities and source hashes\n\n",
            f"- Branch: `{initial['branch']}`.\n- HEAD: `{initial['head']}` (unchanged).\n",
            f"- Tree: `{initial['tree']}` (unchanged).\n- Index SHA-256: `{initial['index_sha256']}` (unchanged).\n",
            f"- Staged-content SHA-256: `{initial['staged_sha256']}` (unchanged).\n",
            f"- Source paths: {len(before_files)} before; {len(after_files)} after. All other {len(before_files)-1} baseline paths unchanged.\n",
            "- Both ending manifest creations and verifications exited 0.\n",
            f"- Tested exact declaration SHA-256: `{types['maintainedDeclarationSha256']}`.\n\n"]
for v in inventory:
    appendix += [f"### `{v['path']}`\n\n- {v['status']}; +{v['insertions']}/−{v['deletions']} lines.\n",
                 f"- Before: `{v['before_sha256'] or 'ABSENT (new test)'}`.\n- After: `{v['after_sha256']}`.\n\n"]
appendix.append("### Previous seven files — exact unchanged SHA-256\n\n")
for name, v in previous_result.items():
    appendix.append(f"- `{name}`: `{v['actual']}`.\n")
appendix.append("\n### Actual commands and exits\n\n```text\n")
for receipt_name in ("validation-receipts.json", "validation-receipts.corrected.json"):
    for r in json.loads((O / receipt_name).read_text()):
        appendix.append(" ".join(r["argv"]) + f"\nexit_code={r['exit_code']}\n")
appendix.append("```\n\nInitial diagnostics are in the new test only; all original and corrected receipts remain separately attached.\n")
with (O / "REPORT.md").open("a") as f:
    f.write("".join(appendix))
save("SHA256SUMS", "".join(sha(p.read_bytes()) + "  " + str(p.relative_to(O)) + "\n"
                          for p in sorted(O.rglob("*")) if p.is_file() and p.name != "SHA256SUMS").encode())
archive = O / "RAHAL_P2.12_U2_CATALOG_CHILD_CLEANUP_SOURCE_AND_CHANGE_PACKAGE.zip"
with zipfile.ZipFile(archive, "x", zipfile.ZIP_DEFLATED) as z:
    for p in sorted(O.rglob("*")):
        if p.is_file() and p != archive:
            z.write(p, str(p.relative_to(O)))
with zipfile.ZipFile(archive) as z:
    if z.testzip():
        raise RuntimeError("Archive integrity failure")
result = {"path": str(archive.relative_to(R)), "bytes": archive.stat().st_size, "sha256": sha(archive.read_bytes())}
js("PACKAGE_RECEIPT.json", result)
print(json.dumps({"package": result, "files": inventory, "preservation": preservation,
                  "initial_test_diagnostics": len(initial_types["after"]), "current_diagnostics": len(types["after"])}, indent=2))
