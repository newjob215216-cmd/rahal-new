"""Focused checks for changed production VFS observations/catalog limits.
No old aggregate acceptance, fixture ZIP, service, live DB or UFFD probe."""
import hashlib
import json
import os
from pathlib import Path
import subprocess
import sys
import time

ROOT = Path(__file__).resolve().parents[2]
P = ROOT / "artifacts/rahal/lib/rawEvidence/persistence"
OUT = ROOT / "generated-artifacts/p212-a409" / ("focused-" + str(time.time_ns()))
NODE = ROOT / "generated-artifacts/p212-a33/runtime-recovery-public-verifier/runtime/node-v26.13.0-linux-x64/bin/node"
SUPPORT = Path("/nix/store/55byk2fn6548ni8ibgd2dyzpmk4z180w-gcc-12.2.0-lib/lib/libatomic.so.1")
ENV = {"PATH": os.environ["PATH"], "HOME": str(ROOT), "LANG": "C", "LC_ALL": "C",
       "GIT_OPTIONAL_LOCKS": "0", "GIT_PAGER": "cat", "TERM": "dumb"}
NENV = {**ENV, "LD_LIBRARY_PATH": str(SUPPORT.parent)}
OUT.mkdir(parents=True, exist_ok=False, mode=0o700)
commands, identities = [], []
before = after = error = None
retained = None
if len(sys.argv) == 3 and sys.argv[1] == "--retain-checks":
    retained = Path(sys.argv[2]).resolve()
    assert retained.parent == OUT.parent and retained.name.startswith("focused-")
elif len(sys.argv) != 1:
    raise SystemExit("Use --retain-checks with an interrupted focused-check directory")


def sha(path):
    return hashlib.sha256(Path(path).read_bytes()).hexdigest()


def run(name, args, env=ENV, marker=None):
    command = list(map(str, args))
    try:
        result = subprocess.run(command, cwd=ROOT, env=env, stdout=subprocess.PIPE,
                                stderr=subprocess.STDOUT, timeout=120)
        data, code = result.stdout, result.returncode
    except subprocess.TimeoutExpired as ex:
        data, code = (ex.stdout or b"") + b"\nFOCUSED_CHECK_TIMEOUT\n", 124
    log = OUT / (name + ".log")
    log.write_bytes(data)
    marked = marker is None or marker in data.decode(errors="replace")
    commands.append({"name": name, "command": command, "exitCode": code,
                     "requiredMarkerFound": marked, "log": str(log.relative_to(ROOT)),
                     "logSHA256": sha(log)})
    (OUT / "commands.json").write_text(json.dumps(commands, indent=2) + "\n")
    print(name, code, data.decode(errors="replace")[-1800:], flush=True)
    if code or not marked:
        raise RuntimeError(name + "_FAILED")
    return data.decode()


def verify(phase):
    for path, expected in (
        (NODE, "0adde40d1b7dfa57c8bc83cbc319758c3ec6ebba21363bb2fa752ea6b267ad1b"),
        (SUPPORT, "39ee6c3b4cc4ad39b797c561df097360dd4e45b6dfb78fe252910710b810e621"),
    ):
        one = sha(path)
        two = subprocess.check_output(["sha256sum", str(path)], env=ENV, text=True).split()[0]
        elf = subprocess.check_output(["readelf", "-h", str(path)], env=ENV, text=True)
        assert one == two == expected and "ELF64" in elf and "Advanced Micro Devices X86-64" in elf
        identities.append({"phase": phase, "path": str(path), "resolved": str(path.resolve()),
                           "pythonSHA256": one, "sha256sum": two, "elf": elf})


def source_identity():
    output = subprocess.check_output([str(NODE), "--input-type=module", "-e",
        "import{sourceIdentity}from'./scripts/p212/source-identity.mjs';"
        "console.log(JSON.stringify(sourceIdentity()))"], cwd=ROOT, env=NENV, text=True)
    return json.loads(output)


def git(*args):
    # Native qualification stays sanitized. Git is read-only and uses its
    # ordinary workspace context. A Git child in the sanitized environment
    # attempted an index lock despite optional-lock suppression; the same
    # direct read-only command in the workspace context completed.
    # Never use DANGEROUSLY_ALLOW_GIT to override the preservation boundary.
    return subprocess.check_output(["git", "--no-optional-locks",
        "-c", "core.fsmonitor=false", "-c", "core.untrackedCache=false",
        *args], cwd=ROOT)


def retain(name, marker, binaries):
    """No rerun. Fresh source compilation must reproduce the tested binaries."""
    assert retained is not None
    matches = []
    for fresh_name, prior_name in binaries:
        fresh, prior = OUT / fresh_name, retained / prior_name
        assert sha(fresh) == sha(prior), "RETAINED_BINARY_DOES_NOT_MATCH_CURRENT_SOURCE"
        matches.append({"fresh": str(fresh.relative_to(ROOT)),
                        "tested": str(prior.relative_to(ROOT)), "sha256": sha(fresh)})
    log = retained / (name + ".log")
    assert marker in log.read_text()
    commands.append({"name": name, "retained": True, "exitCode": 0,
        "exitCodeEvidence": "Recorded successful shell result before Git-check interruption",
        "requiredMarkerFound": True, "log": str(log.relative_to(ROOT)),
        "logSHA256": sha(log), "currentSourceBinaryMatches": matches})
    (OUT / "commands.json").write_text(json.dumps(commands, indent=2) + "\n")
    print(name, "RETAINED: byte-identical current-source binaries; not rerun", flush=True)


head, branch = git("rev-parse", "HEAD").decode().strip(), git("branch", "--show-current").decode().strip()
try:
    assert branch == "chore/dev-workspace-auth-hardening"
    assert head == "97b895bff12a2457f932d218522cdb0640f4013a"
    assert not git("diff", "--cached", "--name-only")
    verify("before")
    before = source_identity()
    (OUT / "source-before.json").write_text(json.dumps(before, indent=2) + "\n")
    sdk = ROOT / "generated-artifacts/p212-a34/sqlite-sdk"
    flags = ["cc", "-std=c11", "-O2", "-Wall", "-Wextra", "-Werror",
             "-fstack-usage", "-mtls-dialect=gnu", "-I", sdk]
    run("compile-observation-paths", flags + ["scripts/p212/vfs-observation-a409.c",
        "-o", OUT / "observations"])
    if retained:
        retain("new-observation-cases", '"cases":26', [("observations", "observations")])
    else:
        run("new-observation-cases", [OUT / "observations"], marker='"cases":26')
    for name in ("catalogReaderA28.node.c", "catalogCombinedA28.node.c"):
        run("compile-" + name, flags + ["-fPIC", "-shared",
            "-DRAHAL_A30_REGISTERED_CLEANUP", P / name, "-o", OUT / (name + ".so")])
    fixture = (retained or OUT) / "uri-fixture"
    if not retained:
        fixture.mkdir(mode=0o700)
    run("compile-public-uri-path", flags + ["-fPIC", "-shared",
        '-DRAHAL_A407_TEST_ROOT="' + str(fixture) + '"',
        "scripts/p212/vfs-uri-a409.c", "-o", OUT / "uri-test.so"])
    if retained:
        retain("new-public-uri-callbacks", '"event":"a409-uri-fixture-closed"',
               [("uri-test.so", "uri-test.so"),
                ("catalogReaderA28.node.c.so", "catalogReaderA28.node.c.so"),
                ("catalogCombinedA28.node.c.so", "catalogCombinedA28.node.c.so")])
    else:
        run("new-public-uri-callbacks", [NODE, "scripts/p212/vfs-uri-a409.mjs",
            OUT / "uri-test.so", fixture], env=NENV, marker='"event":"a409-uri-fixture-closed"')
    run("diff-check", ["git", "--no-optional-locks", "-c", "core.fsmonitor=false",
        "-c", "core.untrackedCache=false", "diff", "--no-ext-diff", "--no-textconv", "--check"],
        env=None)
except Exception as ex:
    error = repr(ex)
finally:
    try:
        verify("after")
        after = source_identity()
        assert before == after
        assert git("rev-parse", "HEAD").decode().strip() == head
        assert git("branch", "--show-current").decode().strip() == branch
        assert not git("diff", "--cached", "--name-only")
    except Exception as ex:
        error = (error + "; " if error else "") + repr(ex)
    changed = sorted(set(git("diff", "--name-only").decode().splitlines() +
                         git("ls-files", "--others", "--exclude-standard").decode().splitlines()))
    protected = {}
    for name in ("protected", "health", "historical", "a403"):
        path = ROOT / "generated-artifacts/p212-a404/baseline" / (name + "-preservation.json")
        entries = json.loads(path.read_text())
        rows = entries if isinstance(entries, list) else entries.get("files", [])
        if isinstance(rows, dict):
            names = set(rows)
        else:
            names = {entry["path"] for entry in rows}
        protected[name] = sorted(set(changed) & names)
    if any(protected.values()):
        error = (error + "; " if error else "") + "PROTECTED_PATH_CHANGED"
    (OUT / "receipt.json").write_text(json.dumps({
        "scope": "changed VFS callbacks and catalog profile ONLY",
        "head": head, "branch": branch, "source": before, "sourceAfter": after,
        "sourceStable": before == after, "identities": identities, "commands": commands,
        "changedFiles": changed, "protectedIntersections": protected, "error": error,
        "productionOwnerWired": False, "guardianHostAuthenticated": False,
        "providerReservation": "UNKNOWN", "mappingBackingProof": "UNKNOWN",
        "SOURCE_COMPLETE": False, "BUILD_VERIFIED": error is None,
        "TEST_VERIFIED": "FOCUSED_ONLY" if error is None else False, "UNIT_CLOSED": False,
        "gates": {"U1": "CLOSED", "U2": "OPEN", "U3": "NOT_ACTIVATED", "U4": "NOT_ACTIVATED",
                  "applicationAdmission": "CLOSED", "nativeMaterialization": "REFUSED",
                  "capacityStatus": "NOT_RESERVED", "accountingComplete": False},
    }, indent=2) + "\n")
    print("RECEIPT", (OUT / "receipt.json").relative_to(ROOT), "ERROR", error)
if error:
    raise SystemExit(1)
