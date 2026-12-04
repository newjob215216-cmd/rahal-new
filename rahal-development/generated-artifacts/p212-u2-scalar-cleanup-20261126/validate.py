"""Only new mock tests, current-source static types/boundary and diff checks."""
from pathlib import Path
import hashlib
import json
import subprocess

R = Path("/home/runner/workspace")
O = Path(__file__).resolve().parent
P = "artifacts/rahal/lib/rawEvidence/persistence/"


def sha(p):
    return hashlib.sha256(p.read_bytes()).hexdigest()


paths = [P + "storeOwnership.node.ts", P + "scalarCleanup.node.test.ts", P + "inspectionCleanup.node.ts",
         "node_modules/typescript/lib/typescript.js", "artifacts/api-server/node_modules/@types/node/index.d.ts",
         str((O / "check-source.mjs").relative_to(R)), str((O / "CALLER_MAP_BEFORE.md").relative_to(R))]
bindings = {p: sha(R / p) for p in paths}
receipts = []
for name, argv in [
    ("new-focused-tests", ["node", "--experimental-strip-types", "--test", P + "scalarCleanup.node.test.ts"]),
    ("scoped-types-boundary", ["node", str(O / "check-source.mjs")]),
    ("diff-check", ["git", "--no-optional-locks", "-c", "core.fsmonitor=false", "-c", "core.untrackedCache=false",
                    "-c", "diff.autoRefreshIndex=false", "diff", "--check"]),
]:
    r = subprocess.run(argv, cwd=R, capture_output=True)
    for stream, data in [("stdout", r.stdout), ("stderr", r.stderr)]:
        with (O / (name + "." + stream)).open("xb") as f:
            f.write(data)
    row = {"label": name, "argv": argv, "exit_code": r.returncode, "input_sha256": bindings,
           "stdout_sha256": sha(O / (name + ".stdout")), "stderr_sha256": sha(O / (name + ".stderr"))}
    receipts.append(row)
    print(json.dumps(row))
    print(r.stdout.decode())
    print(r.stderr.decode())
with (O / "validation-receipts.json").open("x") as f:
    json.dump(receipts, f, indent=2)
    f.write("\n")
if any(v["exit_code"] for v in receipts):
    raise SystemExit(1)
