"""Build-only A29 delivery evidence; never executes Owner, SQLite or test bodies."""
import ast
import hashlib
import html
import json
import pathlib
import re
import subprocess

P = pathlib.Path(__file__).resolve().parent
ROOT = P.parents[4]
OUT = P / "native-artifacts/a29"

def digest(path):
    h = hashlib.sha256()
    with path.open("rb") as stream:
        for block in iter(lambda: stream.read(1048576), b""):
            h.update(block)
    return h.hexdigest()

def command(*args):
    return subprocess.check_output(args, cwd=ROOT, text=True).strip()

def tree(path):
    return {str(f.relative_to(path)): digest(f) for f in sorted(path.rglob("*")) if f.is_file()}

entry = json.loads((OUT / "entry.json").read_text())
build = json.loads((OUT / "build/manifest.json").read_text())
run = json.loads((OUT / "run/build/manifest.json").read_text())
types = json.loads((OUT / "typecheck.json").read_text())
schema = json.loads((OUT / "schema-integrity.json").read_text())
assert types["introducedDiagnostics"] == 0
assert schema["retainedDeclarationsIdentical"]
assert command("git", "rev-parse", "HEAD") == entry["head"]
assert command("git", "branch", "--show-current") == entry["branch"]
archive = tree(OUT / "a28-preserved")
assert archive == tree(P / "native-artifacts/a28"), "A28 output bytes changed"
assert all(digest(OUT / "source-preserved" / pathlib.Path(f).name) == v["sha256"]
           for f, v in entry["files"].items())
changed = []
for f in sorted(P.iterdir()):
    if not f.is_file():
        continue
    name = str(f.relative_to(ROOT))
    before = entry["files"].get(name, {}).get("sha256")
    after = digest(f)
    if before != after:
        changed.append({"file": name, "beforeSHA256": before, "afterSHA256": after, "bytes": f.stat().st_size})
protected = []
for line in (ROOT / "generated-artifacts/u2-a11-receipts/protected.sha256").read_text().splitlines():
    before, name = line.split("  ", 1)
    after = digest(ROOT / name)
    if before != after:
        protected.append({"file": name, "beforeSHA256": before, "afterSHA256": after})
assert len(protected) == 2
assert {pathlib.Path(row["file"]).name for row in protected} == {"repository.ts", "store.ts"}
assert digest(P / "storeOwnership.node.ts") == entry["files"][str((P / "storeOwnership.node.ts").relative_to(ROOT))]["sha256"]
node_symbols = command("nm", "-D", "--defined-only", build["exactNode"]["path"])
host_symbols = command("nm", "-D", "--undefined-only", build["host"]["path"])
imports = sorted(set(re.findall(r"\b(napi_\w+)\b", host_symbols)))
assert imports and all(re.search(r"\b" + re.escape(symbol) + r"\b", node_symbols) for symbol in imports)
assert not re.search(r"\b(?:sqlite3_|_ZN.*(?:Database|SQLite))", host_symbols)
(OUT / "native-symbols.txt").write_text(host_symbols + "\n")
for name in ("inspectionRunA27.node.py", "qualificationRunA29.node.py", "protectedA29.node.py", "deliveryA29.node.py"):
    ast.parse((P / name).read_text(), filename=name)
inventory = OUT / "prepared-inventory"
assert not inventory.exists(), "Use a fresh delivery directory; do not overwrite prior qualification evidence"
command("python3", str(P / "qualificationRunA29.node.py"), "--out", str(inventory))
prepared = json.loads((inventory / "summary.json").read_text())
assert prepared["passed"] == prepared["failed"] == prepared["skipped"] == 0
assert prepared["unexecuted"] == prepared["selected"]
schedules = re.findall(r"^\s*\['([A-Z_]+)',", (P / "operationalMutationContract.node.ts").read_text().split("const events:")[1].split("\n];")[0], re.M)
unsupported = [s for s in dict.fromkeys(schedules) if s != "INVOCATION_FAILURE_OBSERVED"]
assert len(unsupported) == 14
gates = {
    "SOURCE COMPLETE": False, "BUILD VERIFIED": True, "TEST VERIFIED": False, "UNIT CLOSED": False,
    "applicationAdmission": "CLOSED", "nativeMaterialization": "REFUSED", "capacityStatus": "NOT_RESERVED",
    "accounting.complete": False, "runtimeClosureComplete": False, "nativeCapabilityIssuer": "DISABLED",
    "U3 activation": "NOT ACTIVATED", "U4 activation": "NOT ACTIVATED",
    "U2": "OPEN", "U3": "OPEN", "U4": "OPEN", "R3": "OPEN", "R4": "REFUSED", "R5": "OPEN",
}
evidence = {
    "mode": "A29_SOURCE_BUILD_ONLY_PARTIAL_INTEGRATION", "sourceComplete": False,
    "entryHead": entry["head"], "branch": entry["branch"], "changedSourceFiles": changed,
    "preservation": {"sourceFiles": len(entry["files"]), "a28OutputFiles": len(archive), "allPreservedBytesMatch": True},
    "protected": {"checked": 4270, "unchanged": 4268, "authorizedIntegrationChanges": protected,
                  "copierUnchanged": True, "retainedDeclarations": schema},
    "build": build, "retainedNativeCommands": run["a27"]["commands"], "typecheck": types,
    "nativeAPIImportsVerifiedAgainstApprovedNodeExports": imports,
    "unsupportedEventSchedules": unsupported, "qualificationInventory": prepared,
    "behavioralTestsExecuted": 0, "applicationDatabaseOpened": False, "gates": gates,
}
(OUT / "delivery-evidence.json").write_text(json.dumps(evidence, indent=2) + "\n")
E = html.escape
sections = [
    ("Delivery status", "Implemented a partial source integration, not a completed or behaviorally qualified A29. "
     "Seven native compilation commands and Worker bundling succeeded. Strict scoped TypeScript comparison found zero introduced diagnostics, "
     "with one identical pre-existing Repository TS2345 diagnostic retained. No test bodies, Owner runs, A27 matrix, application database opening, "
     "application writes, production trigger installation, Main integration or deployment were executed. Health work was not completed or changed."),
    ("Actual Owner launch path", "inspectionRunA27.node.py now defaults to the A29 run manifest and refuses a non-A29 manifest. "
     "The supervisor is mandatory, not an optional observer flag. Exact approved Node and support-library identities are checked. "
     "The retained sealed-executable path runs through runtimeTraceA28. After drain, runtimeReceiptA29 feeds this execution's causal trace into "
     "runtimeClosureA28. The qualification driver requires actual Node mappings and multiple Node threads. These are authored checks, not executed results."),
    ("Actual A28 modules integrated", "runtimeTraceA28 + descriptorLineageA29; runtimeClosureA28 + runtimeReceiptA29; "
     "catalogCombinedA28/catalogReaderA28 + generated Worker transformation + catalogAcquireA28/catalogPhaseA28 + scratchLifecycleA28; "
     "operationLoaderA28 + mutationCompilerA28 + logicalAccountingA28 into Repository.applyInvocationEvent29. "
     "authorityA28's plan ABI is reused by the new supported N-API wrapper host. The raw-pointer extension is retained and built, "
     "not attached through a guessed SQLite pointer. Original A28 source/output bytes are archived and checked; the A24 copier is unchanged."),
    ("Actual Database host boundary", "SqliteStore owns a #connection facade instead of exposing raw DB/Statements. "
     "privateConnectionA29 is its sole application factory and always refuses before opening. Trusted bootstrap loads the hash-checked native addon once. "
     "The dormant private host installs the connection-specific authorizer before app preparation; keeps raw DB/Statements private; "
     "binds native exact object identity, transaction identity, SQL/binding/resource digests and one-use Statement identity; checks changes; "
     "closes statements; and contains exact Journal/Ledger post-state verification. Compilation callbacks never execute SQL. "
     "No supported raw sqlite3* ABI is claimed. Positive execution remains unreachable, not a working authorized mutation path."),
    ("Actual Native grant issuer", "DISABLED. The retained Authority is a fixture, not a production native Access/Writer/Recovery "
     "or original-observation issuer. Native prepare always refuses TRUSTED_CORE_CAPABILITY_ISSUER_DISABLED. "
     "WeakMap-issued plan envelopes force blockers and are not credentials. No generic issueGrant, loader-snapshot authorization, "
     "caller boolean or forged External enables writes. COMMIT uncertainty invalidates native state and preserves conservative obligations; "
     "authoritative positive reconciliation remains unbound."),
    ("Supported mutation source and unresolved schedules", "Only the narrow admitted, reference-free, zero-grant, non-D9A ordinary Writer-failure "
     "derivation is connected. Actual persisted rows and existing authority/epoch checks are loaded by Repository. "
     "The A29 plan takes the A28 Journal INSERT and relies on the retained AFTER projection contract, avoiding a second projection UPDATE. "
     "Final physical trigger identity remains unbound and no trigger is installed. Exact duplicate identity takes a read-only reconciliation refusal "
     "with no resource effect; conflicting duplicates refuse without overwrite. Fourteen other schedules remain unsupported, before SQL mutation. "
     "No mutation is enabled, including ordinary failure."),
    ("Accounting implementation and missing dimensions", "Canonical 47-field Journal and 42-field Invocation replacement images feed actual planning; "
     "exact unchanged dimensions are distinguished from missing dimensions. Missing generated-value pricing, full/PK index image costs, "
     "partial-index old/new predicate costs, authoritative ambiguous-COMMIT obligations and whole-engine Native/Worker/Supervisor transient maxima "
     "remain blockers. General Prepare/Ride/Publish/D8/retry/recovery/Close/finalization effects lack complete event plans. "
     "No missing price is zero, no physical reclamation is inferred, no holds are released by timeout, and accounting.complete stays false."),
    ("U2 bounded acquisition and phase boundaries", "The actual retained ownership/copier lifecycle now requires the integrated Worker receipt and finite "
     "per-actor/aggregate cgroup readbacks. The generated Worker invokes A28's bounded row-stepper and exact phase-aware comparison, preserving "
     "64 KiB rows, 32 KiB cells, 262144-byte total wire and 86 projections. It does not use catalog .all(). "
     "The unchanged A24 copier still owns source baselines, Scratch and cleanup. U2 pre-enforcement, operational guard specification and enforced states "
     "remain distinct; all 28 proposals retain their three conditional, ten permanent and fifteen unresolved dispositions. "
     "T/O, limit 64, schemas, indexes, FK timing and layouts are unchanged. Finite ceilings are not physical reservation or complete maximum-live admission."),
    ("Runtime closure still unresolved", "Generation-aware FD tables are distinct from PIDs; clone3 arguments, sharing/splits, inheritance, duplication, "
     "close/reuse/CLOEXEC, unshare and transfer receipt generations are connected to mapping pins. The retained all-task synchronization stays active. "
     "Initial inherited OFD equivalence, concurrent table mutations and kernel-paired SCM_RIGHTS lineage remain incomplete. "
     "Exact interpreter/load-bias/PT_LOAD/lifetime attribution, source-module execution, private relocations/COW and immutable backing of every late-loaded "
     "dependency are not complete. Descriptor metadata and VMA backing remain separate. Current trace input is required; static hashes never close R4."),
    ("Qualification source and precise limits", "The runner calls 16 actual native-negative/identity/gate tests, four actual traced retained Owner modes "
     "and one static protected-file driver. Each Owner mode gets an isolated output directory. Sixteen additional prerequisites are explicit UNEXECUTED "
     "cases rather than fictitious passing drivers. Traced broker-targeted/group-stop death, live-SQL death, actual rollback/deferred-FK/ambiguous-COMMIT, "
     "crash/reopen, source replacement, Journal injection, resource pressure and V1 invariance are not fully integrated. "
     "The retained legacy fault modes are explicitly refused under A29 instead of killing the tracer PID and claiming broker evidence. "
     "Only inventory generation occurred; authored cases are not executed tests."),
]
body = '<!doctype html><html lang="en"><meta charset="utf-8"><title>A29 source-build delivery</title><style>' \
       'body{font:16px/1.55 system-ui,sans-serif;margin:40px auto;max-width:1100px;padding:0 24px;color:#152333}' \
       'h1,h2{line-height:1.25}h2{margin-top:38px}pre{white-space:pre-wrap;overflow-wrap:anywhere;background:#f1f4f7;padding:18px;border-radius:8px}' \
       'table{border-collapse:collapse;width:100%;font-size:13px}td,th{border:1px solid #d9e0e8;padding:9px;text-align:left;overflow-wrap:anywhere}' \
       '.flag{padding:15px;background:#fff3d4;border-left:4px solid #a66a00}</style><h1>A29 source-build delivery</h1>' \
       '<p class="flag">PARTIAL SOURCE INTEGRATION · BUILD VERIFIED WITH UNCHANGED BASELINE DIAGNOSTIC · BEHAVIORAL QUALIFICATION DEFERRED · NO UNIT CLOSED</p>'
for title, text in sections:
    body += '<h2>' + E(title) + '</h2><p>' + E(text) + '</p>'
body += '<h2>Exact unsupported event schedules</h2><pre>' + E("\n".join(unsupported)) + '</pre>'
body += '<h2>Native build commands and results</h2><pre>' + E("\n".join(
    " ".join(c) if isinstance(c, list) else str(c) for c in build["commands"] + run["a27"]["commands"])) + '</pre>'
body += '<p>All seven commands exited successfully under -Wall -Wextra -Werror. Worker bundled without warnings: ' + str(run["artifacts"]["bundle"]["bytes"]) + ' bytes.</p>'
body += '<h2>Exact static commands</h2><pre>' + E(
    "node artifacts/rahal/lib/rawEvidence/persistence/buildA29.node.mjs\n"
    "node artifacts/rahal/lib/rawEvidence/persistence/typecheckA29.node.mjs\n"
    "python3 artifacts/rahal/lib/rawEvidence/persistence/protectedA29.node.py\n"
    "git diff --check\n"
    "Python AST syntax checks; node --check for build/typecheck/Worker transformer; nm export verification") + '</pre>'
body += '<p>Package-local TypeScript 6.0.3: strict/noEmit, 11 roots including actual Repository, Store and transformed Worker; '
body += 'baseline 1, current 1, introduced 0. This is not a zero-diagnostic full-project typecheck.</p>'
body += '<h2>Preservation and protected comparison</h2><pre>' + E(json.dumps(evidence["preservation"], indent=2)) + '</pre>'
body += '<p>4,270 protected files checked: 4,268 unchanged, two authorized integration changes (repository.ts and store.ts). '
body += 'sqlite.node.ts was also intentionally integrated but is outside that legacy protected manifest. All 66 retained non-import/non-Store-class declarations '
body += 'match exactly, including schema/index/FK/opening-refusal declarations. No unrelated diagnostic was edited away. A24 copier matches entry bytes.</p>'
body += '<h2>Exact changed source files and before/after SHA-256</h2><table><tr><th>File</th><th>Before</th><th>After</th></tr>'
for row in changed:
    body += '<tr><td>' + E(row["file"]) + '</td><td>' + E(row["beforeSHA256"] or "NEW FILE") + '</td><td>' + E(row["afterSHA256"]) + '</td></tr>'
body += '</table><h2>Authored inventory, not test execution</h2><pre>' + E(json.dumps(
    {k: v for k, v in prepared.items() if k != "results"}, indent=2)) + '</pre>'
body += '<h2>Exact final gates</h2><pre>' + E(json.dumps(gates, indent=2)) + '</pre></html>'
(OUT / "delivery.html").write_text(body)
print(json.dumps({"sourceFilesChanged": len(changed), "preservedA28Outputs": len(archive),
                  "selected": prepared["selected"], "behavioralTestsExecuted": 0, "gates": gates}))
