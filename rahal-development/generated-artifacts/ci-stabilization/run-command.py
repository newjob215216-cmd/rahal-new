import json
import os
from pathlib import Path
import subprocess
import sys
import time

root = Path(__file__).resolve().parent
name, *command = sys.argv[1:]
env = {k: os.environ[k] for k in ("PATH", "HOME", "LANG", "TMPDIR", "SSL_CERT_FILE", "NIX_SSL_CERT_FILE") if k in os.environ}
env.update({"CI": "1", "NO_COLOR": "1", "NODE_ENV": "test"})
if name.startswith("integration-"):
    identity = json.loads((root / "disposable-postgres.json").read_text())
    url = f"postgresql://runner@127.0.0.1:{identity['port']}/rahal_stabilization_fixture"
    env.update(DATABASE_URL=url, MIGRATION_DATABASE_URL=url)
started = time.monotonic()
with (root / f"{name}.log").open("w") as log:
    log.write("$ " + " ".join(command) + "\n")
    log.flush()
    completed = subprocess.run(command, env=env, stdout=log, stderr=subprocess.STDOUT)
receipt = {"command": command, "exit_code": completed.returncode, "duration_seconds": round(time.monotonic()-started, 3)}
(root / f"{name}.json").write_text(json.dumps(receipt, indent=2) + "\n")
print(name, json.dumps(receipt))
