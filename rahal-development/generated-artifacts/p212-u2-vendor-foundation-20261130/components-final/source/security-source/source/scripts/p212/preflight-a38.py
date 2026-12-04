"""Fresh bounded capability receipts; no installation/configuration changes.
Historical A37 collector functions are reused without executing its dispatch.
The A38 decision additionally evaluates already-working Nix and source-build
prerequisites. No guest or remote reservation is fabricated from these probes.
"""
import ast
import hashlib
import json
import os
import pathlib
import shutil
import subprocess
import sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
OUT = ROOT / "generated-artifacts/p212-a38"
old = ROOT / "scripts/p212/checkpoint-a37.py"
tree = ast.parse(old.read_text(), str(old))
# Reuse definitions, not A37's top-level mode dispatch or its output directory.
definitions = [node for node in tree.body if isinstance(node, (ast.Import, ast.ImportFrom, ast.FunctionDef))]
scope = {"__file__": str(old)}
exec(compile(ast.Module(body=definitions, type_ignores=[]), str(old), "exec"), scope)
scope.update(ROOT=ROOT, OUT=OUT, ENV={"PATH": os.environ["PATH"], "HOME": "/tmp",
    "GIT_OPTIONAL_LOCKS": "0"}, records=[], sha=lambda p: hashlib.sha256(pathlib.Path(p).read_bytes()).hexdigest())
os.chdir(ROOT)
run, save = scope["run"], scope["save"]
scope["preflight"]()
for label, args in [
    ("nix-version", ["nix", "--version"]),
    ("nix-ephemeral-readonly", ["nix", "--extra-experimental-features", "nix-command",
         "eval", "--offline", "--expr", "builtins.nixVersion"]),
    ("source-build-python", ["python3", "--version"]),
    ("source-build-ninja", ["ninja", "--version"]),
    ("source-build-meson", ["meson", "--version"]),
    ("source-build-glib", ["pkg-config", "--modversion", "glib-2.0"]),
    ("source-build-pixman", ["pkg-config", "--modversion", "pixman-1"]),
]:
    run(label, args, timeout=25)
for name in ["memory.peak", "memory.swap.max", "pids.current"]:
    run("cgroup-" + name.replace(".", "-"), ["cat", "/sys/fs/cgroup/" + name])
store = pathlib.Path("/nix/store")
found = sorted(str(p) for p in store.glob("*-qemu*/bin/qemu-system-x86_64"))
decision = {
    "scope": "current permitted Replit context", "existingQemuInPath": shutil.which("qemu-system-x86_64"),
    "existingQemuInStore": found, "guestBootAttempted": False, "guestIdentity": None,
    "kvm": json.loads((OUT/"environment/replit-preflight.json").read_text())["kvm"],
    "ephemeralNix": "read-only evaluation result retained; no shell dependency installation attempted",
    "privateSourceBuild": "prerequisite command results retained; no source build attempted",
    "imageAllocation": "REFUSED: authoritative outer quota/COW budget not established",
    "largeStoreOrBuildAllocation": "REFUSED: dependency closure and bounded build budget not established",
    "tcgCompatibility": "UNKNOWN_NOT_BOOT_TESTED", "outerRemoteReservation": None,
    "installationOrConfigurationChanges": False,
    "note": "A37 installer-only reason is historical, not the A38 alternative analysis. "
            "An available Nix executable alone proves neither a pinned QEMU closure nor capacity. "
            "No platform-wide impossibility claim."
}
save("environment/a38-vm-decision.json", decision)
save("commands/preflight.json", scope["records"])
print(json.dumps(decision, indent=2))
