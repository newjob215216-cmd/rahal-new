"""Prepared U4 runner. Default is inventory only; A28 never invokes --execute.
No historical receipt, build or separately executed control counts as a test.
Missing drivers are UNEXECUTED, never silently skipped or successful.
"""
import argparse
import hashlib
import json
import os
import pathlib
import subprocess
import time
P = pathlib.Path(__file__).resolve().parent
CASES = {
    "runtime_identity": ("node", None),
    "sqlite_identity": ("node", None),
    "catalog_phase": ("node", None),
    "unsupported_plans": ("node", None),
    "maximum_live_admission": ("node", None),
    "accounting_no_default_zero": ("node", None),
    "native_authority_no_host": ("node", None),
    "actual_multithread_runtime_mapping": ("trace", None),
    "all_file_mmaps": (None, "complete current mapping-to-pin acceptance validator required"),
    "exec_interpreter": (None, "actual interpreter backing and load-bias validator required"),
    "runtime_closure": (None, "immutable source/loader/private-relocation closure unresolved"),
    "bounded_catalog": ("retained", "normal"),
    "catalog_malformed_schema": (None, "adversarial private Scratch fixture driver required"),
    "v1_invariance": (None, "V1 private source fixture driver required"),
    "incompatible_invariance": (None, "incompatible catalog fixture driver required"),
    "reader_contention": ("retained", "reader-after-copy"),
    "writer_contention": ("retained", "writer-after-copy"),
    "checkpoint": ("retained", "checkpoint"),
    "sql_bypass": (None, "native host and final guard inventory unbound"),
    "native_authority_binding": (None, "private native capability issuer binding required"),
    "ordinary_failure_mutation": (None, "final SQL projection mechanism and accounting unresolved"),
    "all_supported_plans": (None, "no enabled mutation plan; 14 exact relational plans unresolved"),
    "d8_nonownership": (None, "D8 SQL resource/owner plan unresolved; do not synthesize custody"),
    "prepare_ride_publish": (None, "exact native allocation/publication plans unresolved"),
    "duplicate_conflict": (None, "actual persisted duplicate/conflict driver required"),
    "conservation": (None, "exact index/generated/transient accounting required"),
    "deferred_fk_commit": (None, "enabled native mutation/COMMIT driver required"),
    "rollback": (None, "native host transaction fixture required"),
    "ambiguous_commit": (None, "injected native COMMIT ambiguity driver required"),
    "live_sql_owner_death": (None, "actual live-SQL gate not replaced by timeout fixture"),
    "guardian_death": ("retained", "guardian-main-copy"),
    "simultaneous_loss": ("retained", "both-pinned"),
    "owner_copy_death": ("retained", "owner-wal-copy"),
    "crash_reopen": (None, "actual reopened native transaction driver required"),
    "source_replacement": ("retained", "source-main-replacement"),
    "source_symlink": ("retained", "source-main-symlink"),
    "journal_injection": ("retained", "source-journal"),
    "scratch_cleanup": ("retained", "normal"),
    "worker_oom": ("retained", "oom"),
    "supervisor_oom": ("retained", "supervisor-oom"),
    "work_aggregate": ("retained", "work-aggregate"),
    "protected_paths": ("protected", None),
}
parser = argparse.ArgumentParser()
parser.add_argument("--execute", action="store_true", help="Explicit later qualification only; not the A28 build wave")
parser.add_argument("--select", action="append", choices=sorted(CASES))
parser.add_argument("--out", required=True)
args = parser.parse_args()
out = pathlib.Path(args.out).resolve()
out.mkdir(mode=0o700, parents=True, exist_ok=False)
build = P / "native-artifacts/a28/build"
manifest = json.loads((build / "manifest.json").read_text())
selected = args.select or list(CASES)
assert len(set(selected)) == len(selected)
results = []
for name in selected:
    driver, detail = CASES[name]
    row = {"case": name, "status": "UNEXECUTED", "reason": "A28_BUILD_WAVE_DEFERRED"}
    if not args.execute:
        results.append(row)
        continue
    if not driver:
        row["reason"] = detail
        results.append(row)
        continue
    env = {"PATH": os.environ["PATH"], "LD_LIBRARY_PATH": str(pathlib.Path(manifest["exactNode"]["path"]).parent),
           "RAHAL_A28_AUTHORITY": manifest["artifacts"]["authority"]["path"],
           "RAHAL_A27_OUT": str(P / "native-artifacts/a28/run")}
    if driver == "node":
        command = [manifest["exactNode"]["path"], "--experimental-strip-types", "--test",
                   "--test-name-pattern=^" + name + "$", str(P / "qualificationA28.node.test.ts")]
    elif driver in ("retained", "trace"):
        # Fresh per-case output; never reuse a previous run's receipts.
        case_out = out / (name + "-store")
        case_out.mkdir(mode=0o700)
        (case_out / "build").mkdir(mode=0o700)
        run_manifest = P / "native-artifacts/a28/run/build/manifest.json"
        (case_out / "build/manifest.json").write_bytes(run_manifest.read_bytes())
        env["RAHAL_A27_OUT"] = str(case_out)
        if driver == "trace":
            env["RAHAL_A28_TRACER"] = manifest["artifacts"]["tracer"]["path"]
        command = ["python3", str(P / "inspectionRunA27.node.py"), "normal" if driver == "trace" else detail]
    else:
        command = ["sha256sum", "--check", "--quiet", "generated-artifacts/u2-a11-receipts/protected.sha256"]
    started = time.monotonic()
    try:
        completed = subprocess.run(command, env=env, cwd=P.parents[4], capture_output=True, timeout=150)
        data = completed.stdout + completed.stderr
        (out / (name + ".log")).write_bytes(data)
        row.update(status="PASSED" if completed.returncode == 0 else "FAILED", exit=completed.returncode,
                   command=command, logSHA256=hashlib.sha256(data).hexdigest(), elapsed=time.monotonic()-started)
        if driver == "trace" and completed.returncode == 0:
            trace = case_out / "runs/normal/trace28/events.ndjson"
            pins, mapped, owner_tgids, thread_pairs = {}, set(), set(), set()
            ended, event_count, trace_bytes = False, 0, 0
            with trace.open() as stream:
                for line in stream:
                    trace_bytes += len(line.encode())
                    event_count += 1
                    assert len(line) <= 4096 and event_count <= 100001 and trace_bytes <= 268435456
                    event = json.loads(line)
                    if event["event"] == "exec-normalized" and event.get("approvedNode"):
                        owner_tgids.add(event["tid"])
                    if event["event"] == "kernel-pin":
                        pins[event["id"]] = event
                    if event["event"] == "causal-vma":
                        mapped.add(event["id"])
                    if event["event"] == "syscall-entry":
                        thread_pairs.add((event["tgid"], event["tid"]))
                    if event["event"] == "trace-refused":
                        raise AssertionError("CURRENT_TRACE_REFUSED")
                    if event["event"] == "trace-ended":
                        ended = event["rootExit"] == 0
            actual_mappings = [i for i in mapped if pins[i]["tgid"] in owner_tgids]
            actual_threads = [(g, t) for g, t in thread_pairs if g in owner_tgids]
            assert ended and actual_mappings and len(actual_threads) > len(owner_tgids)
            row.update(actualNodeMappings=len(actual_mappings), actualNodeThreads=len(actual_threads),
                       runtimeClosureComplete=False)
    except subprocess.TimeoutExpired as error:
        # Do not delete source/Scratch on timeout. EXITKILL/markers and native
        # cleanup proofs remain authoritative; external timeout is not cleanup.
        (out / (name + ".log")).write_bytes((error.stdout or b"") + (error.stderr or b""))
        row.update(status="FAILED", reason="DEADLINE_QUARANTINE_RETAINED", command=command)
    except Exception as error:
        row.update(status="FAILED", reason=type(error).__name__ + ":" + str(error), command=command)
    results.append(row)
totals = {key: sum(r["status"] == key.upper() for r in results) for key in ("passed", "failed", "skipped", "unexecuted")}
assert sum(totals.values()) == len(selected)
summary = {"selected": len(selected), **totals, "results": results, "sameBatchOnly": True,
           "historicalReceiptsCounted": 0, "runtimeClosureComplete": False, "UNIT_CLOSED": False,
           "applicationAdmission": "CLOSED", "accountingComplete": False}
(out / "summary.json").write_text(json.dumps(summary, indent=2) + "\n")
print(json.dumps({k: v for k, v in summary.items() if k != "results"}))
raise SystemExit(1 if totals["failed"] else 0)
