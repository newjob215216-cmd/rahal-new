from pathlib import Path
import hashlib
import json
import os
import shutil
import subprocess
import sys
import time

ROOT = Path.cwd()
OUT = Path(__file__).resolve().parent
ATTEMPT = sys.argv[1]
CHECKS = OUT / ATTEMPT
CHECKS.mkdir(exist_ok=False)
env = {k: os.environ[k] for k in ["PATH", "HOME", "LANG", "LC_ALL", "TZ", "TMPDIR"] if k in os.environ}
env.update({"NODE_ENV": "test", "CI": "true"})
node = shutil.which("node")
sha = lambda b: hashlib.sha256(b).hexdigest()
prefix = "artifacts/rahal/lib/rawEvidence/persistence/"
preload = ["--import", "./scripts/p212/catalog-data-only.mjs", "--experimental-strip-types"]
commands = [
    ("tooling-identity", [node, "-e", "console.log(JSON.stringify({version:process.version,executable:process.execPath,modules:process.versions.modules}))"]),
    ("focused", [node, *preload, "--test", prefix+"catalogColumnAttributes.node.test.ts",
                  prefix+"catalogStage.node.test.ts", prefix+"guardDecisionRegister.node.test.ts"]),
    ("focused-guard", [node, *preload, "--test", prefix+"guardDecisionRegister.node.test.ts"]),
    ("focused-bounded", [node, *preload, "--test", prefix+"catalogColumnParity.node.test.ts"]),
    ("types", [node, str(OUT/"typecheck.mjs")]),
    ("preload-syntax", [node, "--check", "scripts/p212/catalog-data-only.mjs"]),
    ("register-json", [node, *preload, str(OUT/"export-register.mjs")]),
    ("diff-check", ["git", "--no-optional-locks", "-c", "core.fsmonitor=false",
                   "-c", "core.untrackedCache=false", "-c", "diff.autoRefreshIndex=false", "diff", "--check"]),
]
results = []
for name, command in commands:
    if len(sys.argv) > 2 and name not in sys.argv[2:]:
        continue
    if len(sys.argv) == 2 and name in {"focused-guard", "focused-bounded"}:
        continue
    started = time.time()
    result = subprocess.run(command, cwd=ROOT, env=env, capture_output=True)
    for suffix, data in [("stdout", result.stdout), ("stderr", result.stderr)]:
        with (CHECKS/f"{name}.{suffix}").open("xb") as f:
            f.write(data)
    receipt = {"command": command, "cwd": str(ROOT), "exit_code": result.returncode,
               "duration_seconds": time.time()-started, "tooling_node_sha256": sha(Path(node).resolve().read_bytes()),
               "classification": "LOCAL_TOOLING_ONLY_NOT_NATIVE_QUALIFICATION",
               "stdout_sha256": sha(result.stdout), "stderr_sha256": sha(result.stderr),
               "removed_database_environment": True, "input_sha256": {
                   str(p.relative_to(ROOT)): sha(p.read_bytes())
                   for base in [ROOT/prefix, ROOT/"docs/authority", ROOT/"scripts/p212"]
                   for p in sorted(base.rglob("*")) if p.is_file() and p.suffix in {".ts", ".mjs", ".mts", ".md"}}}
    with (CHECKS/f"{name}.receipt.json").open("x") as f:
        json.dump(receipt, f, indent=2)
    results.append({"name":name,"exit_code":result.returncode})
    print(name, result.returncode, flush=True)
with (CHECKS/"results.json").open("x") as f:
    json.dump(results,f,indent=2)
sys.exit(1 if any(r["exit_code"] for r in results) else 0)
