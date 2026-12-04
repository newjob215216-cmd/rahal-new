"""Isolated changed-source build and source review package, not U2 acceptance.
No service startup, Git writes, live data access or runtime configuration.
Raw subprocess output is retained. Initial interactive exploration is not
represented as an exported raw transcript; that limitation is explicit.
"""
import csv
import difflib
import hashlib
import io
import json
import os
from pathlib import Path
import re
import subprocess
import sys
import time
import zipfile

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "generated-artifacts/p212-a412" / ("delivery-" + str(time.time_ns()))
OUT.mkdir(parents=True, exist_ok=False)
BUILD = OUT / "build"
BUILD.mkdir()
GIT = ["git", "--no-optional-locks", "-c", "core.fsmonitor=false", "-c",
       "core.untrackedCache=false", "-c", "diff.autoRefreshIndex=false"]
ENV = {"PATH": os.environ["PATH"], "HOME": str(ROOT), "LANG": "C", "LC_ALL": "C"}
NODE = ROOT / "generated-artifacts/p212-a33/runtime-recovery-public-verifier/runtime/node-v26.13.0-linux-x64/bin/node"
HEADERS = ROOT / "generated-artifacts/p212-a33/runtime-recovery-public-verifier/headers/node-v26.13.0/include/node"
SUPPORT = Path("/nix/store/55byk2fn6548ni8ibgd2dyzpmk4z180w-gcc-12.2.0-lib/lib/libatomic.so.1")
SDK = ROOT / "generated-artifacts/p212-a34/sqlite-sdk"
P = "artifacts/rahal/lib/rawEvidence/persistence/"
HOST = P + "connectionHostA29.node.c"
PRIVATE = P + "privateConnectionA29.node.ts"
PRODUCTION = {HOST, PRIVATE}
commands = []


def sha(data):
    return hashlib.sha256(data).hexdigest()


def save(name, value):
    (OUT / name).write_text(json.dumps(value, indent=2) + "\n")


def run(name, args, native=False, git=False):
    args = list(map(str, args))
    env = None if git else dict(ENV)
    if native:
        env["LD_LIBRARY_PATH"] = str(SUPPORT.parent)
    result = subprocess.run(args, cwd=ROOT, env=env, capture_output=True, timeout=120)
    stem = f"{len(commands)+1:02}-{name}"
    (OUT / (stem + ".stdout")).write_bytes(result.stdout)
    (OUT / (stem + ".stderr")).write_bytes(result.stderr)
    commands.append({"command": args, "cwd": str(ROOT), "exitCode": result.returncode,
                     "environment": "WORKSPACE_GIT_ONLY" if git else
                     "SANITIZED_COMMAND_SCOPED_LIBATOMIC" if native else "SANITIZED",
                     "stdout": stem + ".stdout", "stderr": stem + ".stderr",
                     "stdout_sha256": sha(result.stdout), "stderr_sha256": sha(result.stderr)})
    save("commands.json", commands)
    if result.returncode:
        raise RuntimeError(f"{name}: {result.returncode}: {result.stderr.decode(errors='replace')[-3000:]}")
    return result.stdout


def git(name, *args):
    return run(name, GIT + list(args), git=True)


def runtime(label):
    result = {}
    for path, expected in [
        (NODE, "0adde40d1b7dfa57c8bc83cbc319758c3ec6ebba21363bb2fa752ea6b267ad1b"),
        (SUPPORT, "39ee6c3b4cc4ad39b797c561df097360dd4e45b6dfb78fe252910710b810e621")]:
        digest = sha(path.read_bytes())
        assert digest == expected
        assert run(label + "-" + path.name + "-hash", ["sha256sum", path]).split()[0].decode() == expected
        elf = run(label + "-" + path.name + "-elf", ["file", "-L", path]).decode()
        assert "ELF 64-bit" in elf
        result[str(path)] = {"resolved": str(path.resolve()), "sha256": digest, "ELF": elf}
    return result


try:
    baseline = {
        "head": git("entry-head", "rev-parse", "HEAD").decode().strip(),
        "tree": git("entry-tree", "rev-parse", "HEAD^{tree}").decode().strip(),
        "branch": git("entry-branch", "branch", "--show-current").decode().strip(),
        "history": git("entry-history", "log", "-4", "--format=%H %P %s").decode(),
        "initialInteractiveStatus": "EMPTY_BEFORE_EDITS; observed in chat, not exported raw transcript",
        "snapshotMethod": "Initial tree was clean. HEAD blobs supply the pre-edit hashes for the two edited tracked files.",
    }
    assert baseline["head"] == "7c9fac98fba9dd1469f7c396676258a7b94bb8b2"
    git("ancestry", "merge-base", "--is-ancestor", "1faf53d3a3fb2e95e42ec89a162ab9dc357fe577", baseline["head"])
    assert baseline["branch"] == "chore/dev-workspace-auth-hardening"
    tracked = git("tracked", "ls-files", "-z").decode().split("\0")[:-1]
    changed = git("changed", "diff", "--no-ext-diff", "--no-textconv", "--name-only").decode().splitlines()
    assert set(changed) == PRODUCTION
    baseline["files"] = {p: sha((ROOT / p).read_bytes()) for p in tracked if (ROOT / p).is_file()}
    for p in sorted(PRODUCTION):
        baseline["files"][p] = sha(git("entry-" + Path(p).name, "show", baseline["head"] + ":" + p))
    save("baseline.json", baseline)
    before = {p: sha((ROOT / p).read_bytes()) for p in tracked if (ROOT / p).is_file()}
    pins = runtime("before")
    run("compiler", ["cc", "--version"])
    run("linker", ["ld", "--version"])
    run("kernel", ["uname", "-a"])
    # Read exact official release source. No bootstrap connection is opened.
    tar = SDK / "node-v26.13.0.tar.xz"
    tar_digest = sha(tar.read_bytes())
    assert tar_digest == "263f639ecfa7a17b49438d76cdbf9aff73179e3c7cb789da69b900718427fa2e"
    node_source = run("exact-node-sqlite-source", ["tar", "-xOf", tar, "node-v26.13.0/src/node_sqlite.cc"])
    assert b"int default_flags = SQLITE_OPEN_URI;" in node_source
    assert b"SQLITE_OPEN_READWRITE | SQLITE_OPEN_CREATE | SQLITE_OPEN_URI" in node_source
    save("engine-open-source-evidence.json", {
        "archive": str(tar.relative_to(ROOT)), "archiveSHA256": tar_digest,
        "node_sqlite_cc_SHA256": sha(node_source),
        "OwnerOpen": "Database::Open uses sqlite3_open_v2 with SQLITE_OPEN_URI and null named-VFS argument",
        "BackupDestination": "ScheduleBackup separately opens destination with READWRITE|CREATE|URI and null VFS argument",
        "conclusion": "URI vfs= selects an ALREADY REGISTERED VFS; source VFS is not inherited by backup destination",
        "runtimeURIExercise": "NOT_REPEATED; prior evidence historical only",
        "missing": "Authenticated native host plus pre-Owner-open handoff of the exact approved engine API table",
        "notUsed": ["default VFS replacement", "bootstrap database", "hidden Node/V8 layouts", "second SQLite engine"]
    })
    flags = ["cc", "-std=c11", "-O2", "-Wall", "-Wextra", "-Werror", "-fstack-usage",
             "-mtls-dialect=gnu", "-fPIC", "-shared", "-I", HEADERS, "-I", SDK]
    run("compile-changed-host", flags + [ROOT / HOST, "-o", BUILD / "connection-host.node"])
    run("host-elf", ["file", BUILD / "connection-host.node"])
    run("host-size", ["size", BUILD / "connection-host.node"])
    check_inputs = {"nativeBinarySHA256": sha((BUILD / "connection-host.node").read_bytes()),
                    "scriptSHA256": sha((ROOT / "scripts/p212/host-reference-a412.mjs").read_bytes()),
                    "nodeSHA256": sha(NODE.read_bytes()), "supportSHA256": sha(SUPPORT.read_bytes())}
    save("check-inputs.json", check_inputs)
    # The earlier invocation completed this real lifecycle check before the
    # unrelated --check/TypeScript parser error. Reuse it only with a fresh
    # byte-identical host build; do not repeat its unchanged successful batch.
    reused = None
    for previous in sorted(OUT.parent.glob("delivery-*"), reverse=True):
        receipt = previous / "commands.json"
        old_binary = previous / "build/connection-host.node"
        old_inputs = previous / "check-inputs.json"
        if (previous == OUT or not receipt.is_file() or not old_binary.is_file()
                or not old_inputs.is_file() or json.loads(old_inputs.read_text()) != check_inputs):
            continue
        for item in json.loads(receipt.read_text()):
            if ("host-reference-a412.mjs" in " ".join(item["command"]) and item["exitCode"] == 0
                    and sha(old_binary.read_bytes()) == sha((BUILD / "connection-host.node").read_bytes())):
                output = (previous / item["stdout"]).read_bytes()
                assert sha(output) == item["stdout_sha256"]
                reused = {"directory": str(previous.relative_to(ROOT)), "command": item,
                          "binarySHA256": sha(old_binary.read_bytes()),
                          "basis": "Fresh changed-host build byte-identical; lifecycle script unmodified since successful execution"}
                targeted = json.loads(output)
                break
        if reused:
            break
    if not reused:
        result = run("changed-reference-lifecycle", [NODE, "--expose-gc",
                     ROOT / "scripts/p212/host-reference-a412.mjs", BUILD / "connection-host.node"], native=True)
        targeted = json.loads(result)
    save("targeted-evidence-reuse.json", reused)
    assert targeted["consumeFailedDeletionRuntimeCoverage"] is False
    # The exact retained runtime's --check parses the raw TypeScript text
    # without stripping types. Use the already-installed compiler's syntax
    # diagnostics instead; this is NOT a transitive TypeScript typecheck.
    run("changed-owner-wrapper-syntax", [NODE, "-e", """
const ts=require('./node_modules/typescript');
const fs=require('node:fs');
const file=process.argv[1];
const r=ts.transpileModule(fs.readFileSync(file,'utf8'),{
  fileName:file,reportDiagnostics:true,
  compilerOptions:{target:ts.ScriptTarget.ESNext,module:ts.ModuleKind.ESNext}
});
const errors=(r.diagnostics||[]).filter(d=>d.category===ts.DiagnosticCategory.Error);
for(const d of errors)console.error(ts.flattenDiagnosticMessageText(d.messageText,'\\n'));
if(errors.length)process.exitCode=1;
else console.log(JSON.stringify({file,syntax:'VERIFIED',types:'NOT_CHECKED',compiler:ts.version}));
""", ROOT / PRIVATE], native=True)
    assert runtime("after") == pins
    assert before == {p: sha((ROOT / p).read_bytes()) for p in before}
    save("build-and-tests.json", {"BUILD_VERIFIED": "CHANGED_HOST_ONLY",
        "TEST_VERIFIED": "ACTUAL_NAPI_LIFECYCLE_ONLY", "SOURCE_COMPLETE": False,
        "UNIT_CLOSED": False, "integratedAcceptanceRun": False, "targeted": targeted,
        "runtime": pins, "artifactSHA256": sha((BUILD / "connection-host.node").read_bytes()),
        "uncovered": "No runtime failed-delete/BOUND29 test: real issuer absent; no mock or synthetic authority introduced",
        "OwnerWrapper": "SYNTAX_CHECK_ONLY; unreachable real opener not executed; not a TypeScript typecheck"})

    assert not git("staged-diff", "diff", "--cached", "--name-only")
    git("diff-check", "diff", "--no-ext-diff", "--no-textconv", "--check")
    patch = git("source-diff", "diff", "--no-ext-diff", "--no-textconv", "--binary", "--full-index", baseline["head"])
    git("diff-stat", "diff", "--no-ext-diff", "--stat", baseline["head"])
    git("name-status", "diff", "--no-ext-diff", "--name-status", baseline["head"])
    new = git("untracked", "ls-files", "--others", "--exclude-standard", "-z").decode().split("\0")[:-1]
    assert set(new) == {"scripts/p212/host-reference-a412.mjs", "scripts/p212/deliver-a412.py"}
    ending = {"head": git("ending-head", "rev-parse", "HEAD").decode().strip(),
              "tree": git("ending-tree", "rev-parse", "HEAD^{tree}").decode().strip(),
              "branch": git("ending-branch", "branch", "--show-current").decode().strip(),
              "history": git("ending-history", "log", "-4", "--format=%H %P %s").decode(),
              "status": git("ending-status", "status", "--porcelain=v2", "--branch").decode()}
    assert all(ending[k] == baseline[k] for k in ("head", "tree", "branch", "history"))
    assert not (ROOT / ".git/index.lock").exists()
    preserved = {p: digest for p, digest in baseline["files"].items()
                 if p not in PRODUCTION and (ROOT / p).is_file() and sha((ROOT / p).read_bytes()) == digest}
    assert len(preserved) == len(baseline["files"]) - len(PRODUCTION)
    save("protected-and-preserved-files.json", {"allOtherTrackedFilesIdentical": True,
        "files": preserved,
        "includes": ["Health V9", "Health V2", "Task 8", "Phase 1/2",
                     "manifests", "lockfiles", "runtime configuration", "historical tracked evidence"],
        "operationalBoundaries": {"GitWrites": False, "MainPromotion": False,
            "servicesRestarted": False, "deployment": False, "migrations": False,
            "liveDatabaseAccess": False, "R2Access": False, "UFFDRetry": False,
            "secretInspection": False}})
    save("ending.json", ending)
    rows = io.StringIO()
    w = csv.writer(rows)
    w.writerow(["path", "status", "baselineSHA256", "endingSHA256", "purpose"])
    for p in sorted(PRODUCTION) + sorted(new):
        w.writerow([p, "MODIFIED" if p in PRODUCTION else "ADDED", baseline["files"].get(p, "ABSENT"),
                    sha((ROOT / p).read_bytes()), "production reference quarantine/cleanup" if p in PRODUCTION else "targeted check/delivery"])
    (OUT / "changed-files.csv").write_text(rows.getvalue())
    for p in sorted(new):
        data = (ROOT / p).read_text()
        patch += (f"diff --git a/{p} b/{p}\nnew file mode 100644\n" +
                  "".join(difflib.unified_diff([], data.splitlines(keepends=True),
                           fromfile="/dev/null", tofile="b/" + p))).encode()
    (OUT / "complete-source.diff").write_bytes(patch)
    save("unresolved-dependencies.json", [
        {"dependency": "Real Guardian native authentication/host installer",
         "boundary": "Native Owner/Guardian/namespace/epoch identity, storage and operation issuers and cleanup ownership",
         "status": "NOT_IMPLEMENTED; local production work remains; not mislabeled as solely an external blocker"},
        {"dependency": "Approved pre-open same-engine API-table handoff",
         "boundary": "catalogReader currently receives sqlite3_api_routines only at extension initialization on an already open DB",
         "status": "UNRESOLVED; no supported pre-open handoff integrated; URI support alone does not supply it"},
        {"dependency": "External authenticated capacity reservation/release and trust provenance",
         "status": "UNKNOWN; no provider endpoint, receipt, local-counter equivalence or support submission invented"},
        {"dependency": "Exact backing identity and whole-actor COW/release authority",
         "status": "UNPROVEN; mismatch refusal retained; no denied UFFD route retried"}
    ])
    save("integration-status.json", {
        "OwnerConnection": "UNWIRED_REFUSED_BEFORE_OPEN",
        "GuardianVFSRegistration": "UNWIRED; no authenticated caller installs host before target opens",
        "TenCategories": "INCOMPLETE; authentic issuers/callers not integrated for all ten",
        "ScratchInspector": "INCOMPLETE; destination Guardian selection and trusted lease chain unresolved",
        "GuardCatalog": "INCOMPLETE; exact final physical inventory not supplied by this change",
        "WholeEngineResources": "INCOMPLETE; native arena is not Node/V8/SQLite/DSO/actor admission",
        "SOURCE_COMPLETE": False, "BUILD_VERIFIED": "CHANGED_HOST_ONLY",
        "TEST_VERIFIED": "CHANGED_NAPI_LIFECYCLE_ONLY", "UNIT_CLOSED": False,
        "U1": "CLOSED", "U2": "OPEN", "U3": "NOT_ACTIVATED", "U4": "NOT_ACTIVATED",
        "officialCompletionPercent": 25, "applicationAdmission": "CLOSED",
        "nativeMaterialization": "REFUSED", "capacityStatus": "NOT_RESERVED",
        "accounting.complete": False, "support": "NOT_SUBMITTED",
        "independentImplementationRemains": True})
    (OUT / "README.md").write_text("""# A40.12 — incomplete production implementation

This is NOT completion of the Owner directive or final U2 acceptance.
Actual authenticated Owner-to-Guardian-to-VFS opening remains unwired.
Independent local implementation remains; external provider authority is not
the only unfinished condition. U2 OPEN, U3/U4 NOT ACTIVATED, official 25%.

Production: corrected consume() to check reference deletion before clearing
the handle or advancing state. Unified deletion retains uncertain references,
quarantines further use and permanently retains the slot/module charge.
Reviewed create, bind, invalidate, finalize and module teardown: acquisition
failures retain ambiguous charges, failed External creation never manually
finalizes a potentially published handle, module registration uncertainty
cannot recycle the image, teardown refuses further context use. Callback
argument status is checked, and transaction serial overflow is checked before
increment. The object host is still NOT a sqlite3* or Guardian authority.
The actual Owner wrapper's cleanup now checks native invalidation and database
close independently and preserves uncertain release across repeated close().
An uncertain database close invokes the native revocation-only quarantine,
which retains database/statement references and arena/module charges across
GC. Loading an older host without this cleanup entry is refused. Quarantine
cannot issue a transaction, host grant, reservation or Guardian authority.
This corrects a release-reporting defect, not the missing production opening
chain. Wrapper syntax was checked; no full API or transitive typecheck was run.

BUILD VERIFIED: changed N-API host only.
TEST VERIFIED: real N-API lifecycle, invalidation, live External retention,
GC slot reuse, missing-issuer refusal, and actual environment teardown only.
The changed native quarantine was exercised with all sixteen live contexts,
then GC and repeated invalidation; their slots remained charged.
No failed napi_delete_reference runtime injection was used. consume() cannot
reach BOUND29 without the absent actual Core issuer; failure branch coverage
is NOT claimed. No unchanged historical VFS batch or final acceptance ran.
No SQLite fixture, bootstrap connection or live database was opened here.

The exact retained Node source confirms SQLITE_OPEN_URI for both actual Owner
construction and backup destination construction. This does not register a
VFS or supply Guardian authority. No fake native host, SQL/JS authority setter,
default-VFS replacement, second engine or unsupported Node layout was added.

source/ preserves the ending relevant source/static tree and all new source
files. complete-source.diff is against the actual preserved descendant HEAD.
baseline.json explicitly distinguishes clean entry evidence from later capture.
All other tracked file hashes, including protected areas, are preserved.
Initial interactive exploration predates this command harness: full raw
transcripts for those earlier shell calls were NOT exported. commands.json
and numbered stdout/stderr contain every child command run by this delivery
harness, including builds, runtime checks and final preservation inspection.
This limitation is not represented as complete transcript coverage.

source-sha256.json binds exported source/reference bytes. Exclusions list
private agent files, credentials, databases, dependencies/caches, historical
generated artifacts and non-source data. No private note contents exported.
reference-inputs contains exact SDK headers; the compiled addon is review
evidence, not runtime selection, application admission or native materialization.
See unresolved-dependencies.json and integration-status.json for exact gaps.
""")
    source = {}
    excluded = []
    suffixes = {".ts", ".tsx", ".js", ".jsx", ".mjs", ".cjs", ".py", ".c", ".h", ".cc", ".cpp",
                ".rs", ".go", ".java", ".kt", ".kts", ".swift", ".sh", ".md", ".mdx", ".json",
                ".yaml", ".yml", ".toml", ".sql", ".html", ".css", ".scss", ".svg", ".txt",
                ".lock", ".png", ".jpg", ".jpeg", ".webp", ".ico", ".ttf", ".woff", ".woff2"}
    for p in sorted(set(tracked + new)):
        path = ROOT / p
        if (any(x in Path(p).parts for x in (".git", ".agents", ".local", "node_modules", "native-artifacts",
                                           "attached_assets", "generated-artifacts")) or
            path.is_symlink() or not path.is_file() or
            Path(p).name.startswith(".env") or
            re.search(r"(^|[._/-])(secret|secrets|credential|credentials|token|tokens)([._/-]|$)", p.lower()) or
            re.search(r"\.(pem|key|db|sqlite(?:3)?)(?:$|[.-])|-(?:wal|shm)$", p.lower()) or
            (path.suffix.lower() not in suffixes and path.name not in
             {".gitignore", ".replitignore", ".prettierignore", ".prettierrc", "LICENSE", "NOTICE"})):
            excluded.append(p)
            continue
        source["source/" + p] = path.read_bytes()
    for directory, names, label in [
        (HEADERS, ["node_api.h", "node_api_types.h", "js_native_api.h", "js_native_api_types.h"], "node-sdk"),
        (SDK, ["sqlite3.h", "sqlite3ext.h"], "sqlite-sdk")]:
        for name in names:
            source["reference-inputs/" + label + "/" + name] = (directory / name).read_bytes()
    source["reference-inputs/node_sqlite.cc"] = node_source
    source["reference-inputs/active-owner-directive.txt"] = (ROOT / "attached_assets/Pasted--RAHAL-P2-12-A40-12-Production-Integration-Implementati_1795358133768.txt").read_bytes()
    save("exclusions.json", {"reason": "Credential/database/private/cache/historical-generated/non-source safety exclusions",
                             "paths": excluded})
    save("source-sha256.json", {p: sha(data) for p, data in source.items()})
    archive = OUT / "RAHAL_P2.12_A40.12_SOURCE_AND_CHANGE_PACKAGE.zip"
    with zipfile.ZipFile(archive, "x", compression=zipfile.ZIP_DEFLATED) as z:
        for p, data in source.items():
            z.writestr(p, data)
        for p in sorted(OUT.rglob("*")):
            if p.is_file() and p != archive:
                z.write(p, "evidence/" + str(p.relative_to(OUT)))
        # Preserve earlier invocations, including failed builds and the prior
        # intermediate successful package, without recursively nesting ZIPs.
        for previous in sorted(OUT.parent.glob("delivery-*")):
            if previous == OUT or not (previous / "commands.json").is_file():
                continue
            for p in sorted(previous.rglob("*")):
                if p.is_file() and p.suffix in {".stdout", ".stderr", ".json", ".diff", ".csv"}:
                    z.write(p, "prior-attempts/" + previous.name + "/" + str(p.relative_to(previous)))
    with zipfile.ZipFile(archive) as z:
        assert z.testzip() is None
        for p, data in source.items():
            assert sha(z.read(p)) == sha(data)
    identity = {"path": str(archive.relative_to(ROOT)), "bytes": archive.stat().st_size,
                "sha256": sha(archive.read_bytes()), "sourceFiles": len(source),
                "closure": False, "commands": len(commands)}
    save("archive-identity.json", identity)
    print(json.dumps(identity))
except Exception as error:
    save("delivery-error.json", {"error": str(error), "commands": len(commands), "U2": "OPEN"})
    raise
