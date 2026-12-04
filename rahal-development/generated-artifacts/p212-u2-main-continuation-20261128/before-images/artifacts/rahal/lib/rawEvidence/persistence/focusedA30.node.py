"""U2 focused validation only. Does not activate U3/U4 or run final acceptance."""
import argparse
import hashlib
import json
import os
import pathlib
import signal
import subprocess
import time
P = pathlib.Path(__file__).resolve().parent
ROOT = P.parents[4]
OUT = P / "native-artifacts/a30"
parser = argparse.ArgumentParser()
ADVERSARIES = ("missing-object", "extra-trigger", "unexpected-view", "wrong-metadata", "altered-check",
    "altered-generated", "wrong-fk-timing", "wrong-index-order", "wrong-index-predicate",
    "missing-check","altered-ddl","wrong-fk-action","wrong-types","v1","incompatible","duplicate-object")
parser.add_argument("case", choices=("admission-controls", "physical-normal", "catalog-comparison","runtime-exit",
    "resource-worker","resource-supervisor","resource-aggregate","reader-contention","writer-contention","checkpoint-contention",
    "owner-after-copy","owner-worker","guardian-main-copy","guardian-late-cleanup","guardian-cleanup-unlink-before-commit","guardian-cleanup-after-unlink","source-main-replacement","source-journal","missing-sidecars","missing-shm","missing-sidecars-owner-loss","cleanup-refusal") +
    tuple("physical-" + a for a in ADVERSARIES))
parser.add_argument("--attempt", required=True)
args = parser.parse_args()
target = OUT / "focused" / args.attempt
target.mkdir(mode=0o700, parents=True, exist_ok=False)
m = json.loads((OUT / "build/manifest.json").read_text())
node = pathlib.Path(m["exactNode"]["path"])
def sha(file):
    h = hashlib.sha256()
    with file.open("rb") as stream:
        for b in iter(lambda: stream.read(1048576), b""):
            h.update(b)
    return h.hexdigest()
assert sha(node) == "adde40d1b7dfa57c8bc83cbc319758c3ec6ebba21363bb2fa752ea6b267ad1b0"
assert sha(pathlib.Path(m["exactSupport"]["path"])) == "ee6c3b4cc4ad39b797c561df097360dd4e45b6dfb78fe252910710b810e62139"
env = {"PATH": os.environ["PATH"], "LD_LIBRARY_PATH": str(pathlib.Path(m["exactSupport"]["path"]).parent)}
if args.case.startswith("physical-") or args.case.startswith("resource-") or args.case.endswith("-contention") or args.case.startswith(("owner-","guardian-","source-")) or args.case in ("missing-sidecars","missing-shm","missing-sidecars-owner-loss","cleanup-refusal"):
    run = target / "owner"
    (run / "build").mkdir(mode=0o700, parents=True)
    (run / "build/manifest.json").write_bytes((OUT / "run/build/manifest.json").read_bytes())
    env["RAHAL_A27_OUT"] = str(run)
    modes={"resource-worker":"oom","resource-supervisor":"supervisor-oom","resource-aggregate":"work-aggregate",
      "reader-contention":"reader-after-copy","writer-contention":"writer-after-copy","checkpoint-contention":"checkpoint"}
    modes.update({"owner-after-copy":"owner-after-copy","owner-worker":"owner-worker","guardian-main-copy":"guardian-main-copy"})
    for phase in ("late-cleanup","cleanup-unlink-before-commit","cleanup-after-unlink"):
        modes["guardian-"+phase]="guardian-"+phase
    modes.update({"source-main-replacement":"source-main-replacement","source-journal":"source-journal"})
    modes["missing-sidecars"]="missing-sidecars"
    modes["missing-shm"]="missing-shm"
    modes["missing-sidecars-owner-loss"]="missing-sidecars-owner-loss"
    modes["cleanup-refusal"]="cleanup-refusal"
    mode=modes.get(args.case) or ("normal" if args.case=="physical-normal" else "catalog-"+args.case.removeprefix("physical-"))
    command = ["python3", str(P / "inspectionRunA27.node.py"), mode]
elif args.case == "runtime-exit":
    command = ["python3", str(P / "runtimeExitA30.node.py"), str(target)]
elif args.case == "catalog-comparison":
    command = [str(node), "--experimental-strip-types", "--test", str(P / "catalogStage.node.test.ts")]
else:
    command = [str(node), "--experimental-strip-types", "--test", str(P / "inspectionAdmissionA30.node.test.ts")]
hashes = {str(f.relative_to(ROOT)): sha(f) for f in sorted(P.iterdir()) if f.is_file()}
execution = m["artifacts"]["exitFixture"] if args.case == "runtime-exit" else m["exactNode"]
with (target / "attempt.json").open("x") as stream:
    json.dump({"id": args.attempt, "case": args.case, "command": command,
               "sourceHashes": hashes, "executionArtifact": execution,
               "approvedNodeReference": m["exactNode"], "artifacts": m["artifacts"],
               "startedAtUnixSeconds": time.time(), "terminalReceiptRequired": True}, stream, indent=2)
started = time.monotonic()
with (target / "stdout.log").open("wb") as stdout, (target / "stderr.log").open("wb") as stderr:
    child = subprocess.Popen(command, cwd=ROOT, env=env, stdout=stdout, stderr=stderr, start_new_session=True)
    timed_out = False
    try:
        code = child.wait(timeout=240)
    except subprocess.TimeoutExpired:
        timed_out = True
        os.killpg(child.pid, signal.SIGKILL)
        code = child.wait()
receipt = {"id": args.attempt, "case": args.case, "unit": "U2", "command": command, "exitStatus": code,
    "durationSeconds": time.monotonic()-started, "deadlineExceeded": timed_out,
    "status": "PASSED" if code == 0 and not timed_out else "FAILED",
    "sourceHashes": hashes, "executable": execution, "approvedNodeReference": m["exactNode"], "artifacts": m["artifacts"],
    "stdoutSHA256": sha(target / "stdout.log"), "stderrSHA256": sha(target / "stderr.log"),
    "U3": "NOT_ACTIVATED", "U4": "NOT_ACTIVATED", "unitClosed": False,
    "classification": "FOCUSED_VALIDATION_NOT_FINAL_ACCEPTANCE"}
with (target / "receipt.json").open("x") as stream:
    json.dump(receipt, stream, indent=2)
print(json.dumps({k: v for k, v in receipt.items() if k not in ("sourceHashes", "artifacts")}))
raise SystemExit(0 if receipt["status"] == "PASSED" else 1)
