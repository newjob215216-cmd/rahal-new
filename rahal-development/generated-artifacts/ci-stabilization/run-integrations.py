import json
import os
from pathlib import Path
import socket
import subprocess
import sys

root = Path(__file__).resolve().parent
pg = Path("/nix/store/bgwr5i8jf8jpg75rr53rz3fqv5k8yrwp-postgresql-16.10/bin")
data = root / "disposable-postgres"
sock = root / "postgres-socket"
sock.mkdir()
with socket.socket() as available:
    available.bind(("127.0.0.1", 0))
    port = available.getsockname()[1]
(root / "disposable-postgres.json").write_text(json.dumps({
    "port": port, "binary": str(pg), "database_role": "local disposable fixture only",
    "live_database_access": False, "commands_run_once": True,
}, indent=2) + "\n")
env = {k: os.environ[k] for k in ("PATH", "HOME", "LANG", "TMPDIR") if k in os.environ}
def run(args):
    with (root / "postgres-lifecycle.log").open("a") as log:
        p = subprocess.run([str(pg / args[0]), *args[1:]], env=env, stdout=log, stderr=subprocess.STDOUT)
    if p.returncode:
        raise RuntimeError(f"Disposable PostgreSQL {args[0]} failed: {p.returncode}")

run(["initdb", "-D", str(data), "--no-locale", "--encoding=UTF8", "-A", "trust", "-U", "runner"])
started = False
try:
    run(["pg_ctl", "-D", str(data), "-l", str(root / "postgres-server.log"),
         "-o", f"-h 127.0.0.1 -p {port} -k {sock}", "-w", "start"])
    started = True
    run(["createdb", "-h", "127.0.0.1", "-p", str(port), "-U", "runner", "rahal_stabilization_fixture"])
    commands = ["test:integration", "test:integration:phase14", "test:phase15", "test:phase16",
                "test:phase17", "test:phase18", "test:knowledge", "test:integration:curated-catalog"]
    for i, command in enumerate(commands, 1):
        subprocess.run([sys.executable, "-B", str(root / "run-command.py"), f"integration-{i:02}",
                        "pnpm", "--filter", "@workspace/api-server", "run", command], env=env, check=True)
finally:
    if started:
        run(["pg_ctl", "-D", str(data), "-m", "fast", "-w", "stop"])
