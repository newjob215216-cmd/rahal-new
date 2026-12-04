"""Final static manifests, preservation evidence and complete bounded source ZIP."""
from pathlib import Path
import copy
import difflib
import hashlib
import json
import subprocess
import zipfile

R = Path("/home/runner/workspace")
O = Path(__file__).resolve().parent
LAST = R / "generated-artifacts/p212-u2-catalog-child-cleanup-20261126"
P = "artifacts/rahal/lib/rawEvidence/persistence/"
FILES = [P + "storeOwnership.node.ts", P + "catalogSmokeCleanup.node.test.ts"]
G = ["git", "--no-optional-locks", "-c", "core.fsmonitor=false", "-c", "core.untrackedCache=false",
     "-c", "diff.autoRefreshIndex=false"]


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
    old = json.loads((O / f"before-manifest-{i}.json").read_text())
    argv = ["python3", "-B", "scripts/rahal_source_manifest.py", "create", "--output", str(O / f"after-manifest-{i}.json")]
    for scope in old["policy"]["scopes"]:
        argv += ["--scope", scope]
    for label, command in [
        (f"after-manifest-{i}", argv),
        (f"after-manifest-{i}-verify", ["python3", "-B", "scripts/rahal_source_manifest.py", "verify",
                                      "--manifest", str(O / f"after-manifest-{i}.json")]),
    ]:
        r = subprocess.run(command, cwd=R, capture_output=True)
        save(label + ".stdout", r.stdout)
        save(label + ".stderr", r.stderr)
        receipts.append({"label": label, "argv": command, "exit_code": r.returncode})
        if r.returncode:
            raise RuntimeError("Manifest check failed; preserve raw receipt")
    parts.append(json.loads((O / f"after-manifest-{i}.json").read_text()))
js("manifest-receipts.json", receipts)
before = json.loads((O / "before-source-union.json").read_text())["files"]
after = {k: v for part in parts for k, v in part["files"].items()}
delta = sorted(k for k in set(before) | set(after) if before.get(k) != after.get(k))
if delta != sorted(FILES):
    raise RuntimeError("Unexpected source delta: " + repr(delta))
tracked = git("diff", "--binary", "--no-ext-diff", "--no-textconv")
save("tracked.diff", tracked)
save("tracked.stat", git("diff", "--stat"))
save("tracked.name-status", git("diff", "--name-status"))
inventory, full = [], tracked.decode()
for name in FILES:
    original = O / "before-images" / name
    data = (R / name).read_bytes()
    previous = original.read_bytes() if original.exists() else None
    save("changed-source/" + name, data)
    rows = list(difflib.ndiff([] if previous is None else previous.decode().splitlines(), data.decode().splitlines()))
    inventory.append({"path": name, "status": "A" if previous is None else "M",
                      "before_sha256": None if previous is None else sha(previous), "after_sha256": sha(data),
                      "insertions": sum(v.startswith("+ ") for v in rows), "deletions": sum(v.startswith("- ") for v in rows)})
    if previous is None:
        full += f"diff --git a/{name} b/{name}\nnew file mode 100644\n"
        full += "".join(difflib.unified_diff([], data.decode().splitlines(keepends=True),
                                           fromfile="/dev/null", tofile="b/" + name))
    if any(v.rstrip() != v for v in data.decode().splitlines()):
        raise RuntimeError("Source trailing whitespace")
save("complete-source.diff", full.encode())
js("SOURCE_HASHES.json", inventory)
previous_seven = json.loads((O / "previous-seven-source-bindings.json").read_text())
prior = {p: {"expected": h, "actual": sha((R / p).read_bytes()), "unchanged": sha((R / p).read_bytes()) == h}
         for p, h in previous_seven.items()}
js("previous-seven-preservation.json", prior)
last_sources = json.loads((O / "previous-outer-cleanup-bindings.json").read_text())
old_test = next(v for v in last_sources if v["path"].endswith("catalogChildCleanup.node.test.ts"))
prior_zip = json.loads((O / "umbrella-baseline.json").read_text())["inputs"]["references"]["prior_packages"]
initial = json.loads((O / "before-identity.json").read_text())
ending = {"branch": git("branch", "--show-current").decode().strip(), "head": git("rev-parse", "HEAD").decode().strip(),
          "tree": git("rev-parse", "HEAD^{tree}").decode().strip(), "index_sha256": sha((R / ".git/index").read_bytes()),
          "staged_sha256": sha(git("ls-files", "--stage", "-z")), "status": git("status", "--porcelain=v1").decode()}
js("ending-identity.json", ending)
checks = {k + "_unchanged": ending[k] == initial[k] for k in ("branch", "head", "tree", "index_sha256", "staged_sha256")}
checks.update({
    "staged_diff_unchanged": git("diff", "--cached", "--binary", "--no-ext-diff", "--no-textconv") == (O / "before-staged.diff").read_bytes(),
    "index_flags_unchanged": git("ls-files", "-v") == (O / "before-index-flags.txt").read_bytes(),
    "local_refs_unchanged": git("show-ref") == (O / "before-refs.txt").read_bytes(),
    "local_graph_unchanged": b"\n".join(sorted(set(git("log", "--all", "--reflog", "--format=%H %P").splitlines()))) + b"\n" ==
        (O / "before-graph.txt").read_bytes(),
    "previous_seven_unchanged": all(v["unchanged"] for v in prior.values()),
    "previous_25_test_file_unchanged": sha((R / old_test["path"]).read_bytes()) == old_test["after_sha256"],
    "three_historical_packages_unchanged": all(sha((R / p).read_bytes()) == h for p, h in prior_zip.items()),
    "exactly_two_source_changes": delta == sorted(FILES),
})
if not all(checks.values()):
    raise RuntimeError("Preservation failed: " + repr(checks))
preservation = {**checks, "before_source_count": len(before), "after_source_count": len(after),
                "other_baseline_paths_unchanged": len(before) - 1, "changed_paths": inventory,
                "protected_source_differences": [], "working_tree_clean": False, "changes_staged": False,
                "previous_suites_rerun": [], "prohibited_operations": [], "fresh_network_or_remote_verification": False}
js("preservation.json", preservation)
types = json.loads((O / "scoped-types-and-boundary.json").read_text())
test_log = (O / "new-focused-tests.stdout").read_text()
validation = json.loads((O / "validation-receipts.json").read_text())
if types["before"] or types["after"] or types["maintainedDeclarationSha256"] not in test_log:
    raise RuntimeError("Current body/type binding mismatch")
if not all(v in test_log for v in ("# tests 35", "# pass 35", "# fail 0", "# skipped 0")):
    raise RuntimeError("Unexpected test result")
if any(v["exit_code"] for v in validation):
    raise RuntimeError("Validation failed")
if any(sha((R / f).read_bytes()) != h for f, h in validation[0]["input_sha256"].items()):
    raise RuntimeError("Test input changed after verification")
for name in [P + "inspectionCleanup.node.ts", old_test["path"]]:
    save("unchanged-dependency/" + name, (R / name).read_bytes())
matrix = copy.deepcopy(json.loads((LAST / "updated-u2-dependency-matrix.json").read_text()))
matrix["parent_matrix_path"] = str((LAST / "updated-u2-dependency-matrix.json").relative_to(R))
matrix["parent_matrix_sha256"] = sha((LAST / "updated-u2-dependency-matrix.json").read_bytes())
matrix["prior_package_progress"] = matrix.pop("current_package")
matrix["inherited_reference_policy"] = "Inherited bindings/statuses are historical, not current acceptance; current_package supplies ending changed-source bindings."
matrix["current_package"] = {
    "scope": "catalogChild SELECT 1 smoke statement cleanup only", "source_state": "SOURCE COMPLETE for bounded package",
    "current_source_bindings": inventory, "maintained_declaration_sha256": types["maintainedDeclarationSha256"],
    "approved_seam_prefix_sha256": types["seamPrefixSha256"], "tests": {"selected": 35, "passed": 35, "failed": 0, "skipped": 0},
    "typescript": {"baseline_diagnostics": 0, "current_diagnostics": 0}, "outer_cleanup_changed": False,
    "nativeQualification": "NOT RUN", "unit_closed": False, "full_inspector_complete": False,
    "next_bounded_package": P + "storeOwnership.node.ts::scalar statement get/close cleanup",
}
matrix["requirements"].append({
    "requirement": "catalogChild inner SELECT 1 statement use/close error preservation",
    "status": "SOURCE COMPLETE; 35 focused regressions passed; scoped types clean; not unit acceptance",
    "actual_source": inventory, "required_test": FILES[1], "evidence": ["new-focused-tests.stdout", "scoped-types-and-boundary.json"],
    "blocker": "No blocker for this bounded source package; complete native Inspector/resource/provider evidence remains absent",
    "next_permitted_action": "Separate bounded scalar get/close package, only after explicit authorization",
})
js("updated-u2-dependency-matrix.json", matrix)
js("resource-allocation-delta.json", {
    "source": FILES[0] + "::catalogChild", "added_lifetimes": ["statement use callback", "statement close callback", "conditional nested cleanup error aggregates"],
    "costs": "UNKNOWN", "admitted_as_zero": False, "limits_changed": False, "whole_engine_review_complete": False,
    "applicationAdmission": "CLOSED", "nativeMaterialization": "REFUSED", "capacityStatus": "NOT_RESERVED", "accounting": {"complete": False},
})
appendix = ["\n## Exact final identities and source hashes\n\n"]
for k in ("branch", "head", "tree", "index_sha256", "staged_sha256"):
    appendix.append(f"- {k}: `{initial[k]}` — unchanged.\n")
appendix.append(f"\nEligible source paths: {len(before)} before; {len(after)} after; all other {len(before)-1} baseline paths unchanged.\n\n")
for row in inventory:
    appendix.append(f"### `{row['path']}`\n\n- {row['status']}; +{row['insertions']}/−{row['deletions']}.\n"
                    f"- Before SHA-256: `{row['before_sha256'] or 'ABSENT (new test)'}`.\n"
                    f"- After SHA-256: `{row['after_sha256']}`.\n\n")
appendix.append(f"Maintained declaration SHA-256: `{types['maintainedDeclarationSha256']}`.\n\n")
appendix.append("### Previous seven files — exact unchanged SHA-256\n\n")
for name, row in prior.items():
    appendix.append(f"- `{name}`: `{row['actual']}`.\n")
appendix.append(f"\nPrevious 25-case test file unchanged: `{old_test['path']}` — `{old_test['after_sha256']}`.\n\n")
appendix.append("### Historical ZIPs — unchanged\n\n")
for name, h in prior_zip.items():
    appendix.append(f"- `{name}`: `{h}`.\n")
appendix.append("\n### Actual validation commands\n\n```text\n")
for r in validation + receipts:
    appendix.append(" ".join(r["argv"]) + f"\nexit_code={r['exit_code']}\n")
appendix.append("```\n\nThe manifest-create commands inherited their exact two scope partitions from the fresh before-manifests. Full argv and raw outputs are attached. No original failure receipt was overwritten; this package passed its first attempt.\n")
with (O / "REPORT.md").open("a") as f:
    f.write("".join(appendix))
save("SHA256SUMS", "".join(sha(p.read_bytes()) + "  " + str(p.relative_to(O)) + "\n"
                          for p in sorted(O.rglob("*")) if p.is_file() and p.name != "SHA256SUMS").encode())
archive = O / "RAHAL_P2.12_U2_CATALOG_SMOKE_CLEANUP_SOURCE_AND_CHANGE_PACKAGE.zip"
with zipfile.ZipFile(archive, "x", zipfile.ZIP_DEFLATED) as z:
    for p in sorted(O.rglob("*")):
        if p.is_file() and p != archive:
            z.write(p, str(p.relative_to(O)))
with zipfile.ZipFile(archive) as z:
    if z.testzip():
        raise RuntimeError("ZIP integrity failure")
result = {"path": str(archive.relative_to(R)), "bytes": archive.stat().st_size, "sha256": sha(archive.read_bytes())}
js("PACKAGE_RECEIPT.json", result)
print(json.dumps({"package": result, "files": inventory, "preservation": preservation}, indent=2))
