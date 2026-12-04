"""Seal the bounded one-file extension and its actual evidence; no Git writes."""
from pathlib import Path
import hashlib
import json
import re
import runpy
import zipfile

ROOT = Path.cwd()
OUT = Path(__file__).resolve().parent
PRIOR = ROOT/"generated-artifacts/p212-u2-r5-deferred-adversarial-20261128"
ORIGINAL = ROOT/"generated-artifacts/p212-u2-authorized-catalog-20261128"
helpers = runpy.run_path(str(ORIGINAL/"evidence.py"))
helpers["capture"].__globals__["OUT"] = OUT
original_put,save,git = helpers["put"],helpers["save"],helpers["git"]
def put(name, data):
    path = OUT/name
    if path.exists():
        assert path.read_bytes() == data, "Never overwrite existing evidence: "+name
    else:
        original_put(name,data)
helpers["capture"].__globals__["put"] = put
sha = lambda raw:hashlib.sha256(raw).hexdigest()
read = lambda p:json.loads(p.read_text())
target = "artifacts/rahal/lib/rawEvidence/persistence/physicalCatalogFile.node.test.ts"
before,after = (read(OUT/(n+"-source-manifest.json")) for n in ["before","after"])
a,b = (read(OUT/(n+"-identity.json")) for n in ["before","after"])
changed = sorted(n for n in set(before["files"])|set(after["files"])
                 if before["files"].get(n) != after["files"].get(n))
assert changed == [target] and len(after["files"]) == len(before["files"]) == 4773
for key in ["repository_root","branch","head_commit","head_tree","parent","index_sha256","remotes_redacted"]:
    assert a[key] == b[key]
for name in ["refs.txt","graph.txt","index-entries.bin","index-flags.txt","staged.diff","untracked.bin","skills.json"]:
    assert (OUT/("before-"+name)).read_bytes() == (OUT/("after-"+name)).read_bytes()
assert a["working_tree_status_porcelain"] == ""
assert b["working_tree_status_porcelain"] == " M "+target+"\0"
assert not (OUT/"after-staged.diff").read_bytes() and not (OUT/"after-untracked.bin").read_bytes()
rows13 = []
for previous in read(PRIOR/"PREVIOUS_THIRTEEN_PATHS.json"):
    n = previous["path"]
    assert before["files"][n]["sha256"] == previous["exitSHA256"]
    if n != target:
        assert before["files"][n] == after["files"][n]
    rows13.append({"path":n,"priorDeliveredSHA256":previous["exitSHA256"],
        "entrySHA256":before["files"][n]["sha256"],"exitSHA256":after["files"][n]["sha256"],
        "disposition":"AUTHORIZED_TEST_EXTENSION" if n == target else "BYTE_AND_MODE_IDENTICAL"})
save("PREVIOUS_THIRTEEN_PATHS.json",rows13)
save("CHANGED_FILES.json",[{"path":target,"status":"M","before":before["files"][target],"after":after["files"][target]}])
put("changed-source/"+target,(ROOT/target).read_bytes())
put("complete-source.diff",(OUT/"after-working.diff").read_bytes())
# Retain pure receipts and their original source bindings without rerunning them.
for p in sorted((PRIOR/"previous-evidence").rglob("*")):
    if p.is_file():
        put("previous-pure-evidence/"+str(p.relative_to(PRIOR/"previous-evidence")),p.read_bytes())
for name in ["PRESERVATION.json","REPORT.md","SCOPED_REPAIR_PROOF.json","STATUS.json"]:
    put("previous-evidence/"+name,(PRIOR/name).read_bytes())
for name in ["before-identity.json","after-identity.json","after-umbrella.json"]:
    put("previous-evidence/"+name,(PRIOR/name).read_bytes())
context_prefixes = ["artifacts/rahal/lib/rawEvidence/","scripts/p212/","docs/authority/"]
context_count = 0
for name,entry in sorted(after["files"].items()):
    if entry["kind"] == "file" and any(name.startswith(prefix) for prefix in context_prefixes):
        put("full-u2-source/"+name,(ROOT/name).read_bytes()); context_count += 1
for row in rows13:
    name = row["path"]
    destination = OUT/"full-u2-source"/name
    if not destination.exists():
        put("full-u2-source/"+name,(ROOT/name).read_bytes()); context_count += 1
logpath = OUT/"checks-attempt1/physical-catalog.stdout"
text = logpath.read_text()
events = {}
for line in text.splitlines():
    if line.startswith("R5_"):
        tag,body = line.split(" ",1)
        events.setdefault(tag,[]).append(json.loads(body))
case_text = text+(OUT/"checks-attempt1/physical-catalog.stderr").read_text()
cases = [{"name":name,"milliseconds":float(ms),"result":"PASS"}
         for name,ms in re.findall(r"^✔ (R5 five-edge:.+?) \(([\d.]+)ms\)$",case_text,re.MULTILINE)]
assert len(cases) == 10 and not re.search(r"^✖ ",case_text,re.MULTILINE)
assert len(events["R5_EDGE_MAPPING"]) == len(events["R5_FIXTURE_WITNESS"]) == len(events["R5_EDGE_COMMIT"]) == 10
assert len(events["R5_EDGE_ROLLBACK"]) == len(events["R5_FK_FAILURE"]) == 5
assert all(row["errcode"] == 787 for row in events["R5_FK_FAILURE"])
witnesses = events["R5_FIXTURE_WITNESS"]
sqlite_source = "2026-10-09 15:46:58 be8d059e9a49089ab2dce5ed26dd87aaf598fdc5fbe0b107c0dd758464bcd5e3"
for row in witnesses:
    assert row["connectionsOpened"] == row["connectionsClosed"] == 3
    assert row["statementsPrepared"] == row["statementsClosed"]
    assert row["originalBefore"] == row["originalAfter"]
    assert row["knownOwnedCleanupVerified"] and not row["operationallyAccepted"]
    assert row["sqliteIdentity"] == {"version":"3.54.0","source":sqlite_source}
save("CLEANUP_AND_SQLITE_WITNESSES.json",witnesses)
save("PER_CASE_RESULTS.json",{"newCases":cases,"firstAttemptPassed":True,
    "priorTwentyFileBackedCases":"REUSED_UNCHANGED_RELEVANT_RUNTIME_INPUTS",
    "priorTwentyPureCases":"REUSED_UNCHANGED_RELEVANT_SOURCE_INPUTS",
    "immediateSessionScopeControl":"REUSED_SOURCE_IDENTICAL_PRIOR_INSERT_ERROR_787_CONTROL",
    "proof":"checks-attempt1/preserved-prior-runtime.stdout"})
all_edges = read(PRIOR/"SIX_DEFERRED_RELATIONSHIPS.json")
edge_rows = []
for edge in all_edges:
    matches = [e for e in events["R5_EDGE_MAPPING"] if e["descriptor"]["table"] == edge["table"]
               and e["descriptor"]["columns"] == edge["columns"]]
    if matches:
        assert len(matches) == 2 and matches[0] == matches[1]
        mapped = matches[0]
        commits = [c for c in events["R5_EDGE_COMMIT"] if c["edge"] == mapped["edge"]]
        assert len(commits) == 2 and {c["failureFirst"] for c in commits} == {False,True}
        assert commits[0]["observedStateSHA256"] == commits[1]["observedStateSHA256"]
        assert any(r["edge"] == mapped["edge"] and r["fullDatabaseRestored"] for r in events["R5_EDGE_ROLLBACK"])
        assert all(c["baselineMeta"] == c["committedMeta"] and not c["operationallyAccepted"] for c in commits)
        edge.update({"fixtureCoverage":"PASS_NEW_RESOLVED_AND_COMMIT_787_ROLLBACK_EXACT_RETRY",
            "actualFKID":mapped["fkid"],"actualMapping":mapped["actualMapping"],
            "actualTableSqlSHA256":mapped["actualTableSqlSHA256"],"resultStateSHA256":commits[0]["observedStateSHA256"],
            "rawReceipt":"checks-attempt1/physical-catalog.stdout","remainingDependency":None})
    else:
        assert edge["table"] == "invocation_evidence" and edge["parent"] == "invocations"
        edge.update({"fixtureCoverage":"PASS_REUSED_SOURCE_IDENTICAL_PRIOR_EVIDENCE","actualFKID":11,
            "rawReceipt":"previous-evidence/checks-attempt2/physical-catalog.stdout","remainingDependency":None})
    edge["operationalAcceptance"] = "NOT_CLAIMED"
    edge_rows.append(edge)
save("SIX_DEFERRED_RELATIONSHIPS.json",edge_rows)
save("RAW_FK_EVENTS.json",events)
for name in ["types","diff-check","preserved-prior-runtime","physical-catalog"]:
    assert read(OUT/"checks-attempt1"/(name+".receipt.json"))["exit_code"] == 0
assert read(OUT/"checks-attempt1/types.stdout")["diagnostics"] == []
assert read(OUT/"checks-attempt1/fixture-root-cleanup.json")["removed"]
targets = [json.loads(s) for s in (OUT/"checks-attempt1/sqlite-targets.jsonl").read_text().splitlines()]
assert len(targets) == 60 and all(t["insideRoot"] for t in targets)
unique_targets = {t["path"] for t in targets}
assert len(unique_targets) == 20
for path in unique_targets:
    assert sum(t["path"] == path for t in targets) == (2 if path.endswith("/original.sqlite") else 4)
save("PRESERVATION.json",{"branch":b["branch"],"head":b["head_commit"],"parent":b["parent"],"tree":b["head_tree"],
    "indexSHA256":b["index_sha256"],"branchHeadTreeRefsGraphIndexEntriesAndFlagsUnchanged":True,
    "cleanEntry":True,"exitOnlyModified":target,"stagedDiffEmpty":True,"untrackedSourceEmpty":True,
    "unchangedEligibleSourceFiles":4772,"unchangedPreviousPaths":12,"eligibleSourceFiles":4773,
    "protectedProductionSchemaGuardR39GuardianLayoutsRuntimePinsHealthAndTask8Unchanged":True,
    "gitWrites":False,"pushes":0,"workflowDispatches":0,"nativeQualification":False,
    "applicationOrActorLaunches":0,"liveDatabaseR2ProviderOrCloudCalls":0,"migrations":0,"restarts":0})
save("HOSTED_CI_AND_PUBLICATION.json",{"candidateHostedCI":"NOT_RUN_UNCOMMITTED",
    "workflowInputsChanged":False,"hostedRegistrationRefreshed":False,"dispatches":0,"retries":0,
    "remoteRefRefreshPerformed":False,"currentRemoteTips":"NOT_OBSERVED_IN_THIS_BOUNDED_LOCAL_WAVE",
    "previousObservationOnly":read(PRIOR/"HOSTED_CI_AND_PUBLICATION.json"),
    "publication":"BLOCKED","newWorkflowInvented":False,"RegressionOrU2ReadinessClaimed":False})
status = {"U1":"CLOSED","R3":"OPEN","R4":"OPEN","R5":"OPEN","F02":"OPEN","U2":"OPEN",
    "U3":"INACTIVE","U4":"INACTIVE","applicationAdmission":"CLOSED","nativeMaterialization":"REFUSED",
    "capacityStatus":"NOT_RESERVED","accounting.complete":False}
save("STATUS.json",status)
remaining = [
    {"area":"R5 FK behavior","status":"SIX_EDGES_HAVE_BOUNDED_PHYSICAL_FIXTURE_EVIDENCE",
     "source":target,"remaining":"No unexercised deferred edge remains in this six-edge inventory. This is not whole-R5 acceptance."},
    {"area":"R5 complete acceptance","status":"OPEN_LOCAL_ACCEPTANCE",
     "source":"artifacts/rahal/lib/rawEvidence/persistence/physicalCatalogFile.node.test.ts:455",
     "remaining":"Complete mandatory incompatible/legacy-file, relationship-specific boundary/adversarial/recovery, physical Guard catalog and trusted-chain acceptance. Only this bounded five-edge increment ran."},
    {"area":"R4 trusted handoff","status":"OPEN_LOCAL_PRODUCTION_DEPENDENCY",
     "source":"artifacts/rahal/lib/rawEvidence/persistence/privateConnectionA29.node.ts:180",
     "remaining":"V2_CATALOG_AND_TRUSTED_SCRATCH_HANDOFF_UNRESOLVED; no trusted lease, Guardian/VFS writable Owner handoff or production opening is proved by these fixtures. Production changes are outside this authorization."},
    {"area":"Guard operational decision","status":"OWNER_AUTHORITY_NOT_SUPPLIED_BY_FIXTURES",
     "source":"docs/authority/guardDecisionRegister.node.ts:47",
     "remaining":"Consolidated Owner review data is not operational Guard Oracle approval; no final oracle or decision was invented."},
    {"area":"R3/runtime/provider","status":"OPEN_UNCHANGED",
     "source":"STATUS.json",
     "remaining":"Whole-engine accounting, mapping/COW, external provider reservation/release authority and runtime/actor acceptance are not established. Their exact final acceptance inputs are outside this test-only scope, not inferred as solved."},
    {"area":"F02/U2","status":"OPEN",
     "source":"STATUS.json","remaining":"Predecessor requirements and required acceptance must close genuinely; U3/U4 remain inactive."},
]
save("REMAINING_R5_AND_SEPARATE_R4_MATRIX.json",remaining)
edge_table = "\n".join("|"+ "|".join([e["table"],",".join(e["columns"]),e["parentKey"],
    str(e["actualFKID"]),"new PASS" if e["actualFKID"] != 11 else "prior evidence reused"])+"|" for e in edge_rows)
case_table = "\n".join("|"+c["name"]+"|PASS|" for c in cases)
report = f"""# RAHAL U2 — five remaining deferred relationships

## Exact live baseline and bounded source scope

Entry and exit HEAD: `{b['head_commit']}`. Parent: `{b['parent']}`.
Tree: `{b['head_tree']}`. Branch: `{b['branch']}`.
Index SHA-256: `{b['index_sha256']}`.

The live HEAD is a direct descendant of the previously reported HEAD, with
exactly the previously delivered source across all 4,773 eligible files.
No archived file was restored. The actor who created that pre-existing commit
was not inferred. The prior archive's full SHA-256, CRC and all checksummed
members were verified before editing. RECONCILIATION.json records the proof.

Only `{target}` changed:
before `{before['files'][target]['sha256']}`;
after `{after['files'][target]['sha256']}`.
All twelve other original paths and 4,772 other source entries are unchanged.
The complete unified diff, exact changed-file before-image and after-image,
whole-source manifests and all thirteen path hashes are included.

Existing runtime helper and test/loop bodies remain byte-identical:
51 old top-level statements and all 15 old function declarations were checked.
Only two existing destructuring imports gained bindings from modules already
loaded, and the erased statement binding type now admits Uint8Array, necessary
for an actual STRICT BLOB record. New runtime helpers/cases are appended.
No retained-schema, model, Guard SQL, production callback, pin or layout changed.

## Actual schema and relationship evidence

Each new edge is tied to the exact descriptor, complete actual sqlite_schema
table SQL versus retained SQL, declared deferred clause, full ordered PRAGMA
mapping and its dynamically derived FK ID. Its named UNIQUE parent index,
column order, BINARY collation and ascending key direction were independently
checked against real PRAGMA index_list/index_xinfo.

|Child table|Ordered child columns|Named parent key|Actual FK ID|Evidence|
|---|---|---|---:|---|
{edge_table}

The source seed graph reuses namespace/admission builders and registered field
orders. It creates actual retained tables/rows with the full CHECK/generated
column/UNIQUE/immediate/deferred constraints enabled. It builds real BLOB bytes,
their actual SHA-256 and matching lengths. Its generated projection strings are
compared to the resulting SQL projections. Every seed commits FK-clean before
the measured transaction begins. There are no replacement tables or disabled
checks. foreign_keys=1 and defer_foreign_keys=0 are read back in every case.

For each measured stage foreign_key_check contains exactly one row for exactly
the derived target ID/table/parent. Resolution is not a NULL-key bypass: every
target component must be non-null and match exactly one parent tuple.

* Creator adapter: a REFUSED permit requires adapter=0 while the existing
  invocation still has NULL admission; the actual refusal event and matching
  invocation projection complete the tuple.
* Active state: the record becomes UNRESOLVED before its permit; completing the
  permit state and actual outcome event resolves the one active-state mismatch.
* Confirmed phase: a separately seeded UNRESOLVED lifecycle decouples active
  state from confirmed phase. The pending record reaches PUBLISHED while the
  permit is still PREPARED. An existing journal tuple temporarily keeps the
  *other* publication FK present; before COMMIT it is replaced by the new actual
  publication-event tuple, and the parent phase is completed. This is physical
  SQL-constraint isolation, NOT authorization of an intermediate production
  history or a claim that a PREPARATION event is production publication evidence.
* Preparation: the record references the exact absent next journal ID; inserting
  that actual event and updating the matching head/projections completes it.
* Publication: all other permit/record identities are made consistent first;
  only the missing next publication event remains. The actual new journal row
  completes it and its observed receipt fields match the fixture record.

Literal fixture commit IDs, table states and journal strings are ordinary SQL
test data. None is an authenticated provider receipt, operational Guard decision,
production Permit authorization or native acceptance.

## Ten new cases, one run, no repeated unchanged batch

|Case|Result|
|---|---|
{case_table}

Ten cases passed on the first attempt. Each relationship has a separate resolved
COMMIT case and an unresolved-COMMIT/rollback/exact-ID-retry case. All five failed
COMMITs independently produced extended SQLite error **787**, not an arbitrary
exception. Each failure left precisely that pending edge; a read-only independent
connection still saw the complete original database snapshot. Explicit ROLLBACK
restored every table/row/field, not just a count. Repeating the exact same IDs and
completing the parent then committed successfully.

Before COMMIT the observer always sees the seed, including after local resolution.
After COMMIT its complete nine-table snapshot equals the intended writer state.
Exact per-table row counts and journal event numbers/IDs exclude duplicate
effects; namespace/publication metadata counters remain equal to their seed.
The resolved case and independent rollback/retry case have identical final
snapshot digests for each edge. RAW_FK_EVENTS.json preserves all evidence.

The previous 20 file-backed and 20 pure results were reused, not rerun.
Their relevant code and old helper/test bodies are unchanged; their actual raw
receipts and original failures/provenance remain in previous-evidence and
previous-pure-evidence. The sixth Journal→Invocation edge retains its prior
success/failure/rollback/retry proof (FK ID 11). The prior immediate Session→Scope
INSERT-error-787 control remains source-identical and its result is retained.
Source-bound strict TypeScript 5.9.3 diagnostics: **0**. git diff --check passed.
Node22 was tooling only, never the SQLite fixture runtime.

## Runtime, isolation, SQLite and cleanup

Before execution and afterward, Python hashlib and sha256sum independently
verified both approved regular resolved ELF files, with readelf headers and
device/inode/size/path identities retained. Node26.13.0 executable SHA-256:
`0adde40d1b7dfa57c8bc83cbc319758c3ec6ebba21363bb2fa752ea6b267ad1b`.
The exact approved GCC12.2 libatomic path, resolved .1.2.0 and actual loaded
support path were checked; support SHA-256:
`39ee6c3b4cc4ad39b797c561df097360dd4e45b6dfb78fe252910710b810e621`.
LD_LIBRARY_PATH was command-scoped. No config/global/Nix/runtime-pin change.
Loaded-path/hash evidence is not claimed as exact kernel backing-map proof.

All ten fixtures returned SQLite **3.54.0**, exact Source ID:
`{sqlite_source}`.
Their raw witnesses contain the actual SQL-returned identities, exact handle
counts and unchanged original-file digests.
All 30 connections closed; all {sum(w['statementsPrepared'] for w in witnesses)}
explicitly prepared statements finalized. Each owned case directory was removed,
and the private canonical random 0700 root was removed after retaining its audit.
Every constructor target was within that root. Unknown objects were not deleted.
The child environment was an explicit non-secret allowlist without DB/provider
credentials. All original failed historical receipts remain unchanged.

Node emitted its existing MODULE_TYPELESS_PACKAGE_JSON warning. It is not a
test failure and no unauthorized package configuration change was made.

An initial packaging-only assertion confused 60 path-preflight audit entries
with 30 tracked connection handles. The retained fixture checks a path explicitly
and the retained constructor checks it again. The failed packaging script and
classification are preserved; packaging now requires exactly 60 entries over
20 paths (original twice, Scratch four times). No source or test receipt was
changed and no test was rerun for that evidence-assembly correction.

## Remaining R5 versus separate R4, F02 and authority gaps

All six deferred relationships now have bounded physical fixture evidence.
That closes this *inventory's missing edge coverage*, not R5 or U2.
The complete remaining matrix is REMAINING_R5_AND_SEPARATE_R4_MATRIX.json.
Broader required incompatible/legacy/boundary/adversarial/recovery and physical
Guard/trusted-chain acceptance remains distinct from these ten cases.

R4 remains separately OPEN: privateConnectionA29.node.ts:180 still refuses
V2_CATALOG_AND_TRUSTED_SCRATCH_HANDOFF_UNRESOLVED. No trusted Scratch lease,
Guardian/VFS-to-Owner handoff, actual production opener, actor or operational
Guard Oracle was added or exercised. guardDecisionRegister.node.ts:47 continues
to say consolidated review data is not operational approval. No provider
authority, capacity reservation/release or mapping/COW claim was fabricated.
These are outside this one-file test authorization, not reasons to claim PASS.

U1 CLOSED preserved. R3/R4/R5/F02/U2 OPEN. U3/U4 INACTIVE.
Application admission CLOSED; native materialization REFUSED;
capacity NOT_RESERVED; accounting.complete=false.

## Git, CI and preservation

Branch, HEAD, parent, tree, refs, graph, index raw bytes/entries/flags and staged
diff are unchanged. Entry was clean; exit has exactly one unstaged modified file.
No staging, commit, push, reset, restore, rebase, Git-internal write, Main promotion,
deployment, migration, live DB/R2/provider/cloud call, service restart, production
callback/Owner/Guardian/Worker launch or native qualification occurred.

The uncommitted candidate's hosted CI is **NOT RUN**. Workflow/CI inputs are
unchanged; no hosted inspection or dispatch was repeated. No Regression or U2
readiness workflow/status was invented. No current remote tip claim is made;
prior observations retain their original timestamps and are labelled historical.
Development publication remains BLOCKED pending a separate outgoing review.

The ZIP contains {context_count} current scoped U2 context source files, the exact
changed file and before-image, complete diff, authority/source identities,
4,773-file whole-source manifests, matrices and raw receipts. It is a complete
bounded source/evidence delivery, not a full historical monorepo copy.
"""
put("REPORT.md",report.encode())
# Recheck the sealed inputs, not any unchanged tests.
for entry in read(OUT/"previous-evidence/RECEIPT_BINDINGS.json"):
    assert sha((ROOT/entry["path"]).read_bytes()) == entry["sha256"]
for name,entry in after["files"].items():
    if entry["kind"] == "file":
        assert sha((ROOT/name).read_bytes()) == entry["sha256"]
assert sha((PRIOR/"RAHAL_P2.12_U2_R5_DEFERRED_AND_ADVERSARIAL_SOURCE_AND_EVIDENCE.zip").read_bytes()) == "645bab311d192b1e36a51f330cd4cf3b363173ecb256435c12ff79fc8ba4c6fb"
assert git("rev-parse","HEAD").decode().strip() == b["head_commit"]
assert sha((ROOT/".git/index").read_bytes()) == b["index_sha256"]
for p in OUT.glob("before-*"):
    if p.is_file(): p.chmod(0o444)
for p in (OUT/"before-images").rglob("*"):
    if p.is_file(): p.chmod(0o444)
files = sorted(p for p in OUT.rglob("*") if p.is_file())
for p in files:
    if p.stat().st_size < 8*1024*1024:
        assert not re.search(rb"\b(?:github_pat_[A-Za-z0-9_]{20,}|gh[pousr]_[A-Za-z0-9]{30,})\b",p.read_bytes())
sums = {str(p.relative_to(OUT)):sha(p.read_bytes()) for p in files}
save("SHA256SUMS.json",sums)
put("SHA256SUMS","".join(f"{digest}  {name}\n" for name,digest in sums.items()).encode())
archive = OUT/"RAHAL_P2.12_U2_R5_FIVE_DEFERRED_EDGES_SOURCE_AND_EVIDENCE.zip"
with zipfile.ZipFile(archive,"x",compression=zipfile.ZIP_DEFLATED,compresslevel=6) as z:
    for name in [*sums,"SHA256SUMS","SHA256SUMS.json"]: z.write(OUT/name,name)
with zipfile.ZipFile(archive) as z:
    assert z.testzip() is None
    assert all(sha(z.read(name)) == digest for name,digest in sums.items())
receipt = {"path":str(archive.relative_to(ROOT)),"bytes":archive.stat().st_size,"sha256":sha(archive.read_bytes()),
    "checksummedEntries":len(sums),"scopedSourceFilesIncluded":context_count,"changedFiles":1,
    "newCasesPassed":10,"newDeferredEdges":5,"reusedDeferredEdges":1,
    "entryHEAD":a["head_commit"],"exitHEAD":b["head_commit"],"status":status}
save("DELIVERY.json",receipt)
print(json.dumps(receipt,indent=2))
