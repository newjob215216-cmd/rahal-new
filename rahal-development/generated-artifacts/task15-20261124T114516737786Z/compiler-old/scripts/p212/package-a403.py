"""Package exact A403 source, full diff and populated evidence; never a PASS.
Run after a successful focused receipt. No Git mutation or service operation.
"""
import csv
import hashlib
import json
import os
from pathlib import Path
import shutil
import subprocess
import sys
import time
import zipfile

ROOT = Path(__file__).resolve().parents[2]
BASE = ROOT / "generated-artifacts/p212-a403"
QUAL = (ROOT / sys.argv[1]).resolve()
assert QUAL.is_relative_to(BASE) and (QUAL / "receipt.json").is_file()
OUT = BASE / ("source-delivery-" + str(time.time_ns()))
OUT.mkdir(parents=True, exist_ok=False)
ENV = {"PATH": os.environ["PATH"], "HOME": str(ROOT), "LANG": "C", "LC_ALL": "C",
       "GIT_PAGER": "cat", "PAGER": "cat", "GIT_OPTIONAL_LOCKS": "0", "TERM": "dumb"}

def sha(p):
    return hashlib.sha256(Path(p).read_bytes()).hexdigest()

def write(name, obj):
    target = OUT / name
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_text(obj if isinstance(obj, str) else json.dumps(obj, indent=2) + "\n")

def git(*args):
    return subprocess.check_output(["git", "--no-pager", *args], cwd=ROOT, env=ENV, text=True)

def table(name, rows):
    assert rows
    with (OUT / name).open("w", newline="") as f:
        w = csv.DictWriter(f, fieldnames=list(rows[0]))
        w.writeheader()
        w.writerows(rows)

baseline = json.loads((BASE / "baseline/receipt.json").read_text())
receipt = json.loads((QUAL / "receipt.json").read_text())
assert receipt["allCommandsSucceeded"] and receipt["sourceStable"]
node = ROOT / "generated-artifacts/p212-a33/runtime-recovery-public-verifier/runtime/node-v26.13.0-linux-x64/bin/node"
nenv = {**ENV, "LD_LIBRARY_PATH": "/nix/store/55byk2fn6548ni8ibgd2dyzpmk4z180w-gcc-12.2.0-lib/lib"}
source = json.loads(subprocess.check_output([str(node), "--input-type=module", "-e",
    "import{sourceIdentity}from'./scripts/p212/source-identity.mjs';console.log(JSON.stringify(sourceIdentity()))"],
    cwd=ROOT, env=nenv, text=True))
assert source == receipt["source"]
assert git("rev-parse", "HEAD").strip() == baseline["head"]
assert git("branch", "--show-current").strip() == baseline["branch"]
assert not git("diff", "--cached", "--name-status")
assert subprocess.run(["git", "--no-pager", "merge-base", "--is-ancestor", "cfe730", "HEAD"],
                      cwd=ROOT, env=ENV).returncode == 0
preservation = {}
for kind in ["protected", "health", "historical"]:
    rows = json.loads((BASE / ("baseline/" + kind + "-preservation.json")).read_text())
    for row in rows:
        assert sha(ROOT / row["path"]) == row["expected"], (kind, row["path"])
    preservation[kind] = {"count": len(rows), "allExact": True}
    write(kind + "-preservation.json", rows)
write("preservation.json", preservation)
changed = []
for line in git("diff", "--name-status", "--no-renames").splitlines():
    status, file = line.split("\t")
    changed.append({"status": status, "path": file})
for file in git("ls-files", "--others", "--exclude-standard").splitlines():
    changed.append({"status": "A", "path": file})
changed.sort(key=lambda r: r["path"])
assert changed and all(r["path"].startswith(("artifacts/rahal/lib/rawEvidence/persistence/", "scripts/p212/"))
                       for r in changed)
assert all(baseline["source"]["files"].get(p) == h
           for p, h in source["files"].items()
           if p not in {r["path"] for r in changed})
diff = git("diff", "--full-index", "--binary", "--no-ext-diff")
for row in changed:
    if row["status"] == "A":
        p = subprocess.run(["git", "--no-pager", "diff", "--no-index", "--full-index", "--binary",
                            "--", "/dev/null", row["path"]], cwd=ROOT, env=ENV,
                           text=True, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
        assert p.returncode == 1 and not p.stderr
        diff += p.stdout
write("full-unified.diff", diff)
write("changed-files.json", changed)
write("exact-name-status.txt", "".join(r["status"] + "\t" + r["path"] + "\n" for r in changed))
write("tracked-diff-stat.txt", git("diff", "--stat"))
write("source-manifest.json", source)
write("baseline-final-binding.json", {"baselineSHA256": baseline["source"]["sha256"],
      "reviewedA402SHA256": baseline["reviewedSource"], "finalSHA256": source["sha256"],
      "qualificationSHA256": receipt["source"]["sha256"], "qualificationBindingExact": True,
      "branch": baseline["branch"], "head": baseline["head"],
      "reviewedCheckpointWasAncestor": True, "descendantSourceDeltaAtStart": baseline["descendantDelta"]})

native = [json.loads(line) for line in (QUAL / "native-changed-path-regression.log").read_text().splitlines()
          if line.startswith("{")]
terms = {r["term"]: r for r in native if r["event"] == "a403-term"}
assert len(terms) == 25
with (QUAL / "inventory/r3-25-by-8.csv").open() as f:
    r3 = list(csv.DictReader(f))
for row in r3:
    term = terms[row["term"]]
    assert source["files"][term["source"]] == term["sha256"] == row["sourceSHA256"]
    row["compiledPayloadHintBytes"] = term["payloadHint"] or "UNKNOWN"
    row["hintIsWholeResourceBound"] = False
assert len(r3) == 200
table("r3-25-by-8.csv", r3)
for file in ["original-839-dispositions.csv", "original-839-dispositions.json",
             "live-site-dispositions.csv", "coverage.json", "inventory.json", "source-bindings.h"]:
    shutil.copyfile(QUAL / ("inventory/" + file), OUT / file)
coverage = json.loads((OUT / "coverage.json").read_text())
assert coverage["originalRowsAccounted"] == 839 and not coverage["semanticReviewComplete"]

pfx = "artifacts/rahal/lib/rawEvidence/persistence/"
r5 = []
items = [
    ("MAIN", "catalog.sqlite", "inspectionLeaseA27.node.c:create_preflight40 / Guardian engine_native_create402",
     "Guardian native create; versioned copy selector; cleanup callback remains unavailable", "R40 plan dimensions and all-reference proof incomplete"),
    ("WAL", "catalog.sqlite-wal", "inspectionLeaseA27.node.c:create_preflight40 / Guardian engine_native_create402",
     "Guardian native create; versioned copy selector; cleanup callback remains unavailable", "R40 plan dimensions and all-reference proof incomplete"),
    ("SHM", "catalog.sqlite-shm", "inspectionLeaseA27.node.c:create_preflight40 / Guardian engine_native_create402",
     "Canonical request selected; unsupported open/mmap mutations refused", "Full SQLite SHM/VFS/locking/mapping integration absent"),
    ("SQLITE_TEMP", "catalog.sqlite-journal (rollback selector only)", "inspectionLeaseA27.node.c:create_preflight40",
     "Rollback name routed; alternate/temp/O_TMPFILE/openat creators refused", "General temp/VFS routes and finite plan absent"),
    ("WORKER_FILES", "NO_APPROVED_FIXED_LEAF", "runtimeReceiptA29.node.ts / r403_sites[WORKER_FILES]",
     "No admitted Worker profile or Owner category grant; unknown syscall creators refused",
     "Actual reserved traced Worker producer absent; direct/legacy routes unproven"),
    ("SCRATCH", "rahal-v2-stage-<nativeOwnerPID>-native", "inspectionGuardianA27.node.c:engine_scratch403",
     "Native holds; durable intent; Guardian mkdir/pin/register; r403_namespace_bind",
     "Authenticated local metadata allocator and provider contract unavailable; positive path unqualified"),
    ("REGISTRY", ".a30-scratch-registry exact V2 payload; journal-owned physical regions", "scratchRegistryA30.node.h:registry_save30 / engine_registry_write403",
     "Production writer uses preallocated journal regions, no old temp O_CREAT/rename; readonly recovery",
     "Reserved provisioning and real all-reference lifecycle not qualified"),
    ("CLEANUP_JOURNAL", ".a403-journal-<namespaceID>-{0,1}", "bootstrapJournalA403.node.h:r403_bootstrap_provision",
     "R39 before physical create; separate pinned storage roots; durable paired snapshots; partial recovery refuses fallback",
     "Native local allocator and authenticated external reservation/release missing"),
    ("RECOVERY", ".a27-inspection.quarantine / Source-control lock", "inspectionLeaseA27.node.c:guarded_acquire / Guardian A403_PRELEASE_SOURCE_CONTROL",
     "Pre-lease RPC and verifier before retained acquire; plain ACK cannot grant source-control writes",
     "Authenticated pre-lease source-control contract unimplemented; not a functional positive path"),
    ("OTHER", "NO_APPROVED_FIXED_LEAF", "runtimeReceiptA29.node.ts / r403_sites[OTHER]",
     "No Owner category grant; selected engine refused; unreviewed syscalls default-denied",
     "Post-trace diagnostic producer remains outside qualified closure; actual admitted producer absent"),
]
for category, leaf, caller, flow, missing in items:
    r5.append({"category": category, "canonicalLeafOrRegion": leaf, "realCallerOrMissingCaller": caller,
      "sourceImplementation": flow, "remaining": missing, "positiveProductionQualification": False,
      "guestReservation": "NOT_ESTABLISHED", "providerReservation": "NOT_ESTABLISHED",
      "providerRelease": "NOT_ESTABLISHED", "allReferenceCleanup": "UNPROVED",
      "guardianSHA256": source["files"][pfx + "inspectionGuardianA27.node.c"],
      "nativeBootstrapSHA256": source["files"][pfx + "bootstrapJournalA403.node.h"],
      "status": "OPEN_REFUSED_NOT_PASS"})
assert len(r5) == 10
table("r5-ten-category-production-call-map.csv", r5)
runtime = [
    ("Owner", "Pre-lease native RPC before retained lock/marker effects; plain ACK rejected", "Positive authenticated source-control and actor lifecycle unavailable"),
    ("Guardian", "Whole source envelope before all main modes; native namespace/journal flow compiled", "R3/metadata/provider positive admission unavailable"),
    ("Broker", "Exact V2 registry payload persisted in bounded native journal regions", "Complete all-reference recovery/release unavailable"),
    ("Worker", "Unknown resource syscalls denied; dynamic/COW image remains refused", "Actual independently qualified Worker profile absent"),
    ("Inherited descriptors", "Pinned five-FD bootstrap retained; operation selectors gain namespace/source/dimension binding",
     "Full actor/OFD lifetimes unproved; legacy FD20 child code remains behind pre-fork refusal"),
    ("Loader", "Native build catalog chooses source hash/format and exact build root", "Trusted preload, approved complete execution graph and tamper resistance unproved"),
    ("DSO / mapping", "Existing exact-backing checks preserved; no normalization", "Retained file device 0:122 vs VMA device 0:114 remains refusal"),
    ("Memory COW", "Fork/clone, private writable mmap, remap and unreviewed syscalls refused", "UFFD EPERM unchanged; not retried"),
    ("Provider disk COW", "Independent authenticated provider contract still required", "No real receipt, client, trust key or release authority supplied"),
]
table("runtime-mapping-matrix.csv", [{"area": a, "sourceProgress": b, "unresolved": c,
      "status": "OPEN_NOT_PASS", "sourceSHA256": source["sha256"]} for a, b, c in runtime])

historical = ROOT / "generated-artifacts/p212-a402/final-source-delivery"
for name in ["retained-a40-catalog-object-matrix.csv", "retained-a40-catalog-foreign-key-matrix.csv"]:
    shutil.copyfile(historical / name, OUT / name)
write("catalog-evidence-binding.json", {"status": "RETAINED_NOT_RERUN",
      "objectRows": sum(1 for _ in csv.DictReader((OUT / "retained-a40-catalog-object-matrix.csv").open())),
      "foreignKeyRows": sum(1 for _ in csv.DictReader((OUT / "retained-a40-catalog-foreign-key-matrix.csv").open())),
      "note": "Historical populated catalog evidence, not new A403 integrated acceptance."})
write("platform-contract-request.md", """# Platform storage contract request — prepared, NOT submitted
No approved endpoint, authentication method, trust key or signed reserve/release evidence is configured.
Current Agent support capability cannot submit tickets. The new official-docs query returned no relevant
pages; this does NOT prove an API does not exist.

Required: authoritative workspace/volume identity; pre-write per-category byte, metadata, inode and
directory-entry reservation/query; COW/snapshot/replica amplification; renewal, idempotency, failure
recovery and independently authenticated release; signing-key distribution and rotation, canonical
signed encoding, freshness/replay checks; exact relationship of guest fallocate to remote/COW storage.
Also required: an authenticated native guest metadata allocator / pre-reserved pool and the real
pre-lease Source-control capability. POSIX file allocation is not external capacity reservation.
No network client, key, certificate, reservation receipt or release receipt has been invented.
""")
gates = receipt["gates"]
write("gates.json", gates)
write("remaining-blockers.json", {
    "sourceComplete": False, "A403Complete": False, "U2Closed": False,
    "blockers": [
      "Real authenticated provider reserve/release contract and client unavailable; request NOT submitted.",
      "Native guest metadata allocator / authenticated pre-lease Source-control capability unavailable.",
      "839 rows accounted with explicit rejection/work dispositions; semantic finite-bound and every-site native enforcement review incomplete.",
      "Full Node/V8/libc/SQLite/kernel/stack/bootstrap/actor/retainer costs and phase-overlap proof incomplete.",
      "General SQLite VFS, actual admitted Worker/OTHER producers and all-reference lifecycle incomplete.",
      "Trusted preload, approved execution graph, DSO/OFD/actor lifetimes and exact mapped backing unresolved.",
      "Existing mapping file device 0:122 vs VMA device 0:114 and unchanged UFFD EPERM remain refusals.",
      "Mandatory integrated acceptance NOT RUN: source incomplete; no U3/U4 activation."
    ]})
write("report.md", f"""# A40.3 source checkpoint — NOT complete, U2 OPEN

## Identity and preservation
Branch: {baseline['branch']}
HEAD: {baseline['head']} (preserved legitimate descendant; reviewed checkpoint is an ancestor).
Baseline source: {baseline['source']['sha256']}
Final and focused-qualification source: {source['sha256']}
Changed source files: {len(changed)}. All are in the private persistence or P2.12 engineering scripts.
Protected: {preservation['protected']['count']}; Health: {preservation['health']['count']};
historical evidence: {preservation['historical']['count']}; every retained hash matched.
No commit, push, history operation, migration, deployment, API restart, configuration change,
live database/R2 access or Main promotion was invoked.

## Actual source changes
- Separate pinned bootstrap journal and actual Scratch capabilities; actual Guardian provision/create/
  pin/register/bind call chain. Same-mount and exact child-edge checks, never stage/Scratch inode equality.
- Native R39 reservations before physical journal/namespace effects. Independent authenticated local
  metadata and provider proofs remain required. No production positive reservation was demonstrated.
- Durable pre-mkdir intent, per-record namespace/Owner/source/category/generation binding, versioned
  namespace/source/dimension operation selectors, bounded static journal workspace.
- Registry V2 bytes persisted through the journal's independently charged reserved regions.
  Read-only paired recovery returns quarantine inventory; partial/torn state cannot fall back to FREE.
- Guardian canonical path/category/site validation before file effects. Additional mutation APIs,
  unsupported creators and non-main-thread writes refused. This is NOT a complete SQLite VFS.
- Private pre-lease capability verification precedes retained acquisition; an unauthenticated ACK
  cannot authorize Source lock/marker writes. No real pre-lease capability/client is installed.
- Removed syscall default-allow: unknown calls and unreserved read-only resource operations refused.
  Tiny bootstrap/static-exit exceptions are NOT whole-engine actor admission.
- Genuine native source catalog now fixes source hashes/formats/build-root identity. Caller selection,
  trusted preload, complete executable allowlist and hook tamper resistance remain unproved.

## Focused evidence and explicit limits
All {len(receipt['commands'])} recorded changed-path commands succeeded, runtime hashes were verified
before and after with Python and sha256sum, ELF identity recorded, and qualification source was stable.
The native test's successful child-edge check is structural ONLY: journalReady/metadataReserved
remained false without authority. No provider receipt or production namespace was created.
Private socket tests cover both explicit refusal and an unauthenticated generic ACK: no Source entries.
Native catalog tests exercised actual N-API and rejected caller hash override, foreign root and fake cap.
Actual libatomic mapping lines are retained; file/VMA identity is NOT normalized into exact backing proof.

839 original rows and {coverage['liveSites']} live sites have populated rejection/work dispositions.
This is NOT 839 completed semantic reviews or accepted finite resource proofs; accepted resource
dispositions remain zero. The populated 25×8 matrix remains finite=false with explicit refusal routes.
Mandatory integrated acceptance was NOT run because production source integration remains incomplete.
The retained catalog matrices were not rerun or relabelled as A403 acceptance.

## Historical failure disclosure
The A40.2 auxiliary inventory rerun at generated-artifacts/p212-a402/qualification-final/receipt.json
failed with EEXIST. It remains unchanged. That failure does not invalidate the separate 17 successful
A40.2 scoped checks. Every A403 attempt also has its own retained directory and receipt.
The first A403 attempt failed the strict compiler's path-truncation check; the path is now bounded
before creation. A later attempt passed five builds, native regressions and the native catalog load,
then exposed the lease addon's GNU2 TLS loader incompatibility. Its receipt, exact source archive
and debug loader error remain retained. The source build now selects the traditional GNU TLS
dialect for this addon; it does not replace the approved executable or support library.

## Gates
U1=CLOSED; U2=OPEN; U3/U4=NOT_ACTIVATED; applicationAdmission=CLOSED;
nativeMaterialization=REFUSED; capacityStatus=NOT_RESERVED; accounting.complete=false.
See remaining-blockers.json for unfinished SOURCE work as well as environmental/contract blockers.
This report is not an implementation gate PASS or a claim that A40.3 is complete.
""")

archive_old = historical / "A402-complete-source-and-evidence.zip"
assert sha(archive_old) == baseline["archiveSHA256"]
archive = OUT / "A403-complete-source-and-evidence.zip"
with zipfile.ZipFile(archive, "w", compression=zipfile.ZIP_DEFLATED, compresslevel=6) as z:
    for file in source["files"]:
        assert sha(ROOT / file) == source["files"][file]
        z.write(ROOT / file, "complete-source/" + file)
    for row in changed:
        z.write(ROOT / row["path"], "changed-source/" + row["path"])
    for file in sorted(OUT.iterdir()):
        if file != archive and file.is_file():
            z.write(file, "delivery/" + file.name)
    for file in sorted(BASE.rglob("*")):
        if file.is_file() and not file.is_relative_to(OUT):
            z.write(file, "a403-evidence/" + str(file.relative_to(BASE)))
    z.write(archive_old, "historical/A402-complete-source-and-evidence.zip")
    for name in ["RAHAL_P2.12_A40.3_PRODUCTION_INTEGRATION_DIRECTIVE_1795310213397.md",
                 "RAHAL_P2.12_A40.3_SEND_TO_REPLIT_1795310213398.md"]:
        z.write(ROOT / "attached_assets" / name, "owner-directive/" + name)
    manifest = {name: hashlib.sha256(z.read(name)).hexdigest() for name in z.namelist()}
    z.writestr("archive-payload-sha256.json", json.dumps(manifest, indent=2) + "\n")
with zipfile.ZipFile(archive) as z:
    assert z.testzip() is None
    checks = json.loads(z.read("archive-payload-sha256.json"))
    assert len(z.namelist()) == len(set(z.namelist()))
    for name, expected in checks.items():
        assert hashlib.sha256(z.read(name)).hexdigest() == expected, name
    for row in changed:
        assert z.read("changed-source/" + row["path"]) == (ROOT / row["path"]).read_bytes()
    assert z.read("delivery/full-unified.diff") == (OUT / "full-unified.diff").read_bytes()
delivery = {"output": str(OUT.relative_to(ROOT)), "archive": str(archive.relative_to(ROOT)),
            "archiveSHA256": sha(archive), "archiveBytes": archive.stat().st_size,
            "verifiedPayloads": len(checks), "sourceSHA256": source["sha256"],
            "changedFiles": len(changed), "preservation": preservation,
            "focusedChecksSucceeded": True, "sourceComplete": False, "gates": gates,
            "gitStatus": git("status", "--porcelain")}
write("delivery-receipt.json", delivery)
print(json.dumps(delivery, indent=2))
