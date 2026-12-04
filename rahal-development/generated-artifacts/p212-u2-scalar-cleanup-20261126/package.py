"""Final static evidence and bounded source/change ZIP; no application execution."""
from pathlib import Path
import copy
import difflib
import hashlib
import json
import subprocess
import zipfile

R = Path("/home/runner/workspace")
O = Path(__file__).resolve().parent
LAST = R / "generated-artifacts/p212-u2-catalog-smoke-cleanup-20261126"
P = "artifacts/rahal/lib/rawEvidence/persistence/"
FILES = [P + "storeOwnership.node.ts", P + "scalarCleanup.node.test.ts"]
G = ["git", "--no-optional-locks", "-c", "core.fsmonitor=false", "-c", "core.untrackedCache=false",
     "-c", "diff.autoRefreshIndex=false"]


def sha(data):
    return hashlib.sha256(data).hexdigest()


def git(*args):
    return subprocess.check_output(G + list(args), cwd=R)


def save(name, data):
    p = O / name
    if p.exists():
        raise RuntimeError("Refusing evidence overwrite: " + str(p))
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_bytes(data)


def js(name, value):
    save(name, (json.dumps(value, indent=2) + "\n").encode())


parts, commands = [], []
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
        commands.append({"label": label, "argv": command, "exit_code": r.returncode})
        if r.returncode:
            raise RuntimeError("Manifest failed; raw result retained")
    parts.append(json.loads((O / f"after-manifest-{i}.json").read_text()))
js("manifest-receipts.json", commands)
before = json.loads((O / "before-source-union.json").read_text())["files"]
after = {k: v for part in parts for k, v in part["files"].items()}
delta = sorted(k for k in set(before) | set(after) if before.get(k) != after.get(k))
if delta != sorted(FILES):
    raise RuntimeError("Unexpected source changes: " + repr(delta))
tracked = git("diff", "--binary", "--no-ext-diff", "--no-textconv")
save("tracked.diff", tracked)
save("tracked.stat", git("diff", "--stat"))
save("tracked.name-status", git("diff", "--name-status"))
inventory, full = [], tracked.decode()
for name in FILES:
    original = O / "before-images" / name
    data = (R / name).read_bytes()
    old = original.read_bytes() if original.exists() else None
    save("changed-source/" + name, data)
    rows = list(difflib.ndiff([] if old is None else old.decode().splitlines(), data.decode().splitlines()))
    inventory.append({"path": name, "status": "A" if old is None else "M",
                      "before_sha256": None if old is None else sha(old), "after_sha256": sha(data),
                      "insertions": sum(v.startswith("+ ") for v in rows), "deletions": sum(v.startswith("- ") for v in rows)})
    if old is None:
        full += f"diff --git a/{name} b/{name}\nnew file mode 100644\n"
        full += "".join(difflib.unified_diff([], data.decode().splitlines(keepends=True),
                                           fromfile="/dev/null", tofile="b/" + name))
    if any(v.rstrip() != v for v in data.decode().splitlines()):
        raise RuntimeError("Trailing whitespace")
save("complete-source.diff", full.encode())
js("SOURCE_HASHES.json", inventory)
nine = json.loads((O / "previous-nine-source-bindings.json").read_text())
prior = {p: {"expected": h, "actual": sha((R / p).read_bytes()), "unchanged": sha((R / p).read_bytes()) == h}
         for p, h in nine.items()}
js("previous-nine-preservation.json", prior)
initial = json.loads((O / "before-identity.json").read_text())
ending = {"branch": git("branch", "--show-current").decode().strip(), "head": git("rev-parse", "HEAD").decode().strip(),
          "tree": git("rev-parse", "HEAD^{tree}").decode().strip(), "index_sha256": sha((R / ".git/index").read_bytes()),
          "staged_sha256": sha(git("ls-files", "--stage", "-z")), "status": git("status", "--porcelain=v1").decode()}
js("ending-identity.json", ending)
packages = json.loads((O / "umbrella-baseline.json").read_text())["inputs"]["references"]["prior_packages"]
checks = {k + "_unchanged": ending[k] == initial[k] for k in ("branch", "head", "tree", "index_sha256", "staged_sha256")}
checks.update({
    "staged_diff_unchanged": git("diff", "--cached", "--binary", "--no-ext-diff", "--no-textconv") == (O / "before-staged.diff").read_bytes(),
    "index_flags_unchanged": git("ls-files", "-v") == (O / "before-index-flags.txt").read_bytes(),
    "local_refs_unchanged": git("show-ref") == (O / "before-refs.txt").read_bytes(),
    "local_graph_unchanged": b"\n".join(sorted(set(git("log", "--all", "--reflog", "--format=%H %P").splitlines()))) + b"\n" ==
        (O / "before-graph.txt").read_bytes(),
    "previous_nine_unchanged": all(v["unchanged"] for v in prior.values()),
    "four_historical_zips_unchanged": all(sha((R / p).read_bytes()) == h for p, h in packages.items()),
    "exactly_two_source_changes": delta == sorted(FILES),
})
if not all(checks.values()):
    raise RuntimeError("Preservation failed: " + repr(checks))
preservation = {**checks, "before_source_count": len(before), "after_source_count": len(after),
                "other_baseline_paths_unchanged": len(before) - 1, "changed_paths": inventory,
                "protected_source_differences": [], "changes_staged": False, "working_tree_clean": False,
                "previous_suites_rerun": [], "prohibited_operations": [], "fresh_remote_verification": False}
js("preservation.json", preservation)
types = json.loads((O / "scoped-types-and-boundary.json").read_text())
validation = json.loads((O / "validation-receipts.json").read_text())
tap = (O / "new-focused-tests.stdout").read_text()
if types["before"] or types["after"] or any(h not in tap for h in types["declarationHashes"].values()):
    raise RuntimeError("Type/body binding failed")
if not all(v in tap for v in ("# tests 48", "# pass 48", "# fail 0", "# skipped 0")):
    raise RuntimeError("Unexpected focused results")
if any(v["exit_code"] for v in validation):
    raise RuntimeError("Validation failure")
if any(sha((R / p).read_bytes()) != h for p, h in validation[0]["input_sha256"].items()):
    raise RuntimeError("Validation inputs changed")
save("unchanged-dependency/" + P + "inspectionCleanup.node.ts", (R / (P + "inspectionCleanup.node.ts")).read_bytes())
matrix = copy.deepcopy(json.loads((LAST / "updated-u2-dependency-matrix.json").read_text()))
matrix["parent_matrix_path"] = str((LAST / "updated-u2-dependency-matrix.json").relative_to(R))
matrix["parent_matrix_sha256"] = sha((LAST / "updated-u2-dependency-matrix.json").read_bytes())
matrix.setdefault("historical_package_progress", []).append(matrix.pop("prior_package_progress"))
matrix["prior_package_progress"] = matrix.pop("current_package")
matrix["inherited_reference_policy"] = "Inherited source bindings/statuses are historical, not current acceptance; current_package records current hashes/results."
matrix["current_package"] = {
    "scope": "scalar statement get/close error preservation only", "source_state": "SOURCE COMPLETE for bounded package",
    "source_bindings": inventory, "declaration_hashes": types["declarationHashes"],
    "caller_audit": {"direct_scalar_sites": 10, "verifyRuntime_delegates": 5, "other_references": 0,
                     "full_map": "CALLER_MAP_BEFORE.md", "caller_source_changed": False},
    "tests": {"selected": 48, "passed": 48, "failed": 0, "skipped": 0},
    "typescript": {"baseline_diagnostics": 0, "current_diagnostics": 0},
    "nativeQualification": "NOT RUN", "full_inspector_complete": False, "unit_closed": False,
    "remaining_local_outer_error_boundary": "inspectV2OwnershipFixture stageDb.close finally, line 522",
    "unchanged_error_transport_limit": "runWorker sendError line 706 sends messages only, not aggregate children; not changed or qualified",
    "next_bounded_package": "mutateCatalogFixture30::rewrite check statement get/assertion/close",
}
matrix["requirements"].append({
    "requirement": "scalar borrowed-connection statement lifecycle and caller error preservation",
    "status": "SOURCE COMPLETE at scalar boundary; 48 new mock cases passed; not Inspector/acceptance closure",
    "actual_source": inventory, "required_test": FILES[1],
    "evidence": ["CALLER_MAP_BEFORE.md", "caller-audit-before.json", "new-focused-tests.stdout", "scoped-types-and-boundary.json"],
    "blocker": "No blocker in bounded scalar source package; Inspector asynchronous stageDb finally still masks errors if its close fails",
    "next_permitted_action": "Separate bounded rewrite-check statement package only after Owner authorization; no native execution",
})
js("updated-u2-dependency-matrix.json", matrix)
js("resource-allocation-delta.json", {
    "source": FILES[0] + "::scalar",
    "new_lifetimes": ["get callback", "statement-close callback", "conditional error aggregate with retained causal objects"],
    "costs": "UNKNOWN", "admitted_as_zero": False, "limits_or_maxima_changed": False,
    "applicationAdmission": "CLOSED", "nativeMaterialization": "REFUSED", "capacityStatus": "NOT_RESERVED", "accounting": {"complete": False},
})
appendix = ["\n## Exact final identities and source hashes\n\n"]
for k in ("branch", "head", "tree", "index_sha256", "staged_sha256"):
    appendix.append(f"- {k}: `{initial[k]}` — unchanged.\n")
appendix.append(f"\nEligible source paths: {len(before)} before, {len(after)} after; all other {len(before)-1} baseline paths unchanged.\n\n")
for row in inventory:
    appendix.append(f"### `{row['path']}`\n\n- {row['status']}; +{row['insertions']}/−{row['deletions']}.\n"
                    f"- Before SHA-256: `{row['before_sha256'] or 'ABSENT (new test)'}`.\n"
                    f"- After SHA-256: `{row['after_sha256']}`.\n\n")
appendix.append("### Exact tested declaration hashes\n\n")
for name, h in types["declarationHashes"].items():
    appendix.append(f"- `{name}`: `{h}`.\n")
appendix.append("\n### Nine previous non-target cleanup files — exact unchanged SHA-256\n\n")
for name, row in prior.items():
    appendix.append(f"- `{name}`: `{row['actual']}`.\n")
appendix.append("\nThe target's earlier cleanup portions are byte-preserved separately by the full-module single-line reconstruction. The target file's ending hash changes only because this directive expressly authorizes its scalar edit.\n")
appendix.append("\n### Four historical ZIPs — unchanged\n\n")
for name, h in packages.items():
    appendix.append(f"- `{name}`: `{h}`.\n")
appendix.append("\n### Actual validation commands\n\n```text\n")
appendix.append("node generated-artifacts/p212-u2-scalar-cleanup-20261126/audit-callers.mjs\nexit_code=0 (pre-edit source audit)\n")
for row in validation + commands:
    appendix.append(" ".join(row["argv"]) + f"\nexit_code={row['exit_code']}\n")
appendix.append("```\n\nNo initial failed run occurred. Exact argv/input digests and first-run raw outputs are attached.\n\n")
appendix.append("## Appendix A — Full pre-edit caller map\n\n" + (O / "CALLER_MAP_BEFORE.md").read_text())
with (O / "REPORT.md").open("a") as f:
    f.write("".join(appendix))
(O / "CALLER_MAP_BEFORE.md").chmod(0o444)
save("SHA256SUMS", "".join(sha(p.read_bytes()) + "  " + str(p.relative_to(O)) + "\n"
                          for p in sorted(O.rglob("*")) if p.is_file() and p.name != "SHA256SUMS").encode())
archive = O / "RAHAL_P2.12_U2_SCALAR_CLEANUP_SOURCE_AND_CHANGE_PACKAGE.zip"
with zipfile.ZipFile(archive, "x", zipfile.ZIP_DEFLATED) as z:
    for p in sorted(O.rglob("*")):
        if p.is_file() and p != archive:
            z.write(p, str(p.relative_to(O)))
with zipfile.ZipFile(archive) as z:
    if z.testzip():
        raise RuntimeError("Archive integrity failure")
receipt = {"path": str(archive.relative_to(R)), "bytes": archive.stat().st_size, "sha256": sha(archive.read_bytes())}
js("PACKAGE_RECEIPT.json", receipt)
print(json.dumps({"package": receipt, "source": inventory, "preservation": preservation}, indent=2))
