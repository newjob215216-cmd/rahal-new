"""Run only the approved Phase 9 cases against a new isolated local cluster."""
import datetime
import errno
import fcntl
import hashlib
import json
import os
from pathlib import Path
import shlex
import socket
import struct
import subprocess
import sys
import time

evidence = Path(__file__).resolve().parent
parent_network, manifest = sys.argv[1:]
network = os.readlink("/proc/self/ns/net")
assert network != parent_network, "Refusing the host network namespace"
assert os.getuid() != 0, "PostgreSQL must remain unprivileged"
with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as probe:
    def flags(name):
        return struct.unpack_from("H", fcntl.ioctl(
            probe, 0x8913, struct.pack("16sH22x", name.encode(), 0)), 16)[0]
    fcntl.ioctl(probe, 0x8914, struct.pack("16sH22x", b"lo", flags("lo") | 1))
    active = [name for _, name in socket.if_nameindex() if flags(name) & 1]
    assert active == ["lo"], active
    assert probe.connect_ex(("192.0.2.1", 443)) == errno.ENETUNREACH
try:
    with socket.socket(socket.AF_INET6, socket.SOCK_STREAM) as probe:
        assert probe.connect_ex(("2001:db8::1", 443)) == errno.ENETUNREACH
    ipv6 = "ENETUNREACH"
except OSError as error:
    if error.errno != errno.EAFNOSUPPORT:
        raise
    ipv6 = "EAFNOSUPPORT"
print(f"Isolated network: only loopback up; IPv4 ENETUNREACH; IPv6 {ipv6}", flush=True)

pg = Path("/nix/store/bgwr5i8jf8jpg75rr53rz3fqv5k8yrwp-postgresql-16.10/bin")
env = {k: os.environ[k] for k in ("PATH", "HOME", "LANG", "TMPDIR") if k in os.environ}
env.update(NODE_ENV="test", CI="1", NO_COLOR="1")
data = evidence / "disposable-postgres"
assert not data.exists()
with socket.socket() as sock:
    sock.bind(("127.0.0.1", 0))
    port = sock.getsockname()[1]


def run_pg(tool, *args):
    with (evidence / "postgres-lifecycle.log").open("a") as log:
        subprocess.run([str(pg / tool), *args], env=env, stdout=log,
                       stderr=subprocess.STDOUT, check=True)


command = ["pnpm", "--filter", "@workspace/api-server", "exec", "vitest", "run",
           "--no-cache", "--testTimeout=120000", "--hookTimeout=120000",
           "src/test/phase9.integration.test.ts", "-t",
           "AB–AC: duplicate and concurrent|keeps request view context off history"]
receipt = {
    "namespace": network, "host_network_namespace": parent_network,
    "active_links": active, "ipv4_nonlocal": "ENETUNREACH", "ipv6_nonlocal": ipv6,
    "manifest_sha256": hashlib.sha256(Path(manifest).read_bytes()).hexdigest(),
    "command": command, "environment_allowlist_before_fixture": sorted(env),
    "toolchain": {k: subprocess.check_output(v, env=env, text=True).strip()
                  for k, v in {"node": ["node", "-v"], "pnpm": ["pnpm", "-v"],
                               "postgres": [str(pg / "postgres"), "-V"]}.items()},
    "started_at_utc": datetime.datetime.now(datetime.timezone.utc).isoformat(),
}
run_pg("initdb", "-D", str(data), "--no-locale", "--encoding=UTF8", "-A", "trust", "-U", "runner")
started = False
try:
    run_pg("pg_ctl", "-D", str(data), "-l", str(evidence / "postgres-server.log"),
           "-o", f"-h 127.0.0.1 -p {port} -c unix_socket_directories=''", "-w", "start")
    started = True
    run_pg("createdb", "-h", "127.0.0.1", "-p", str(port), "-U", "runner", "rahal_health_fixture")
    env["DATABASE_URL"] = f"postgresql://runner@127.0.0.1:{port}/rahal_health_fixture"
    start = time.monotonic()
    with (evidence / "focused-integration.log").open("x") as log:
        log.write("$ " + shlex.join(command) + "\n")
        log.flush()
        result = subprocess.run(command, env=env, stdout=log, stderr=subprocess.STDOUT)
    receipt["exit"] = result.returncode
    receipt["seconds"] = time.monotonic() - start
finally:
    if started:
        run_pg("pg_ctl", "-D", str(data), "-m", "fast", "-w", "stop")
        receipt["postgres_stopped"] = True
    (evidence / "integration-receipt.json").write_text(json.dumps(receipt, indent=2) + "\n")
sys.exit(receipt["exit"])
