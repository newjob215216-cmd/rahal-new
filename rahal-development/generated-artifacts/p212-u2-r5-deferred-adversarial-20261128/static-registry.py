from pathlib import Path
import hashlib
import json
import os
import shutil
import subprocess
OUT = Path(__file__).resolve().parent
ROOT = Path.cwd()
env = {k:os.environ[k] for k in ["PATH","HOME","LANG","LC_ALL","TZ"] if k in os.environ}
argv = [shutil.which("node"),"--import","./scripts/p212/catalog-data-only.mjs",
        "--experimental-strip-types",str(OUT/"export-registry.mjs")]
result = subprocess.run(argv,cwd=ROOT,env=env,capture_output=True)
for ext,data in [("stdout",result.stdout),("stderr",result.stderr)]:
    with (OUT/("deferred-registry."+ext)).open("xb") as f: f.write(data)
sha = lambda b:hashlib.sha256(b).hexdigest()
with (OUT/"deferred-registry.receipt.json").open("x") as f:
    json.dump({"command":argv,"exit_code":result.returncode,
        "sourceSHA256":sha((ROOT/"artifacts/rahal/lib/rawEvidence/persistence/sqlite.node.ts").read_bytes()),
        "preloadSHA256":sha((ROOT/"scripts/p212/catalog-data-only.mjs").read_bytes()),
        "stdoutSHA256":sha(result.stdout),"stderrSHA256":sha(result.stderr),
        "SQLiteOrNativeConstruction":"REFUSED_BY_DATA_ONLY_PRELOAD"},f,indent=2)
assert result.returncode == 0
assert len(json.loads(result.stdout)) == 6
