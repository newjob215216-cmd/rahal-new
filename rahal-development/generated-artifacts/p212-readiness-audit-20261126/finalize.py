"""Finish the documentary audit package; only static reads and new output writes."""
from pathlib import Path
import hashlib
import json
import re
import subprocess
import zipfile

R = Path("/home/runner/workspace")
O = Path(__file__).resolve().parent
G = ["git", "--no-optional-locks", "-c", "core.fsmonitor=false",
     "-c", "core.untrackedCache=false", "-c", "diff.autoRefreshIndex=false"]


def hashfile(p):
    return hashlib.sha256(p.read_bytes()).hexdigest()


def save(name, obj):
    (O / name).write_text(json.dumps(obj, indent=2, ensure_ascii=False) + "\n")


def command(args, name):
    r = subprocess.run(args, cwd=R, capture_output=True)
    (O / (name + ".stdout")).write_bytes(r.stdout)
    (O / (name + ".stderr")).write_bytes(r.stderr)
    return {"command": args, "exit_code": r.returncode,
            "stdout": name + ".stdout", "stderr": name + ".stderr",
            "stdout_sha256": hashlib.sha256(r.stdout).hexdigest(),
            "stderr_sha256": hashlib.sha256(r.stderr).hexdigest()}


def readgit(*args):
    return subprocess.run(G + list(args), cwd=R, capture_output=True, check=True).stdout


refs = []
required_refs = [
    "attached_assets/Pasted--RAHAL-P2-12-U2-READINESS-AND-U4-NATIVE-QUALIFICATION-P_1795641428284.txt",
    "attached_assets/Pasted-RAHAL-P2-12-A40-22-U2-REMAINING-SOURCE-COMPLETION-AND-P_1795436970902.txt",
    "attached_assets/0_RAHAL_P2_12_V2_Preceding_Specification_Source_Bundle_17936513_1795270752452.md",
    "generated-artifacts/p212-a422/continuation-1795437101365848337/RAHAL_P2.12_A40.22_SOURCE_AND_CHANGE_PACKAGE.zip",
    "generated-artifacts/ci-candidate-publish-20261125/RAHAL_CI_CANDIDATE_PUBLICATION_SOURCE_AND_EVIDENCE.zip",
    "generated-artifacts/p212-a33/runtime-recovery-public-verifier/recovery.json",
    "generated-artifacts/p212-a33/owner-approved-executable/recovery.json",
    "generated-artifacts/p212-a33/canonical-support-compatibility/recovery.json",
    "generated-artifacts/p212-a34/final/runtime-identity-append.json",
    "generated-artifacts/p212-a361/round-final/receipt.json",
    "generated-artifacts/p212-a361/round-final/physical-catalog-backup.stdout",
    "generated-artifacts/p212-a422/continuation-1795437101365848337/build-results.json",
    "generated-artifacts/p212-a422/continuation-1795437101365848337/closure-state.json",
    "generated-artifacts/ci-candidate-publish-20261125/HOSTED_RESULTS.json",
    "generated-artifacts/ci-candidate-publish-20261125/NATIVE_BLOCKER_RECEIPT.json",
]
for name in required_refs:
    p = R / name
    refs.append({"path": name, "exists": p.exists(), "sha256": hashfile(p) if p.exists() else None,
                 "bytes": p.stat().st_size if p.exists() else None})
save("evidence-references.json", refs)
raw = O / "retained-evidence"
raw.mkdir(exist_ok=True)
for name in (
    "generated-artifacts/p212-a361/round-final/physical-catalog-backup.stdout",
    "generated-artifacts/p212-a33/canonical-support-compatibility/recovery.json",
    "generated-artifacts/ci-candidate-publish-20261125/HOSTED_RESULTS.json",
    "generated-artifacts/ci-candidate-publish-20261125/NATIVE_BLOCKER_RECEIPT.json",
):
    p = R / name
    (raw / (p.parent.name + "-" + p.name)).write_bytes(p.read_bytes())

# Preserve exact canonical runner/config snippets without any runtime invocation.
wire = json.loads((O / "qualification-wiring-map.json").read_text())
for p in sorted((R / ".qualification/phase4n24").glob("*")):
    if p.is_file() and p.suffix in (".cjs", ".md", ".ts"):
        wire.append({
            "path": str(p.relative_to(R)), "sha256": hashfile(p),
            "trigger": "Health Phase4N fixture/source preparation; no P2.12 dispatcher inferred",
            "entry_point": p.name, "runtime_selector": "See literal source anchors; not qualified",
            "source_anchors": [{"line": i, "source": line[:700]} for i, line in enumerate(p.read_text().splitlines(), 1)
                               if re.search(r"require|spawn|process\.|output|build|main|module.exports", line)][:100],
            "required_permissions": "Separate Health scope and execution authorization",
            "executed_during_audit": False, "qualification": "NOT APPLICABLE to P2.12 U4 proof",
        })
save("qualification-wiring-map.json", wire)

# Render the complete source inventories into report appendices.
report = O / "REPORT.md"
report_text = report.read_text()
if "### Appendix A — U2 closure matrix" in report_text:
    raise RuntimeError("Appendices already present; refusing duplicate report mutation")


def esc(s):
    return str(s).replace("|", "\\|").replace("\n", " ")


parts = []
mat = json.loads((O / "prerequisite-matrix.json").read_text())
for key, title in (("U2", "A — U2 closure matrix"), ("U4_prerequisites_only", "B — U4 prerequisite matrix")):
    parts.append(f"\n### Appendix {title}\n\n| Requirement | Status | Source/evidence | Exact blocker |\n|---|---|---|---|\n")
    for r in mat[key]:
        parts.append("| " + " | ".join(esc(r.get(k, "")) for k in ("requirement", "status", "evidence", "blocker")) + " |\n")
parts.append("\n### Appendix C — All 22 Safe Scratch Inspector requirements\n\n| # | Requirement | Status | Source | Finding |\n|---|---|---|---|---|\n")
for r in json.loads((O / "scratch-inspector-matrix.json").read_text()):
    p = r["source"]
    parts.append(f"| {r['id']} | {esc(r['requirement'])} | {r['status']} | {p['path']}:{p['line']} | {esc(r['finding'])} |\n")
parts.append("\n### Appendix D — H1–H20 exact traceability\n\n| ID | Recorded scope | Latest status evidence | Lane |\n|---|---|---|---|\n")
for r in json.loads((O / "h1-h20-traceability.json").read_text()):
    status = r.get("recorded_documentary_status", "NOT ESTABLISHED")
    refs_text = "; ".join(e["path"] for e in r["evidence"]) or r["scope_source"] + ":" + str(r["line"])
    parts.append(f"| {r['id']} | {esc(r['scope'])} | {esc(status)}; {refs_text} | Separate Health continuity |\n")
parts.append("\n### Appendix E — Current local/external/authority blockers\n\n| ID | Classification | Current source | Historical hash still matches? | Remaining impact |\n|---|---|---|---|---|\n")
for r in json.loads((O / "remaining-blockers.json").read_text()):
    parts.append(f"| {r['id']} | {r['classification']} | {r['source']}:{r['current_line']} | {r['current_source_hash_matches']} | {esc(r['remaining'])} |\n")
guard = json.loads((O / "guard-catalog-inventory.json").read_text())
parts.append("\n### Appendix F — Exact 21 existing SQL drafts / invariant mapping\n\nThese are source-bound drafts, **not approved or installed operational SQL**. Every `approved_definition_sha256` remains null. Full 27-denial inventory and 28 historical proposal dispositions are in the machine-readable Guard inventory. All SQL below is text only, never executed.\n")
for c in guard["exact_existing_drafts"]:
    parts.append(f"\n#### `{c['name']}`\n\n")
    parts.append(f"- Table: `{c['table']}`; timing: `{c['timing']}`; event: `{c['event']}`; WHEN: `{c.get('when')}`.\n")
    parts.append(f"- Invariant `{c['requirement']}`: {c['invariant']}\n")
    parts.append(f"- Definition SHA-256 (draft, not approved): `{c['sha256']}`.\n")
    parts.append(f"- Proposed disposition: `{c['disposition']}`; accepted retain/replace/drop: **NOT ESTABLISHED**.\n")
    parts.append(f"- Source: {c['source']}; {c['sourceBinding']['path']} SHA-256 `{c['sourceBinding']['sha256']}`; current bytes match: {c['current_source_binding_matches']}.\n")
    parts.append(f"\n```sql\n{c['sql']}\n```\n")
parts.append("\n### Appendix G — Exact expected physical catalog mapping\n\nThe machine-readable catalog additionally includes all ordered declarations, generated expression source, complete CHECK blocks, SQL generator source and comparison source. These mappings are source definitions, not observed database state.\n")
cat = json.loads((O / "physical-catalog-inventory.json").read_text())
for t in cat["tables_expanded"]:
    parts.append(f"\n#### Table `{t['table']}` — ordered columns\n\n| cid | Name | Type | PK | Generated | Exact declaration/expression source |\n|---|---|---|---|---|---|\n")
    for c in t["columns"]:
        parts.append(f"| {c['cid']} | {c['name']} | {c['declared_type']} | {c['primary_key']} | {c['generated']} | {esc(c['declaration'])} |\n")
parts.append("\n#### Explicit indexes\n\n| Name | Table | Ordered keys | Unique | Partial predicate |\n|---|---|---|---|---|\n")
for c in cat["explicit_indexes_expanded"]:
    parts.append(f"| {c['name']} | {c['table']} | {', '.join(c['columns'])} | {c['unique']} | {esc(c['where'])} |\n")
parts.append("\n#### Autoindexes\n\n| Name | Table | Key |\n|---|---|---|\n")
for c in cat["autoindexes_expanded"]:
    parts.append(f"| {c['name']} | {c['table']} | {', '.join(c['columns'])} |\n")
parts.append("\n#### Foreign keys\n\nAll source actions are NO ACTION on UPDATE/DELETE; BINARY collation. Timing declarations are not COMMIT execution receipts.\n\n| Child table / ordered columns | Parent table / ordered columns | Parent key | Timing |\n|---|---|---|---|\n")
for c in cat["foreign_keys_expanded"]:
    parts.append(f"| {c['table']} ({', '.join(c['columns'])}) | {c['parent']} ({', '.join(c['parent_columns'])}) | {c['parent_key']} | {c['timing']} |\n")
parts.append("\n### Appendix H — Current test files and exact static declarations\n\nThese declarations were not executed. Template names retain their expressions; runtime expansion and current per-case result counts are NOT ESTABLISHED, not zero. See the JSON matrices for inputs/runtime/environment/currentness and every required unrun scenario.\n")
for t in json.loads((O / "test-source-inventory.json").read_text()):
    parts.append(f"\n#### `{t['path']}`\n\nSHA-256 `{t['source_sha256']}`; current qualification **NOT RUN**.\n\n```text\n")
    for c in t["test_declarations"]:
        parts.append(f"{c['line']}: {c['declaration']}\n")
    parts.append("```\n")
parts.append("\n### Appendix I — Historical compile-option observation\n\nHistorical A36.1 observation, not a newly approved set and not currently loaded. Compact JSON SHA-256 matches source assertion `152c89a47848df7dab9621b7a710ab1ae84319aac5fb1060ccc53b07b60ed139`.\n\n```text\n")
eng = json.loads((O / "historical-engine-evidence.json").read_text())
parts.extend(x + "\n" for x in eng["cases"][0]["compileOptions"])
parts.append("```\n")
report.write_text(report_text + "".join(parts))

# Verification here is file/Git preservation only, not a test harness or build.
commands = []
for p in sorted(O.glob("source-part-*.json")):
    commands.append(command(["python3", "-B", "scripts/rahal_source_manifest.py", "verify", "--manifest", str(p)],
                            p.stem + "-verify"))
commands.append(command(G + ["diff", "--check"], "git-diff-check"))
commands.append(command(["sha256sum",
    "generated-artifacts/p212-a33/runtime-recovery-public-verifier/runtime/node-v26.13.0-linux-x64/bin/node",
    "/nix/store/55byk2fn6548ni8ibgd2dyzpmk4z180w-gcc-12.2.0-lib/lib/libatomic.so.1"], "runtime-file-digests"))
commands.append(command(G + ["ls-remote", "--symref", "origin", "HEAD", "refs/heads/main",
                             "refs/heads/chore/dev-workspace-auth-hardening"], "remote-final"))
save("audit-read-commands.json", commands)
before = json.loads((O / "baseline.json").read_text())
after = {
    "workspace": str(R), "branch": readgit("branch", "--show-current").decode().strip(),
    "head": readgit("rev-parse", "HEAD").decode().strip(), "tree": readgit("rev-parse", "HEAD^{tree}").decode().strip(),
    "status": readgit("status", "--porcelain=v1").decode(),
    "staged_entries_sha256": hashlib.sha256(readgit("ls-files", "--stage", "-z")).hexdigest(),
    "index_sha256": hashfile(R / ".git/index"),
    "staged_diff_sha256": hashlib.sha256(readgit("diff", "--cached", "--binary", "--no-ext-diff", "--no-textconv")).hexdigest(),
    "working_diff_sha256": hashlib.sha256(readgit("diff", "--binary", "--no-ext-diff", "--no-textconv")).hexdigest(),
    "untracked": readgit("ls-files", "--others", "--exclude-standard", "-z").decode().split("\0")[:-1],
}
sources = json.loads((O / "inspected-source-index.json").read_text())
changed = [p for p, v in sources.items() if hashfile(R / p) != v["sha256"]]
save("preservation.json", {
    "before": before, "after": after, "git_identity_and_index_equal": before == after,
    "directly_inspected_source_changed": changed,
    "remote_refs_unchanged": (O / "remote-refs.txt").read_bytes() == (O / "remote-final.stdout").read_bytes(),
    "source_manifest_verification_exit_codes": [c["exit_code"] for c in commands[:2]],
    "written_paths": "Only this new Git-ignored audit directory; no existing evidence overwritten",
    "prohibited_operations_performed": [],
    "native_runtime_executed": False, "sqlite_opened": False, "tests_executed": False,
})
# The known historical references must remain exactly unchanged during the audit.
drift = [v["path"] for v in refs if v["exists"] and hashfile(R / v["path"]) != v["sha256"]]
save("historical-preservation.json", {"changed": drift, "status": "PASS" if not drift else "FAIL"})
if before != after or changed or drift or any(c["exit_code"] != 0 for c in commands):
    raise RuntimeError("Preservation/read verification failed; do not deliver success")

missing_lines = []
for p in O.glob("*matrix.json"):
    try:
        json.loads(p.read_text())
    except ValueError as e:
        missing_lines.append((str(p), str(e)))
save("deliverable-consistency.json", {
    "json_parse_failures": missing_lines,
    "catalog_counts": cat["counts_from_static_calls"],
    "current_source_qualification_claimed": False,
    "historical_catalog_stdout_digest_matches": eng["stdout_digest_matches_receipt"],
    "historical_catalog_recorded_input_count": len(eng["binding_comparison"]),
    "historical_catalog_current_matching_input_count": sum(x["matches"] for x in eng["binding_comparison"].values()),
    "runtime_executed": False, "test_harness_executed": False,
})
lines = []
for p in sorted(O.rglob("*")):
    if p.is_file() and p.name not in ("SHA256SUMS", "PACKAGE_RECEIPT.json") and p.suffix != ".zip":
        lines.append(hashfile(p) + "  " + str(p.relative_to(O)) + "\n")
(O / "SHA256SUMS").write_text("".join(lines))
zpath = O / "RAHAL_P2.12_U2_READINESS_U4_PREREQUISITE_AUDIT.zip"
with zipfile.ZipFile(zpath, "x", zipfile.ZIP_DEFLATED) as z:
    for p in sorted(O.rglob("*")):
        if p.is_file() and p != zpath and p.name != "PACKAGE_RECEIPT.json":
            z.write(p, str(p.relative_to(O)))
with zipfile.ZipFile(zpath) as z:
    bad = z.testzip()
    if bad:
        raise RuntimeError(bad)
save("PACKAGE_RECEIPT.json", {"path": str(zpath.relative_to(R)), "bytes": zpath.stat().st_size,
                             "sha256": hashfile(zpath), "members_manifest": "SHA256SUMS"})
print(json.dumps({"package": json.loads((O / "PACKAGE_RECEIPT.json").read_text()),
                  "preservation": before == after, "manifest_verifications": [c["exit_code"] for c in commands[:2]],
                  "historical_inputs_compared": len(eng["binding_comparison"]),
                  "historical_input_matches": sum(x["matches"] for x in eng["binding_comparison"].values()),
                  "option_count": len(eng["cases"][0]["compileOptions"])}, indent=2))
