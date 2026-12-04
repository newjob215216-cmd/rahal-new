from pathlib import Path
import csv
import difflib
import hashlib
import io
import json
import re
import runpy
import zipfile

ROOT = Path.cwd()
OUT = Path(__file__).resolve().parent
E = runpy.run_path(str(OUT/"evidence.py"))
save, put, git = E["save"], E["put"], E["git"]
sha = lambda b: hashlib.sha256(b).hexdigest()
before = json.loads((OUT/"before-source-manifest.json").read_text())
after = json.loads((OUT/"after-source-manifest.json").read_text())
a = json.loads((OUT/"before-identity.json").read_text())
b = json.loads((OUT/"after-identity.json").read_text())
changed = sorted(n for n in before["files"] if before["files"][n] != after["files"].get(n))
added = sorted(set(after["files"])-set(before["files"]))
assert len(changed) == 3 and len(added) == 10
assert changed == sorted("artifacts/rahal/lib/rawEvidence/persistence/"+n for n in
                         ["boundedComparator.node.ts","catalogStage.node.test.ts","sqlite.node.ts"])
assert all(n in after["files"] for n in before["files"]), "No deletions authorized"
for key in ["repository_root","branch","head_commit","head_tree","parent","index_sha256"]:
    assert a[key] == b[key]
for name in ["refs.txt","index-entries.bin","index-flags.txt","staged.diff","graph.txt"]:
    assert (OUT/("before-"+name)).read_bytes() == (OUT/("after-"+name)).read_bytes()
assert not (OUT/"after-staged.diff").read_bytes()
for path, expected in json.loads((OUT/"history-attempt2/prior-package-hashes.json").read_text()).items():
    assert sha((ROOT/path).read_bytes()) == expected
old = json.loads((ROOT/"generated-artifacts/p212-u2-f02-provenance-authority-20261128/before.json").read_text())
for path, expected in old["f01Hashes"].items():
    assert sha((ROOT/path).read_bytes()) == expected
inventory = []
for name in changed+added:
    data = (ROOT/name).read_bytes()
    assert sha(data) == after["files"][name]["sha256"]
    put("changed-source/"+name,data)
    inventory.append({"path":name,"status":"M" if name in changed else "A",
                      "before":before["files"].get(name),"after":after["files"][name]})
save("changed-file-inventory.json",inventory)
patch = (OUT/"after-working.diff").read_bytes()
for name in added:
    text = (ROOT/name).read_text()
    patch += (f"diff --git a/{name} b/{name}\nnew file mode 100644\n"+
              "".join(difflib.unified_diff([],text.splitlines(keepends=True),
                                          fromfile="/dev/null",tofile="b/"+name))).encode()
put("complete-source.diff",patch)
save("ABSENT_BEFORE.json",added)
register_bytes = (OUT/"checks-attempt4/register-json.stdout").read_bytes()
register = json.loads(register_bytes)
put("GUARD_DECISION_REGISTER.json",register_bytes)
assert register["total"] == 76 and not register["operationallyAccepted"]
# Full maintained U2 source context, not a claim to bundle all 300 MB of
# historical/qualification material in the monorepo source manifest.
for name, entry in after["files"].items():
    if entry["kind"] == "file" and name.startswith(("artifacts/rahal/lib/rawEvidence/","scripts/p212/","docs/authority/")):
        put("full-u2-source/"+name,(ROOT/name).read_bytes())
preservation = {
    "branch":b["branch"],"head":b["head_commit"],"parent":b["parent"],"tree":b["head_tree"],
    "indexSHA256":b["index_sha256"],"refsGraphIndexEntriesFlagsUnchanged":True,
    "stagedEntriesChanged":False,"stagedDiffEmpty":True,"cleanAtEntry":True,
    "cleanAtExit":False,"modified":len(changed),"newUntrackedFiles":len(added),
    "unchangedOriginalSourceInputs":len(before["files"])-len(changed),
    "protectedHealthTask8Phase12ApiMobileSchemaWorkflowsAndConfigurationsUnchanged":True,
    "F01HashesPreserved":old["f01Hashes"],"historicalPackagesPreserved":True,
    "nativeSourceInputsChanged":[],"productionSqlDefinitionsChanged":[],
    "GitWrites":False,"MainPromotion":False,"productionDeployment":False,"migration":False,
    "serviceRestarts":False,"providerR2LiveDatabaseCalls":False,
}
save("PRESERVATION.json",preservation)
matrix = [
 ["LOCKSTEP-U2-R3","Canonical successor and source-bound register","IMPLEMENTED / PURE-TEST VERIFIED","docs/authority/guardDecisionRegister.node.ts","Existing generator reused; 21/27/28 candidates; exact source dispositions retained","Exact operational SQL/disposition approval and Permit DELETE conflict unresolved"],
 ["LOCKSTEP-U2-R3","G1–G10 operational acceptance","OPEN / NOT RUN","scripts/p212/guard-owner-review.ts:120","Full responsibilities and per-candidate source references included","No individual definition accepted or installed"],
 ["LOCKSTEP-U2-R4","Shared column metadata comparator","IMPLEMENTED / PURE AND FILE-FIXTURE TEST VERIFIED","artifacts/rahal/lib/rawEvidence/persistence/catalogColumnAttributes.node.ts:5","Structural and bounded comparators now use one frozen-declaration adapter","Does not supply trusted acquisition, resource admission or writable handoff"],
 ["LOCKSTEP-U2-R4","Trusted production Scratch/Store handoff","OPEN / PRESERVED REFUSAL","artifacts/rahal/lib/rawEvidence/persistence/privateConnectionA29.node.ts:180","V2_CATALOG_AND_TRUSTED_SCRATCH_HANDOFF_UNRESOLVED retained","Complete trusted lease/Guardian/source identity/resource/cleanup handoff required"],
 ["LOCKSTEP-U2-R5","9 tables / 46 indexes / 8 autoindexes / 39 FK relationships","FILE-FIXTURE VERIFIED","artifacts/rahal/lib/rawEvidence/persistence/physicalCatalogFile.node.test.ts","Actual query rows matched both comparators under pinned Node26 and SQLite3.54","Not full physical production acceptance"],
 ["LOCKSTEP-U2-R5","Columns/generated/CHECK/FK timing/index semantics","BASELINE FIXTURE VERIFIED; SELECTED NEGATIVES VERIFIED","artifacts/rahal/lib/rawEvidence/persistence/physicalCatalogFile.node.test.ts","Complete SQL and column/index/FK row comparisons; changed FK timing rejected","Full mandatory adversarial and deferred-COMMIT acceptance remains NOT RUN"],
 ["LOCKSTEP-U2-R5","WAL/Scratch/profile/limits/size/cleanup/immutability","FILE-FIXTURE VERIFIED","artifacts/rahal/lib/rawEvidence/persistence/physicalCatalogFile.node.test.ts","WAL created; checkpoint/copy/page-size binding; readback; owned cleanup; original digest preserved","Fixture ownership is not a production trusted lease or provider reservation"],
 ["F02","Approved architecture and independent Current Head","ARCHITECTURE RECORDED; IMPLEMENTATION OPEN","docs/authority/RAHAL_P2_12_OWNER_AUTHORITY_SUCCESSOR_v1.0.md","All supplied decisions A–G and legacy governance transcribed with scope limits","Existing-control-plane feasibility/bounded design before any new Registry/Arbiter/Bootstrap Mode"],
 ["B03","Authenticated provider reserve/verify/release","UNKNOWN / OPEN EXTERNAL DEPENDENCY","docs/authority/PROVIDER_INTEGRATION_PREPARATION_v1.0.md","Five-provider manual preparation/evidence matrix","Actual scoped account/cost authorization and authenticated provider contract/trust provenance"],
 ["Runtime","Production source pin declarations","OPEN / UNCHANGED","artifacts/rahal/lib/rawEvidence/persistence/inspectionPins.node.ts:6","Owner-approved retained executable/library used only for isolated fixture batch","Rotated active production pin declarations remain; no silent rewrite or production runtime admission"],
 ["Publication","Development-only ordinary fast-forward","BLOCKED / NOT ATTEMPTED","history-attempt2/publication-boundary.json","Remote evidence shows Development is ancestor; complete 22-commit outgoing history retained","Reviewed safe outgoing scope and publication prerequisites not established"],
 ["U2","Mandatory integrated acceptance","OPEN / NOT RUN","U1 -> U2 -> U3 -> U4 LOCKSTEP","No fixture result promoted to closure","All required criteria and unresolved gates must be satisfied"],
 ["U3/U4","Later units","INACTIVE / NOT RUN","Current Owner authorization §§7,11","Predecessor gates preserved","No U2 closure"],
]
csvout = io.StringIO()
writer = csv.writer(csvout)
writer.writerow(["requirement","component","state","source","evidence","remaining_dependency"])
writer.writerows(matrix)
put("R3_R4_R5_AND_BLOCKER_MATRIX.csv",csvout.getvalue().encode())
save("R3_R4_R5_AND_BLOCKER_MATRIX.json",[dict(zip(
    ["requirement","component","state","source","evidence","remaining_dependency"],row)) for row in matrix])
failure_text = """# First results and disposition

* checks-attempt1/focused: 17/18 passed. The new register/test incorrectly
  assumed the prefixed Permit DELETE spelling existed in live candidates.
  Source proved the live name is permits_delete_guard, not v2_permits_delete_guard.
  Corrected the review annotation/assertion, preserved the operational SQL and
  maintained oracle unchanged. Later the canonical view was connected directly
  to the existing generator so all source-bound RETAIN/REPLACE/DROP proposals
  and conflict evidence are reused, not replaced by a parallel review engine.
  Final current Guard-view tests: checks-attempt4, 2/2 passed.
* checks-attempt1/register-json: Evidence Failure / CONFIRMED. Export helper
  climbed one directory too far. Corrected only the fresh evidence helper;
  current JSON export succeeded. No source authority inferred from JSON output.
* history-collection first attempt: Evidence Failure / CONFIRMED. Collector
  assumed Wave2's union-manifest filename. Retained all partial outputs and the
  original StopIteration. New exclusive history-attempt2 unions each verified
  after-manifest pair and records both actual input hashes. Five archives and
  all their checksummed entries then verified.
* One redundant no-op documentation patch hunk did not match and changed no
  document bytes; its intended documentation adjustment was applied separately.
* Node tooling emitted MODULE_TYPELESS_PACKAGE_JSON warnings. No configuration
  was changed to suppress them. Approved Node26 fixture batch also emitted this
  warning and completed 6/6. No failing application/CI receipt was replaced.

No automatic CI repair cycle, workflow retry, native qualification or unchanged
historical application batch was run. Fresh evidence helper failures above are
not classified as application failures.
"""
put("FIRST_RESULTS_AND_TRIAGE.md",failure_text.encode())
ending = json.loads((OUT/"github-ending-refs.json").read_text())
files_list = "\n".join(f"* `{i['status']}` `{i['path']}`" for i in inventory)
report = f"""# Authorized U2 catalog / Inspector increment — technical report

Date: 2026-11-28. Source changed; **U2 OPEN; U3/U4 INACTIVE**.

## 1. Authority and baseline

Current execution authority is the uploaded PROJECT OWNER AUTHORIZATION,
SHA-256 `{sha((OUT/'authority/current-authorization.txt').read_bytes())}`.
The subsequently supplied Formal Owner Decision and Continuity Authorization
were read in full from their Markdown archive members. All four MD/DOCX payloads
matched the supplied hash/size manifest (raw copies and verification included).
Formal Decision's initial review-only restriction is superseded only within the
subsequent authorization's explicit implementation scope. No decision is inferred
from a skill, an agent summary, a passing test or an unsigned Git author label.

Workspace runtime REPL_ID `{a['runtime_metadata']['REPL_ID']}`; slug `workspace`;
directory `{ROOT}`. This is the Owner-designated direct-Main Version development
workspace. A separate authoritative UI display name/App ID is not available;
the production environment label is not treated as app identity.

Start/end branch `{a['branch']}`.
HEAD `{a['head_commit']}`; parent `{a['parent']}`.
Committed tree `{a['head_tree']}`.
Index SHA-256 `{a['index_sha256']}`.
HEAD, parent, tree, refs, graph, staged entries, index flags and index bytes
remained identical. Starting tree was clean; ending tree deliberately contains
**3 modified + 10 newly untracked files**, nothing staged. No Git write occurred.

Before manifest: 4,763 eligible source inputs, 300,513,851 source bytes under
the existing secret/dependency/generated/upload exclusions, partitioned into
the existing disjoint two-part snapshots. After manifest: 4,773 inputs.
All 4,760 original inputs outside the three intended modifications are
byte/mode-identical. Whole manifests, exclusions, input diffs, refs and both
Umbrella Baseline input objects/fingerprints are included. Historical index,
tree and working-source fingerprints are not equated.

## 2. Actual implementation

**Connected catalog correction:** the structural comparator previously searched
the entire frozen column declaration for NOT NULL. That incorrectly promoted
IS NOT NULL predicates inside the stored purged_discovery_marker expression
into a column constraint. The shared catalogColumnAttributes adapter examines
the pre-GENERATED constraint prefix. Both the structural comparator and bounded
comparator consume it; the bounded path retains its previous correct semantics.
STRICT text PK versus INTEGER rowid PK behavior, generated hidden=3, full
generated SQL, CHECKs and FK timing remain independently checked. No DDL or
operational Guard definition was changed.

**R3:** new canonical successor records the actually approved A–G architecture,
layered admission, anti-rollback, legacy governance and explicit implementation
limits. Missing A10 §6 / A20 §13 / A21 §§4–10 originals remain MISSING_SOURCE,
without another broad search. Canonical register is a thin view of the existing
guard-owner-review generator: 21 SQL drafts, 27 fallback denials, 28 operational
proposals. All 76 exact SQL bodies/hashes, stable IDs, source hashes,
historical references, dispositions/evidence, invariants, approval states and
conflicts are populated in GUARD_DECISION_REGISTER.json. Existing proposal
dispositions are preserved, including DROP proposals; none becomes approval.
The source/oracle Permit DELETE naming conflict remains unresolved. G1–G10
source responsibilities are preserved, not reissued as an enabling SQL oracle.

**R4/R5:** added maintained file-backed fixture harness using only the approved
engine after independent runtime verification. It opens new registered fixture
files only; uses finite stepped rows, no all(); verifies actual WAL, checkpoint,
page/byte consistency, Scratch copy, effective profile/mmap and existing SQLite
limit readback; compares actual query rows through BOTH production comparators;
checks original fixture digest on success/failure and only deletes owned known
files. It does not supply or bypass the trusted production lease, Guardian
authority, provider reservation, resource admission or final Store handoff.

**External preparation:** five-provider account/manual setup, least-privilege,
API/evidence, reconciliation/idempotency, cost and local/real-provider test
matrix delivered. No actual cloud contract, capacity, receipt or charge exists
because of this work.

## 3. Validation and exact scope

| Layer | Result | Raw source-bound evidence |
|---|---|---|
| Changed helper and maintained catalog-stage pure tests | 16/16 PASS | checks-attempt1/focused.stdout, first 16 cases; relevant sources unchanged since these passed |
| Current canonical Guard-view tests | 2/2 PASS | checks-attempt4/focused-guard.stdout |
| Changed bounded-comparator parity tests | 2/2 PASS | checks-attempt3/focused-bounded.stdout |
| New actual file-backed catalog fixtures | 6/6 PASS | file-checks/physical-catalog.stdout and receipt |
| TypeScript changed component/closure | PASS, zero diagnostics, TS 5.9.3 | checks-attempt5/types.stdout |
| Test preload syntax | PASS | checks-attempt1/preload-syntax receipt; source unchanged |
| Canonical JSON export | PASS | checks-attempt4/register-json receipt and full JSON |
| git diff --check | PASS | checks-attempt5/diff-check receipt; source unchanged afterward |
| Native compile with warnings-as-errors | NOT APPLICABLE to this increment | No native C/header source changed; no old binary promoted to new acceptance |
| Mandatory integrated U2 acceptance / U3 / U4 | NOT RUN | Source not complete, predecessor gates preserved |

Total **26 applicable focused test cases pass** across retained current-input
receipts. This is not a claim that the first batch was green: 17/18 initially
passed, and all original failures are retained/classified separately. Only
affected Guard checks were rerun after their correction/refactor; unchanged
successful helper/catalog/bounded batches were reused.

Pure tests ran under Node22 **tooling only**, with a preload intercepting SQLite
imports and refusing DB/native construction. The physical fixture batch ran
under independently pinned **Node26.13.0**, not Node22:

* Executable SHA-256 `{ '0adde40d1b7dfa57c8bc83cbc319758c3ec6ebba21363bb2fa752ea6b267ad1b' }`.
* Support SHA-256 `{ '39ee6c3b4cc4ad39b797c561df097360dd4e45b6dfb78fe252910710b810e621' }`.
* Both files were verified with Python hashlib and sha256sum before execution;
  resolved regular files/ELF headers recorded and both hashes reverified after.
* Library used only via command-scoped LD_LIBRARY_PATH. Actual loaded support
  path/resolved identity/hash is recorded in file-checks/runtime-identity.stdout.
  This is not a claim to solve kernel backing-object/mapping-device identity.
* Six source-bound fixtures asserted SQLite 3.54.0 and source ID
  `2026-10-09 15:46:58 be8d059e9a49089ab2dce5ed26dd87aaf598fdc5fbe0b107c0dd758464bcd5e3`.
  Actual Database and statement iteration/close paths executed. No N-API addon,
  Owner/Guardian launch or UFFD experiment was run or claimed.
* Isolated preload registered 24 constructor observations inside one unique
  /tmp/rahal-p212- root (preloaded/named-import guarding can observe one
  constructor more than once). All per-case owned files were cleaned; the sole
  remaining registration audit file was retained in evidence, then the empty
  root removed. DATABASE_URL/MIGRATION_DATABASE_URL and all other secrets were
  absent from child environments. No live database was opened.

These fixture allocations are NOT source-bound whole-engine admission costs.
New helper call overhead is unqualified, never silently zero. Production
mapping/device refusal and all runtime/resource admission boundaries remain.

## 4. Previous evidence applicability

history-attempt2/evidence-applicability.json covers Wave1 cleanup, Waves2/3/4
and Wave4 infrastructure. Five actual ZIPs passed CRC and EVERY supplied
SHA256SUMS entry. Each row records original identity, final source-manifest
input hashes, commands/runtime fields as originally recorded, raw logs/hashes,
exact historical requirement, changed paths and current applicability.
No historical full runtime batch is promoted over changed dependencies.
Unchanged construction and historical continuity evidence is reused rather
than rerunning those old batches. Source hashes prove bytes, not approval.

## 5. Hosted CI and publication

Authenticated GET evidence at {ending['observedAt']}:
GitHub Main `f53eabb3c6a552b603d9d169a146281a765d2f86`;
Development `1b6bf883b7704220dec1e290ad1ed99d0e70a72d`.
Both equal their starting remote observations. No Git fetch or remote-tracking
ref write was needed. Origin is redacted in baseline metadata.

Development is an ancestor of local HEAD: **0 behind / 22 ahead**. Complete
outgoing history and paths/stat are retained, not silently treated as the new
13-file candidate. Publication remains BLOCKED pending safe reviewed outgoing
scope and existing publication requirements; historical F01 writer/approval
attribution remains locally unproven, not labeled unauthorized or automatic.
No stage/commit/push was attempted and no guard was bypassed.

All six current local workflows were inspected for triggers, permissions and
dependencies. Hosted registration lists Fast, Component, Integration and
Development; NOT Regression or U2 readiness. Development calls the three
reusable jobs; the aggregator waits on all three. Latest observed hosted
Development run 45697699126/attempt1 failed on remote SHA 1b6bf883…, not the
uncommitted candidate. Old result not reused as current CI or root-cause proof.
No workflow was changed, dispatched or retried. No Regression route invented.
Fast/Component/Integration hosted candidate checks are NOT RUN because no safe
publication occurred. U2 qualification was not dispatched prematurely.

## 6. Remaining exact boundaries

See R3_R4_R5_AND_BLOCKER_MATRIX.csv/json. Remaining local work includes complete
trusted production lease/Guardian/Owner/Inspector/resource wiring and mandatory
R5 adversarial/deferred-COMMIT/cleanup acceptance, not merely provider setup.
Current production runtime pin declarations still contain rotated literals
(inspectionPins.node.ts:6–7 / runtimeClosureA28.node.ts:8–9); they were not
silently rewritten or used as fixture authority. Current Head requires the
approved existing-control-plane review/bounded implementation design before any
new Registry/Arbiter. Its absence is not a universal R3/R4/R5 blocker.

Missing precise external input: actual authenticated B03 reserve/verify/release
contract with trust provenance, scoped account/permission/cost authority and
verified operation/resource/freshness/idempotency/recovery/release evidence.
Remaining precise Owner input: exact operational Guard definitions and
dispositions/conflict resolution, not reapproval of already approved
architectural directions. No Production Genesis/Recovery record is created.

R3 OPEN; R4 OPEN; R5 fixture progress, final acceptance OPEN; F02 OPEN; U2 OPEN.
U1 CLOSED preserved; U3/U4 INACTIVE. Admission CLOSED, native materialization
REFUSED, capacity NOT_RESERVED, accounting.complete=false.

## 7. Exact changed files

{files_list}

Full unified tracked+new-file diff, all 13 changed files, absent-before list,
before-images, before/after hashes, full maintained U2 source context,
authority documents, Guard JSON, raw new logs/first failures and preservation
are included. This is a complete changed-source package with full U2 context,
not a copy of the entire 300-MB monorepo/historical source inventory; the exact
whole eligible-source manifests are included.

No Health V9/V2, Task8, Phase1/2, API, mobile/product path, schema, workflow,
configuration or historical receipt changed. No migration, deployment,
Main promotion, provider/R2 operation or API restart occurred. This bounded
delivery is the authorized first implementation increment, NOT U2 completion.
"""
put("REPORT.md",report.encode())
# Validate all source bytes and state once more without re-running tests.
for path, entry in after["files"].items():
    if entry["kind"] == "file":
        assert sha((ROOT/path).read_bytes()) == entry["sha256"], path
assert git("rev-parse","HEAD").decode().strip() == b["head_commit"]
assert sha((ROOT/".git/index").read_bytes()) == b["index_sha256"]
assert git("for-each-ref","--format=%(refname) %(objectname) %(symref)") == (OUT/"after-refs.txt").read_bytes()
all_files = sorted(p for p in OUT.rglob("*") if p.is_file())
# Token-pattern check is not a comprehensive security scan or secrecy proof.
for path in all_files:
    if path.stat().st_size < 8*1024*1024 and path.suffix not in {".pdf",".docx"}:
        assert not re.search(rb"\b(?:github_pat_[A-Za-z0-9_]{20,}|gh[pousr]_[A-Za-z0-9]{30,})\b",path.read_bytes()), "Credential-like payload; packaging refused"
sums = {str(p.relative_to(OUT)):sha(p.read_bytes()) for p in all_files}
save("SHA256SUMS.json",sums)
put("SHA256SUMS", "".join(f"{digest}  {name}\n" for name,digest in sums.items()).encode())
archive = OUT/"RAHAL_P2.12_U2_AUTHORIZED_CATALOG_SOURCE_AND_CHANGE_PACKAGE.zip"
with zipfile.ZipFile(archive,"x",compression=zipfile.ZIP_DEFLATED,compresslevel=6) as z:
    for name in [*sums,"SHA256SUMS.json","SHA256SUMS"]:
        z.write(OUT/name,name)
with zipfile.ZipFile(archive) as z:
    assert z.testzip() is None
    assert all(sha(z.read(name))==digest for name,digest in sums.items())
delivery = {"path":str(archive.relative_to(ROOT)),"bytes":archive.stat().st_size,
            "sha256":sha(archive.read_bytes()),"checksummedEntries":len(sums),
            "changedFiles":len(inventory),"applicableFocusedTests":26,
            "finalSourceManifestSHA256":sha((OUT/"after-source-manifest.json").read_bytes())}
save("delivery.json",delivery)
print(json.dumps(delivery,indent=2))
