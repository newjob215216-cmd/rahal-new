"""Kernel-aware forensic receipt, with pinned descriptor and read-only control.
No security policy changes, external databases, runtime substitution or ptrace.
"""
import hashlib
import json
import os
import pathlib
import platform
import re
import subprocess
import struct

ROOT = pathlib.Path(__file__).resolve().parents[2]
OUT = ROOT / "generated-artifacts/p212-a35/mapping"
NODE = ROOT / "generated-artifacts/p212-a33/runtime-recovery-public-verifier/runtime/node-v26.13.0-linux-x64/bin/node"
LIB = pathlib.Path("/nix/store/55byk2fn6548ni8ibgd2dyzpmk4z180w-gcc-12.2.0-lib/lib/libatomic.so.1")
ENV = {"PATH": os.environ["PATH"]}
EXPECTED = {"node": "0adde40d1b7dfa57c8bc83cbc319758c3ec6ebba21363bb2fa752ea6b267ad1b",
            "support": "39ee6c3b4cc4ad39b797c561df097360dd4e45b6dfb78fe252910710b810e621"}
sha = lambda p: hashlib.sha256(p.read_bytes()).hexdigest()
OUT.mkdir(parents=True, exist_ok=False)
receipt = {"environment": "REPLIT", "starting196": json.loads((ROOT / "generated-artifacts/p212-a35/baseline.json").read_text())["source"],
           "sourceHashes": {p: sha(ROOT / p) for p in ["scripts/p212/mapping-forensic-a34.c", "scripts/p212/mapping-forensic-a34.py", "scripts/p212/runtime-snapshot-a34.mjs"]},
           "commands": [], "classification": "UNKNOWN", "backingIdentityGate": "REFUSED"}


def command(args, label, env=None):
    r = subprocess.run(list(map(str, args)), env=ENV if env is None else env, capture_output=True, text=True, timeout=60)
    (OUT / (label + ".stdout")).write_text(r.stdout)
    (OUT / (label + ".stderr")).write_text(r.stderr)
    receipt["commands"].append({"command": list(map(str, args)), "exitCode": r.returncode, "label": label})
    return r


def identities(stage):
    result = {}
    for name, path in [("node", NODE), ("support", LIB)]:
        r = command(["sha256sum", "--", path], stage + "-" + name)
        a, b = sha(path), r.stdout.split()[0] if not r.returncode else None
        if a != EXPECTED[name] or b != EXPECTED[name]:
            raise RuntimeError("APPROVED_FILE_HASH_MISMATCH")
        result[name] = {"path": str(path), "resolved": str(path.resolve()), "python": a, "sha256sum": b}
    return result


def read(path):
    try:
        return pathlib.Path(path).read_text()
    except OSError as error:
        return {"unavailableErrno": error.errno}


def unescape(path):
    return re.sub(r"\\([0-7]{3})", lambda m: chr(int(m[1], 8)), path)


try:
    receipt["before"] = identities("before")
    receipt["kernel"] = {"unameA": command(["uname", "-a"], "uname-a").stdout,
                         "release": platform.release(), "procVersion": read("/proc/version"), "arch": platform.machine(),
                         "bootId": read("/proc/sys/kernel/random/boot_id"),
                         "versionSignature": read("/proc/version_signature"),
                         "matchingSourceTree": pathlib.Path("/lib/modules", platform.release(), "build").exists(),
                         "sourceBackportFixPresence": None,
                         "upstreamReference": "kernel-public-sources.json: upstream v6.18.64 show_map_vma uses file_user_inode; not proof of running custom image",
                         "runningImageToUpstreamSourceBinding": "NOT_AVAILABLE"}
    notes = pathlib.Path("/sys/kernel/notes")
    try:
        data = notes.read_bytes()
        receipt["kernel"]["notesSHA256"] = __import__("hashlib").sha256(data).hexdigest()
        at, builds = 0, []
        while at + 12 <= len(data):
            ns, ds, kind = struct.unpack_from("<III", data, at); at += 12
            name = data[at:at+ns]; at += (ns+3) & ~3
            desc = data[at:at+ds]; at += (ds+3) & ~3
            if name.rstrip(b"\0") == b"GNU" and kind == 3 and len(desc) == ds:
                builds.append(desc.hex())
        receipt["kernel"]["gnuBuildIds"] = builds
    except OSError as error:
        receipt["kernel"]["notesUnavailableErrno"] = error.errno
    receipt["security"] = {"userNamespace": os.readlink("/proc/self/ns/user"),
                           "status": {s.split(":")[0]: s.split(":", 1)[1].strip()
                                      for s in pathlib.Path("/proc/self/status").read_text().splitlines()
                                      if s.split(":")[0] in ["Uid", "Gid", "CapEff", "Seccomp", "Seccomp_filters", "TracerPid"]},
                           "yama": read("/proc/sys/kernel/yama/ptrace_scope"), "lsm": read("/sys/kernel/security/lsm")}
    mounts = []
    for line in pathlib.Path("/proc/self/mountinfo").read_text().splitlines():
        left, right = line.split(" - ", 1); a, b = left.split(), right.split()
        mounts.append({"mountId": int(a[0]), "parentId": int(a[1]), "device": a[2], "root": unescape(a[3]),
                       "mountpoint": unescape(a[4]), "options": a[5], "optional": a[6:],
                       "filesystem": b[0], "source": unescape(b[1]), "superOptions": b[2], "raw": line})
    resolved = str(LIB.resolve())
    matching = [m for m in mounts if resolved == m["mountpoint"] or resolved.startswith(m["mountpoint"].rstrip("/") + "/")]
    receipt["matchingMounts"] = sorted(matching, key=lambda m: len(m["mountpoint"]), reverse=True)
    binary = OUT / "forensic"
    built = command(["cc", "-std=c11", "-O2", "-Wall", "-Wextra", "-Werror", ROOT / "scripts/p212/mapping-forensic-a34.c", "-ldl", "-o", binary], "build")
    if built.returncode:
        raise RuntimeError("FORENSIC_BUILD_FAILED")
    receipt["binarySHA256"] = sha(binary)
    probe = command([binary, LIB], "forensic")
    events = [json.loads(line) for line in probe.stdout.splitlines()]
    receipt["events"] = events
    if probe.returncode:
        raise RuntimeError("FORENSIC_PROBE_FAILED")
    pinned = next(e for e in events if e["event"] == "statx" and e["stage"] == "pinned-fd-before")
    control = [e for e in events if e["event"] == "mapping" and e["stage"] == "control-live" and e["controlAddressContained"]]
    loader = [e for e in events if e["event"] == "mapping" and e["stage"] == "loader"]
    receipt["comparison"] = {"pinned": pinned, "loader": loader, "control": control,
        "samePinnedDescriptorThroughout": any(e.get("samePinnedObject") is True for e in events),
        "sameLoaderControlMapDevice": bool(control and loader and all((e["devMajor"], e["devMinor"], e["inode"]) == (control[0]["devMajor"], control[0]["devMinor"], control[0]["inode"]) for e in loader)),
        "controlDivergesFromStatx": bool(control and any((e["devMajor"], e["devMinor"], e["inode"]) != (pinned["devMajor"], pinned["devMinor"], pinned["inode"]) for e in control))}
    receipt["statxMountRows"] = [m for m in mounts if m["mountId"] == pinned["mountId"]]
    version = re.match(r"(\d+)\.(\d+)", platform.release())
    older = bool(version and tuple(map(int, version.groups())) < (6, 8))
    stackable = bool(receipt["matchingMounts"] and receipt["matchingMounts"][0]["filesystem"] in ["overlay", "aufs"])
    # A35 does not permit a release-string/OverlayFS presentation waiver.
    receipt["priorReadlink"] = [e for e in json.loads((ROOT / "generated-artifacts/p212-a34/mapping/receipt.json").read_text())["events"]
                                 if e["event"] == "map-files-one-readlink"]
    receipt["priorCompatibilityReceipt"] = "generated-artifacts/p212-a33/canonical-support-compatibility/recovery.json"
    receipt["newOpenResult"] = [e for e in events if e["event"] == "map-files-one-openat"]
    receipt["classificationFacts"] = {"kernelOlderThan68": older, "observedStackableFilesystem": stackable,
        "fixPresenceInCustomKernel": "NOT_INDEPENDENTLY_PROVED", "rule": "Never waive backing gate from classification"}
    # New diagnostic source gathers executed images and smaps/COW fields.
    command([NODE, ROOT / "scripts/p212/runtime-snapshot-a34.mjs"], "node-executed-images",
            {**ENV, "LD_LIBRARY_PATH": str(LIB.parent)})
finally:
    receipt["after"] = identities("after")
    (OUT / "receipt.json").write_text(json.dumps(receipt, indent=2) + "\n")
    print(json.dumps({"classification": receipt["classification"], "backingGate": receipt["backingIdentityGate"],
                      "receipt": str((OUT / "receipt.json").relative_to(ROOT))}))
