"""F02 read-only inspection; only fresh ignored audit outputs are written."""
import hashlib
import json
import re
import subprocess
import sys
import zipfile
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path.cwd()
OUT = Path(__file__).resolve().parent
F01 = ROOT / "generated-artifacts/p212-u2-f01-ceiling-correction-20261128"
PREFIX = "artifacts/rahal/lib/rawEvidence/persistence/"
PATHS = [PREFIX + n for n in ("bootstrapJournalA403.node.h",
    "metadataLifecycleWave2.node.test.c", "metadataWiringWave2.node.test.ts")]
GIT = ["git", "--no-optional-locks", "-c", "core.fsmonitor=false",
       "-c", "core.untrackedCache=false", "-c", "diff.autoRefreshIndex=false"]

def sha(data):
    return hashlib.sha256(data).hexdigest()

def write(name, data):
    p = OUT / name
    p.parent.mkdir(parents=True, exist_ok=True)
    with p.open("xb") as f:
        f.write(data)

def save(name, data):
    write(name, (json.dumps(data, indent=2, ensure_ascii=False) + "\n").encode())

def git(*args):
    r = subprocess.run(GIT + list(args), capture_output=True, cwd=ROOT)
    if r.returncode:
        raise RuntimeError((args, r.returncode, r.stderr.decode(errors="replace")))
    return r.stdout

def state():
    return {
        "branch": git("branch", "--show-current").decode().strip(),
        "head": git("rev-parse", "HEAD").decode().strip(),
        "parent": git("rev-parse", "HEAD^").decode().strip(),
        "tree": git("rev-parse", "HEAD^{tree}").decode().strip(),
        "index": sha((ROOT / ".git/index").read_bytes()),
        "staged": git("diff", "--cached", "--binary").decode(),
        "flags": sha(git("ls-files", "-v")),
        "refs": git("for-each-ref", "--format=%(refname) %(objectname) %(symref)").decode()
    }

def hashes(names):
    return {n: sha((ROOT / n).read_bytes()) if (ROOT / n).is_file() else None for n in names}

def begin():
    s = state()
    expected = json.loads((F01 / "preservation.json").read_text())["endingGit"]
    # Reconcile, never recreate the earlier dirty checkout. The observed
    # descendant is accepted here only after exact patch/input verification.
    reconciliation = {"expectedGit": expected, "observedGit": s,
        "differences": {k: {"expected": expected[k], "observed": s[k]}
                        for k in s if s[k] != expected[k]},
        "firstPreflight": "Exact Git identity assertion refused before any source/Git write",
        "interpretation": "Read-only descendant reconciliation, not restored historical state"}
    archive = F01 / "RAHAL_P2.12_U2_F01_CEILING_CORRECTION_SOURCE_AND_EVIDENCE.zip"
    assert sha(archive.read_bytes()) == "5186b069c8d24f69aecac75ce740fa689769cdbf3b1c3c4d5e4eda9172f6aa12"
    with zipfile.ZipFile(archive) as z:
        assert z.testzip() is None
        sums = json.loads(z.read("SHA256SUMS.json"))
        assert all(sha(z.read(n)) == h for n, h in sums.items())
        delivered_diff = z.read("complete.diff")
        assert s["parent"] == expected["head"]
        assert git("diff", "--binary", "--full-index", "--no-ext-diff", "--no-textconv",
                   expected["head"], s["head"], "--") == delivered_diff
        assert not git("diff", "--binary", "--no-ext-diff", "--no-textconv", "--")
        for n in PATHS:
            assert (ROOT / n).read_bytes() == z.read("source/" + n)
    source = json.loads((F01 / "after-source.json").read_text())
    assert hashes(source) == source
    status = git("status", "--porcelain=v1").decode()
    assert not status
    assert sorted(git("diff", "--name-only", expected["head"], s["head"]).decode().splitlines()) == sorted(PATHS)
    reconciliation.update({"descendantContainsExactlyF01Patch": True,
        "allAuditedSourceBytesEqualDeliveredF01": True, "actualWorktree": "CLEAN",
        "actorThatCreatedDescendant": "UNKNOWN; commit metadata does not prove UI actor"})
    save("baseline-reconciliation.json", reconciliation)
    historical = json.loads((F01 / "historical-hashes.json").read_text())
    historical.update({str(p.relative_to(ROOT)): sha(p.read_bytes())
                       for p in F01.rglob("*") if p.is_file()})
    assert hashes(historical) == historical
    skills = {}
    for p in sorted((ROOT / ".agents/skills").glob("*/SKILL.md")):
        mirror = ROOT / ".github/skills" / p.parent.name / "SKILL.md"
        assert p.read_bytes() == mirror.read_bytes()
        skills[p.parent.name] = {"canonical": str(p.relative_to(ROOT)),
            "mirror": str(mirror.relative_to(ROOT)), "sha256": sha(p.read_bytes()), "byteIdentical": True}
    assert len(skills) == 8
    save("skills.json", skills)
    save("before.json", {"utc": datetime.now(timezone.utc).isoformat(), "workspace": str(ROOT),
        "git": s, "status": status, "sourceHashes": source, "f01Hashes": hashes(PATHS),
        "f01PackageSHA256": sha(archive.read_bytes()), "f01DiffSHA256": sha(zero_diff := git(
            "diff", "--binary", "--no-ext-diff", "--no-textconv", "--")),
        "matchesDeliveredF01": True, "deliveredF01DiffSHA256": sha(delivered_diff),
        "baselineIdentityMatchesDirective": False, "historicalCount": len(historical),
        "remoteObservation": "LOCAL_REFS_ONLY; no network calls"})
    save("historical-hashes.json", historical)
    write("f01-preserved.diff", delivered_diff)
    write("starting-working.diff", zero_diff)
    write("observed-descendant.txt", git("show", "-s", "--format=fuller", "HEAD"))
    for name, args in {
        "staged.diff": ("diff", "--cached", "--binary", "--no-ext-diff", "--no-textconv", "--"),
        "status.txt": ("status", "--porcelain=v1"),
        "untracked.txt": ("ls-files", "--others", "--exclude-standard"),
        "refs.txt": ("for-each-ref", "--format=%(refname) %(objectname) %(symref)"),
        "index-entries.raw": ("ls-files", "--stage", "-z"),
        "index-flags.raw": ("ls-files", "-v"),
        "parent-graph.txt": ("log", "--all", "--reflog", "--format=%H %P"),
    }.items():
        write(name, git(*args))
    directive = "attached_assets/Pasted-Continue-from-the-exact-audited-workspace-state-F01-del_1795834647657.txt"
    write("authority/current-directive.txt", (ROOT / directive).read_bytes())
    for n in ("ODR.pdf", "ODR.txt", "W2.txt", "W3.txt", "W4I.txt"):
        write("authority/" + n, (F01 / "authority" / n).read_bytes())
    print(json.dumps({"git": s, "status": status, "F01": hashes(PATHS),
        "diffSHA256": sha(zero_diff), "sourceInputsUnchanged": len(source),
        "historicalUnchanged": len(historical), "skills": len(skills)}, indent=2))

def finish():
    b = json.loads((OUT / "before.json").read_text())
    assert state() == b["git"]
    assert hashes(b["sourceHashes"]) == b["sourceHashes"]
    hist = json.loads((OUT / "historical-hashes.json").read_text())
    assert hashes(hist) == hist
    assert git("status", "--porcelain=v1").decode() == b["status"]
    assert sha(git("diff", "--binary", "--no-ext-diff", "--no-textconv", "--")) == b["f01DiffSHA256"]
    save("preservation.json", {"utc": datetime.now(timezone.utc).isoformat(),
        "startingGit": b["git"], "endingGit": state(), "unchangedAuditedInputs": len(b["sourceHashes"]),
        "unchangedHistoricalInputs": len(hist), "F01FileHashes": hashes(PATHS),
        "workingDiffSHA256": b["f01DiffSHA256"], "F01DiffSHA256": b["deliveredF01DiffSHA256"],
        "F01ExactDeliveredPatchPreserved": True,
        "stagedEmpty": not bool(git("diff", "--cached", "--binary")),
        "workingTree": "CLEAN at entry and exit; F01 was already in the exact committed descendant at entry",
        "untrackedSource": git("ls-files", "--others", "--exclude-standard").decode(),
        "writes": "Fresh ignored evidence outputs only; no source, tests, docs, Git, runtime, provider or qualification changes",
        "network": "NOT RUN", "runtime": "NOT RUN", "tests": "NOT RUN",
        "qualification": "NOT RUN", "U2": "OPEN", "U3": "INACTIVE", "U4": "INACTIVE",
        "publication": "BLOCKED"})
    print("All audited source, historical evidence, Git, F01 diff and index unchanged.")

def collect():
    inventory = json.loads((F01 / "source-inventory.json").read_text())
    for n, h in inventory.items():
        data = (ROOT / n).read_bytes()
        assert sha(data) == h
        write("source/" + n, data)
    save("source-input-hashes.json", inventory)
    symbols = [
        "marker_present", "engine_clear39", "r403_recovery_open",
        "r403_recover_base_raw", "r418_reference_recover", "r403_recover_readonly",
        "r403_bootstrap_provision", "engine_admit39", "r424_recovery_handoff",
        "r423_marker_write", "r424_refusal_create", "r423_control_retire",
        "release_proved", "terminal_authority424", "r40_provider_release",
        "r424_refusal_unsettled", "a27_marker_writer"]
    caller_map = {s: [] for s in symbols}
    audited = json.loads((OUT / "before.json").read_text())["sourceHashes"]
    for n in audited:
        if not (n.startswith("artifacts/rahal/") or n.startswith("scripts/")):
            continue
        if Path(n).suffix not in {".ts", ".c", ".h", ".py", ".mjs"}:
            continue
        lines = (ROOT / n).read_text(errors="replace").splitlines()
        for s in symbols:
            for i, line in enumerate(lines, 1):
                if re.search(r"\b" + re.escape(s) + r"\b", line):
                    caller_map[s].append({"path": n, "line": i, "text": line,
                        "scope": "MAINTAINED_TEST" if ".test." in n else
                            "TOOLING_OR_HARNESS" if n.startswith("scripts/") else "SOURCE"})
    save("all-symbol-occurrences.json", caller_map)
    ranges = {
        "inspectionLeaseA27.node.c": [(27, 96), (134, 205)],
        "inspectionGuardianA27.node.c": [(18, 36), (114, 146), (182, 231),
            (249, 278), (411, 428), (430, 545), (601, 695), (696, 854),
            (918, 939), (968, 1006), (1018, 1028)],
        "bootstrapJournalA403.node.h": [(16, 35), (41, 104), (115, 152),
            (168, 229), (230, 285), (290, 394), (435, 627)],
        "markerLifecycleWave3.node.h": [(7, 27), (37, 100), (111, 195), (199, 252)],
        "lifecycleControllerWave4.node.h": [(5, 104)],
        "recoveryHandoffWave4.node.h": [(1, 69)],
        "preleaseWave4.node.h": [(1, 25)],
        "resourceAdmissionA39.node.h": [(14, 144)],
        "scratchReservationA39.node.h": [(63, 92)],
        "sourcePolicyA40.node.h": [(14, 30), (74, 91)],
        "resourceEnvelopeA40.node.h": [(44, 65)],
        "localMetadataA422.node.h": [(42, 54), (82, 114), (138, 229), (231, 266)],
        "metadataLifecycleWave2.node.h": [(14, 31), (172, 215), (335, 375)],
        "journalCompatibilityA416.node.h": [(21, 66)],
        "inspectionBrokerA27.node.h": [(29, 49), (169, 178)],
        "scratchRegistryA30.node.h": [(77, 85), (341, 350), (403, 483)],
        "storeLease.node.c": [(39, 87), (104, 117)],
        "storeOwnership.node.ts": [(71, 88), (465, 495)],
        "inspectionActualA27.node.ts": [(50, 85)],
        "inspectionRunA27.node.py": [(29, 53), (74, 96), (131, 145), (182, 191)],
        "runtimeTraceA28.node.c": [(741, 820)],
        "providerReservationA40.node.h": [(9, 35), (45, 93)],
        "localStorageA40.node.h": [(176, 252)]
    }
    excerpts = []
    for name, blocks in ranges.items():
        n = PREFIX + name
        lines = (ROOT / n).read_text().splitlines()
        for start, end in blocks:
            excerpts.append(f"\n===== {n}:{start}-{end} =====\n")
            excerpts += [f"{i}: {lines[i-1]}\n" for i in range(start, min(end, len(lines)) + 1)]
    write("numbered-source-excerpts.txt", "".join(excerpts).encode())
    # Canonical recovered records only; reports are not authority. Record the
    # actual uploaded originals where their bytes are independently identical.
    prior = ROOT / "generated-artifacts/p212-u2-protected-authority-audit-20261128/authority"
    records = {}
    for p in sorted(prior.glob("*")):
        if p.suffix not in {".txt", ".pdf"}:
            continue
        data = p.read_bytes()
        records[p.name] = {"recoveredPath": str(p.relative_to(ROOT)),
            "sha256": sha(data), "matchingLooseUploads": []}
        if not (OUT / "authority" / p.name).exists():
            write("authority/" + p.name, data)
    uploads = []
    candidates = []
    query = re.compile(r"genesis|both.{0,65}(?:absent|missing)|"
        r"(?:absent|missing).{0,65}markers?|accepted recovery evidence|"
        r"initial.state|A10.{0,10}(?:section|§|6)|A20.{0,10}(?:section|§|13)|A21.{0,10}(?:section|§)", re.I)
    for p in sorted((ROOT / "attached_assets").iterdir()):
        if not p.is_file() or p.suffix.lower() not in {".txt", ".md", ".zip"}:
            continue
        if p.suffix.lower() == ".zip":
            with zipfile.ZipFile(p) as z:
                names = z.namelist()
            candidates.append({"path": str(p.relative_to(ROOT)), "mode": "CENTRAL_DIRECTORY_NAMES_ONLY",
                "entries": len(names), "originalAuthorityNameCandidates": [
                    n for n in names if re.search(r"(^|/)(?:RAHAL[_ .-]*)?(?:P2[_.]12[_ .-]*)?A(?:10|20|21)(?:[_ ./-]|$)", n, re.I)]})
            continue
        if p.stat().st_size > 5 * 1024 * 1024:
            uploads.append({"path": str(p.relative_to(ROOT)), "mode": "OVERSIZE_NOT_READ"})
            continue
        data = p.read_bytes()
        digest = sha(data)
        uploads.append({"path": str(p.relative_to(ROOT)), "sha256": digest, "bytes": len(data)})
        for v in records.values():
            if digest == v["sha256"]:
                v["matchingLooseUploads"].append(str(p.relative_to(ROOT)))
        hits = [{"line": i, "text": line} for i, line in enumerate(
            data.decode(errors="replace").splitlines(), 1) if query.search(line)]
        if hits:
            candidates.append({"path": str(p.relative_to(ROOT)), "sha256": digest, "matches": hits})
    save("authority-records.json", records)
    save("authority-search-inputs.json", uploads)
    save("authority-search-candidates.json", candidates)
    save("search-limits.json", {"sources": "Audited artifacts/rahal and scripts source files, textual symbol occurrences; not dynamic call proof",
        "authority": "Recovered canonical record bodies plus current loose uploaded txt/md <=5MiB; uploaded ZIP central directory names only",
        "notSearched": "Nested archive bodies, arbitrary unnamed PDF scans and remote records",
        "inference": "Not finding original A10/A20/A21 or accepted genesis in this corpus does not prove global nonexistence",
        "noAuthorityPromotion": "Search hits and proposed documents are not Owner approval"})
    print(f"Copied {len(inventory)} byte-bound source inputs; recorded callers, excerpts and authority search.")

def package():
    b = json.loads((OUT / "before.json").read_text())
    assert state() == b["git"]
    assert json.loads((OUT / "preservation.json").read_text())["endingGit"] == b["git"]
    save("audit-operations.json", {
        "scope": "Read-only F02 investigation; fresh ignored evidence outputs only",
        "gitInvocation": GIT,
        "completedEvidenceCommands": [
            ["python3", "-B", str(OUT.relative_to(ROOT) / "audit_evidence.py"), "begin"],
            ["python3", "-B", str(OUT.relative_to(ROOT) / "audit_evidence.py"), "collect"],
            ["python3", "-B", str(OUT.relative_to(ROOT) / "audit_evidence.py"), "finish"]],
        "initialObservation": "First expected-Git assertion refused; read-only comparison established the already-present exact F01 descendant. The collector was updated only inside this fresh ignored evidence directory.",
        "inspection": "Read-only text/line inspection and source searches; two unavailable historical-report filename lookups yielded no authority evidence and were replaced by actual directory/register discovery",
        "execution": {"tests": "NOT RUN", "compile": "NOT RUN", "application": "NOT RUN",
            "guardianOwnerWorkers": "NOT RUN", "sqlite": "NOT RUN", "network": "NOT RUN",
            "providers": "NOT RUN", "qualification": "NOT RUN", "actions": "NOT RUN"},
        "gitWrites": "NONE",
        "currentDirectiveSHA256": sha((OUT / "authority/current-directive.txt").read_bytes())
    })
    # Required-state and source-hash consistency checks inspect evidence only.
    matrix = (OUT / "RECOVERY_MATRIX.md").read_text()
    assert all(f"**{s} —" in matrix for s in "ABCDEFGHIJ")
    report = (OUT / "REPORT.md").read_text()
    assert all(h in report for h in b["f01Hashes"].values())
    assert b["deliveredF01DiffSHA256"] in report
    allowed = {"PROVEN_ACCEPTED", "PROVEN_REFUSED", "SOURCE_BEHAVIOR_ONLY",
        "ACCEPTED_EVIDENCE_MISSING", "OWNER_APPROVAL_REQUIRED", "INSUFFICIENT_EVIDENCE"}
    labels = re.findall(r"\| \*\*([A-Z_]+)\*\* \|", matrix)
    assert len(labels) == 10 and set(labels) <= allowed
    files = sorted(p for p in OUT.rglob("*") if p.is_file())
    sums = {str(p.relative_to(OUT)): sha(p.read_bytes()) for p in files}
    save("SHA256SUMS.json", sums)
    write("SHA256SUMS", "".join(f"{h}  {n}\n" for n, h in sums.items()).encode())
    name = "RAHAL_P2.12_U2_F02_READ_ONLY_STARTUP_RECOVERY_AUDIT.zip"
    with zipfile.ZipFile(OUT / name, "x", zipfile.ZIP_DEFLATED, compresslevel=9) as z:
        for n in [*sums, "SHA256SUMS.json", "SHA256SUMS"]:
            z.write(OUT / n, n)
    with zipfile.ZipFile(OUT / name) as z:
        assert z.testzip() is None
        assert all(sha(z.read(n)) == h for n, h in sums.items())
    delivery = {"file": str((OUT / name).relative_to(ROOT)),
        "bytes": (OUT / name).stat().st_size, "sha256": sha((OUT / name).read_bytes()),
        "checksummedEntries": len(sums), "zipCRCVerified": True,
        "manifestSHA256": sha((OUT / "SHA256SUMS.json").read_bytes()),
        "manifestScope": "Every archive entry other than the two checksum manifests; ZIP/delivery record are external to that recursive manifest",
        "sourceChanged": False, "F02": "OPEN", "publication": "BLOCKED"}
    save("delivery.json", delivery)
    print(json.dumps(delivery, indent=2))

if __name__ == "__main__":
    {"begin": begin, "collect": collect, "finish": finish, "package": package}[sys.argv[1]]()
