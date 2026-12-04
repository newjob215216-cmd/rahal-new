"""Run one disposable PostgreSQL integration command in an empty network namespace."""
import datetime
import errno
import fcntl
import hashlib
import json
import os
from pathlib import Path
import shlex
import shutil
import socket
import struct
import subprocess
import sys
import time

evidence = Path(__file__).resolve().parent
label, source, parent_network, manifest, *test_args = sys.argv[1:]
source = Path(source).resolve()
report = evidence / label
report.mkdir(mode=0o700)
network = os.readlink("/proc/self/ns/net")
assert network != parent_network, "Refusing the host network namespace"
assert os.getuid() != 0, "PostgreSQL must run as an unprivileged user"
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
print(f"Private network namespace: only loopback up; IPv4 ENETUNREACH, IPv6 {ipv6}", flush=True)

pg = Path("/nix/store/bgwr5i8jf8jpg75rr53rz3fqv5k8yrwp-postgresql-16.10/bin")
assert (pg / "initdb").is_file()
env = {k: os.environ[k] for k in ("PATH", "HOME", "LANG", "TMPDIR") if k in os.environ}
env.update(NODE_ENV="test", CI="1", NO_COLOR="1")
data = report / "disposable-postgres"
with socket.socket() as sock:
    sock.bind(("127.0.0.1", 0))
    port = sock.getsockname()[1]


def run_pg(tool, *args):
    with (report / "postgres-lifecycle.log").open("a") as log:
        subprocess.run([str(pg / tool), *args], env=env, stdout=log,
                       stderr=subprocess.STDOUT, check=True)


def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


command = ["pnpm", "--filter", "@workspace/api-server", "exec", "vitest", "run",
           "--no-cache", "--testTimeout=120000", "--hookTimeout=120000", *test_args]
receipt = {"namespace": network, "host_network_namespace": parent_network,
           "active_links": active, "ipv4_nonlocal": "ENETUNREACH", "ipv6_nonlocal": ipv6,
           "source_directory": str(source), "manifest_sha256": sha(Path(manifest)),
           "lockfile_sha256": sha(source / "pnpm-lock.yaml"), "command": command,
           "toolchain": {k: subprocess.check_output(v, env=env, text=True).strip()
                         for k, v in {"node": ["node", "-v"], "pnpm": ["pnpm", "-v"],
                                      "postgres": [str(pg / "postgres"), "-V"]}.items()},
           "environment_allowlist": sorted(env), "disposable_port": port}
run_pg("initdb", "-D", str(data), "--no-locale", "--encoding=UTF8", "-A", "trust", "-U", "runner")
started = False
try:
    run_pg("pg_ctl", "-D", str(data), "-l", str(report / "postgres-server.log"),
           "-o", f"-h 127.0.0.1 -p {port} -c unix_socket_directories=''", "-w", "start")
    started = True
    run_pg("createdb", "-h", "127.0.0.1", "-p", str(port), "-U", "runner", "rahal_task15_fixture")
    env["DATABASE_URL"] = f"postgresql://runner@127.0.0.1:{port}/rahal_task15_fixture"
    receipt["started_at_utc"] = datetime.datetime.now(datetime.timezone.utc).isoformat()
    start = time.monotonic()
    with (report / "test.log").open("x") as log:
        log.write("$ " + shlex.join(command) + "\n")
        log.flush()
        result = subprocess.run(command, cwd=source, env=env, stdout=log, stderr=subprocess.STDOUT)
    receipt["exit"] = result.returncode
    receipt["seconds"] = time.monotonic() - start
finally:
    if started:
        run_pg("pg_ctl", "-D", str(data), "-m", "fast", "-w", "stop")
        receipt["postgres_stopped"] = True
    (report / "receipt.json").write_text(json.dumps(receipt, indent=2) + "\n")

sys.exit(receipt["exit"])
