"""Execute only the new pure mock tests and permitted scoped source checks."""
from pathlib import Path
import hashlib
import json
import subprocess
import sys

R = Path("/home/runner/workspace")
O = Path(__file__).resolve().parent
P = "artifacts/rahal/lib/rawEvidence/persistence/"
inputs = {str(p.relative_to(R)): hashlib.sha256(p.read_bytes()).hexdigest() for p in (
    R / (P + "storeOwnership.node.ts"), R / (P + "catalogChildCleanup.node.test.ts"),
    R / (P + "inspectionCleanup.node.ts"), O / "check-source.mjs",
    R / "node_modules/typescript/lib/typescript.js")}
receipts = []
suffix = "." + sys.argv[1] if len(sys.argv) > 1 else ""
commands = [
    ("new-focused-tests", ["node", "--experimental-strip-types", "--test", P + "catalogChildCleanup.node.test.ts"]),
    ("scoped-types-boundary", ["node", str(O / "check-source.mjs")] + ([sys.argv[1]] if suffix else [])),
]
if not suffix:
    commands.append(("diff-check", ["git", "--no-optional-locks", "-c", "core.fsmonitor=false", "-c",
                                    "core.untrackedCache=false", "-c", "diff.autoRefreshIndex=false", "diff", "--check"]))
for name, argv in commands:
    r = subprocess.run(argv, cwd=R, capture_output=True)
    for stream, data in (("stdout", r.stdout), ("stderr", r.stderr)):
        p = O / (name + suffix + "." + stream)
        if p.exists():
            raise RuntimeError("Existing result must remain unchanged")
        p.write_bytes(data)
    receipts.append({"label": name, "argv": argv, "exit_code": r.returncode, "input_sha256": inputs,
                     "stdout_sha256": hashlib.sha256(r.stdout).hexdigest(),
                     "stderr_sha256": hashlib.sha256(r.stderr).hexdigest()})
    print(json.dumps(receipts[-1]))
    print(r.stdout.decode())
    print(r.stderr.decode())
(O / ("validation-receipts" + suffix + ".json")).write_text(json.dumps(receipts, indent=2) + "\n")
if any(r["exit_code"] for r in receipts):
    raise SystemExit(1)
