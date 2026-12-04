"""Static reconciliation and report data generation, no project imports or execution."""
from pathlib import Path
import ast
import csv
import hashlib
import json
import re

R = Path("/home/runner/workspace")
O = Path(__file__).resolve().parent
P = R / "artifacts/rahal/lib/rawEvidence/persistence"
B = R / "generated-artifacts/p212-a422/continuation-1795437101365848337"


def sha(p):
    return hashlib.sha256(p.read_bytes()).hexdigest()


def save(name, obj):
    (O / name).write_text(json.dumps(obj, indent=2, ensure_ascii=False) + "\n")


def ref(name, needle):
    p = P / name
    lines = p.read_text().splitlines()
    return {"path": str(p.relative_to(R)), "line": next((i for i, v in enumerate(lines, 1) if needle in v), None),
            "sha256": sha(p), "needle": needle}


# Independent balanced lexical slicing: does not evaluate TS or execute SQLite.
def balanced(s, start, left="[", right="]"):
    depth, quote, escape = 0, None, False
    for i in range(start, len(s)):
        c = s[i]
        if quote:
            if escape:
                escape = False
            elif c == "\\":
                escape = True
            elif c == quote:
                quote = None
            continue
        if c in "'\"`":
            quote = c
        elif c == left:
            depth += 1
        elif c == right:
            depth -= 1
            if depth == 0:
                return s[start:i + 1]
    raise ValueError("Unbalanced source")


def object_arrays(text, key):
    a = text.index("export const " + key)
    a = text.index("{", a)
    obj = balanced(text, a, "{", "}")
    result = {}
    pattern = re.compile(r"\b(\w+):\s*\[")
    pos = 0
    while True:
        m = pattern.search(obj, pos)
        if not m:
            break
        block = balanced(obj, obj.index("[", m.start()))
        result[m.group(1)] = block
        pos = m.end() - 1 + len(block)
    return result


def tokens(block):
    return re.findall(r"'((?:\\.|[^'\\])*)'|`((?:\\.|[^`\\])*)`", block, re.S)


sql = (P / "sqlite.node.ts").read_text()
appended = object_arrays(sql, "V2_APPENDED_DECLARATIONS")
decl = object_arrays(sql, "V2_DECLARATIONS")
tables = []
for table, block in decl.items():
    for name, values in appended.items():
        block = block.replace("...V2_APPENDED_DECLARATIONS." + name, values[1:-1])
    values = [(a or b) for a, b in tokens(block)]
    columns = []
    for cid, definition in enumerate(values):
        name, typ = definition.split()[:2]
        columns.append({"cid": cid, "name": name, "declared_type": typ, "declaration": definition,
                        "primary_key": "PRIMARY KEY" in definition,
                        "generated": "GENERATED ALWAYS" in definition,
                        "generated_expression_source": definition if "GENERATED ALWAYS" in definition else None})
    tables.append({"table": table, "columns": columns, "definition_source": ref("sqlite.node.ts", "export const V2_DECLARATIONS"),
                   "checks_and_table_sql": "physical-catalog-inventory.json/inherited_checks,u1_checks,table_sql",
                   "physical_verified": False})
cat = json.loads((O / "physical-catalog-inventory.json").read_text())
idxblock = cat["explicit_indexes"]["source_text"]
indexes = []
for m in re.finditer(r"index\('([^']+)',\s*'([^']+)',\s*'([^']+)',\s*(true|false)(?:,\s*'([^']*)')?\)", idxblock):
    name, table, cols, unique, where = m.groups()
    indexes.append({"name": name, "table": table, "columns": cols.split(","), "unique": unique == "true",
                    "where": where, "collation": "BINARY", "descending": False})
fks = []
for m in re.finditer(r"fk\('([^']+)',\s*'([^']+)',\s*'([^']+)',\s*'([^']+)',\s*'([^']+)'(?:,\s*(true|false))?\)",
                     cat["foreign_keys"]["source_text"]):
    table, cols, parent, pcols, key, deferred = m.groups()
    fks.append({"table": table, "columns": cols.split(","), "parent": parent, "parent_columns": pcols.split(","),
                "parent_key": key, "timing": "DEFERRABLE INITIALLY DEFERRED" if deferred == "true" else "NOT DEFERRABLE INITIALLY IMMEDIATE",
                "on_update": "NO ACTION", "on_delete": "NO ACTION", "physical_behavior": "NOT VERIFIED"})
autos = [{"name": f"sqlite_autoindex_{t['table']}_1", "table": t["table"], "columns": [t["columns"][0]["name"]],
          "unique": True, "derivation": "V2_AUTOINDEXES: all retained text-PK tables except meta"} for t in tables if t["table"] != "meta"]
cat.update(tables_expanded=tables, explicit_indexes_expanded=indexes, autoindexes_expanded=autos,
           foreign_keys_expanded=fks)
cat["counts_from_static_calls"].update(tables=len(tables), explicit_indexes=len(indexes),
                                      autoindexes=len(autos), foreign_key_relationships=len(fks))
save("physical-catalog-inventory.json", cat)

# All 21 exact drafts plus all 28 historical dispositions; bind each to live bytes.
packet = json.loads((B / "R3-guard-candidate-packet.json").read_text())
for c in packet["candidates"]:
    bind = c["sourceBinding"]
    c["current_source_binding_matches"] = sha(R / bind["path"]) == bind["sha256"]
    c["definition_hash_matches"] = hashlib.sha256(c["sql"].encode()).hexdigest() == c["sha256"]
    c["approved_definition_sha256"] = None
    c["accepted_disposition_status"] = "NOT ESTABLISHED"
    c["current_physical_presence"] = "NOT VERIFIED"
guards = json.loads((O / "guard-catalog-inventory.json").read_text())
guards.update(exact_existing_drafts=packet["candidates"], historical_proposals=packet["historical"],
              responsibility_reference=packet["requirements"], unresolved=packet["missing"],
              historical_packet_sha256=sha(B / "R3-guard-candidate-packet.json"))
save("guard-catalog-inventory.json", guards)

blockers = []
for row in csv.DictReader((B / "remaining-blockers.csv").open()):
    p = R / row["source"]
    row["current_source_hash_matches"] = sha(p) == row["SHA256"]
    line = next((i for i, s in enumerate(p.read_text().splitlines(), 1) if row["needle"] in s), None)
    row["current_line"] = line
    row["audit_status"] = "BLOCKED"
    if row["id"] == "RUNTIME":
        row["audit_correction"] = ("Current directive again explicitly specifies 0adde... whereas A422 source uses rotated adde...b0. "
                                   "Retained file matches current audit request; active source remains inconsistent. No source correction authorized.")
    blockers.append(row)
save("remaining-blockers.json", blockers)
semantic = list(csv.DictReader((B / "semantic-allocation-review.csv").open()))
save("resource-review-summary.json", {"rows": len(semantic), "columns": list(semantic[0]) if semantic else [],
      "source": str((B / "semantic-allocation-review.csv").relative_to(R)), "sha256": sha(B / "semantic-allocation-review.csv"),
      "warning": "Discovery/inventory is not complete semantic admission, not all rows are production-qualified",
      "distinct_values": {k: sorted({r[k] for r in semantic})[:80] for k in (semantic[0] if semantic else [])
                          if any(w in k.lower() for w in ("status", "review", "disposition", "admission"))}})

# Historical engine observations: retain counts, compile options and source bindings.
hpath = R / "generated-artifacts/p212-a361/round-final/physical-catalog-backup.stdout"
hj = json.loads(hpath.read_text())
receiptpath = hpath.parent / "receipt.json"
hr = json.loads(receiptpath.read_text())
bound_record = next(r for r in hr["records"] if r["label"] == "physical-catalog-backup")
bindings = bound_record.get("inputHashes", {})
matches = {k: {"recorded": v, "current": sha(R / k) if (R / k).is_file() else None}
           for k, v in bindings.items() if isinstance(v, str) and len(v) == 64 and (R / k).is_file()}
for v in matches.values():
    v["matches"] = v["recorded"] == v["current"]
oldcases = []
for c in hj["cases"]:
    opts = c.get("compileOptions")
    oldcases.append({"name": c["name"], "result": c.get("result"), "compileOptions": opts,
                     "compile_options_sha256_json_array": hashlib.sha256(json.dumps(opts, separators=(",", ":")).encode()).hexdigest() if isinstance(opts, list) else None,
                     "limits": c.get("limits"), "readback": c.get("readback"), "counts": c.get("counts"),
                     "scope": c.get("qualificationScope")})
save("historical-engine-evidence.json", {
    "raw_path": str(hpath.relative_to(R)), "raw_sha256": sha(hpath),
    "receipt_path": str(receiptpath.relative_to(R)), "receipt_sha256": sha(receiptpath),
    "runtime": hj["runtime"], "selected": hj["selected"], "passed": hj["passed"],
    "failed": hj["failed"], "skipped": hj["skipped"], "fullAcceptance": hj["fullAcceptance"],
    "actualOwnerGuardianLifecycle": hj["actualOwnerGuardianLifecycle"], "runtimeClosureComplete": hj["runtimeClosureComplete"],
    "cases": oldcases, "binding_comparison": matches,
    "recorded_source_identity": hr["sourceIdentity"],
    "recorded_command": bound_record["command"],
    "command_exit_code": bound_record["exitCode"],
    "stdout_digest_matches_receipt": sha(hpath) == bound_record["stdoutSHA256"],
    "current_qualification": "NOT RUN",
})
historical_compat = R / "generated-artifacts/p212-a33/canonical-support-compatibility/recovery.json"
compat = json.loads(historical_compat.read_text())
ident = compat["identity"]
save("historical-runtime-evidence.json", {
    "reference": str(historical_compat.relative_to(R)), "sha256": sha(historical_compat),
    "status": compat["status"], "blocker": compat["blocker"],
    "runtime": ident.get("runtime"), "sqlite": ident.get("sqlite"), "exports": ident.get("sqliteExports"),
    "checks": ident.get("checks"), "errors": ident.get("errors"),
    "warning": "Historical partial observations, refused backing identity; not current runtime qualification",
})

runtime = [
    ("Workspace declaration", "Node 22", ".replit:1", "PASS", "Declared only; not qualification runtime"),
    ("Root/API/mobile engines", "NOT ESTABLISHED", "package.json; artifacts/api-server/package.json; artifacts/rahal/package.json", "NOT ESTABLISHED", "No engines declaration"),
    ("EAS runtime pin", "NOT ESTABLISHED", "eas.json", "NOT ESTABLISHED", "No explicit Node pin"),
    ("Qualification workflow tooling", "22.23.5", ".github/workflows/rahal-u2-qualification.yml:27", "PASS", "Readiness refusal job, not U4"),
    ("Current requested approved executable", "0adde40d1b7dfa57c8bc83cbc319758c3ec6ebba21363bb2fa752ea6b267ad1b", "Current Owner directive §6; LOCKSTEP §3 R1", "PASS", "Authority value, not execution permission"),
    ("Retained candidate file", "0adde40d1b7dfa57c8bc83cbc319758c3ec6ebba21363bb2fa752ea6b267ad1b", "runtime-file-identities.json; independent sha256sum", "PASS", "Bytes match request; not executed"),
    ("Active A422 executable pin", "adde40d1b7dfa57c8bc83cbc319758c3ec6ebba21363bb2fa752ea6b267ad1b0", "inspectionPins.node.ts:6; scripts/p212/build-a422.py:26; A422 Owner directive §3", "FAIL", "Diverges from latest requested hash; preserve until separately authorized correction"),
    ("Active A422 support pin", "ee6c3b4cc4ad39b797c561df097360dd4e45b6dfb78fe252910710b810e62139", "inspectionPins.node.ts:7; build-a422.py:27", "FAIL", "Diverges from retained support and earlier explicit correction; do not silently reconcile"),
    ("Retained support", "39ee6c3b4cc4ad39b797c561df097360dd4e45b6dfb78fe252910710b810e621", "runtime-file-identities.json; owner-canonical-support-correction.md", "PASS", "File bytes only; loaded backing identity remains unverified"),
    ("SQLite expected version", "3.54.0", "Current directive §7; inspectionPins.node.ts", "PASS", "Source expectation, not current observation"),
    ("SQLite expected Source ID", "2026-10-09 15:46:58 be8d059e9a49089ab2dce5ed26dd87aaf598fdc5fbe0b107c0dd758464bcd5e3", "inspectionPins.node.ts:21; runtime-qualification-a33.mjs:8; A422 §3 hash", "PASS", "Established source/Owner record"),
    ("Compile option assertion", "152c89a47848df7dab9621b7a710ab1ae84319aac5fb1060ccc53b07b60ed139", "inspectionPins.node.ts:20; inspectionWorker.node.ts:49-52", "PASS", "Source assertion; full independently approved option set NOT ESTABLISHED"),
    ("Currently executed approved runtime", "NOT RUN", "Audit prohibition", "NOT RUN", "No Node invoked by this audit"),
    ("Currently loaded node:sqlite/options/DSOs", "NOT VERIFIED", "No runtime launched or bindings loaded", "NOT VERIFIED", "Do not substitute shell or historical process"),
]
save("runtime-identity-matrix.json", [{"item": a, "value": b, "evidence": c, "status": d, "consequence": e} for a, b, c, d, e in runtime])

# Exact 22 Inspector requirements.
scratch_items = [
    ("Trusted Inspection Lease", "storeOwnership.node.ts", "function acquire", "storeOwnership.node.test.ts", "Native lease exists for private fixtures; trusted production admission absent"),
    ("Concurrent source mutation prevention", "storeOwnership.node.ts", "function acquire", "storeOwnership.node.test.ts", "Exclusive lease/independent holder discipline needs full actors and source-bound receipt"),
    ("Original file identity", "sqlite.node.ts", "export function readV2InspectionFileIdentities", "storeOwnership.node.test.ts", "Identity/stat checks exist; pathname check alone does not pin later SQLite open"),
    ("Symlink/replaced path rejection", "sqlite.node.ts", "V2_INSPECTION_PATH_ALIAS", "storeOwnership.node.test.ts", "Source checks plus native descriptor path; current end-to-end replacement witness absent"),
    ("Consistent SQLite Scratch backup", "storeOwnership.node.ts", "await backup(stageDb", "storeOwnership.node.test.ts", "Fixture stage backup is not real original-readonly/Guardian-writable dual-handle chain"),
    ("Page count verification", "sqlite.node.ts", "export function verifyV2ScratchPageEnvelope", "sqlite.node.test.ts", "Static helper; current trusted call chain not complete"),
    ("Scratch file size verification", "sqlite.node.ts", "V2_SCRATCH_FILE_ENVELOPE", "sqlite.node.test.ts", "Exact page product and no sidecars required in helper"),
    ("Scratch-only open", "inspectionWorker.node.ts", "const db=new Database", "a22Inspection.node.test.ts", "Worker attaches Scratch through special VFS; fixture uses memory control DB; production Inspector not complete"),
    ("Approved Connection Profile", "sqlite.node.ts", "export const V2_CONNECTION_PROFILE", "sqlite.node.test.ts", "Profile data exists; approval/source provenance and original-versus-Scratch settings must remain distinct"),
    ("Actual profile readback", "sqlite.node.ts", "export function configureV2ScratchPragmas", "sqlite.node.test.ts", "Exact get/readback and finally-close exist; no current execution"),
    ("SQLite limits before queries", "sqlite.node.ts", "export function applyV2ScratchLimits", "sqlite.node.test.ts", "Setter/readback helpers exist; native preparation/constructor allocations not wholly bounded"),
    ("Row-count preflight", "sqlite.node.ts", "export function measureV2ScratchCatalogLogical", "sqlite.node.test.ts", "Scalar count of bounded expected+1 projection before retained output; not full engine bound"),
    ("Per-row output bound", "sqlite.node.ts", "V2_CATALOG_FIELD_LIMIT", "sqlite.node.test.ts", "Logical field max, payload bounds; total row/object overhead and trusted limits incomplete"),
    ("Aggregate output bound", "sqlite.node.ts", "checkV2U2CatalogLogicalPreflight", "sqlite.node.test.ts", "Logical sum checked; cannot claim complete pre-allocation native/JS accounting"),
    ("Refuse before dangerous materialization", "sqlite.node.ts", "V2_CATALOG_OUTPUT_MEASUREMENT_UNRESOLVED", "sqlite.node.test.ts", "Legacy materializer unconditionally refuses before prepare"),
    ("Full materialization after preflight", "sqlite.node.ts", "export function inspectPrivateV2Catalog", "sqlite.node.test.ts", "Not implemented through the refused API; bounded native wire is a separate incomplete-admission route"),
    ("V2PhysicalObservation creation", "catalogAcquireA28.node.ts", "acquireCompletePhysicalObservation28", "sqlite.node.test.ts", "Native wire conversion requires unresolved whole-engine admission/reservation"),
    ("Complete expected-catalog comparison", "sqlite.node.ts", "export function compareV2PhysicalCatalog", "sqlite.node.test.ts", "Tables/index/FK model compares; guard completeness remains unresolved"),
    ("Statement/connection closure", "storeOwnership.node.ts", "finally", "storeOwnership.node.test.ts", "Finally/explicit close source exists; errors and actor death require integrated current evidence"),
    ("Scratch cleanup on success", "sqlite.node.ts", "export async function withV2ScratchDirectory", "storeOwnership.node.test.ts", "Private directory identity checked; fixture/native Guardian cleanup not fully accepted"),
    ("Scratch cleanup on failure", "sqlite.node.ts", "V2_SCRATCH_CLEANUP_FAILED", "storeOwnership.node.test.ts", "Cleanup failure surfaced with AggregateError, not success; current end-to-end proof absent"),
    ("Original identity/byte preservation", "sqlite.node.ts", "verifyV2InspectionFileContinuity", "storeOwnership.node.test.ts", "Stat comparison alone is not byte proof; historical scoped before/after diagnostics are not current qualification"),
]
save("scratch-inspector-matrix.json", [
    {"id": i, "requirement": a, "source": ref(b, c), "required_test_path": str((P / d).relative_to(R)),
     "status": "BLOCKED" if i in (1, 5, 16, 17, 18) else "NOT VERIFIED",
     "finding": e, "executed": False, "next_permitted_action": "Read-only preparation only; implementation/testing requires separate authorization"}
    for i, (a, b, c, d, e) in enumerate(scratch_items, 1)])

limits = []
for name in ("length", "sqlLength", "column", "exprDepth", "compoundSelect", "vdbeOp",
             "functionArg", "attach", "likePatternLength", "variableNumber", "triggerDepth"):
    limits.append({"name": name, "approved_numeric_maximum": "NOT ESTABLISHED",
                   "derivation": "Explicit caller values and source-derived minimum floors, not defaults; V2_CATALOG_SOURCE_FLOORS",
                   "enforcement": ref("sqlite.node.ts", "export function applyV2ScratchLimits"),
                   "before_allocation": "NOT VERIFIED for SQLite constructor/schema preparation; setter/readback precedes logical query helper",
                   "boundary_test": "sqlite.node.test.ts u2-a3: source floors and effective readback fail closed; engine refuses oversized projections, SQL, values and packed records",
                   "boundary_plus_one": "NOT VERIFIED on current approved runtime; cases in source are not approval of maxima",
                   "failure": "Refuse/clamped-readback error; close disposable connection; never promote admission"})
limits += [
    {"name": "CATALOG_BOUNDS28 payload constants", "values": {"rowBytes": 65536, "cellBytes": 32768,
       "bodyBytes": 262112, "rows": 8192, "projections": 86, "frames": 16384, "schemaLimit": 64},
     "enforcement": ref("inspectionLimitsA33.node.ts", "CATALOG_BOUNDS28"),
     "approved_numeric_maximum": "NOT ESTABLISHED as complete whole-engine resource policy",
     "derivation": "Existing A28 payload protocol constants; not JS/native allocator/runtime overhead",
     "before_allocation": "Partial source bounds only", "boundary_test": "reader-regression-a407.mjs / reader-boundaries-a37.ts",
     "boundary_plus_one": "Current execution NOT RUN", "failure": "Refusal, not admission"},
    {"name": "Policy inspection limits", "values": "maxInspectionScratchBytes/maxInspectionSnapshotBytes/maxInspectionSnapshots/maxInspectionBufferBytes/maxInspectionOutputBytes/maxInspectionProcesses and timing fields",
     "approved_numeric_maximum": "NOT ESTABLISHED; no invented values from fixtures", "enforcement": ref("model.ts", "export type Policy"),
     "derivation": "Explicit policy required", "before_allocation": "Arithmetic/input validation only; complete admission unresolved",
     "boundary_test": "sqlite.node.test.ts / a22Inspection.node.test.ts", "boundary_plus_one": "Current qualification NOT RUN",
     "failure": "REFUSED; capacity NOT_RESERVED"},
]
save("resource-limit-matrix.json", limits)

u2 = []
for name, status, src, test, blocker in [
    ("U1 predecessor proof", "NOT VERIFIED", "authority/P2.12_LOCKSTEP_v1.0.txt §3; u1-receipt-candidates.json", "Approved pure recovery.test.ts exact command and runtime", "Owner historical U1 CLOSED statements exist; complete raw pure-run closure receipt not recovered"),
    ("Complete expected catalog", "BLOCKED", "physical-catalog-inventory.json", "sqlite.node.test.ts native physical catalog", "Guard approval/complete expected edition unresolved"),
    ("Guard Catalog not null", "PASS", "sqlite.node.ts:696-705; guardSpecification.node.ts", "guardSpecification.node.test.ts", "Non-null source shape only, not complete enabling Oracle"),
    ("Complete Guard-to-Invariant mapping", "BLOCKED", "guard-catalog-inventory.json", "guardCatalog.node.test.ts; guardSpecification.node.test.ts", "21 drafts/27 denials/28 proposal dispositions do not establish approved complete set"),
    ("Trusted Safe Scratch Inspector", "BLOCKED", "scratch-inspector-matrix.json", "storeOwnership.node.test.ts; a22Inspection.node.test.ts", "Real trusted controller/production opener and backup chain incomplete"),
    ("Pre-materialization limits", "BLOCKED", "resource-limit-matrix.json; sqlite.node.ts:1028", "sqlite.node.test.ts u2-a3 bounds", "Complete native/JS peak admission unknown; materializer refuses"),
    ("Consistent Scratch copy", "NOT VERIFIED", "storeOwnership.node.ts:518", "storeOwnership.node.test.ts", "Historical fixture copy is not current production dual-role backup"),
    ("Original preservation", "NOT VERIFIED", "sqlite.node.ts:1035-1063", "sqlite.node.test.ts native V1 / sentinel; storeOwnership.node.test.ts", "No current-input full byte/identity receipt"),
    ("All nine tables and column order/types/PK/generated/CHECK", "NOT VERIFIED", "physical-catalog-inventory.json", "sqlite.node.test.ts native physical catalog", "Static inventory exists; no current physical runtime observation"),
    ("46 explicit indexes and 8 autoindexes", "NOT VERIFIED", "physical-catalog-inventory.json", "sqlite.node.test.ts index/physical cases", "Static matching counts not physical proof"),
    ("39 FK relationships and deferred timing", "NOT VERIFIED", "physical-catalog-inventory.json", "sqlite.node.test.ts FK and real COMMIT tests", "Full SQL timing model exists; COMMIT behavior not proven by PRAGMA"),
    ("Positive and negative guard/catalog tests", "NOT RUN", "test-source-inventory.json", "guardCatalog.node.test.ts; sqlite.node.test.ts", "No complete current-runtime acceptance authorized or present"),
    ("V1/incompatible file preservation", "NOT VERIFIED", "v1FixtureA30.node.ts; sqlite.node.test.ts", "native: real historical V1 fixture refuses V2 open without changing any original file", "Current before/after bytes absent"),
    ("WAL and Scratch behavior", "NOT VERIFIED", "storeOwnership.node.ts; guardianVfsA405.node.h", "storeOwnership.node.test.ts; vfs-engine-a408.mjs", "Actual multi-actor lifecycle/current evidence absent"),
    ("Connection Profile and readback", "NOT VERIFIED", "sqlite.node.ts:64,1113", "sqlite.node.test.ts; catalog-qualification-a361.ts", "Historical scoped readback only"),
    ("Cleanup after success/failure", "NOT VERIFIED", "sqlite.node.ts:1066; scratchCleanupA30.node.c", "storeOwnership.node.test.ts; SQLite cleanup cases", "Current actor/retained-reference terminal proof absent"),
    ("No required skips / complete current receipt", "NOT RUN", "test-matrix.json; qualification-wiring-map.json", "Final U2 integrated acceptance", "No completed canonical full current acceptance runner/receipt"),
]:
    u2.append({"requirement": name, "status": status, "actual_source": src, "required_test": test,
               "evidence": src, "blocker": blocker, "next_permitted_action": "Read-only audit/prepare; no implementation or execution authorized"})
u4 = []
for name, status, evidence, blocker in [
    ("U2 then U3 genuinely CLOSED", "BLOCKED", "LOCKSTEP §§4-6", "U2 remains open; no U3 closure evidence"),
    ("Approved Node version/platform/file", "PASS", "runtime-file-identities.json", "Static file hash match only, not selected/loaded process"),
    ("Exact executable pin selected uniformly", "FAIL", "runtime-identity-matrix.json", "Active A422 pin differs from requested LOCKSTEP hash"),
    ("Signed acquisition chain", "NOT VERIFIED", "A33 recovery.json signedManifestVerified; authority/runtime evidence references", "Historical signature/archive receipts; fresh complete trust-chain audit not performed"),
    ("Stable reproducible local/CI location", "BLOCKED", "runtime-file-identities.json; qualification workflow", "Retained generated output exists; declared stable native-artifacts location empty; CI Node22 readiness only"),
    ("SQLite 3.54.0", "NOT VERIFIED", "historical-runtime-evidence.json", "Historically observed, not loaded now"),
    ("Exact SQLite Source ID", "PASS", "runtime-identity-matrix.json", "Expected source identity established; current observation not performed"),
    ("Approved exact Compile Options", "NOT ESTABLISHED", "historical-engine-evidence.json; inspectionPins.node.ts", "Historical full list and source hash assertion exist; independent full Owner-approved set not located"),
    ("DatabaseSync and backup exports", "NOT VERIFIED", "historical-runtime-evidence.json", "Historical aliases/exports present; no current invocation"),
    ("Current-input native build/link/load", "NOT VERIFIED", "native-build-dependencies.json", "Build success does not establish N-API ABI/load or exact runtime closure"),
    ("Authenticated provider/whole-engine admission", "BLOCKED", "remaining-blockers.json B03/LOCAL-RESOURCE", "No authenticated external reserve/release contract or complete resource accounting"),
    ("Trusted original/backup/Scratch/Owner/Inspector", "BLOCKED", "scratch-inspector-matrix.json; remaining-blockers.json", "Independent local integration gaps"),
    ("Exact DSO/kernel backing/COW identity", "BLOCKED", "historical-runtime-evidence.json errors; remaining-blockers.json MAPPING", "Mapping backing identity remains refused; no new probes"),
    ("Isolated real files and two independent connections", "NOT VERIFIED", "storeOwnership.node.test.ts; vfs-engine-a408.mjs", "Historical scoped tests not current U4 evidence; no file opened"),
    ("Concurrent writes same identity", "NOT RUN", "qualificationRunA28.node.py; qualification.node.test.ts", "Complete current authorized two-connection/independent observer witness absent"),
    ("Ambiguous COMMIT", "NOT RUN", "qualification.node.test.ts; qualificationA29.node.test.ts", "No current approved file-backed uncertainty receipt"),
    ("Controlled interruption and reopen/recovery", "NOT RUN", "scripts/p212/close-uncertainty-a37.c; recovery.test.ts", "Complete current actor/control/recovery runner absent"),
    ("WAL examination", "NOT RUN", "storeOwnership.node.test.ts; catalog-qualification-a361.ts", "No current U4 file/WAL/reopen evidence"),
    ("Before/after hashes; no lost evidence/duplicate effect", "NOT RUN", "qualification-wiring-map.json", "Partial historical diagnostics cannot qualify whole lifecycle"),
    ("Complete runner/source-bound receipts/no unresolved outcomes", "BLOCKED", "qualification-wiring-map.json; test-matrix.json", "Current readiness workflow deliberately refuses qualification"),
]:
    u4.append({"requirement": name, "status": status, "evidence": evidence, "blocker": blocker,
               "next_permitted_action": "Prepare provenance/test matrix only; U4 execution requires predecessor closure and explicit authorization"})
save("prerequisite-matrix.json", {"U2": u2, "U4_prerequisites_only": u4, "unit_closure_claimed": False})

# Required scenario-level matrix, separate from extracted test declarations.
test_cases = []
categories = {
    "A Source/static": ("scripts/p212/static-types-a422.mjs; scripts/p212/build-a422.py", "Current manifests, syntax/type/source bindings (compile only is not execution proof)"),
    "B Pure": ("artifacts/rahal/lib/rawEvidence/persistence/recovery.test.ts", "pure: D8 reducer/replay; approved exact U1 name filter"),
    "C SQLite files": ("artifacts/rahal/lib/rawEvidence/persistence/sqlite.node.test.ts", "9 tables, column order/types, CHECK/generated SQL; V1/incompatible byte preservation"),
    "D Real database": ("artifacts/rahal/lib/rawEvidence/persistence/qualification.node.test.ts", "Actual approved SQLite file-backed behavior; not live application PostgreSQL"),
    "E Multi-connection": ("artifacts/rahal/lib/rawEvidence/persistence/storeOwnership.node.test.ts", "Independent same-identity contention/lease/session witness"),
    "F Native binding": ("scripts/p212/runtime-regression-a407.mjs; scripts/p212/vfs-engine-a408.mjs", "N-API, built-in same-engine VFS, real SHM callbacks"),
    "G COMMIT uncertainty": ("artifacts/rahal/lib/rawEvidence/persistence/qualificationA29.node.test.ts", "Outcome ambiguity with original custody/accounting retained"),
    "H Crash/recovery": ("artifacts/rahal/lib/rawEvidence/persistence/recovery.test.ts; scripts/p212/close-uncertainty-a37.c", "Controlled interruption, restart, no duplicate/lost evidence"),
    "I WAL": ("artifacts/rahal/lib/rawEvidence/persistence/storeOwnership.node.test.ts; scripts/p212/catalog-qualification-a361.ts", "Real WAL/Scratch copy and reopen identity"),
    "J Original preservation": ("artifacts/rahal/lib/rawEvidence/persistence/sqlite.node.test.ts; storeOwnership.node.test.ts", "Fresh/V1/incompatible/main/WAL/SHM/journal before-after byte identity"),
    "K Negative resource bounds": ("scripts/p212/reader-boundaries-a37.ts; artifacts/rahal/lib/rawEvidence/persistence/a22Inspection.node.test.ts", "Approved boundary and boundary+1 before any dangerous allocation"),
    "L Full qualification": (".github/workflows/rahal-u2-qualification.yml; scripts/p212/run-native.py", "Complete stable-source U2 acceptance, then U3, then U4; current workflow is refusal only"),
}
for category, (path, name) in categories.items():
    test_cases.append({"category": category, "test_path": path, "test_name_or_obligation": name,
                       "required_runtime": "Approved Node26.13.0 Linux x64 for acceptance/native; tooling versions separately declared",
                       "required_input": "Current source and approved catalog/Guard Oracle/resource policy/runtime manifest",
                       "required_environment": "Isolated disposable files, no credentials/live DB; exact native support and permissions if applicable",
                       "last_known_execution": "See historical-receipt-index.json; complete current acceptance NOT RUN",
                       "commit_source_identity": "Current HEAD 1b6bf883b7704220dec1e290ad1ed99d0e70a72d; historical receipts retain own identities",
                       "passed": None, "failed": None, "skipped": None,
                       "raw_evidence": "historical-receipt-index.json; historical-engine-evidence.json; no new execution",
                       "current_evidence": False, "status": "NOT RUN",
                       "why_not_run": "Audit explicitly prohibits tests/builds/runtime/database opens; full runner and predecessor requirements also incomplete"})
for scenario in ("Correct guard present", "Required guard missing", "Unexpected guard present",
                 "Same-name different body", "Wrong target table", "Wrong timing", "Wrong events",
                 "Wrong WHEN", "Incorrect definition hash"):
    test_cases.append({"category": "U2 Guard regressions", "test_name_or_obligation": scenario,
                       "test_path": "artifacts/rahal/lib/rawEvidence/persistence/guardCatalog.node.test.ts; guardSpecification.node.test.ts",
                       "source_test_anchor": "u2-a12: a rehashed same-name replacement or altered metadata is not the expected definition; exact guard inventory tests",
                       "required_runtime": "Approved runtime for SQL behavior; pure comparators alone insufficient",
                       "required_input": "Final approved SQL definitions/invariant dispositions",
                       "required_environment": "Isolated SQLite, no live DB", "last_known_execution": "NOT ESTABLISHED for approved complete set",
                       "commit_source_identity": "test-source-inventory.json",
                       "passed": None, "failed": None, "skipped": None, "raw_evidence": "No current qualification receipt",
                       "current_evidence": False, "status": "NOT RUN",
                       "why_not_run": "Approved complete Guard set unresolved; execution prohibited"})
save("test-matrix.json", {"required_scenarios": test_cases,
    "static_test_declaration_inventory": "test-source-inventory.json",
    "historical_receipts": "historical-receipt-index.json",
    "counts_note": "null means not established, not zero; historical suite counts are not assigned to unexecuted current cases"})

# Independent H namespace: scopes/proposals, no conversion into P2.12 gates.
hmap = R / "docs/health-v9-master-architecture-plan/HEALTH-GATE-DEPENDENCY-MAP.md"
hs = []
for m in re.finditer(r"^### H(\d+) — (.+)$", hmap.read_text(), re.M):
    n = int(m.group(1))
    if n == 0:
        continue
    hs.append({"id": f"H{n}", "scope": m.group(2), "scope_source": str(hmap.relative_to(R)),
               "line": hmap.read_text()[:m.start()].count("\n") + 1, "source_sha256": sha(hmap),
               "scope_authority": "Proposed package identifiers per map §1, not blanket Owner approval",
               "latest_verified_status": "NOT ESTABLISHED",
               "lane": "Health V9 continuity, not P2.12 U1-U4",
               "evidence": []})
for n, path, finding in [
    (2, "h2-offline-owner-policy/H2-CLOSEOUT.md", "Recorded CLOSED AS POLICY REVIEW; Q01-Q16 selected, no implementation implied"),
    (3, "h3-policy-architecture-adjudication/H3-CLOSEOUT.md", "Recorded CLOSED AS ADVERSARIAL POLICY/ARCHITECTURE REVIEW; engineering dependencies open"),
    (4, "h4-protection-readiness/H4-CLOSEOUT.md", "Recorded CLOSED AS DESIGN/READINESS REVIEW, not native protection closure"),
]:
    p = hmap.parent / path
    h = hs[n - 1]
    h["recorded_documentary_status"] = finding
    h["evidence"].append({"path": str(p.relative_to(R)), "sha256": sha(p)})
    h["latest_verified_status"] = "NOT VERIFIED"
save("h1-h20-traceability.json", hs)

# Machine source inventory of actual build flags and outputs; no build invoked.
native = json.loads((O / "native-build-dependencies.json").read_text())
for n in native:
    n["build_command_templates"] = []
    for c in n["consumers"]:
        p = R / c["path"]
        if not any(x in p.name.lower() for x in ("build", "run", "verify", "package", "campaign", "qualification")):
            continue
        lines = p.read_text().splitlines()
        flags = [{"line": i, "source": line[:1200]} for i, line in enumerate(lines, 1)
                 if re.search(r"-std=|-fPIC|-shared|-mtls|-lsqlite|-ldl|CFLAGS|LDFLAGS|flags\s*=|includes|include_dir|\.node|node_api\.h", line)]
        if flags:
            n["build_command_templates"].append({"consumer": c["path"], "anchors": flags})
    n["scope"] = "Health Phase4N continuity; NOT P2.12 qualification" if n["path"].startswith(".qualification") else "P2.12 project-specific native/actor/helper input"
    n["stage"] = "Header consumed by compilation" if n["path"].endswith(".h") else n["stage"]
save("native-build-dependencies.json", native)

# Source excerpts, not execution logs, supply exact runner/build text for review.
bundle = O / "source-reference"
bundle.mkdir(exist_ok=True)
for name in ["inspectionPins.node.ts", "inspectionLimitsA33.node.ts", "guardCatalog.node.ts",
             "guardSpecification.node.ts", "guardResponsibilities.node.ts", "operationalGuards.node.ts",
             "sqlite.node.ts", "privateConnectionA29.node.ts", "inspectionWorker.node.ts",
             "inspectionActualA27.node.ts", "catalogAcquireA28.node.ts"]:
    (bundle / name).write_bytes((P / name).read_bytes())
for name in ["remaining-blockers.csv", "ten-category-lifecycle-matrix.csv", "Inspector-Backup-Owner-matrix.csv",
             "VFS-SHM-lifecycle-matrix.csv", "metadata-authority-matrix.csv", "actor-runtime-matrix.csv"]:
    (O / ("historical-" + name)).write_bytes((B / name).read_bytes())
print(json.dumps({"tables": len(tables), "columns": {t["table"]: len(t["columns"]) for t in tables},
                  "indexes": len(indexes), "autoindexes": len(autos), "foreign_keys": len(fks),
                  "deferred_fk_count": sum(f["timing"].startswith("DEFERRABLE") for f in fks),
                  "drafts": len(packet["candidates"]), "source_bindings_match": all(c["current_source_binding_matches"] for c in packet["candidates"]),
                  "blockers_source_match": all(b["current_source_hash_matches"] for b in blockers),
                  "historical_binding_count": len(matches), "semantic_rows": len(semantic)}, indent=2))
