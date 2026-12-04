"""Package actual coordination/audit evidence; no source execution claims."""
import hashlib
import json
import zipfile
from pathlib import Path

OUT = Path(__file__).resolve().parent
sha = lambda b: hashlib.sha256(b).hexdigest()
def save(name, obj):
    with (OUT / name).open("x") as f:
        json.dump(obj, f, indent=2)
        f.write("\n")

before = json.loads((OUT / "before-identity.json").read_text())
after = json.loads((OUT / "after-identity.json").read_text())
prior = json.loads((OUT / "before-source-manifest.json").read_text())
current = json.loads((OUT / "after-source-manifest.json").read_text())
source_changes = [n for n in sorted(set(prior["files"]) | set(current["files"]))
                  if prior["files"].get(n) != current["files"].get(n)]
same = {}
for field in ("branch", "head_commit", "head_tree", "index_sha256", "working_tree_status_porcelain"):
    same[field] = before[field] == after[field]
for suffix in ("refs.txt", "graph.txt", "index-entries.bin", "index-flags.txt",
               "staged.diff", "working.diff", "untracked.bin", "skills.json"):
    same[suffix] = (OUT / ("before-" + suffix)).read_bytes() == (OUT / ("after-" + suffix)).read_bytes()
assert all(same.values()) and not source_changes
assert after["working_tree_status_porcelain"] == ""
save("PRESERVATION.json", {
    "entry": before, "exit": after, "comparisons": same,
    "eligibleSourceFiles": len(current["files"]), "sourceChanges": source_changes,
    "allEightSkillMirrors": "BYTE_IDENTICAL",
    "sourceExecution": "NOT_STARTED",
    "gitWrites": "NOT_PERFORMED", "remoteCalls": "NOT_PERFORMED",
    "actorLaunches": "NOT_PERFORMED", "sqliteOpens": "NOT_PERFORMED",
    "tests": "NOT_RUN_READ_ONLY_AUDITS",
    "metadataOutputs": "Ignored coordinator evidence and four task plan files only",
    "acceptance": "NOT_CLAIMED"})
streams = [
    ("R3", "#18", "rahal-u2-r3-isolated-dispatch.md", "r3-dispatch-audit.md",
     ["Missing candidate-to-test trace"], ["Exact Owner decisions for 76 definitions", "Permit DELETE name conflict"]),
    ("R4-A", "#19", "rahal-u2-r4a-isolated-dispatch.md", "r4a-dispatch-audit.md",
     ["Six-term allocation/lifetime decomposition", "Simultaneous-live and cross-actor maxima"],
     ["Exact pinned runtime/allocator/SQLite binding maxima and release proofs"]),
    ("R4-B", "#20", "rahal-u2-r4b-isolated-dispatch.md", "r4b-dispatch-audit.md",
     ["Topology/sidecar and cleanup fixture evidence", "Correlated state validation", "17-stage evidence classification"],
     ["A22", "Authenticated runtime authority", "Protected production integration outside this allowlist"]),
    ("R5", "#21", "rahal-u2-r5-isolated-dispatch.md", "r5-dispatch-audit.md",
     ["Legacy/incompatible preservation cases", "Original file identity/metadata witness"],
     ["Final physical Guard set blocked by R3", "Trusted source/Scratch handoff blocked by R4"]),
]
matrix = []
for label, ref, plan, audit, gaps, deps in streams:
    content = (Path(".local/tasks") / plan).read_bytes()
    target = OUT / "task-plans" / plan
    target.parent.mkdir(exist_ok=True)
    with target.open("xb") as f:
        f.write(content)
    matrix.append({"stream": label, "task": ref, "planSHA256": sha(content),
                   "auditSHA256": sha((OUT / "audits" / audit).read_bytes()),
                   "entryHead": before["head_commit"], "exitHead": after["head_commit"],
                   "sourceDiff": "NONE_READ_ONLY_AUDIT", "testReceipt": "NOT_RUN",
                   "sourceState": "NOT_STARTED", "testState": "NOT_RUN",
                   "acceptanceState": "OPEN_NOT_ACCEPTED",
                   "independentLocalWork": gaps, "residualDependencies": deps})
save("STREAM_RESIDUAL_MATRIX.json", matrix)
report = """# U2 parallel dispatch — completed audit and isolation preparation

Four independent read-only local audits completed. Four isolated source-execution tasks were proposed, not started. This is not a source-change delivery, test verification, gate acceptance or integrated qualification.

## Baseline
Live branch: chore/dev-workspace-auth-hardening.
HEAD: 72942907cb570a321de6f1908c85ea26817ce6bc.
Parent: 41720ed98c741922091dd8bc765d536597bd3ad6.
Tree: a0276a76330fe0941e46908570bc918038e7d804.
Index SHA-256: 707db9623be310f508eab74589e7305d2f84d81e4d7a3f3949866c289908c5cc.
Entry and exit working trees are clean. The parent is the previous package HEAD.
All 4,777 eligible source entries match the previous R4 delivery. No archive was restored.
Full entry/exit identities, refs, graph, staged entries/flags, raw diffs, manifests, source before-images and Umbrella fingerprints are included.

## Historical package verification
The three exact dispatch ZIP hashes were recomputed locally; CRC and all member hashes passed:
R4 early A22: 945 members, 943 manifest entries.
R3: 122 members, 121 manifest entries.
R5: 977 members, 975 manifest entries.
No remote evidence was refreshed or inferred.

## Execution and permission
See CAPABILITIES.md for official documentation and the distinction between isolated platform task agents and local subagents. Local subagents were read-only only. No task agent has been started by the coordinator; use isolated/background task execution, never Build here for these four tasks. Isolation and no-commit compliance must be checked again at each task's entry before source writes.
The Owner's bounded parallel dispatch governs over the older direct-Main rule for these streams. No source diff may be consumed by siblings or applied to Main before central review. Source-changing streams must be sequential in separately isolated copies if simultaneous isolation cannot be verified.

## Findings
The four complete audit reports and per-stream residual matrix are included, without treating their summaries as acceptance:
- R3 needs exact candidate-to-test/evidence tracing; 75 missing approvals and the Permit name conflict remain.
- R4-A has no proved whole-engine maximum-live bound; all six categories remain explicit unknowns.
- R4-B has independent topology, state and cleanup evidence work; protected production integration and authenticated runtime proof remain open.
- R5 retains the prior six-edge source hash; legacy/incompatible preservation and full original metadata witnesses remain local work.

## Checks and failures
No application, fixture, SQLite, native, TypeScript or acceptance test ran in these read-only audits.
Source and Git preservation were checked using the existing snapshot tool and read-only Git options; all eight skill mirrors match.
The first archive verifier failed because it incorrectly assumed every archive had SHA256SUMS.json. R3 supplies SHA256SUMS. Raw failure logs and the original script are preserved; a new format-aware reconciliation script verified the original manifests without modifying archives. This is a CONFIRMED evidence-harness failure, not a product/test failure.
An activity-note call initially exceeded the board's 40-item limit; it was rejected without an entry. Old closed items were trimmed and the note was then recorded. No product or test result was affected.

## Preservation and gate states
No eligible source, Main application code, Production, Git state, live data, runtime configuration or historical receipt was changed.
Only ignored coordinator evidence and four task plan metadata files were added.
No stage/commit/push/pull/merge/reset/restore/rebase/switch, hosted CI, deployment, migration, provider operation, SQLite open or actor launch occurred.
U1 CLOSED; R3/R4/R5/F02/U2 OPEN; U3/U4 INACTIVE.
Application admission CLOSED; native materialization REFUSED; capacity NOT_RESERVED; accounting.complete=false.
Source-changing execution and its source diffs/test receipts remain pending isolated task selection and isolation verification. Do not mislabel these audit results SOURCE COMPLETE or TEST VERIFIED.
"""
with (OUT / "REPORT.md").open("x") as f:
    f.write(report)
files = sorted(p for p in OUT.rglob("*") if p.is_file() and p.suffix != ".zip"
               and p.name not in ("SHA256SUMS.json", "DELIVERY.json"))
sums = {str(p.relative_to(OUT)): sha(p.read_bytes()) for p in files}
save("SHA256SUMS.json", sums)
archive = OUT / "RAHAL_U2_PARALLEL_DISPATCH_AUDITS_AND_BASELINE.zip"
with zipfile.ZipFile(archive, "x", zipfile.ZIP_DEFLATED) as z:
    for p in files + [OUT / "SHA256SUMS.json"]:
        z.write(p, str(p.relative_to(OUT)))
with zipfile.ZipFile(archive) as z:
    assert z.testzip() is None
    assert all(sha(z.read(n)) == h for n, h in sums.items())
delivery = {"path": str(archive), "sizeBytes": archive.stat().st_size,
            "sha256": sha(archive.read_bytes()), "verifiedManifestEntries": len(sums),
            "kind": "READ_ONLY_AUDITS_AND_COORDINATION_NOT_SOURCE_IMPLEMENTATION"}
save("DELIVERY.json", delivery)
print(json.dumps(delivery, indent=2))
