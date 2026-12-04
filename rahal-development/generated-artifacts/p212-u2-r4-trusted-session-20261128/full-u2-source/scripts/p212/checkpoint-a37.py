"""A37.1 read-only inspection and immutable evidence collection.

Only new files under generated-artifacts/p212-a37 are written. No package
installation, security-policy change, VM boot, application or database startup.
All child environments are explicit; authenticated endpoints are not used.
"""
import csv
import datetime
import hashlib
import json
import os
import pathlib
import re
import shutil
import subprocess
import sys
import time
import urllib.error
import urllib.request
import zipfile

ROOT = pathlib.Path(__file__).resolve().parents[2]
OUT = ROOT / "generated-artifacts/p212-a37"
ENV = {"PATH": os.environ["PATH"], "GIT_OPTIONAL_LOCKS": "0", "HOME": "/tmp"}
os.chdir(ROOT)
sha = lambda p: hashlib.sha256(pathlib.Path(p).read_bytes()).hexdigest()
records = []


def save(path, value):
    target = OUT / path
    target.parent.mkdir(parents=True, exist_ok=True)
    with target.open("x") as f:
        f.write(json.dumps(value, indent=2) + "\n")


def run(label, args, timeout=30):
    started = time.monotonic()
    now = datetime.datetime.now(datetime.timezone.utc).isoformat()
    try:
        p = subprocess.run(args, env=ENV, capture_output=True, timeout=timeout)
        code, stdout, stderr = p.returncode, p.stdout, p.stderr
    except (OSError, subprocess.TimeoutExpired) as error:
        code, stdout = 127 if isinstance(error, OSError) else 124, b""
        stderr = str(error).encode()
    paths = {}
    for suffix, data in [("stdout", stdout), ("stderr", stderr)]:
        path = OUT / "raw" / (label + "." + suffix)
        path.parent.mkdir(parents=True, exist_ok=True)
        with path.open("xb") as f:
            f.write(data)
        paths[suffix] = {"path": str(path.relative_to(ROOT)), "sha256": sha(path)}
    executable = shutil.which(args[0], path=ENV["PATH"])
    row = {"label": label, "command": args, "cwd": str(ROOT), "timestamp": now,
           "durationSeconds": time.monotonic() - started, "exitCode": code,
           "environment": ENV, "environmentSHA256": hashlib.sha256(
               json.dumps(ENV, sort_keys=True).encode()).hexdigest(),
           "tool": {"resolved": str(pathlib.Path(executable).resolve()), "sha256": sha(executable)}
           if executable else None, **paths}
    records.append(row)
    return code, stdout.decode(errors="replace")


def identity():
    code, text = run("live-source", ["node", "--input-type=module", "-e",
        "import{sourceIdentity}from'./scripts/p212/source-identity.mjs';console.log(JSON.stringify(sourceIdentity()))"])
    if code:
        raise RuntimeError("SOURCE_IDENTITY_FAILED")
    return json.loads(text)


def baseline():
    prior = ROOT / "generated-artifacts/p212-a361/final"
    expected = json.loads((prior / "source-manifest.json").read_text())
    current = identity()
    changes = [{"path": p, "expected": h, "actual": current["files"].get(p)}
               for p, h in expected["files"].items() if current["files"].get(p) != h]
    archive = prior / "A361-complete-source-and-evidence.zip"
    assert sha(archive) == "092ed7167d900509a8d0b59a7a49afbbdf67e4fb6b5a43aa7800aff19ecd5d63"
    payloads = json.loads((prior / "archive-content-manifest.json").read_text())
    # Accept no archive members omitted from the separately delivered manifest.
    manifest = payloads["entries"] if isinstance(payloads, dict) and "entries" in payloads else payloads
    with zipfile.ZipFile(archive) as z:
        assert z.testzip() is None
        embedded = [n for n in z.namelist() if n.endswith("/A35-complete-source-and-evidence.zip")]
        assert len(embedded) == 1
        assert hashlib.sha256(z.read(embedded[0])).hexdigest() == \
            "8872d6c41f32226ebb46ad2bc2b71ea2e7b0655ed6c67670906a47b2b92b1856"
        # Manifest schema is checked rather than assumed.
        if isinstance(manifest, list):
            for row in manifest:
                name = row.get("path", row.get("name"))
                assert name in z.namelist() and hashlib.sha256(z.read(name)).hexdigest() == row["sha256"]
        else:
            raise RuntimeError("UNKNOWN_A361_PAYLOAD_MANIFEST_SCHEMA")
    preservation = {}
    for name in ["protected", "health", "historical"]:
        rows = json.loads((prior / (name + "-preservation.json")).read_text())
        observations = [{**r, "observedA37": sha(ROOT / r["path"])} for r in rows]
        bad = [r["path"] for r in observations if r["observedA37"] != r["expected"]]
        save("baseline/" + name + "-preservation.json", observations)
        preservation[name] = {"count": len(rows), "mismatches": bad}
        assert not bad
    git = {}
    for label, args in {
        "branch": ["branch", "--show-current"], "head": ["rev-parse", "HEAD"],
        "parent": ["rev-parse", "HEAD^"], "status": ["status", "--porcelain=v1"],
        "staged": ["diff", "--cached", "--name-status"], "changed": ["diff", "--name-status"],
        "ancestry": ["merge-base", "--is-ancestor", "a7b5c0c679135e95d30f1d6ecaa8991b99f7d56c", "HEAD"],
        "descendant": ["log", "--format=%H %P %s", "a7b5c0c679135e95d30f1d6ecaa8991b99f7d56c..HEAD"]
    }.items():
        code, text = run("baseline-" + label, ["git", *args])
        git[label] = {"exitCode": code, "output": text}
        assert code == 0
    sizes = json.loads((prior / "changed-files.json").read_text())
    for row in sizes:
        assert sha(ROOT / row["path"]) == row["sha256"]
        assert (ROOT / row["path"]).stat().st_size == row["bytes"]
    save("baseline/live-baseline.json", {
        "historicalSource": expected, "liveSource": current, "historicalEntryDifferences": changes,
        "newEvidenceTools": sorted(set(current["files"]) - set(expected["files"])),
        "a361ArchiveSHA256": sha(archive), "payloadEntriesVerified": len(manifest),
        "a361ChangedEntriesVerified": len(sizes), "preservation": preservation, "git": git,
        "historicalReceiptsRebound": False,
        "note": "Original 206-entry bytes verified separately from newly added A37 evidence tool."})
    assert not changes


def read_metadata(label, path):
    return run(label, ["cat", path])


def preflight():
    for label, args in [
        ("uname", ["uname", "-a"]), ("architecture", ["uname", "-m"]),
        ("limits", ["cat", "/proc/self/limits"]), ("disk", ["df", "-Pk", str(ROOT), "/tmp"]),
        ("inodes", ["df", "-Pi", str(ROOT), "/tmp"]),
        ("workspace-stat", ["stat", "-f", "-c", "%T %s %b %f %a %c %d", str(ROOT), "/tmp"]),
    ]:
        run(label, args)
    for label, path in {
        "kernel": "/proc/version", "mountinfo": "/proc/self/mountinfo",
        "mounts": "/proc/mounts", "membership": "/proc/self/cgroup",
        "ptrace-scope": "/proc/sys/kernel/yama/ptrace_scope",
        "memory-max": "/sys/fs/cgroup/memory.max", "memory-current": "/sys/fs/cgroup/memory.current",
        "cpu-max": "/sys/fs/cgroup/cpu.max", "pids-max": "/sys/fs/cgroup/pids.max",
        "controllers": "/sys/fs/cgroup/cgroup.controllers",
        "os-release": "/etc/os-release"
    }.items():
        read_metadata(label, path)
    # Whitelist kernel arguments: unknown argument values are never copied.
    raw_cmdline = pathlib.Path("/proc/cmdline").read_text()
    cmdline = [p if p in ["ro", "rw", "quiet"] or p.startswith(("console=", "panic=", "loglevel="))
               else p.split("=", 1)[0] + "=<REDACTED>" for p in raw_cmdline.split()]
    status = [l for l in pathlib.Path("/proc/self/status").read_text().splitlines()
              if l.startswith(("Cap", "Seccomp", "NoNewPrivs", "TracerPid", "NSpid"))]
    kvm = {"exists": os.path.lexists("/dev/kvm")}
    try:
        st = os.lstat("/dev/kvm")
        kvm["metadata"] = {"dev": st.st_dev, "rdev": st.st_rdev, "mode": st.st_mode,
                           "uid": st.st_uid, "gid": st.st_gid}
        fd = os.open("/dev/kvm", os.O_RDWR | os.O_CLOEXEC)
        os.close(fd)
        kvm["openedWithoutPolicyChange"] = True
    except OSError as error:
        kvm.update({"openedWithoutPolicyChange": False, "errno": error.errno})
    qemu = shutil.which("qemu-system-x86_64")
    if qemu:
        run("qemu-version", [qemu, "--version"])
        run("qemu-accelerators", [qemu, "-accel", "help"])
    # No negative claim about TCG's underlying compatibility without a binary.
    # The only approved installer changes project config and restarts workflows.
    # Both are prohibited here; do not invoke it or sideload a bypass package.
    decision = {
        "label": "REPLIT_FULL_VM_UNAVAILABLE",
        "scope": "current inspected and authorized tool environment, not platform-wide",
        "kvm": kvm, "qemuSystemBinary": qemu, "tcgBootAttempted": False,
        "tcgKernelCompatibility": "UNKNOWN", "guestStarted": False,
        "reason": "No accessible KVM device or installed QEMU system binary. Standard package installer changes configuration and restarts workflows, prohibited by this directive."
                  if not qemu else "QEMU found; guest selection requires a separate resource/image evaluation; this collector never boots a guest.",
        "capacityStatus": "NOT_RESERVED", "outerQuotaCowPhysicalGuarantee": None,
        "guestDependentEvidence": "NOT_AVAILABLE_IN_REPLIT",
        "cmdlineRedacted": cmdline, "securityStatus": status,
        "namespaces": {p.name: os.readlink(p) for p in pathlib.Path("/proc/self/ns").iterdir()},
        "diskDisplayedFreeIsReservation": False,
        "scratchCandidate": "/tmp", "actualAcceptedScratchRoot": "NOT_BOUND_BY_PREFLIGHT",
        "statxEvidence": "pending source-bound native path probe; stat -f is not statx",
        "installationOrSecurityChanges": False}
    if qemu:
        decision["label"] = "UNRESOLVED_REQUIRES_GUEST_EVALUATION"
        decision["guestDependentEvidence"] = "NOT_QUALIFIED"
    save("environment/replit-preflight.json", decision)
    save("environment/ubuntu-guest-manifest.json", {
        "started": False, "imageDownloaded": False, "imageVerified": False,
        "kernel": None, "filesystem": None, "blockTopology": None,
        "reason": decision["reason"], "evidence": "environment/replit-preflight.json"})


def fetch(label, url, maximum=1048576):
    started = time.monotonic()
    request = urllib.request.Request(url, headers={"User-Agent": "RAHAL-U2-public-source-review",
                                                  "Accept": "application/vnd.github+json"})
    row = {"url": url, "timestamp": datetime.datetime.now(datetime.timezone.utc).isoformat(),
           "request": {"method": "GET", "credentials": False}, "maximumBytes": maximum}
    try:
        with urllib.request.urlopen(request, timeout=20) as response:
            data = response.read(maximum + 1)
            row.update({"status": response.status, "truncated": len(data) > maximum})
            data = data[:maximum]
        target = OUT / "research/raw" / label
        target.parent.mkdir(parents=True, exist_ok=True)
        with target.open("xb") as f:
            f.write(data)
        row.update({"path": str(target.relative_to(ROOT)), "sha256": sha(target)})
        result = data
    except (OSError, urllib.error.URLError) as error:
        row.update({"errorType": type(error).__name__, "error": str(error)})
        result = None
    row["durationSeconds"] = time.monotonic() - started
    save("research/requests/" + label + ".json", row)
    return result


def research():
    rows = []
    for repo, files, use, gap, limitation in [
        ("qemu/qemu", ["README.rst", "COPYING", "docs/system/introduction.rst"],
         "Full-system TCG/KVM reference only; no installation or code imported", "U2.5/U2.7",
         "No installed system emulator; host physical backing cannot be proved by a guest"),
        ("checkpoint-restore/criu", ["README.md", "COPYING", "criu/seize.c"],
         "Review task-freeze sequencing only", "U2.5", "Not an RAHAL process-tree proof"),
        ("linux-test-project/ltp", ["README.md", "COPYING", "testcases/kernel/syscalls/kcmp/kcmp01.c"],
         "Kernel conformance comparison only", "U2.5", "No guest; privileged tests not executed"),
        ("kdave/xfstests", ["README", "LICENSES/GPL-2.0", "tests/generic/013"],
         "Destructive filesystem testing rejected on project volume", "U2.7",
         "No disposable bounded guest block device available"),
        ("albertito/libfiu", ["README", "LICENSE", "libfiu/fiu.h"],
         "No import; narrow compile-time/link-time owned test hooks preferred", "U2.4",
         "User-space injection is not physical power loss"),
        ("utsaslab/crashmonkey", ["README.md", "LICENSE"],
         "Optional comparison only; not adopted", "U2.7", "Kernel module compatibility unqualified")
    ]:
        name = repo.replace("/", "__")
        data = fetch(name + "-discovery.json", "https://api.github.com/repos/" + repo + "/commits?per_page=1")
        commit = json.loads(data)[0]["sha"] if data else None
        reviewed = []
        if commit:
            assert re.fullmatch(r"[0-9a-f]{40}", commit)
            for number, file in enumerate(files):
                raw = fetch(name + "-" + str(number) + ".txt",
                    "https://raw.githubusercontent.com/" + repo + "/" + commit + "/" + file)
                reviewed.append({"file": file, "retrieved": raw is not None,
                                 "sha256": hashlib.sha256(raw).hexdigest() if raw else None})
        rows.append({"url": "https://github.com/" + repo, "resolvedCommit": commit,
                     "discovery": "default-branch discovery then immutable SHA requests, not floating source reuse",
                     "license": "see exact retained license file; no code adopted" if commit else "UNAVAILABLE",
                     "filesReviewed": reviewed, "technique": use, "gap": gap,
                     "versionCompatibility": "NOT_QUALIFIED_NO_UPSTREAM_TOOL_EXECUTED",
                     "limitation": limitation, "importedFiles": []})
    for name, url in [
        ("ubuntu-releases", "https://releases.ubuntu.com/24.04/SHA256SUMS"),
        ("ubuntu-signature", "https://releases.ubuntu.com/24.04/SHA256SUMS.gpg"),
        ("replit-architecture", "https://frontier.replit.com/sandbox-engine-microvms-part-1/"),
        ("sqlite-backup", "https://sqlite.org/backup.html"),
        ("linux-ptrace", "https://man7.org/linux/man-pages/man2/ptrace.2.html"),
        ("linux-kcmp", "https://man7.org/linux/man-pages/man2/kcmp.2.html"),
        ("linux-statx", "https://man7.org/linux/man-pages/man2/statx.2.html"),
        ("linux-fsync", "https://man7.org/linux/man-pages/man2/fsync.2.html")
    ]:
        fetch(name + ".raw", url)
    save("research/repository-review.json", rows)
    target = OUT / "research/repository-review.csv"
    with target.open("x") as f:
        writer = csv.DictWriter(f, fieldnames=list(rows[0]))
        writer.writeheader()
        writer.writerows({k: json.dumps(v) if isinstance(v, list) else v for k, v in r.items()} for r in rows)


mode = sys.argv[1] if len(sys.argv) == 2 else ""
try:
    {"baseline": baseline, "preflight": preflight, "research": research}[mode]()
finally:
    save("commands/" + mode + ".json", records)
