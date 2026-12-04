"""Package exact A407 source and honest scoped evidence, never gate closure.
Does not execute workloads, modify Git/configuration or contact any provider.
"""
import csv
import hashlib
import io
import json
import os
from pathlib import Path
import subprocess
import sys
import time
import zipfile

ROOT = Path(__file__).resolve().parents[2]
BASE = ROOT / "generated-artifacts/p212-a407"
QUAL = (ROOT / sys.argv[1]).resolve()
assert QUAL.is_relative_to(BASE) and (QUAL / "receipt.json").is_file()
OUT = BASE / ("delivery-" + str(time.time_ns()))
OUT.mkdir(parents=True, exist_ok=False)
ENV = {"PATH": os.environ["PATH"], "LANG": "C", "LC_ALL": "C", "TERM": "dumb",
       "GIT_OPTIONAL_LOCKS": "0", "GIT_PAGER": "cat", "PAGER": "cat"}
commands = []

def sha(p):
    return hashlib.sha256(Path(p).read_bytes()).hexdigest()

def write(name, obj):
    p = OUT / name
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_text(obj if isinstance(obj, str) else json.dumps(obj, indent=2) + "\n")

def git(*args):
    p = subprocess.run(["git", "--no-pager", *args], cwd=ROOT, env=ENV,
                       text=True, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
    commands.append({"command": ["git", "--no-pager", *args], "exitCode": p.returncode,
                     "stdout": p.stdout, "stderr": p.stderr})
    assert p.returncode in (0, 1) and not p.stderr
    return p.stdout

def table(name, rows):
    stream = io.StringIO()
    w = csv.DictWriter(stream, fieldnames=list(rows[0]))
    w.writeheader()
    w.writerows(rows)
    write(name, stream.getvalue())

def identity():
    files = {}
    for base in ["artifacts/rahal/lib/rawEvidence", "scripts/p212"]:
        for p in sorted((ROOT / base).rglob("*")):
            if (p.is_file() and not p.is_symlink() and "native-artifacts" not in p.parts
                and "node_modules" not in p.parts and p.suffix in [".ts", ".mjs", ".c", ".h", ".py"]):
                files[str(p.relative_to(ROOT))] = sha(p)
    for name in ["package.json", "pnpm-lock.yaml", "pnpm-workspace.yaml",
                 "artifacts/rahal/package.json", "artifacts/api-server/package.json",
                 "scripts/post-merge.sh", "scripts/post-merge.test.mjs"]:
        files[name] = sha(ROOT / name)
    files = dict(sorted(files.items()))
    digest = hashlib.sha256("".join(p + "\0" + h + "\n" for p, h in files.items()).encode()).hexdigest()
    return {"sha256": digest, "files": files}

baseline = json.loads((BASE / "baseline-1795322834528081575/receipt.json").read_text())
receipt = json.loads((QUAL / "receipt.json").read_text())
assert not receipt["error"] and receipt["sourceStable"]
source = identity()
assert source["sha256"] == receipt["source"]["sha256"]
assert git("rev-parse", "HEAD").strip() == baseline["HEAD"]
assert git("branch", "--show-current").strip() == baseline["branch"]
assert not git("diff", "--cached", "--name-status")
git("diff", "--check")
preservation = {}
for kind in ["protected", "health", "historical", "a403"]:
    rows = json.loads((ROOT / "generated-artifacts/p212-a404/baseline" /
                       (kind + "-preservation.json")).read_text())
    assert all(sha(ROOT / r["path"]) == r["expected"] for r in rows), kind
    preservation[kind] = {"count": len(rows), "allExact": True}
write("preservation.json", preservation)
changed = [{"status": row.split("\t")[0], "path": row.split("\t")[1]}
           for row in git("diff", "--name-status", "--no-renames").splitlines()]
changed += [{"status": "A", "path": n} for n in git("ls-files", "--others", "--exclude-standard").splitlines()]
changed.sort(key=lambda r: r["path"])
assert all(r["path"].startswith(("artifacts/rahal/lib/rawEvidence/persistence/",
                                 "scripts/p212/", ".agents/memory/")) for r in changed)
assert all(not r["path"].endswith((".json", ".yaml", ".toml")) for r in changed)
diff = git("diff", "--full-index", "--binary", "--no-ext-diff")
cumulative = git("diff", "--full-index", "--binary", "--no-ext-diff",
                 "493375679a32d2786b49e4634e012e9235d9fe33")
for row in changed:
    if row["status"] == "A":
        new = git("diff", "--no-index", "--full-index", "--binary", "--", "/dev/null", row["path"])
        diff += new
        cumulative += new
    row["sha256"], row["bytes"] = sha(ROOT / row["path"]), (ROOT / row["path"]).stat().st_size
write("full-unified.diff", diff)
write("cumulative-since-a403.diff", cumulative)
write("changed-files.json", changed)
write("exact-name-status.txt", "".join(r["status"] + "\t" + r["path"] + "\n" for r in changed))
write("tracked-diff-stat.txt", git("diff", "--stat"))
write("source-manifest.json", source)
write("identity.json", {"baseline": baseline, "finalSource": source,
      "branch": baseline["branch"], "HEAD": baseline["HEAD"],
      "parentChain": git("rev-list", "--parents", "HEAD"),
      "workingTree": git("status", "--porcelain=v1", "--untracked-files=all"),
      "workingTreeClean": False, "allChangesUncommitted": True})
inventory = json.loads((QUAL / "inventory/inventory.json").read_text())
original = json.loads((ROOT / "generated-artifacts/p212-a403/focused-1795313991149439096"
                      "/inventory/original-839-dispositions.json").read_text())
live = {s["site"]: s for s in inventory["sites"]}
dispositions = []
for row in original:
    dispositions.append({"site": row["site"], "originalFileSHA256": row["originalFileSHA256"],
      "currentFileSHA256": source["files"].get(row["file"]),
      "currentSitePresent": row["site"] in live, "disposition": "UNKNOWN",
      "semanticReviewComplete": False,
      "reason": "No generic entry refusal or scanner result is promoted to whole-site semantic proof."})
assert len(dispositions) == 839
write("resource-original-839.json", dispositions)
write("resource-current-sites.json", inventory["sites"])
write("resource-site-reconciliation.json", {
    "historical": 839, "a405ScannerCount": 860, "current": len(live),
    "historicalStillPresent": sum(r["currentSitePresent"] for r in dispositions),
    "historicalMissingRetainedNotDiscarded": [r["site"] for r in dispositions if not r["currentSitePresent"]],
    "newSiteIds": sorted(set(live) - {r["site"] for r in dispositions}),
    "newScannerCoverage": "SQLite allocators/statements/value conversions/UDFs and other N-API creators",
    "semanticReviewComplete": False, "wholeEngineMaximum": "UNKNOWN"})
phases = ["bootstrap", "load", "copy", "inspect", "transfer", "compare", "recover", "terminate"]
table("resource-r3-25-by-8.csv", [
    {"requirement": "RESOURCE-U2-R3", "term": term["id"], "phase": phase,
     "source": term["path"], "sourceSHA256": source["files"][term["path"]],
     "maximumPayload": "UNKNOWN", "allocatorMetadata": "UNKNOWN",
     "maximumLiveInstances": "UNKNOWN", "actorRetainers": "UNKNOWN",
     "overlapAndCrashRetention": "UNKNOWN", "acceptedFinite": False,
     "accountingComplete": False}
    for term in inventory["bindings"] for phase in phases])
write("resource-formula.json", {
    "formula": "For each phase, sum every term's (payload + allocator + external/kernel metadata) times maximum live instances, plus overlapping phase and quarantine/recovery obligations.",
    "wholeEngineMaximum": "UNKNOWN", "numericMaximumClaimed": False,
    "knownSourceBounds": {"readerWorkspaceInstances": 1, "captureWorkspaceInstances": 1,
                         "vfsNativeSlots": 16, "catalogProjections": 86,
                         "catalogWireMaximum": 262144, "rowBlobMaximum": 65536,
                         "cellMaximum": 32768},
    "caveat": "Payload/workspace caps and compiler stack-usage output are not Node/V8/SQLite/libc/kernel whole-engine bounds."})
P = "artifacts/rahal/lib/rawEvidence/persistence/"
categories = [
    ("MAIN", "guardianVfsA405.node.h", "Open/write/truncate/sync through granted VFS; parent FD authority remains incomplete"),
    ("WAL", "guardianVfsA405.node.h", "Real WAL wrapper writes verified with synthetic test host only"),
    ("SHM", "guardianVfsA405.node.h", "Independent grant, connection reference deltas, monotone extent and map/lock/barrier/unmap"),
    ("SQLiteTemp", "guardianVfsA405.node.h", "Rollback journal wrapper exercised; unsupported temp routes still refused"),
    ("WorkerFiles", "storageSitesA403.node.h", "Dynamic native production slots/lifecycle not implemented"),
    ("Scratch", "inspectionGuardianA27.node.c", "Retained capability/pool path; complete reserve/verify authority not installed"),
    ("Registry", "bootstrapJournalA403.node.h", "Retained journal registry region; complete authority/release unproved"),
    ("CleanupJournal", "bootstrapJournalA403.node.h", "Retained pair provisioning; native metadata authority uninstalled"),
    ("RecoveryMetadata", "inspectionBrokerA27.node.h", "Retained marker path; complete bounded authority/recovery unproved"),
    ("Other", "storageSitesA403.node.h", "Unknown routes remain refused; full reachability proof incomplete")]
table("resource-r5-ten-categories.csv", [
    {"requirement": "RESOURCE-U2-R5", "category": category, "source": P + file,
     "sourceSHA256": source["files"][P + file], "productionState": state,
     "localAuthority": "UNKNOWN", "providerReservation": "UNKNOWN",
     "providerRelease": "UNKNOWN", "allReferenceClosure": "UNKNOWN", "status": "OPEN"}
    for category, file, state in categories])
table("u2-requirement-crosswalk.csv", [
    {"requirement": req, "source": P + file, "sourceSHA256": source["files"][P + file],
     "evidence": evidence, "remaining": remaining, "status": "OPEN"}
    for req, file, evidence, remaining in [
        ("LOCKSTEP-U2-R3", "guardSpecification.node.ts", "Retained U2 zero-trigger phase; full current source included",
         "Complete approved guard provenance/dispositions; missing canonical LOCKSTEP/Owner Register"),
        ("LOCKSTEP-U2-R4", "catalogReaderA28.node.c", "Exact 86-projection preflight/observation and byte-identical isolated fixture",
         "Actual useful trusted-lease/coherent-backup/Owner/Guardian handoff"),
        ("LOCKSTEP-U2-R5", "catalogCombinedA28.node.c", "New changed-reader and file-backed VFS checks; raw physical wire included",
         "All mandatory positive/negative catalog/Inspector integrated acceptance"),
        ("RESOURCE-U2-R3", "catalogCapture.node.c", "Fixed shared-reference workspace; new native allocation scanner coverage",
         "All-site semantic dispositions, whole Node/V8/SQLite/libc/kernel finite envelope"),
        ("RESOURCE-U2-R5", "guardianVfsA405.node.h", "Independent reservation/tickets and SHM lifecycle callbacks",
         "Authenticated native host transport, actual local metadata callbacks, all ten productive paths, provider proof"),
        ("Runtime/Mapping/COW", "cowObserverA40.node.h", "One distinct user-mode-only attempt returned EPERM; no device retry",
         "Exact old device mismatch, actual all-actor/loader/OFD/VMA/fork-COW lineage")]])
status = {
    "SOURCE COMPLETE": False, "BUILD VERIFIED": "Changed paths only", "TEST VERIFIED": "Focused checks only",
    "UNIT CLOSED": False, "officialCompletionPercent": 25,
    "U1": "UNIT CLOSED", "U2": "OPEN", "U3": "NOT ACTIVATED", "U4": "NOT ACTIVATED",
    "applicationAdmission": "CLOSED", "nativeMaterialization": "REFUSED",
    "capacityStatus": "NOT_RESERVED", "accounting.complete": False,
    "mandatoryAcceptance": "NOT RUN: full U2 source is not complete",
    "provider": "UNKNOWN", "supportRequest": "NOT SUBMITTED",
    "originalMappingMismatch": "0:122 versus 0:114 preserved; not reconciled",
    "canonicalContracts": "Full LOCKSTEP v1.0 and Owner Decision Register not located; no missing decision inferred",
    "unfinishedIndependentSource": ["Private authenticated Guardian VFS installation/transport and actual Owner connection selection",
      "Actual local metadata reserve/verify callbacks where real authority exists",
      "Dynamic internal/Worker slots and all ten production storage lifecycles",
      "Original Guard Catalog/complete useful Safe Scratch Inspector integration",
      "All-site semantic R3 review and useful finite whole-engine admission",
      "All real actors, inherited descriptors, loader/DSO, mapping and COW coverage"],
    "newUserModeAttempt": json.loads((BASE / "user-mode-attempt.json").read_text()),
    "noClaimIndependentWorkExhausted": True}
write("status.json", status)
write("report.md", f"""# A40.7 source and changed-path evidence — U2 remains OPEN

**This is not the requested complete P2.12 delivery. SOURCE COMPLETE=false.
Only U1 is closed (25%); U3/U4 remain inactive.**

## Baseline
Preserved live descendant `{baseline['HEAD']}` on `{baseline['branch']}`.
Its 281-file source matched A40.5 `{baseline['source']['sha256']}` exactly.
Final source: `{source['sha256']}` ({len(source['files'])} files).
All {len(changed)} changed/new files are included; changes are uncommitted.

## Implemented production changes
- Removed null-host VFS registration and kept Reader loading separate from host authority.
- Separated object reservations from operation tickets and SHM grants from MAIN.
- Added per-connection reference deltas, monotone SHM extent, flag propagation,
  reacquisition after verified unmap, and uncertain-close slot retention.
- Corrected C truth-value handling and verified ordinary SQLite lock contention.
- Added same-transaction preflight of all 86 catalog projections before observation output.
- Fixed capture workspace lifetime across all UDFs; one bounded native workspace, no state heap fallback.
- Bound a single exact SQLite API table without later concurrent pointer reassignment.
- Preserved permanent-load success when installing the retained cleanup UDF.
- Bound new native catalog headers in production build manifests.
- Added the explicitly authorized one-shot user-mode-only COW route, without device fallback.
- Expanded the production allocation inventory's missing SQLite/N-API creator coverage.

## Evidence and limitations
The final focused receipt and raw logs are included. Real same-engine file-backed
WAL exercised the production VFS wrapper, but its host grants were explicitly
synthetic test callbacks, NOT installed production Guardian/provider authority.
The actual physical observation binary, comparison, source identities, compiler
stack-usage output and original/current allocation-site reconciliation are included.
Resource matrices retain UNKNOWN rather than invented maxima.

The distinct user-mode-only UFFD attempt returned EPERM. It was not repeated.
The absent device was not retried. This provides no COW proof.
Full U2 acceptance was not run because source is incomplete.
No provider request or support submission was made.

## Unfinished requirements
Authenticated Guardian VFS transport/selection, positive metadata reserve/verify,
all ten actual storage lifecycles, full Guard Catalog and useful trusted Scratch
Inspector integration, all-site semantic finite accounting, all actors/loaders/
mapping/COW, and final mandatory acceptance remain incomplete.
The full canonical LOCKSTEP and Owner Decision Register were not located.
No claim is made that all remaining work is external or that independent work is exhausted.

## Preserved boundaries
Protected {preservation['protected']['count']}, Health {preservation['health']['count']},
historical {preservation['historical']['count']}, and retained A40.3
{preservation['a403']['count']} pins all match.
No commits, pushes, branch/HEAD changes, Main promotion, configuration/dependency/
secret changes, API/workflow restarts, deployment, migrations, live databases or R2.
The preserved file/VMA device mismatch is not normalized or waived.

## Prior failed checks retained
The first baseline lookup used the wrong ZIP member prefix and was corrected before
source edits. A new real-WAL check initially failed; raw failures and native debug
receipts remain included. They are not acceptance receipts. The final focused
receipt must be read separately from those failed development checks.
""")
write("packaging-commands.json", commands)
historical = ROOT / "generated-artifacts/p212-a405/delivery-1795319530361235690/A405-complete-source-and-evidence.zip"
assert sha(historical) == "e30199fde7592704a8b8c7ed932856b681245897796dfeba5411f9384a43418d"
payloads = {n: ROOT / n for n in source["files"]}
payloads.update({r["path"]: ROOT / r["path"] for r in changed})
payloads["historical/A405-complete-source-and-evidence.zip"] = historical
for p in BASE.rglob("*"):
    if p.is_file() and not p.is_relative_to(OUT):
        payloads["development-evidence/" + str(p.relative_to(BASE))] = p
for p in OUT.rglob("*"):
    if p.is_file():
        payloads["evidence/" + str(p.relative_to(OUT))] = p
for name in ["README_SEND_TO_REPLIT_(1)_1795322713552.md",
             "RAHAL_P2.12_A40.7_SINGLE_OWNER_MASTER_DIRECTIVE_1795322713553.md"]:
    payloads["owner-directive/" + name] = ROOT / "attached_assets" / name
manifest = {n: {"sha256": sha(p), "bytes": p.stat().st_size} for n, p in sorted(payloads.items())}
archive = OUT / "A407-source-and-scoped-evidence.zip"
with zipfile.ZipFile(archive, "x", zipfile.ZIP_DEFLATED) as z:
    for n, p in sorted(payloads.items()):
        data = p.read_bytes()
        assert hashlib.sha256(data).hexdigest() == manifest[n]["sha256"]
        info = zipfile.ZipInfo(n, (2026, 1, 1, 0, 0, 0))
        info.compress_type = zipfile.ZIP_DEFLATED
        info.external_attr = 0o100644 << 16
        z.writestr(info, data)
    z.writestr("MANIFEST.json", json.dumps(manifest, indent=2) + "\n")
with zipfile.ZipFile(archive) as z:
    assert z.testzip() is None
    assert all(hashlib.sha256(z.read(n)).hexdigest() == m["sha256"] for n, m in manifest.items())
assert identity() == source
assert git("rev-parse", "HEAD").strip() == baseline["HEAD"]
digest = sha(archive)
assert subprocess.check_output(["sha256sum", str(archive)], env=ENV, text=True).split()[0] == digest
result = {"archive": str(archive.relative_to(ROOT)), "sha256": digest,
          "bytes": archive.stat().st_size, "payloads": len(manifest),
          "sourceSHA256": source["sha256"], "changedFiles": len(changed),
          "allPayloadHashesVerified": True, "zipCRCVerified": True,
          "U2": "OPEN", "completeRequestDelivered": False}
write("packaging-verification.json", result)
print(json.dumps(result))
