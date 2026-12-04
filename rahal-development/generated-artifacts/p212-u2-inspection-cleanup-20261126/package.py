"""Static provenance/preservation collector. No application or native code execution."""
from pathlib import Path
import ast
import copy
import difflib
import hashlib
import json
import os
import re
import shutil
import subprocess
import zipfile

R = Path("/home/runner/workspace")
O = Path(__file__).resolve().parent
A = R / "generated-artifacts/p212-readiness-audit-20261126"
P = "artifacts/rahal/lib/rawEvidence/persistence/"
NAMES = ["catalogAcquireA28.node.ts", "inspectionProcessA24.node.ts", "workerTransformA29.node.mjs",
         "inspectionCleanup.node.ts", "inspectionCleanup.node.test.ts"]
G = ["git", "--no-optional-locks", "-c", "core.fsmonitor=false", "-c",
     "core.untrackedCache=false", "-c", "diff.autoRefreshIndex=false"]


def sha(data):
    return hashlib.sha256(data).hexdigest()


def filehash(p):
    return sha(p.read_bytes())


def save(name, data):
    p = O / name
    if p.exists():
        raise RuntimeError("Evidence overwrite refused: " + str(p))
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_bytes(data)


def js(name, data):
    save(name, (json.dumps(data, ensure_ascii=True, indent=2) + "\n").encode())


def git(*args):
    return subprocess.check_output(G + list(args), cwd=R)


def location(path, needle):
    text = (R / path).read_text()
    found = next((i for i, line in enumerate(text.splitlines(), 1) if needle in line), None)
    return {"path": path, "line": found, "sha256": filehash(R / path), "needle": needle}


initial = json.loads((O / "before-identity.json").read_text())
parts = []
manifest_receipts = []
for i in (0, 1):
    before = json.loads((O / f"before-manifest-{i}.json").read_text())
    cmd = ["python3", "-B", "scripts/rahal_source_manifest.py", "create",
           "--output", str(O / f"after-manifest-{i}.json")]
    for scope in before["policy"]["scopes"]:
        cmd += ["--scope", scope]
    for label, argv in ((f"after-manifest-{i}", cmd),
                        (f"after-manifest-{i}-verify", ["python3", "-B", "scripts/rahal_source_manifest.py",
                                                       "verify", "--manifest", str(O / f"after-manifest-{i}.json")])):
        r = subprocess.run(argv, cwd=R, capture_output=True)
        save(label + ".stdout", r.stdout)
        save(label + ".stderr", r.stderr)
        manifest_receipts.append({"label": label, "argv": argv, "exit_code": r.returncode})
        if r.returncode:
            raise RuntimeError("Manifest failure " + label)
    parts.append(json.loads((O / f"after-manifest-{i}.json").read_text()))
js("after-manifest-receipts.json", manifest_receipts)
current_files = {k: v for p in parts for k, v in p["files"].items()}
old_files = json.loads((O / "source-manifest-union.json").read_text())["files"]
actual_delta = sorted(k for k in set(old_files) | set(current_files) if old_files.get(k) != current_files.get(k))
expected_delta = sorted(P + n for n in NAMES)
if actual_delta != expected_delta:
    raise RuntimeError("Unexpected source delta: " + repr(actual_delta))

inventory, hashes = [], {}
tracked_diff = git("diff", "--binary", "--no-ext-diff", "--no-textconv")
save("tracked-git.diff", tracked_diff)
save("tracked-git.stat", git("diff", "--stat"))
save("tracked-git.name-status", git("diff", "--name-status"))
complete = tracked_diff.decode()
for name in NAMES:
    path = P + name
    before = O / "before-images" / path
    after = R / path
    if not after.is_file():
        raise RuntimeError(path)
    save("changed-source/" + path, after.read_bytes())
    added = not before.exists()
    original = before.read_text() if not added else ""
    current = after.read_text()
    delta = list(difflib.ndiff(original.splitlines(), current.splitlines()))
    entry = {"path": path, "status": "A" if added else "M",
             "insertions": sum(l.startswith("+ ") for l in delta),
             "deletions": sum(l.startswith("- ") for l in delta),
             "before_sha256": None if added else filehash(before), "after_sha256": filehash(after),
             "bytes": after.stat().st_size}
    inventory.append(entry)
    hashes[path] = {"before": entry["before_sha256"], "after": entry["after_sha256"]}
    if added:
        complete += f"diff --git a/{path} b/{path}\nnew file mode 100644\n"
        complete += "".join(difflib.unified_diff([], current.splitlines(keepends=True),
                                                fromfile="/dev/null", tofile="b/" + path))
save("complete-source.diff", complete.encode())
js("changed-file-inventory.json", inventory)
js("SOURCE_HASHES.json", hashes)

directive = R / "attached_assets/Pasted--RAHAL-P2-12-AUTHORITY-RECONCILIATION-AND-U2-IMPLEMENTA_1795652489226.txt"
authority = []
for p in [directive, A / "authority/P2.12_LOCKSTEP_v1.0.pdf",
          A / "authority/RAHAL_Owner_Decision_Register.pdf",
          A / "REPORT.md", A / "SHA256SUMS"]:
    authority.append({"path": str(p.relative_to(R)), "sha256": filehash(p), "bytes": p.stat().st_size})
js("authority-references.json", authority)

exact = ["rahal_p2_12_accepted_evidence_continuity_pack.md",
         "rahal_p2_12_handoff_and_execution_plan.md"]
matches, candidates = [], []
for base in (R / "attached_assets", R / "docs"):
    for parent, dirs, names in os.walk(base):
        dirs[:] = [d for d in dirs if d not in ("node_modules", ".git")]
        for name in names:
            if name.lower() in exact:
                matches.append(str((Path(parent) / name).relative_to(R)))
archives = []
for archive in sorted((R / "attached_assets").glob("*.zip")):
    try:
        with zipfile.ZipFile(archive) as z:
            archives.append(str(archive.relative_to(R)))
            for name in z.namelist():
                lower = name.lower()
                if Path(lower).name in exact:
                    matches.append({"archive": str(archive.relative_to(R)), "member": name})
                elif ("audit" in lower or "closure" in lower) and any(
                        token in lower for token in ("b2.12", "b2_12", "unit2", "unit_2", "18_nov", "18-nov")):
                    candidates.append({"archive": str(archive.relative_to(R)), "member": name})
    except zipfile.BadZipFile:
        candidates.append({"archive": str(archive.relative_to(R)), "status": "unreadable ZIP"})
js("continuity-document-search.json", {
    "exact_named_documents": exact, "exact_matches": matches, "historical_audit_candidates": candidates,
    "uploaded_archive_member_lists_inspected": archives,
    "prior_audit_authority_search": "Reuse prior audit's documented missing-authority result; no broad content re-audit",
    "conclusion": "Named document bytes NOT RECOVERED; current directive supplies explicit status reconciliation",
})
if matches:
    raise RuntimeError("New continuity evidence found; must read before delivery")

pins = (R / (P + "inspectionPins.node.ts")).read_text()
build_tree = ast.parse((R / "scripts/p212/build-a422.py").read_text())
build_literals = {n.targets[0].id: n.value.value for n in build_tree.body
                  if isinstance(n, ast.Assign) and isinstance(n.targets[0], ast.Name)
                  and isinstance(n.value, ast.Constant) and isinstance(n.value.value, str)}
retained = R / "generated-artifacts/p212-a33/runtime-recovery-public-verifier/runtime/node-v26.13.0-linux-x64/bin/node"
support = Path("/nix/store/55byk2fn6548ni8ibgd2dyzpmk4z180w-gcc-12.2.0-lib/lib/libatomic.so.1")
types = json.loads((O / "typescript-check.package-context.json").read_text())
source_pin = re.search(r"executable:'([0-9a-f]+)'", pins).group(1)
support_pin = re.search(r"support:'([0-9a-f]+)'", pins).group(1)
runtime = [
    {"item": "Requested executable", "value": "0adde40d1b7dfa57c8bc83cbc319758c3ec6ebba21363bb2fa752ea6b267ad1b",
     "authority": str(directive.relative_to(R)) + " §8", "executed": False},
    {"item": "Retained executable", "path": str(retained.relative_to(R)), "resolved_path": str(retained.resolve()),
     "sha256": filehash(retained), "bytes": retained.stat().st_size, "executed": False},
    {"item": "Active inspection executable pin", "value": source_pin,
     "source": location(P + "inspectionPins.node.ts", "executable:")},
    {"item": "build-a422.py executable pin", "value": build_literals["NODE_PIN"],
     "source": location("scripts/p212/build-a422.py", "NODE_PIN =")},
    {"item": "Retained support library", "path": str(support), "resolved_path": str(support.resolve()),
     "sha256": filehash(support), "loaded": False},
    {"item": "Active support pins", "inspection_pin": support_pin, "build_pin": build_literals["SUPPORT_PIN"],
     "source": location(P + "inspectionPins.node.ts", "support:"),
     "historical_canonical_decision": location("scripts/p212/owner-canonical-support-correction.md", "Canonical SHA")},
    {"item": "Shell-selected Node (tooling only)", "shell_wrapper": shutil.which("node"),
     "actual_tooling_execution": types["toolingRuntime"], "qualification": "NOT APPLICABLE"},
    {"item": "CI runtime declarations", "value": [
        {"path": str(p.relative_to(R)), "line": i, "declaration": line.strip()}
        for p in sorted((R / ".github/workflows").glob("*.yml"))
        for i, line in enumerate(p.read_text().splitlines(), 1) if "node-version:" in line],
     "current_CI_executed": False, "qualification": "Not an approved Node 26 qualification execution"},
    {"item": "Stable native-artifacts location", "path": P + "native-artifacts",
     "existing_members": sorted(str(p.relative_to(R)) for p in (R / (P + "native-artifacts")).rglob("*") if p.is_file()),
     "approved_runtime_availability": "NOT ESTABLISHED at this stable source location; retained generated runtime is separately identified"},
    {"item": "Expected SQLite Source ID", "value": "2026-10-09 15:46:58 be8d059e9a49089ab2dce5ed26dd87aaf598fdc5fbe0b107c0dd758464bcd5e3",
     "current_loaded_identity": "NOT VERIFIED; no runtime loaded"},
    {"item": "Current source Compile Options digest", "value": re.search(r"compileOptions:'([0-9a-f]+)'", pins).group(1),
     "source": location(P + "inspectionPins.node.ts", "compileOptions:"),
     "current_loaded_identity": "NOT VERIFIED; no runtime loaded"},
]
js("runtime-owner-crosswalk.json", runtime)

updated = copy.deepcopy(json.loads((A / "prerequisite-matrix.json").read_text())["U2"])
for row in updated:
    row["historical_readiness_status"] = row["status"]
    if "U1" in row["requirement"]:
        row["owner_recorded_status"] = "CLOSED; not reopened"
        row["independent_receipt_verification"] = "NOT VERIFIED"
        row["next_permitted_action"] = "Preserve gap; continue current authorized U2 source package"
    else:
        row["next_permitted_action"] = "Continue only independently authorized bounded U2 source work; no acceptance/qualification"
    if "scratch" in row["requirement"].lower() or "inspector" in row["requirement"].lower():
        row["current_package_progress"] = "Inspection-local cleanup error preservation connected; 14 pure/static tests passed; complete native lifecycle remains unverified"
updated.append({
    "requirement": "First bounded U2 package: connected inspection cleanup error preservation",
    "status": "SOURCE COMPLETE; 14 focused tests verified; scoped TypeScript check clean; UNIT NOT CLOSED",
    "actual_source": [location(P + n, "withInspectionCleanup") for n in NAMES],
    "required_test": P + "inspectionCleanup.node.test.ts",
    "evidence": ["focused-pure-tests.stdout", "typescript-check.package-context.json", "complete-source.diff"],
    "blocker": "No blocker for this source subpackage; native close/actor/lease/resource/provider proof still absent",
    "next_permitted_action": "Next bounded package: existing Scratch PRAGMA/logical scalar statement lifetimes; no DB opens",
})
js("updated-u2-dependency-matrix.json", {
    "input_matrix": str((A / "prerequisite-matrix.json").relative_to(R)),
    "input_sha256": filehash(A / "prerequisite-matrix.json"),
    "U1": {"owner_recorded": "CLOSED", "independent_receipt_verification": "NOT VERIFIED", "reopened": False},
    "U2": "OPEN", "U3": "NOT ACTIVATED", "U4": "NOT ACTIVATED",
    "requirements": updated,
})
js("resource-allocation-delta.json", {
    "historical_semantic_inventory_rows": 1022, "historical_inventory_rewritten": False,
    "new_or_changed_allocation_sites": [
        {"source": location(P + "inspectionCleanup.node.ts", "new AggregateError"),
         "objects": "AggregateError plus a two-entry causal reference array on dual failure",
         "whole_engine_cost": "UNKNOWN", "admitted_as_zero": False},
        {"source": location(P + "catalogAcquireA28.node.ts", "return withInspectionCleanup"),
         "objects": "Synchronous use and cleanup closures", "whole_engine_cost": "UNKNOWN", "admitted_as_zero": False},
        {"source": location(P + "inspectionProcessA24.node.ts", "withInspectionCleanup(()=>{"),
         "objects": "Synchronous statement and connection cleanup closures",
         "whole_engine_cost": "UNKNOWN", "admitted_as_zero": False},
    ],
    "applicationAdmission": "CLOSED", "accounting": {"complete": False},
    "remaining": "Source-bound runtime allocation costs/lifetimes and registry integration required before admission",
})

remote_final = git("ls-remote", "--symref", "origin", "HEAD", "refs/heads/main",
                   "refs/heads/chore/dev-workspace-auth-hardening")
save("remote-final.txt", remote_final)
final_status = git("status", "--porcelain=v1").decode()
js("ending-identity.json", {
    "branch": git("branch", "--show-current").decode().strip(),
    "head": git("rev-parse", "HEAD").decode().strip(),
    "tree": git("rev-parse", "HEAD^{tree}").decode().strip(),
    "status": final_status, "index_sha256": filehash(R / ".git/index"),
    "staged_sha256": sha(git("ls-files", "--stage", "-z")),
})
ending = json.loads((O / "ending-identity.json").read_text())
ignored_memory = subprocess.run(G + ["check-ignore", "--quiet", ".agents/memory/main-development-workflow.md"],
                                cwd=R).returncode == 0
memory_tracked = bool(git("ls-files", "--", ".agents/memory/main-development-workflow.md").strip())
source_index = json.loads((A / "inspected-source-index.json").read_text())
private_config_binding = {"path": ".replit", "matches_prior_audit": filehash(R / ".replit") == source_index[".replit"]["sha256"]}
protection = {
    "branch_unchanged": ending["branch"] == initial["branch"],
    "head_unchanged": ending["head"] == initial["head"],
    "committed_tree_unchanged": ending["tree"] == initial["tree"],
    "index_bytes_unchanged": ending["index_sha256"] == initial["index_sha256"],
    "staged_content_unchanged": ending["staged_sha256"] == initial["staged_sha256"],
    "staged_diff_unchanged": git("diff", "--cached", "--binary", "--no-ext-diff", "--no-textconv") == (O / "staged.diff").read_bytes(),
    "local_graph_unchanged": b"\n".join(sorted(set(git("log", "--all", "--reflog", "--format=%H %P").splitlines()))) + b"\n" == (O / "graph.txt").read_bytes(),
    "local_refs_unchanged": git("show-ref") == (O / "refs.txt").read_bytes(),
    "remote_refs_unchanged": remote_final == (O / "remote-refs.txt").read_bytes(),
    "source_delta_exactly_five_selected_paths": actual_delta == expected_delta,
    "preexisting_source_paths_unchanged_outside_three_modified_files": len(old_files) - 3,
    "protected_source_differences": [],
    "working_tree_clean": False,
    "expected_working_changes": expected_delta,
    "new_untracked_source": [P + n for n in NAMES if not (O / "before-images" / (P + n)).exists()],
    "configuration_binding": private_config_binding,
    "agent_memory_is_ignored_and_untracked": ignored_memory and not memory_tracked,
    "private_agent_memory_in_package": False,
    "prior_audit_zip_unchanged": filehash(A / "RAHAL_P2.12_U2_READINESS_U4_PREREQUISITE_AUDIT.zip") ==
        json.loads((O / "authority-bindings.json").read_text())["prior_audit_zip_sha256"],
    "prohibited_operations_performed": [],
}
js("preservation.json", protection)
must_be_true = ["branch_unchanged", "head_unchanged", "committed_tree_unchanged", "index_bytes_unchanged",
                "staged_content_unchanged", "staged_diff_unchanged", "local_graph_unchanged", "local_refs_unchanged",
                "remote_refs_unchanged", "source_delta_exactly_five_selected_paths", "prior_audit_zip_unchanged",
                "agent_memory_is_ignored_and_untracked"]
if not all(protection[k] for k in must_be_true) or not private_config_binding["matches_prior_audit"]:
    raise RuntimeError("Preservation condition failed")
if any(line.rstrip() != line for n in NAMES for line in (R / (P + n)).read_text().splitlines()):
    raise RuntimeError("Changed file has trailing whitespace")

appendix = [
    "\n## 12. Exact ending identities and source hashes\n\n",
    f"- Branch: `{ending['branch']}`.\n- HEAD: `{ending['head']}`.\n- Committed tree: `{ending['tree']}`.\n",
    "- GitHub Development still matches HEAD; GitHub Main remains `f53eabb3c6a552b603d9d169a146281a765d2f86`.\n",
    f"- Eligible baseline source files: {len(old_files)}; ending source files: {len(current_files)}.\n",
    "- Three modified and two new source/test files; no staged changes. Working tree intentionally not clean.\n",
    "- Ending source-manifest creations and verifications: all exit 0.\n\n",
    "| Path | Status | Insertions | Deletions |\n|---|---|---|---|\n",
]
for v in inventory:
    appendix.append(f"| `{v['path']}` | {v['status']} | {v['insertions']} | {v['deletions']} |\n")
for v in inventory:
    appendix.append(f"\n### `{v['path']}`\n\n- Before: `{v['before_sha256'] or 'ABSENT (new file)'}`.\n- After: `{v['after_sha256']}`.\n")
appendix.append("\n## 13. Exact runtime crosswalk values\n\n")
for v in runtime:
    appendix.append("### " + v["item"] + "\n\n```json\n" + json.dumps(v, indent=2) + "\n```\n\n")
with (O / "REPORT.md").open("a") as f:
    f.write("".join(appendix))
save("SHA256SUMS", "".join(filehash(p) + "  " + str(p.relative_to(O)) + "\n"
                          for p in sorted(O.rglob("*")) if p.is_file() and p.name != "SHA256SUMS").encode())
archive = O / "RAHAL_P2.12_U2_INSPECTION_CLEANUP_SOURCE_AND_CHANGE_PACKAGE.zip"
with zipfile.ZipFile(archive, "x", zipfile.ZIP_DEFLATED) as z:
    for p in sorted(O.rglob("*")):
        if p.is_file() and p != archive:
            z.write(p, str(p.relative_to(O)))
with zipfile.ZipFile(archive) as z:
    if z.testzip():
        raise RuntimeError("ZIP integrity failure")
receipt = {"path": str(archive.relative_to(R)), "bytes": archive.stat().st_size, "sha256": filehash(archive)}
js("PACKAGE_RECEIPT.json", receipt)
print(json.dumps({"package": receipt, "files": inventory, "preservation": protection}, indent=2))
