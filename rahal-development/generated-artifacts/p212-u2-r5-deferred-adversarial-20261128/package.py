"""Finalize source, immutable receipts and per-case evidence; no Git writes."""
from pathlib import Path
import csv
import hashlib
import io
import json
import re
import runpy
import zipfile

ROOT = Path.cwd()
OUT = Path(__file__).resolve().parent
PRIOR = ROOT/"generated-artifacts/p212-u2-authorized-catalog-20261128"
context = runpy.run_path(str(PRIOR/"evidence.py"))
ctx = context["capture"].__globals__
ctx["OUT"] = OUT
put, save, git = context["put"], context["save"], context["git"]
sha = lambda b:hashlib.sha256(b).hexdigest()
target = "artifacts/rahal/lib/rawEvidence/persistence/physicalCatalogFile.node.test.ts"
before = json.loads((OUT/"before-source-manifest.json").read_text())
after = json.loads((OUT/"after-source-manifest.json").read_text())
a = json.loads((OUT/"before-identity.json").read_text())
b = json.loads((OUT/"after-identity.json").read_text())
changed = sorted(n for n in set(before["files"])|set(after["files"])
                 if before["files"].get(n) != after["files"].get(n))
assert changed == [target]
assert set(before["files"]) == set(after["files"]) and len(after["files"]) == 4773
for key in ["repository_root","branch","head_commit","head_tree","parent","index_sha256"]:
    assert a[key] == b[key]
for name in ["refs.txt","graph.txt","index-entries.bin","index-flags.txt","staged.diff","untracked.bin","skills.json"]:
    assert (OUT/("before-"+name)).read_bytes() == (OUT/("after-"+name)).read_bytes()
assert not (OUT/"after-staged.diff").read_bytes() and not (OUT/"after-untracked.bin").read_bytes()
assert a["working_tree_status_porcelain"] == ""
assert b["working_tree_status_porcelain"] == " M "+target+"\0"
prior_inventory = json.loads((PRIOR/"changed-file-inventory.json").read_text())
rows13 = []
for row in prior_inventory:
    name = row["path"]
    assert before["files"][name] == row["after"]
    if name != target:
        assert after["files"][name] == row["after"]
    rows13.append({"path":name,"previousSHA256":row["after"]["sha256"],
        "entrySHA256":before["files"][name]["sha256"],"exitSHA256":after["files"][name]["sha256"],
        "disposition":"AUTHORIZED_TEST_EXTENSION" if name == target else "BYTE_IDENTICAL"})
save("PREVIOUS_THIRTEEN_PATHS.json",rows13)
save("CHANGED_FILES.json",[{"path":target,"status":"M","before":before["files"][target],"after":after["files"][target]}])
put("changed-source/"+target,(ROOT/target).read_bytes())
put("complete-source.diff",(OUT/"after-working.diff").read_bytes())
# Restore no file. Reconstruct ONLY the failed-attempt source in evidence, and
# require its bytes to match the original logged input SHA.
current = (ROOT/target).read_text()
start = current.index("function counts(db: Db) {")
end = current.index("\nfunction fkFailure(",start)
old_counts = """function counts(db: Db) {
  return rows(db, `SELECT (SELECT count(*) FROM invocations) AS invocations,
    (SELECT count(*) FROM invocation_evidence) AS events,
    (SELECT next_namespace FROM meta) AS next_namespace,
    (SELECT next_publication FROM meta) AS next_publication`, 1)[0];
}"""
first_source = (current[:start]+old_counts+current[end:]).encode()
first_binding = json.loads((OUT/"checks-attempt1/current-inputs.json").read_text())
assert sha(first_source) == first_binding["sourceSHA256"][target]
put("failed-attempt-source-reconstructed/"+target,first_source)
save("SCOPED_REPAIR_PROOF.json",{"reconstructionIsDerivedNotOriginalCapture":True,
    "matchesOriginalLoggedSHA256":sha(first_source),"finalSHA256":sha(current.encode()),
    "onlyChangedFunctionSinceFirstRun":"counts","affectedCases":[
    "R5 extension: actual deferred Journal/Invocation edge resolves before COMMIT",
    "R5 extension: unresolved deferred COMMIT fails, rollback isolates effects, exact retry is unique"],
    "firstRunPassesOutsideThisFunctionRetained":18,
    "failureClassification":"Test Defect / CONFIRMED: driver null-prototype row versus plain expected container",
    "assertionsWeakened":False})
case_results = {}
all_attempts = []
for attempt in ["checks-attempt1","checks-attempt2"]:
    text = (OUT/attempt/"physical-catalog.stdout").read_text()
    observed = []
    repeated_reporter_lines = {}
    for mark,name,duration in re.findall(r"^([✔✖]) (.+?) \(([\d.]+)ms\)$",text,re.MULTILINE):
        row = {"name":name,"result":"PASS" if mark=="✔" else "FAIL","milliseconds":float(duration),
               "receipt":attempt+"/physical-catalog.receipt.json","rawLog":attempt+"/physical-catalog.stdout"}
        if name in repeated_reporter_lines:
            assert repeated_reporter_lines[name] == row
            continue  # Spec reporter repeats failures in its final diagnosis.
        repeated_reporter_lines[name] = row
        observed.append(row);case_results[name] = row
    assert len(observed) == (20 if attempt.endswith("1") else 2)
    all_attempts.append({"attempt":attempt,"cases":observed})
assert len(case_results) == 20 and all(row["result"]=="PASS" for row in case_results.values())
assert len([n for n in case_results if n.startswith("R5 extension:")]) == 14
save("PER_CASE_RESULTS.json",{"attempts":all_attempts,"currentApplicableCases":list(case_results.values()),
                             "newCases":14,"revalidatedBaseCases":6,"previousPureCasesReused":20})
csvtext = io.StringIO()
writer = csv.DictWriter(csvtext,fieldnames=["name","result","milliseconds","receipt","rawLog"])
writer.writeheader();writer.writerows(case_results.values())
put("PER_CASE_RESULTS.csv",csvtext.getvalue().encode())
witnesses = {}
for attempt in ["checks-attempt1","checks-attempt2"]:
    for line in (OUT/attempt/"physical-catalog.stdout").read_text().splitlines():
        if line.startswith("R5_FIXTURE_WITNESS "):
            row = json.loads(line.removeprefix("R5_FIXTURE_WITNESS "))
            assert row["statementsPrepared"] == row["statementsClosed"]
            assert row["connectionsOpened"] == row["connectionsClosed"]
            assert row["originalBefore"] == row["originalAfter"]
            assert row["knownOwnedCleanupVerified"] and not row["operationallyAccepted"]
            assert row["sqliteIdentity"]["version"] == "3.54.0"
            row["receipt"] = attempt+"/physical-catalog.stdout"
            witnesses[row["name"]] = row
assert len(witnesses) == 14
save("CLEANUP_AND_SQLITE_WITNESSES.json",list(witnesses.values()))
fks = json.loads((OUT/"deferred-registry.stdout").read_text())
for f in fks:
    tested = f["table"] == "invocation_evidence" and f["parent"] == "invocations"
    f["fixtureCoverage"] = "TEMPORARY_VIOLATION_RESOLVED_COMMIT_AND_UNRESOLVED_COMMIT_ROLLBACK_RETRY" if tested else "NOT_EXERCISED"
    f["remainingDependency"] = None if tested else (
        "Requires a constraint-consistent permit/record/journal seed graph and role-specific behavior cases; "
        "not constructed or claimed in this increment. This is remaining LOCAL fixture work, not an asserted external blocker.")
save("SIX_DEFERRED_RELATIONSHIPS.json",fks)
old_manifest = json.loads((PRIOR/"after-source-manifest.json").read_text())
workflow_paths = [n for n in before["files"] if n.startswith(".github/workflows/")]
assert all(before["files"][n] == old_manifest["files"][n] == after["files"][n] for n in workflow_paths)
save("HOSTED_CI_AND_PUBLICATION.json",{
    "workflowDefinitions":{n:after["files"][n] for n in workflow_paths},
    "localWorkflowInputsChanged":False,"hostedRegistrationRefreshed":False,
    "reason":"Owner directed reuse unless relevant workflow inputs changed; local workflow/CI architecture bytes unchanged",
    "lastAuthenticatedRemoteObservation":json.loads((PRIOR/"github-ending-refs.json").read_text()),
    "lastHostedRegistrationEvidence":"previous-evidence/github-observation.json",
    "uncommittedCandidateHostedRun":"NOT_RUN","workflowDispatches":0,"publication":"BLOCKED",
    "gitWritesPerformed":False,"currentRemoteTips":"NOT_REOBSERVED; last observed tips must not be called freshly verified",
})
preservation = {
    "head":b["head_commit"],"parent":b["parent"],"tree":b["head_tree"],"branch":b["branch"],
    "indexSHA256":b["index_sha256"],"HEADTreeBranchRefsGraphIndexEntriesAndFlagsUnchanged":True,
    "cleanEntry":True,"exitOnlyModified":target,"stagedDiffEmpty":True,"untrackedSourceEmpty":True,
    "originalSourceInputs":4773,"unchangedSourceInputs":4772,
    "previousPathsPreservedWithoutChange":12,"previousPathExplicitlyAuthorizedForExtension":target,
    "schemasMigrationsGuardSQLPersistedLayoutsR39GuardianAuthorityRuntimePinsUnchanged":True,
    "HealthV9V2Task8Phase12ApiMobileWorkflowsConfigurationsUnchanged":True,
    "GitWrites":False,"MainPromotion":False,"nativeQualification":False,
    "actorsStarted":False,"externalProviderOrLiveDatabaseCalls":False,
}
save("PRESERVATION.json",preservation)
for name,entry in after["files"].items():
    if entry["kind"]=="file" and name.startswith(("artifacts/rahal/lib/rawEvidence/","scripts/p212/","docs/authority/")):
        put("full-u2-source/"+name,(ROOT/name).read_bytes())
skills = json.loads((OUT/"after-skills.json").read_text())
skills_table = "\n".join(f"| {name} | `{digest}` | byte-identical |" for name,digest in skills.items())
fk_table = "\n".join(f"| {f['table']}({','.join(f['columns'])}) | {f['parent']}({','.join(f['parentColumns'])}) | {f['fixtureCoverage']} |" for f in fks)
case_table = "\n".join(f"| {r['name'].replace('|','/')} | PASS | {r['receipt']} |" for r in case_results.values())
log2 = (OUT/"checks-attempt2/physical-catalog.stdout").read_text()
commit = next(json.loads(s.removeprefix("R5_FK_COMMIT ")) for s in log2.splitlines() if s.startswith("R5_FK_COMMIT "))
retry = next(json.loads(s.removeprefix("R5_FK_ROLLBACK_RETRY ")) for s in log2.splitlines() if s.startswith("R5_FK_ROLLBACK_RETRY "))
source_id = next(iter(witnesses.values()))["sqliteIdentity"]["source"]
report = f"""# R5 deferred FK and physical catalog adversarial fixture increment

Date: 2026-11-28. **Maintained test source only. R5 OPEN; U2 OPEN.**

## Authority and exact baseline reconciliation

Authority: `Pasted-Continue-from-the-delivered-authorized-catalog-incremen_1795874652106.txt`,
SHA-256 `{sha((OUT/'authority/current-authorization.txt').read_bytes())}`.
Permitted: extend physicalCatalogFile.node.test.ts; isolated verified-runtime
fixture tests; relevant static checks. Forbidden: production/schema/Guard/pin
changes, Git writes, Main changes, actor launch, provider/live DB calls and
Native Qualification. No unresolved input prevented this test-only increment.

The actual live descendant differs from the earlier report's b47a7d4 baseline:
entry/exit **HEAD `{a['head_commit']}`**, parent `{a['parent']}`,
tree `{a['head_tree']}`, branch `{a['branch']}`,
index SHA-256 `{a['index_sha256']}`. Read-only commit comparison shows exactly
the prior 13 paths (618 insertions, 18 deletions); all source hashes match the
prior delivery. Commit actor/UI checkpoint causation was not inferred.
No commit was made or recreated in this task.

Prior ZIP SHA-256 `4ee26ce623a15cb98c529edd420ba5b086ad5542af7a59381224472231ff1431`
was independently rechecked, with CRC and all 1,345 checksummed payload entries.
All 4,773 entry source inputs match its delivered source manifest. Entry tree
was clean, not 13 unstaged paths. The new working candidate modifies exactly
**one maintained test file**, with no new/staged source. All other 4,772 inputs
are byte/mode-identical. PREVIOUS_THIRTEEN_PATHS.json preserves original/entry/
exit hashes: 12 unchanged, one explicitly authorized test extension.

Before Umbrella: `{json.loads((OUT/'before-umbrella.json').read_text())['sha256']}`.
After Umbrella: `{json.loads((OUT/'after-umbrella.json').read_text())['sha256']}`.
Their full inputs, manifests, diffs, refs, index entries/flags and exclusions
are included. Source/working fingerprints are not equated to Git tree/HEAD.

## Eight-skill verification

All eight canonical procedures were read in full; exact GitHub mirrors match
at entry and exit, with unchanged hashes. Authority/baseline and development
loop constrain operations; gate/native/evidence skills constrain coverage;
CI/triage skills govern reuse and the first failed assertions. No new skills,
duplicate instructions, task copies or parallel/background agents were created.

| Skill | SHA-256 | Mirror |
|---|---|---|
{skills_table}

## What changed

`{target}` only:

* Existing fixture has an optional connection-observation hook. Default fixture
  behavior and all six prior test call bodies remain byte-identical (AST proof).
  Hooked new cases count every explicit prepared statement/finalization and
  original-builder/Scratch/observer connection open/close.
* Added 3 real FK behavior cases using the retained schema, no synthetic tables.
* Added 10 real-DDL/data catalog adversarial cases, plus an escaping-failure
  cleanup case. Production schema strings, layouts, Guard SQL, helper semantics
  and runtime pins were NOT edited. Mutated DDL exists only in private negative
  fixtures and is deliberately rejected, never an accepted schema successor.
* Exact original-file digest is recorded after builder close and again after
  Scratch/observer close. Only existing known owned filenames are removed.
  After cleanup the private per-case directory must no longer exist.

Minimal Journal/Invocation rows use the actual retained ordered fields, existing
initial-admission projection shape and all real SQL CHECK/FK constraints.
They are ordinary isolated fixture rows, NOT production allocation facts,
signed provider receipts, publication proofs, operational Guard authority,
Current Head authority or an application admission.

## New deferred and immediate FK evidence

The actual six deferred descriptors were exported as static data under the
existing no-SQLite/no-native-construction preload. Original table declarations
and parent composite unique keys were inspected before fixture construction.

| Child tuple | Parent tuple | Coverage |
|---|---|---|
{fk_table}

The exercised deferred edge is
`invocation_evidence(invocation_id,scope_key,session_id,stream_id,original_writer_epoch)`
→ `invocations(id,scope_key,session_id,stream_id,original_writer_epoch)`,
using `invocations_scope_identity`. Actual PRAGMA tuple mapping independently
identified FK ID **11**. The parent invocation's immediate head-projection
back-reference also had to match the inserted journal row.

* Effective `foreign_keys=1` and `defer_foreign_keys=0` were read back, so an
  immediate edge was not globally converted to deferred behavior.
* Journal insert succeeds inside BEGIN IMMEDIATE while this actual parent
  tuple is absent. PRAGMA foreign_key_check exposes exactly the intended
  pending edge: `{json.dumps(commit['pendingBeforeParent'],separators=(',',':'))}`.
* Before parent insertion, an independent read-only Scratch connection sees
  zero committed invocations/events. Insert matching parent and exact generated
  projection; foreign_key_check becomes empty; COMMIT succeeds. Observer then
  sees `{json.dumps(commit['committed'],separators=(',',':'))}`.
* Leave that parent absent and COMMIT fails specifically with
  **SQLITE_CONSTRAINT_FOREIGNKEY 787 / FOREIGN KEY constraint failed**.
  The pending edge remains in the private transaction; the observer still sees
  the original committed state. An explicit ROLLBACK clears the violation and
  restores both tables/counters. Exact-ID retry then commits exactly one
  invocation and one journal event, not duplicated rows/effects:
  `{json.dumps(retry,separators=(',',':'))}`.
* The retained immediate `sessions(scope_key,ride_key)` → `scopes(key,ride_key)`
  edge, keyed by `scopes_ride_identity`, fails at INSERT with the same witnessed
  787 code, before COMMIT. No session row is visible locally or to the observer;
  rollback and valid parent-first retry yield exactly one session.

Only one of six deferred edges is behaviorally exercised. The other five
remain explicit LOCAL fixture graph/coverage work, not fabricated successful
cases and not incorrectly labeled a missing provider/Owner decision.

## Each file-backed case and result

| Case | Applicable result | Source-bound receipt |
|---|---|---|
{case_table}

There are **14 new cases + 6 revalidated base cases**. First run: 18/20 passed,
two new deferred cases failed strictly on null-prototype row container equality.
The raw values/counters were correct. Smallest repair changed only the new
counts helper to verify exact field names and return explicit scalar values.
It does not weaken values, errors, FK timing, rollback, visibility or uniqueness.
SCOPED_REPAIR_PROOF.json reconstructs that failed source into evidence and
verifies its original logged SHA; no original receipt/source is overwritten.
Second run selected ONLY those two affected cases: 2/2 passed. Other 18 successful
cases were not repeated after the correction. Both failed originals remain.

The six prior file-backed cases were rerun once because their shared fixture
acquired the observation hook and imports changed. Their call bodies did not
change. The previous 20 pure checks were NOT rerun: all their production/test
source bytes and the existing Guard-generator source closure remain unchanged.
This is byte-bound local evidence reuse, not a claim of a new hosted run.

Two source-bound typechecks passed with zero TS 5.9.3 diagnostics; diff checks
passed. Typechecking used Node22 as tooling only, never as a SQLite test engine.
No unchanged native/app/qualification suite, UFFD probe or integrated acceptance
was run. The AST preserved-six-case counter counts static top-level test calls;
the ten loop-generated cases are counted by the actual runtime results.

## Appropriate negative classifications

Changed generated expression and CHECK definitions are rejected by complete
table SQL, not guessed from PRAGMA alone. Changed nullability/STRICT type also
set COLUMN_ATTRIBUTES. Altered FK action sets FOREIGN_KEY_ATTRIBUTES. Altered
index direction sets INDEX_XINFO. Altered application ID or missing meta row is
METADATA. Extra index is UNEXPECTED_OBJECT/INDEX_LIST. Missing FK is both table
SQL and FOREIGN_KEY_ATTRIBUTES incompatibility.

Structural production comparator reports INCOMPATIBLE, operationallyAccepted=false
for every mutation. For same-cardinality observations, the actual bounded
comparator independently reports INCOMPATIBLE with the exact expected bit.
Missing FK, extra index and missing metadata change registry row counts:
bounded acquisition correctly refuses A23_BINARY_HEADER before producing a
branded observation. No rows are padded/synthesized to fake a bounded comparison.
All actual difference arrays/bitfields/refusals are in the raw logs.

## Runtime, SQLite, isolation and cleanup

Each attempt independently verified both exact regular ELF files before any
execution, using Python hashlib and sha256sum, readelf headers and resolved
path/device/inode/size. After each attempt both hashes were reverified.

* Approved executable Node26.13.0 SHA-256:
  `0adde40d1b7dfa57c8bc83cbc319758c3ec6ebba21363bb2fa752ea6b267ad1b`.
* Support library exact path:
  `/nix/store/55byk2fn6548ni8ibgd2dyzpmk4z180w-gcc-12.2.0-lib/lib/libatomic.so.1`;
  resolved libatomic.so.1.2.0 identity/hash and actually loaded path recorded.
  SHA-256 `39ee6c3b4cc4ad39b797c561df097360dd4e45b6dfb78fe252910710b810e621`.
* LD_LIBRARY_PATH was command-scoped only. No global/project/Nix configuration
  or production pin was modified. Loaded support paths/hashes were measured in
  each actual approved process; exact kernel mapping backing identity is NOT
  inferred from the pathname or these hashes.
* Every fixture asserts SQLite **3.54.0**, source ID:
  `{source_id}`. New-case raw witnesses record these actual returned values.
* Both attempts used fresh random /tmp/rahal-p212-r5- roots, verified canonical
  and mode 0700. Child environment is an explicit nonsecret allowlist with no
  database/provider credentials. Existing SQLite isolation preload records all
  constructor targets and refuses paths/ATTACH/VACUUM outside the reviewed ABI.
* All observed constructors target their unique root. Both roots had only the
  registration audit left after cases; its raw content was retained and roots
  removed. Unknown files were never recursively removed.
* All 14 latest case witnesses show every tracked prepared statement and fixture
  connection closed, before/after original digests identical, and per-case owned
  directory removed, including the escaping-consumer-failure case. Deferred
  success/failure/retry used 3 connections with **38/38** and **42/42** explicit
  statements closed respectively. This is not whole-engine resource admission.

## R5 gaps and separate R4/F02 status

R5 remains OPEN. Remaining acceptance includes five unexercised deferred edges,
full relationship-specific adversarial/boundary/recovery/constraint combinations,
all mandatory incompatible/legacy-file and physical Guard catalog cases, and
complete source/resource/cleanup failure acceptance in the real trusted chain.
The existing six-edge source inventory is not six-edge behavior proof.

R4 remains OPEN, separate from these fixtures:
privateConnectionA29.node.ts:180 still throws
V2_CATALOG_AND_TRUSTED_SCRATCH_HANDOFF_UNRESOLVED. No trusted lease/Guardian VFS
transport/writable Owner handoff or original production database opening was
added. Provider admission, whole-engine resource accounting, mapping/COW, final
Guard Oracle and independent Current Head/Genesis/Recovery requirements are not
met by a fixture and were not changed.

R3 OPEN; R4 OPEN; R5 OPEN; F02 OPEN; U2 OPEN. U1 CLOSED preserved.
U3/U4 INACTIVE; application admission CLOSED; native materialization REFUSED;
capacity NOT_RESERVED; accounting.complete=false. No Native Qualification claim.

## Hosted CI, publication and preservation

All current local workflow and CI-architecture inputs match prior verified
bytes. Per the current directive, hosted registration was NOT re-inspected.
Previous authenticated evidence (timestamp preserved, not represented as fresh)
listed Fast/Component/Integration/Development, not Regression/U2 readiness.
No workflow was dispatched or retried; no hosted run can be claimed for this
uncommitted source. Development publication remains BLOCKED pending complete
outgoing-history review. Main, remotes and Git internals were not written.

Branch/HEAD/parent/tree/refs/graph/index bytes, staged entries/flags remained
unchanged between entry/exit; no staging or new commit. All prior 13 paths'
hashes and unchanged source context are included, with this test file the sole
authorized difference. Health V9/V2, Task8, schemas, migrations, R39, Guardian,
pins, layouts, APIs/mobile, workflows, runtime config and historical evidence
are byte/mode-identical. No application/Owner/Guardian/Worker/provider launch,
live database/R2/cloud operation, deployment, restart or Main promotion occurred.

Package contains complete one-file diff, before/after source, all input hashes,
full maintained U2 source context, previous source-bound results, first failures,
new raw receipts, per-case/FK/cleanup matrices and this report. Whole 4,773-file
source manifests are provided; this is not a copy of the full historical monorepo.
"""
put("REPORT.md",report.encode())
save("STATUS.json",{"R3":"OPEN","R4":"OPEN","R5":"OPEN","F02":"OPEN","U2":"OPEN",
    "U1":"CLOSED","U3":"INACTIVE","U4":"INACTIVE","applicationAdmission":"CLOSED",
    "nativeMaterialization":"REFUSED","capacityStatus":"NOT_RESERVED","accounting.complete":False})
# Verify previous receipts still match their original bytes and the delivered
# archive itself remained unchanged; seal fresh entry snapshots read-only.
for entry in json.loads((OUT/"previous-evidence/source-and-receipt-bindings.json").read_text()):
    assert sha((ROOT/entry["path"]).read_bytes()) == entry["sha256"]
assert sha((PRIOR/"RAHAL_P2.12_U2_AUTHORIZED_CATALOG_SOURCE_AND_CHANGE_PACKAGE.zip").read_bytes()) == "4ee26ce623a15cb98c529edd420ba5b086ad5542af7a59381224472231ff1431"
for path,entry in after["files"].items():
    if entry["kind"]=="file":
        assert sha((ROOT/path).read_bytes()) == entry["sha256"]
assert git("rev-parse","HEAD").decode().strip() == b["head_commit"]
assert sha((ROOT/".git/index").read_bytes()) == b["index_sha256"]
for p in OUT.glob("before-*"):
    if p.is_file(): p.chmod(0o444)
for p in (OUT/"before-images").rglob("*"):
    if p.is_file(): p.chmod(0o444)
paths = sorted(p for p in OUT.rglob("*") if p.is_file())
for p in paths:
    if p.stat().st_size < 8*1024*1024:
        assert not re.search(rb"\b(?:github_pat_[A-Za-z0-9_]{20,}|gh[pousr]_[A-Za-z0-9]{30,})\b",p.read_bytes()),"Credential-like payload; no archive delivery"
sums = {str(p.relative_to(OUT)):sha(p.read_bytes()) for p in paths}
save("SHA256SUMS.json",sums)
put("SHA256SUMS","".join(f"{digest}  {name}\n" for name,digest in sums.items()).encode())
archive = OUT/"RAHAL_P2.12_U2_R5_DEFERRED_AND_ADVERSARIAL_SOURCE_AND_EVIDENCE.zip"
with zipfile.ZipFile(archive,"x",compression=zipfile.ZIP_DEFLATED,compresslevel=6) as z:
    for name in [*sums,"SHA256SUMS","SHA256SUMS.json"]: z.write(OUT/name,name)
with zipfile.ZipFile(archive) as z:
    assert z.testzip() is None
    assert all(sha(z.read(name))==digest for name,digest in sums.items())
receipt = {"path":str(archive.relative_to(ROOT)),"bytes":archive.stat().st_size,
    "sha256":sha(archive.read_bytes()),"checksummedEntries":len(sums),"changedFiles":1,
    "newFileBackedCases":14,"revalidatedBaseCases":6,"retainedPureCases":20,
    "entryHEAD":a["head_commit"],"exitHEAD":b["head_commit"]}
save("DELIVERY.json",receipt)
print(json.dumps(receipt,indent=2))
