"""Actual A29 drivers or explicit prerequisite refusals. Default: no execution."""
import argparse
import hashlib
import json
import os
import pathlib
import subprocess
import time
P = pathlib.Path(__file__).resolve().parent
ROOT = P.parents[4]
NODE_CASES = (
    "runtime_and_sqlite_identity",
    "native_object_identity", "native_connection_substitution", "native_handle_forgery",
    "native_issuer_disabled", "native_transaction_substitution", "native_closed_binding",
    "native_sql_bypass", "native_ungranted_statement_reuse", "native_ambiguous_control",
    "core_capability_forgery", "plan_envelope_forgery", "registered_plan_not_authority",
    "unsupported_events_before_mutation", "whole_engine_refusal", "store_connection_before_open_gate",
)
# No fictitious driver names: these are prerequisites, not implementations.
PREREQUISITES = {
    "complete_runtime_lineage": "inherited OFD equivalence, concurrent FD mutations and SCM_RIGHTS kernel pairing unresolved",
    "interpreter_and_cow": "exact interpreter backing, relocation/private-COW and executed-source immutable backing unresolved",
    "enabled_ordinary_failure": "actual Core capability/observation issuer, final AFTER guard identity and complete accounting absent",
    "all_success_event_plans": "fourteen retained schedules lack exact relational/resource plans",
    "d8_prepare_ride_publish": "event-specific exact custody/allocation/publication plans missing",
    "logical_conservation": "index/generated-image and all transient allocation costs incomplete",
    "actual_deferred_fk_commit": "no enabled native mutation plan",
    "actual_rollback_and_ambiguous_commit": "enabled mutation and authoritative reconciliation driver absent; native negative lifecycle is separate",
    "actual_live_sql_owner_death": "enabled live-SQL host boundary absent, not substituted by a timeout",
    "traced_guardian_and_simultaneous_death": "group-stop and broker-targeted traced-fault harness not qualified",
    "crash_reopen": "trusted reopening/ownership handoff remains refused",
    "v1_incompatible_invariance": "dedicated original-file fixture path not yet integrated",
    "loader_ancestry_mismatch": "actual native-granted loader fixture not bound",
    "changed_sql_binding_and_resource_plan": "native issuer disabled before preparation; positive-grant substitution driver unavailable",
    "source_replacement_and_journal_injection": "retained faults require traced broker-targeted failure/reconciliation adaptation",
    "actual_resource_pressure": "traced OOM/death disposition and Guardian reconciliation driver not qualified",
}
OWNER_DRIVERS = {
    "actual_traced_owner_and_scratch": "normal",
    "actual_traced_checkpoint": "checkpoint",
    "actual_traced_reader": "reader-after-copy",
    "actual_traced_writer": "writer-after-copy",
}
parser = argparse.ArgumentParser()
parser.add_argument("--execute", action="store_true")
parser.add_argument("--select", action="append")
parser.add_argument("--out", required=True)
args = parser.parse_args()
selected = args.select or list(NODE_CASES) + list(OWNER_DRIVERS) + ["protected_paths"] + list(PREREQUISITES)
assert len(set(selected)) == len(selected)
assert set(selected) <= set(NODE_CASES) | set(OWNER_DRIVERS) | {"protected_paths"} | set(PREREQUISITES)
out = pathlib.Path(args.out).resolve()
out.mkdir(parents=True, mode=0o700, exist_ok=False)
m = json.loads((P / "native-artifacts/a29/build/manifest.json").read_text())
results = []
for case in selected:
    row = {"case": case, "status": "UNEXECUTED", "reason": "A29_BUILD_ONLY"}
    if not args.execute:
        results.append(row)
        continue
    if case in PREREQUISITES:
        row["reason"] = PREREQUISITES[case]
        results.append(row)
        continue
    env = {"PATH": os.environ["PATH"], "LD_LIBRARY_PATH": str(pathlib.Path(m["exactNode"]["path"]).parent)}
    if case in NODE_CASES:
        command = [m["exactNode"]["path"], "--experimental-strip-types", "--test",
                   "--test-name-pattern=^" + case + "$", str(P / "qualificationA29.node.test.ts")]
    elif case in OWNER_DRIVERS:
        target = out / case / "owner"
        (target / "build").mkdir(parents=True, mode=0o700)
        (target / "build/manifest.json").write_bytes((P / "native-artifacts/a29/run/build/manifest.json").read_bytes())
        env["RAHAL_A27_OUT"] = str(target)
        command = ["python3", str(P / "inspectionRunA27.node.py"), OWNER_DRIVERS[case]]
    else:
        command = ["python3", str(P / "protectedA29.node.py")]
    start = time.monotonic()
    try:
        completed = subprocess.run(command, cwd=ROOT, env=env, capture_output=True, timeout=180)
        log = completed.stdout + completed.stderr
        (out / (case + ".log")).write_bytes(log)
        row.update(status="PASSED" if completed.returncode == 0 else "FAILED", exit=completed.returncode,
                   elapsed=time.monotonic()-start, command=command, logSHA256=hashlib.sha256(log).hexdigest())
        if case in OWNER_DRIVERS and completed.returncode == 0:
            receipt = json.loads((target / "runs" / OWNER_DRIVERS[case] / "integrated-runtime.json").read_text())
            assert receipt["source"] == "CURRENT_INTEGRATED_OWNER_EXECUTION"
            assert receipt["runtime"]["loads"], "No actual current causal mappings"
            assert receipt["runtime"]["actualNodeMappings"] > 0, "No actual Node mapping receipts"
            assert receipt["runtime"]["actualNodeThreads"] > len(receipt["runtime"]["approvedNodeTgids"]), "No multithread Node trace"
            assert receipt["runtimeClosureComplete"] is False
    except subprocess.TimeoutExpired as error:
        (out / (case + ".log")).write_bytes((error.stdout or b"") + (error.stderr or b""))
        row.update(status="FAILED", reason="DEADLINE_REQUIRES_QUARANTINE_NO_RELEASE")
    except Exception as error:
        row.update(status="FAILED", reason=type(error).__name__ + ":" + str(error))
    results.append(row)
counts = {state: sum(r["status"] == state.upper() for r in results) for state in ("passed", "failed", "skipped", "unexecuted")}
assert sum(counts.values()) == len(selected)
summary = {"selected": len(selected), **counts, "results": results, "historicalReceiptsCounted": 0,
           "applicationAdmission": "CLOSED", "nativeMaterialization": "REFUSED", "capacityStatus": "NOT_RESERVED",
           "accounting.complete": False, "U3": "NOT ACTIVATED", "U4": "NOT ACTIVATED", "UNIT_CLOSED": False}
(out / "summary.json").write_text(json.dumps(summary, indent=2) + "\n")
print(json.dumps({k: v for k, v in summary.items() if k != "results"}))
raise SystemExit(1 if counts["failed"] else 0)
