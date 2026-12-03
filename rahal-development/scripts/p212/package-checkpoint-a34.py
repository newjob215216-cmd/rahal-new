"""A35 deterministic, full-source checkpoint. Never qualifies or starts U2.
Historical A34 source/tool bytes and receipts remain unchanged in their ZIP.
"""
import csv
import hashlib
import html
import io
import json
import os
import pathlib
import subprocess
import zipfile

ROOT = pathlib.Path(__file__).resolve().parents[2]
os.chdir(ROOT)
BASE = ROOT / "generated-artifacts/p212-a35"
OUT = BASE / "final"
ENV = {"PATH": os.environ["PATH"], "GIT_OPTIONAL_LOCKS": "0"}
BASE_HEAD = "d443f9bdea3b012bf9f64b0f771ef391ea49a60a"
sha = lambda p: hashlib.sha256(p.read_bytes()).hexdigest()


def run(args):
    p = subprocess.run(args, env=ENV, capture_output=True, text=True, timeout=60)
    if p.returncode:
        raise RuntimeError("READ_ONLY_COMMAND_FAILED:" + repr(args) + ":" + p.stderr)
    return p.stdout


def save(name, value):
    path = OUT / name
    path.write_text(json.dumps(value, indent=2) + "\n")


def csvfile(name, rows):
    if not rows:
        raise RuntimeError("EMPTY_REQUIRED_MATRIX:" + name)
    fields = list(dict.fromkeys(k for row in rows for k in row))
    with (OUT / name).open("w") as f:
        w = csv.DictWriter(f, fieldnames=fields)
        w.writeheader()
        w.writerows({k: json.dumps(v, sort_keys=True) if isinstance(v, (dict, list)) else
                     "UNKNOWN" if v is None else v for k, v in row.items()} for row in rows)


baseline = json.loads((BASE / "baseline.json").read_text())
identity = json.loads(run(["node", "--input-type=module", "-e",
    "import{sourceIdentity}from'./scripts/p212/source-identity.mjs';console.log(JSON.stringify(sourceIdentity()))"]))
build = json.loads((BASE / "build-final/receipt.json").read_text())
if identity["sha256"] != build["sourceIdentity"] or not build["sourceStableDuringChecks"]:
    raise RuntimeError("FINAL_SOURCE_BUILD_BINDING_FAILED")
if len(identity["files"]) != 196:
    raise RuntimeError("EXPECTED_196_SOURCE_ENTRIES")
if any(r.get("exitCode") != 0 or r.get("inputsUnchanged") is False for r in build["records"]):
    raise RuntimeError("AFFECTED_BUILD_FAILED_OR_REFUSED")
if run(["git", "rev-parse", "HEAD"]).strip() != baseline["head"]:
    raise RuntimeError("HEAD_DIVERGED")
if run(["git", "branch", "--show-current"]).strip() != baseline["branch"]:
    raise RuntimeError("BRANCH_DIVERGED")
run(["git", "diff", "--check"])
health = [{**r, "actualA35": sha(ROOT / r["path"])} for r in baseline["health"]]
if any(r["actualA35"] != r["expected"] for r in health):
    raise RuntimeError("PROTECTED_HEALTH_DIVERGED")
historical = [{"path": p, "expected": digest, "actual": sha(ROOT / p)}
              for p, digest in baseline["historical"].items()]
if any(r["actual"] != r["expected"] for r in historical):
    raise RuntimeError("HISTORICAL_EVIDENCE_DIVERGED")
fixture = ROOT / "attached_assets/0_RAHAL_P2_12_V2_Preceding_Specification_Source_Bundle_17936513_1795270752452.md"
if sha(fixture) != "9d5bf9466dc4c408075203d7b03f83fe1ddd41b8499f30e6e38202007af75fd9":
    raise RuntimeError("RECOVERED_SPECIFICATION_PIN_DIVERGED")
tracked = list(filter(None, run(["git", "diff", BASE_HEAD, "--name-only", "-z"]).split("\0")))
untracked = list(filter(None, run(["git", "ls-files", "--others", "--exclude-standard", "-z"]).split("\0")))
changed = sorted(set(tracked + untracked))
new_delta = list(filter(None, run(["git", "diff", baseline["head"], "--name-only", "-z"]).split("\0"))) + untracked
if any(not (p.startswith("scripts/p212/") or p.startswith("artifacts/rahal/lib/rawEvidence/persistence/"))
       for p in new_delta):
    raise RuntimeError("OUT_OF_SCOPE_SOURCE_CHANGE")
mapping = json.loads((BASE / "mapping/receipt.json").read_text())
for p, digest in mapping["sourceHashes"].items():
    if sha(ROOT / p) != digest:
        raise RuntimeError("MAPPING_PROBE_SOURCE_CHANGED:" + p)
matrix = json.loads((BASE / "build-final/export-matrices.stdout").read_text())
images = json.loads((BASE / "mapping/executed-images.json").read_text())
OUT.mkdir(exist_ok=False)
diff = run(["git", "diff", BASE_HEAD, "--binary", "--"])
for name in untracked:
    p = subprocess.run(["git", "diff", "--no-index", "--binary", "--", "/dev/null", name],
                       env=ENV, capture_output=True, text=True)
    if p.returncode not in (0, 1):
        raise RuntimeError("UNTRACKED_DIFF_FAILED")
    diff += p.stdout
(OUT / "complete-source.diff").write_text(diff)
(OUT / "a35-only.diff").write_text(run(["git", "diff", baseline["head"], "--binary", "--"]) +
                                  "".join(subprocess.run(["git", "diff", "--no-index", "--binary", "--", "/dev/null", p],
                                          env=ENV, capture_output=True, text=True).stdout for p in untracked))
(OUT / "git-name-status.txt").write_text(run(["git", "diff", BASE_HEAD, "--name-status"]) +
                                        "".join("A\t" + p + "\t(untracked)\n" for p in untracked))
(OUT / "git-stat.txt").write_text(run(["git", "diff", BASE_HEAD, "--stat"]))
files = [{"path": p, "sha256": sha(ROOT / p), "bytes": (ROOT / p).stat().st_size,
          "status": "untracked" if p in untracked else "changed since A34 starting HEAD"} for p in changed]
save("source-manifest.json", identity)
save("changed-files.json", files)
csvfile("changed-files-sha256.csv", files)
save("health-preservation.json", health)
save("historical-preservation.json", historical)
save("resource-catalog-matrices.json", matrix)
csvfile("r3-maximum-live-by-phase.csv", matrix["memoryPhaseMatrix"])
csvfile("r5-physical-obligations.csv", matrix["diskPhaseMatrix"])
declarations = matrix["catalog"]["declarations"]
catalog = []
for name in declarations["tableOrder"]:
    catalog.append({"kind": "table", "name": name, "definition": declarations["tableSql"][name],
                    "columns": declarations["columns"][name],
                    "comparison": "complete streaming CREATE TABLE tokens + exact table_xinfo columns",
                    "observedPhysical": None, "status": "PHYSICAL_FIXTURE_NOT_OPENED"})
for kind, key in [("explicit-index", "explicitIndexes"), ("primary-key-autoindex", "primaryKeyAutoindexes"), ("foreign-key", "foreignKeys")]:
    for n, definition in enumerate(declarations[key]):
        catalog.append({"kind": kind, "ordinal": n, "definition": definition,
                        "comparison": "exact accepted manifest; FK timing additionally bound through complete CREATE TABLE tokens",
                        "observedPhysical": None, "status": "PHYSICAL_FIXTURE_NOT_OPENED"})
catalog.append({"kind": "U2-guard-inventory", "expectedCount": 0,
                "futureDesign": matrix["catalog"]["guardDesign"],
                "status": "U3_U4_NOT_ACTIVATED", "operationallyInstallable": False})
csvfile("physical-catalog-manifest.csv", catalog)
crosswalk = []
old = json.loads((ROOT / "generated-artifacts/p212-a34/build-final/source-manifest.json").read_text())
for path, digest in sorted(identity["files"].items()):
    checks = [{"label": r["label"], "command": r["command"],
               "artifact": r.get("artifact"), "exitCode": r["exitCode"]}
              for r in build["records"] if path in r.get("inputHashes", {})]
    crosswalk.append({"path": path, "a34Compiled": old["files"].get(path),
                      "a34Final": baseline["source"]["files"].get(path), "a35Final": digest,
                      "changedInA35": baseline["source"]["files"].get(path) != digest,
                      "actualA35InputChecks": checks,
                      "disposition": "affected input checked" if checks else
                      "unchanged historical evidence reused; no unchanged check repeated"})
csvfile("196-path-source-crosswalk.csv", crosswalk)
save("196-path-source-crosswalk.json", crosswalk)
copy_paths = [
    ("root", "nativeScratchCreate -> mkdirat/openat -> A30_SCRATCH_CREATE -> register_root30", "registered exact directory/parent identity; durable registry before copy"),
    ("create", "open/open64 O_CREAT|O_EXCL -> opened -> register_file30", "Guardian identity + scratch directory fsync + registry fsync before return"),
    ("allocate", "inspectionAddressSpace.reserve -> posix_fallocate/64 -> allocation-entry/exit", "durable range intent before real allocation; errno/allocation completion retained"),
    ("read", "captureBytes -> readSync single Buffer -> uv_fs_read", "all original MAIN/WAL/SHM descriptors pinned first; verify each read; SHM hash only"),
    ("copy", "captureBytes -> writeSync(Buffer, offset, length, explicit position) -> Node SyncCall uv_fs_write nbufs=1 -> libuv pwrite", "pwrite AND pwrite64 now share durable intent/completion; short writes advance actual bytes only"),
    ("sequential", "libuv off<0 nbufs=1 -> write", "lseek-derived offset + Guardian handshake; different-number aliases refused; same-number reopened OFD still requires runtime proof"),
    ("vector", "writev/pwritev/pwritev64/pwritev2/pwritev64v2", "not selected by retained single-Buffer path; selected Scratch FD refused before effects"),
    ("kernel-copy", "copy_file_range/sendfile/sendfile64/splice", "not called by captureBytes; selected input/output Scratch FD refused before effects"),
    ("mapping-allocation", "writable mmap/mmap64; direct fallocate/fallocate64", "selected Scratch FD refused; posix_fallocate internal call is inside already-journaled intent"),
    ("metadata", "Owner native root mkdirat; registered exclusive open; Guardian unlinkat/rmdir", "Guardian sole cleanup after registered identity, closed-holder, reap and durable unlink intent; Owner captureBytes does not rename/link/unlink/rmdir"),
    ("durability", "copied_lifecycle30 -> fdatasync -> identity/digest -> fsync scratch -> COPY_VERIFIED registry", "new sync event only after actual calls succeed; old v2 state is not retroactive new sync evidence"),
    ("unsupported", "direct syscall, readonly mmap then mprotect, arbitrary malicious native writer", "NOT QUALIFIED; requires actual trace/mapping closure; admission remains CLOSED"),
]
inventory = [{"stage": stage, "actualCallGraph": graph, "coverageOrRefusal": coverage,
              "source": "storeOwnership.node.ts#captureBytes; inspectionLeaseA27.node.c; scratchRegistryA30.node.h",
              "realActorQualification": "DEFERRED", "resourceObligationReleased": False}
             for stage, graph, coverage in copy_paths]
save("reachable-copy-inventory.json", inventory)
csvfile("reachable-copy-inventory.csv", inventory)
actor_roles = ["retained Owner", "early Guardian", "lease broker", "native tracer", "Worker",
               "qualification helper", "Node executable", "PT_INTERP loader", "libc", "libstdc++",
               "libgcc_s", "libatomic", "SQLite-bearing executable", "N-API addon", "native extensions"]
actors = [{"actorOrImageRole": role,
           "actualA35Observation": images["actor"] if role in ("Node executable", "SQLite-bearing executable") else
           "actual diagnostic map when present; not execution of retained actor",
           "binding": "executed-images.json contains per-image ELF/hash/dev/inode/PT_LOAD/DT_NEEDED and raw smaps",
           "actualSyscallCoverage": False, "fdMmspaceEpochCoverage": "source implemented; actual actor execution not qualified",
           "immutableBackingProved": False, "privateCowRelocationMaximum": None,
           "lifetimeStartEndProved": False, "status": "R4_REFUSED"}
          for role in actor_roles]
csvfile("r4-actor-and-image-coverage.csv", actors)
gaps = [
    "Mapping UNKNOWN: map_files O_PATH open EPERM; cannot compare mapped object's descriptor tuple to original pin. Exact running-image fix/backport state unavailable.",
    "R4 actual pre-exec tracing, loaded interpreter/dependency backing, FD/OFD transfer, source execution, immutable backing, private COW/relocation and all actor lifetimes remain unqualified.",
    "Native isolated-memory/clone/FD-array event routes are not all generic syscall entry/exit pairs; missing pairs invalidate/leave descriptor closure unresolved.",
    "Whole-engine R3 global counts, allocator overhead, V8/SQLite parser/pager/temp/strings/objects and peak overlap remain null; no caller completion flag grants admission.",
    "Native receivers enforce wire cap before their bounded wire allocation and row/cell before decoding, but do not prove arbitrary streaming row/cell content before the initial fixed wire allocation.",
    "R5 quota, CoW, directory/registry metadata and all overlapping unreleased physical obligations remain null; fallocate/st_blocks are not overall capacity reservations.",
    "Real Owner/Guardian copy, loss, ENOSPC, interrupted close/sync/unlink and recovery integration were not executed; new source checks/ABI-v1 unit do not close these obligations.",
    "Physical same-engine catalog fixture not opened; observed counts remain null. Expected manifest and timing mutation checks are not physical qualification.",
    "External VM readiness is not demonstrated; runner prerequisites/OS/capabilities must be independently established before any external qualification.",
]
summary = {"branch": baseline["branch"], "HEAD": baseline["head"],
           "parent": run(["git", "rev-parse", "HEAD^"]).strip(), "fullDiffBase": BASE_HEAD,
           "startingA34Identity": baseline["source"]["sha256"], "finalIdentity": identity["sha256"],
           "sourceEntries": len(identity["files"]), "changedFiles": files,
           "mappingClassification": mapping["classification"], "mapFilesOpen": mapping["newOpenResult"],
           "kernel": mapping["kernel"], "catalogExpected": declarations["counts"],
           "catalogObserved": matrix["catalog"]["physicalObservedCounts"], "buildReceipt": build,
           "healthUnchanged": len(health), "historicalEvidenceUnchanged": len(historical),
           "U1": "CLOSED", "U2": "OPEN", "U3": "NOT_ACTIVATED", "U4": "NOT_ACTIVATED",
           "applicationAdmission": "CLOSED", "nativeMaterialization": "REFUSED", "capacityStatus": "NOT_RESERVED",
           "accounting": {"complete": False}, "integratedQualification": "DEFERRED",
           "completion": "BUILD VERIFIED (affected source only); no UNIT CLOSED",
           "remainingGaps": gaps}
save("report.json", summary)
markdown = "# A35 source-and-evidence checkpoint\n\n"
markdown += "Affected-source **BUILD VERIFIED** only. U2 **OPEN**. Integrated qualification **DEFERRED**.\n\n"
markdown += f"Branch `{summary['branch']}`; HEAD `{summary['HEAD']}`; parent `{summary['parent']}`.\n\n"
markdown += f"Starting identity `{summary['startingA34Identity']}`; final `{identity['sha256']}`; **196 entries**.\n\n"
markdown += f"Full patch base `{BASE_HEAD}`; later platform checkpoint preserved. {len(health)} Health and {len(historical)} historical files unchanged.\n\n"
markdown += "## Complete changed-file list\n\n" + "\n".join(f"- `{r['path']}` — `{r['sha256']}`" for r in files)
markdown += "\n\n## Remaining proof\n\n" + "\n".join("- " + gap for gap in gaps)
markdown += "\n\n## Actual build commands\n\n"
markdown += "\n".join(f"- `{json.dumps(r.get('command',r['label']))}` → exit `{r['exitCode']}`" for r in build["records"])
markdown += "\n\nAll matrices, manifests, raw command outputs, all 196 source bytes and both full diffs are included in the archive.\n"
(OUT / "report.md").write_text(markdown)
sections = {"Report": summary, "R3 full phase matrix": matrix["memoryPhaseMatrix"],
            "R5 physical matrix": matrix["diskPhaseMatrix"], "Physical catalog manifest": catalog,
            "Reachable copy paths": inventory, "R4 actor/image coverage": actors,
            "196-path source crosswalk": crosswalk, "A34 binding correction":
            json.loads((BASE / "a34-binding-correction.json").read_text())}
page = '<!doctype html><meta charset="utf-8"><title>RAHAL A35 checkpoint</title><style>body{font:15px system-ui;max-width:1200px;margin:32px auto;padding:0 24px;color:#172533}pre{white-space:pre-wrap;overflow-wrap:anywhere;background:#f2f5f8;padding:20px}h1,h2{color:#123951}</style><h1>A35 source checkpoint — U2 OPEN</h1>'
for title, value in sections.items():
    page += "<h2>" + html.escape(title) + "</h2><pre>" + html.escape(json.dumps(value, indent=2)) + "</pre>"
(OUT / "report.html").write_text(page)
save("zip-construction.json", {"ordering": "lexical UTF-8 paths", "timestamp": "1980-01-01T00:00:00",
                              "mode": "regular 0644 or executable 0755", "compression": "DEFLATE level 9",
                              "comparison": "two independently constructed archives compared byte-for-byte SHA256"})
payload = set(ROOT / p for p in identity["files"]) | set(ROOT / p for p in changed)
payload |= {p for p in BASE.rglob("*") if p.is_file()}
payload |= {fixture, ROOT / "attached_assets/RAHAL_P2.12_A35_U2_INTEGRATION_BUILD_WAVE_1795277077484.md"}
for folder in ["generated-artifacts/p212-a34/build-final", "generated-artifacts/p212-a34/mapping",
               "generated-artifacts/p212-a34/final-readonly"]:
    payload |= {p for p in (ROOT / folder).rglob("*") if p.is_file() and p.suffix != ".zip"}
payload |= {ROOT / "generated-artifacts/p212-a33/canonical-support-compatibility/recovery.json"}
payload = sorted(payload, key=lambda p: p.relative_to(ROOT).as_posix())
manifest = [{"path": p.relative_to(ROOT).as_posix(), "bytes": p.stat().st_size, "sha256": sha(p)} for p in payload]
save("archive-content-manifest.json", manifest)
payload.append(OUT / "archive-content-manifest.json")


def archive(path):
    with zipfile.ZipFile(path, "w", compression=zipfile.ZIP_DEFLATED, compresslevel=9) as z:
        for p in sorted(payload, key=lambda p: p.relative_to(ROOT).as_posix()):
            entry = zipfile.ZipInfo(p.relative_to(ROOT).as_posix(), (1980, 1, 1, 0, 0, 0))
            entry.create_system = 3
            executable = p.suffix in (".py", ".mjs") or p.name in ("guardian", "tracer", "abi-v1-refusal")
            entry.external_attr = (0o100755 if executable else 0o100644) << 16
            entry.compress_type = zipfile.ZIP_DEFLATED
            z.writestr(entry, p.read_bytes(), compresslevel=9)


first, second = OUT / "A35-complete-source-and-evidence.zip", OUT / "A35-reproducibility.zip"
archive(first)
archive(second)
if sha(first) != sha(second):
    raise RuntimeError("ZIP_NOT_BYTE_DETERMINISTIC")
with zipfile.ZipFile(first) as z:
    if z.testzip() is not None:
        raise RuntimeError("ZIP_CRC_FAILED")
    for row in manifest:
        if hashlib.sha256(z.read(row["path"])).hexdigest() != row["sha256"]:
            raise RuntimeError("ARCHIVE_CONTENT_MISMATCH")
    for p, digest in identity["files"].items():
        if hashlib.sha256(z.read(p)).hexdigest() != digest:
            raise RuntimeError("ARCHIVE_SOURCE_BINDING_FAILED")
save("archive-verification.json", {"path": first.relative_to(ROOT).as_posix(), "sha256": sha(first),
    "bytes": first.stat().st_size, "entries": len(payload), "all196SourceEntriesVerified": True,
    "allPayloadHashesVerified": True, "independentConstructionMatches": True, "CRC": "OK"})
(OUT / "A35-complete-source-and-evidence.zip.sha256").write_text(sha(first) + "  " + first.name + "\n")
print(json.dumps({"archive": str(first.relative_to(ROOT)), "sha256": sha(first),
                  "sourceIdentity": identity["sha256"], "changedFiles": len(files),
                  "historicalPreserved": len(historical), "U2": "OPEN"}, indent=2))
