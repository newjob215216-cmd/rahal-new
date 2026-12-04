"""Only new focused mocked tests, scoped compiler/boundary and diff checks."""
from pathlib import Path
import hashlib
import json
import subprocess

R = Path("/home/runner/workspace")
O = Path(__file__).resolve().parent
P = "artifacts/rahal/lib/rawEvidence/persistence/"
commands = [
    ("new-focused-tests", ["node", "--import", str(O / "mock-only-loader.mjs"), "--experimental-strip-types",
                           "--test", P + "scratchPreparationCleanup.node.test.ts"]),
    ("scoped-types-boundary", ["node", str(O / "check-source.mjs")]),
    ("diff-check", ["git", "--no-optional-locks", "-c", "core.fsmonitor=false", "-c",
                    "core.untrackedCache=false", "-c", "diff.autoRefreshIndex=false", "diff", "--check"]),
]
inputs = {str(p.relative_to(R)): hashlib.sha256(p.read_bytes()).hexdigest() for p in (
    R / (P + "sqlite.node.ts"), R / (P + "scratchPreparationCleanup.node.test.ts"),
    R / (P + "inspectionCleanup.node.ts"), O / "mock-only-loader.mjs", O / "check-source.mjs")}
receipts = []
for label, argv in commands:
    r = subprocess.run(argv, cwd=R, capture_output=True)
    for stream, data in (("stdout", r.stdout), ("stderr", r.stderr)):
        p = O / (label + "." + stream)
        if p.exists():
            raise RuntimeError("Existing result must be preserved")
        p.write_bytes(data)
    receipts.append({"label": label, "argv": argv, "exit_code": r.returncode, "input_sha256": inputs,
                     "stdout_sha256": hashlib.sha256(r.stdout).hexdigest(),
                     "stderr_sha256": hashlib.sha256(r.stderr).hexdigest()})
    print(json.dumps(receipts[-1]))
    print(r.stdout.decode())
    print(r.stderr.decode())
(O / "validation-receipts.json").write_text(json.dumps(receipts, indent=2) + "\n")
if any(r["exit_code"] for r in receipts):
    raise SystemExit(1)
