"""Run only the current package's authorized pure/static checks, retaining raw output."""
from pathlib import Path
import hashlib
import json
import subprocess

R = Path("/home/runner/workspace")
O = Path(__file__).resolve().parent
commands = [
    ("focused-pure-tests", ["node", "--experimental-strip-types", "--test",
                           "artifacts/rahal/lib/rawEvidence/persistence/inspectionCleanup.node.test.ts"]),
    ("changed-source-types", ["node", str(O / "check-source.mjs")]),
    ("diff-check", ["git", "--no-optional-locks", "-c", "core.fsmonitor=false", "-c",
                    "core.untrackedCache=false", "-c", "diff.autoRefreshIndex=false", "diff", "--check"]),
]
receipts = []
for label, cmd in commands:
    r = subprocess.run(cmd, cwd=R, capture_output=True)
    for stream, data in (("stdout", r.stdout), ("stderr", r.stderr)):
        p = O / (label + "." + stream)
        if p.exists():
            raise RuntimeError("Existing result must not be overwritten")
        p.write_bytes(data)
    receipt = {"label": label, "argv": cmd, "exit_code": r.returncode,
               "stdout_sha256": hashlib.sha256(r.stdout).hexdigest(),
               "stderr_sha256": hashlib.sha256(r.stderr).hexdigest()}
    receipts.append(receipt)
    print(json.dumps(receipt))
    print(r.stdout.decode()[-11000:])
    print(r.stderr.decode()[-2500:])
(O / "validation-receipts.json").write_text(json.dumps(receipts, indent=2) + "\n")
if any(r["exit_code"] for r in receipts):
    raise SystemExit(1)
