from pathlib import Path
import hashlib,json,re,runpy,zipfile
ROOT=Path.cwd();OUT=Path(__file__).resolve().parent
PRIOR=ROOT/"generated-artifacts/p212-u2-r4-trusted-session-20261128"
ctx=runpy.run_path("generated-artifacts/p212-u2-authorized-catalog-20261128/evidence.py")
ctx["capture"].__globals__["OUT"]=OUT
put,save,git=ctx["put"],ctx["save"],ctx["git"]
sha=lambda b:hashlib.sha256(b).hexdigest()
read=lambda p:json.loads(p.read_text())
a,b=(read(OUT/(s+"-identity.json"))for s in ["before","after"])
before,after=(read(OUT/(s+"-source-manifest.json"))for s in ["before","after"])
prior=read(PRIOR/"after-source-manifest.json")
for name in ["branch","head_commit","head_tree","parent","index_sha256","remotes_redacted"]:assert a[name]==b[name]
for name in ["refs.txt","graph.txt","index-entries.bin","index-flags.txt","staged.diff","skills.json"]:
 assert(OUT/("before-"+name)).read_bytes()==(OUT/("after-"+name)).read_bytes()
assert not(OUT/"after-staged.diff").read_bytes()
assert not a["working_tree_status_porcelain"]
assert a["parent"]=="e02714693d5d467424e67aff6ad4d48e49872a95"
assert before["files"]==prior["files"]
changed=sorted(n for n in set(before["files"])|set(after["files"])if before["files"].get(n)!=after["files"].get(n))
base="artifacts/rahal/lib/rawEvidence/persistence/"
expected=[base+n for n in ["privateConnectionA29.node.ts","productionInspectionSession.node.test.ts",
 "productionInspectionSession.node.ts"]]
assert changed==sorted(expected)
assert all(before["files"][n]["mode"]==after["files"][n]["mode"]for n in changed)
inventory=[{"path":n,"before":before["files"][n],"after":after["files"][n]}for n in changed]
save("CHANGED_FILES.json",inventory)
put("complete-source.diff",(OUT/"after-working.diff").read_bytes())
for n in changed:put("changed-source/"+n,(ROOT/n).read_bytes())
previous8=[r["path"]for r in read(PRIOR/"CHANGED_FILES.json")]
previous13=[r["path"]for r in read(PRIOR/"PREVIOUS_THIRTEEN_PATHS.json")]
assert len(set(previous8+previous13))==21
rows=[]
for n in previous8+previous13:
 assert prior["files"][n]==before["files"][n]
 assert sha((OUT/"before-images"/n).read_bytes())==before["files"][n]["sha256"]
 if n not in changed:assert before["files"][n]==after["files"][n]
 rows.append({"path":n,"group":"previous-eight-R4"if n in previous8 else"previous-thirteen-R3-R5",
  "priorSHA256":prior["files"][n]["sha256"],"entrySHA256":before["files"][n]["sha256"],
  "exitSHA256":after["files"][n]["sha256"],"disposition":"AUTHORIZED_ORDERING_DESCENDANT"if n in changed else"BYTE_IDENTICAL",
  "exactOriginalBeforeImageIncluded":True})
save("PREVIOUS_TWENTY_ONE_PATHS.json",rows)
context=0
for n,entry in sorted(after["files"].items()):
 if entry["kind"]=="file"and any(n.startswith(prefix)for prefix in
  ["artifacts/rahal/lib/rawEvidence/","scripts/p212/","docs/authority/"]):
  put("full-u2-source/"+n,(ROOT/n).read_bytes());context+=1
# Retain actual unaffected compile/test receipts and artifacts, not only references.
for directory in ["checks-attempt1","checks-attempt2","checks-attempt3"]:
 for p in sorted((PRIOR/directory).rglob("*")):
  if p.is_file():put("retained-prior-checks/"+str(p.relative_to(PRIOR)),p.read_bytes())
for n in ["SHA256SUMS.json","BUILD_ARTIFACTS.json","BUILD_HEADER_BINDINGS.json","STATUS.json",
 "CHANGED_FILES.json","PREVIOUS_THIRTEEN_PATHS.json","R4_ORDER_AND_REMAINING_PREREQUISITES.json"]:
 put("retained-prior-checks/"+n,(PRIOR/n).read_bytes())
check=OUT/"checks-calibrated"
for name in ["types","focused","diff-check"]:assert read(check/(name+".receipt.json"))["exitCode"]==0
text=(check/"focused.stdout").read_text()+(check/"focused.stderr").read_text()
cases=[{"name":name,"milliseconds":float(ms),"result":"PASS_AFFECTED_BOUNDARY_ONLY"}for name,ms in
 re.findall(r"^✔ (R4 production:.+?) \(([\d.]+)ms\)$",text,re.MULTILINE)]
assert len(cases)==14 and not re.search(r"^✖ ",text,re.MULTILINE)
def event(prefix,text):
 return json.loads(next(line[len(prefix):]for line in text.splitlines()if line.startswith(prefix)))
coverage=event("R4_EARLY_A22_COVERAGE ",text)
assert coverage["inheritedImageResolutionsDuringEarlyRefusal"]==0
assert coverage["totalResolverCalls"]==coverage["directNegativeResolverWitnesses"]==1
assert coverage["beginCalls"]==3 and not coverage["canonicalAdmissionMocked"]
probe=event("R4_NO_NATIVE_RETAINED ",text)
error=event("R4_EARLY_A22_ERROR ",text)
assert error["message"].startswith("A22_MAXIMUM_LIVE_UNPROVED:")and len(error["unresolvedTerms"])==6
ast=event("R4_A22_AST_ORDER ",(check/"types.stdout").read_text())
assert ast["exactPostGuardianFunctionUnchanged"]and ast["existingStoreFactoryAndRefusalUnchanged"]
witnesses=[json.loads(line.split(" ",1)[1])for line in text.splitlines()if line.startswith("R4_ORIGINAL_WITNESS ")]
assert len(witnesses)==5 and all(w["before"]==w["after"]for w in witnesses)
assert read(check/"cleanup-confirmed.json")["privateRootRemoved"]
assert read(OUT/"FIRST_ATTEMPT_CLEANUP.json")["removed"]and read(OUT/"SECOND_ATTEMPT_CLEANUP.json")["removed"]
save("A22_ORDERING_EVIDENCE.json",{"coverage":coverage,"nativeNegativeProbeAfterRefusals":probe,
 "exactError":error,"sourceAST":ast,"positiveAuthenticatedSession":"NOT_RUN"})
save("PER_CASE_RESULTS.json",{"affectedTests":cases,"count":14,"passed":14,"failed":0,
 "nativeProtocolTests":"UNMODIFIED_PRIOR_RECEIPT_REUSED_NOT_RERUN","positiveSession":"NOT_RUN",
 "NoProductionLease":"Source-order and calibrated zero-resolution evidence plus raw native retained-state guard probe"})
save("ORIGINAL_AND_CLEANUP_EVIDENCE.json",{"finalFixtures":witnesses,"finalCleanup":read(check/"cleanup-confirmed.json"),
 "firstFailedRun":read(OUT/"FIRST_ATTEMPT_CLEANUP.json"),"secondFailedRun":read(OUT/"SECOND_ATTEMPT_CLEANUP.json"),
 "productionScratchCreated":False,"productionLeaseCreatedByEarlyRefusal":False,"canonicalCapacityReleased":False})
criteria=[
 ("A22 before inherited image","PROVEN","Calibrated actual V8 count: 1 known negative witness, 0 early-entry calls; first-statement AST"),
 ("A22 before root selection","PROVEN","Poisoned root/timeout selectors untouched; nonexistent and real disposable roots return exact A22"),
 ("A22 before native acquire","PROVEN","Direct canonical throw before image selection; native callsite remains in original unreachable tail"),
 ("No TS token/retained session","PROVEN","Original token creation and retained assignment are entirely after direct throwing check; repeated calls return no token"),
 ("No native lease creation/retention","PROVEN_FOR_EARLY_ENTRY","Zero production resolution + no reachable native call; after-refusal raw probe reaches peer check beyond active/lost/ref guards"),
 ("No SQLite opening","PROVEN","Zero constructor audit records under isolation preload; all three fixture roots removed"),
 ("Exact error/unknown terms","PROVEN","Original A22Refusal prototype/constructor/message/safeToCleanup and six structured terms; early check outside catch"),
 ("Direct begin cannot bypass","PROVEN","Required memoryBudget parameter, direct canonical first statement, invalid/omitted/fabricated budget rejected"),
 ("Post-Guardian check remains","PROVEN_SOURCE_ONLY","Entire prepareProductionInspection AST text unchanged, including second verification and uncertainty catch; positive execution NOT RUN"),
 ("Store refusal unchanged","PROVEN","Original factory and throwBeforeOpening29 AST text unchanged; maintained exact-gate test passes"),
]
save("TEN_OWNER_CRITERIA.json",[{"item":i+1,"criterion":c,"evidenceStatus":s,"evidence":e}for i,(c,s,e)in enumerate(criteria)])
remaining=read(PRIOR/"R4_ORDER_AND_REMAINING_PREREQUISITES.json")
remaining[10]={"step":11,"requirement":"A22 whole-engine admission ordering","status":"EARLY_REFUSAL_CORRECTED_EVIDENCE_INCOMPLETE",
 "detail":"Canonical check precedes both entry paths; identical post-Guardian verification remains. No known-refusal lease retention"}
save("REMAINING_R4_PREREQUISITES.json",remaining)
status=read(PRIOR/"STATUS.json")
assert all(status[k]=="OPEN"for k in ["R3","R4","R5","F02","U2"])
save("STATUS.json",status)
save("HOSTED_CI.json",{"uncommittedCandidate":"NOT_RUN","dispatches":0,"workflowChanges":0,
 "remoteCalls":0,"GitWrites":False,"currentRemoteTips":"NOT_REOBSERVED"})
save("PRESERVATION.json",{"entry":a,"exit":b,"currentInputs":len(after["files"]),
 "changedPaths":changed,"untouchedOriginalInputs":len(after["files"])-3,"previousTwentyOne":
 {"byteIdentical":18,"exactAuthorizedDescendants":3,"originalBeforeImagesPreserved":21},
 "allPreviousThirteenUnchanged":True,"nativeCHAndRuntimePinsUnchanged":True,"canonicalA22PolicyUnchanged":True,
 "R39SchemasGuardSQLPersistedLayoutsStoreOpeningGateUnchanged":True,"branchHeadTreeRefsGraphIndexFlagsStagedDiffUnchanged":True,
 "stagedDiffEmpty":True,"stagingCommitPushGitInternalsWrites":False,"MainPromotion":False,
 "databaseProviderR2Calls":0,"SQLiteConnections":0,"GuardianOwnerLaunches":0,"migrationsDeploymentsRestarts":0,
 "nativeQualification":False,"positiveAuthenticatedSession":"NOT_RUN",
 "ignoredAgentMemory":"Appended a coverage-observer lesson to existing ignored tooling memory; outside source/Git scope"})
authority=[
 {"requirement":"Ordering correction only","reference":"Current Owner directive sections 2–5",
  "permitted":"Canonical early checks, required budget threading, affected maintained tests",
  "unresolved":"Positive A22 admission evidence","consequence":"Original refusal stays exact; no lease/token created by refusal"},
 {"requirement":"Preservation and narrow checks","reference":"Current Owner directive sections 1 and 6",
  "permitted":"Read-only baseline, affected TS/tests, diff check, fresh evidence",
  "unresolved":"Actual trusted session/Backup/Scratch/closure acceptance","consequence":"No Git writes/CI/actors/DB/native qualification"},
]
save("OWNER_AUTHORITY_TABLE.json",authority)
table="\n".join(f"|{n}|{s}|{e}|"for n,s,e in criteria)
hashes="\n".join(f"|{r['path']}|{r['before']['sha256']}|{r['after']['sha256']}|"for r in inventory)
post="productionInspectionSession.node.ts"
def loc(name,needle):
 return base+name+":"+str(next(i for i,line in enumerate((ROOT/base/name).read_text().splitlines(),1)if needle in line))
report=f"""# RAHAL U2 R4 — early canonical A22 ordering correction

## Scope and result

Completed the authorized bounded ordering correction. **R4 and U2 remain OPEN.**
SOURCE_CHANGED, TYPECHECKED, AFFECTED_BOUNDARY_TESTED; NOT ACCEPTED/QUALIFIED.

The factory now calls canonical requireWholeInspectionMaterialization29(memoryBudget)
as its first executable statement, before its lazy session import:
`{loc('privateConnectionA29.node.ts','export async function prepareProductionStoreInspection29')}`.
Direct beginProductionInspectionSession now requires memoryBudget and executes
the SAME canonical check first, before inherited image selection, selector work,
token/state retention or native acquisition:
`{loc(post,'export function beginProductionInspectionSession')}`.
No second policy, caller complete/ready/reserved flag or successful admission
mock was introduced. The factory and direct issuer each defend their own entry;
while evidence is incomplete, execution stops at the first canonical throw.

The entire post-Guardian prepareProductionInspection function remains
AST-text-identical, including current(state), productionPreflightR4, the
subsequent canonical A22 verification and RETAINED_UNCERTAIN/AggregateError
handling. Its updated comment only clarifies that this is re-verification.
No release shortcut, native code change, reservation destruction or lease
creation is inferred from the early error's original safeToCleanup property.
The source still intentionally retains actual post-acquisition uncertainty.

## Exact baseline and reconciliation

|Field|Entry and exit, identical|
|---|---|
|Branch|{b['branch']}|
|HEAD|{b['head_commit']}|
|Parent|{b['parent']}|
|Committed tree|{b['head_tree']}|
|Index SHA-256|{b['index_sha256']}|

The live HEAD is a direct descendant of the reported e02714693d5d467424e67aff6ad4d48e49872a95.
Its 4,777 eligible source entries match the reviewed package exactly before
edits. No actor/UI checkpoint author was inferred; no archive was restored.
Entry working tree was clean. Exit has precisely three unstaged modifications;
there are no staged changes, added source paths or index writes.
Entry/exit Umbrella identities, raw refs, parent graph, index entries/flags,
working/staged diffs and scoped manifests are included.

The previous R4 ZIP remains SHA-256
`14bba48283cbaa9003ae9ff1f07d5fa75d82ccafbcb48f996d245f86288be216`.
CRC and all 1,069 listed member hashes passed before edits.
All eight canonical skills were loaded in full; all eight GitHub mirrors are
byte-identical at entry and exit, with SHA-256s in before/after-skills.json.
The current Owner directive is the narrow authority over standing Git-write
permissions; OWNER_AUTHORITY_TABLE.json records the scope.

## Previous 21 paths and exact diff

PREVIOUS_TWENTY_ONE_PATHS.json gives prior, entry and exit SHA-256 for every
previous path. Eighteen remain byte/mode-identical. The other three are the
explicitly authorized maintained descendants below, NOT claimed unchanged.
All original 21 before-images are preserved. Every previous R3/R5 path is
unchanged; five prior R4 paths are unchanged. No path was removed or restored.

|Changed path|Before SHA-256|After SHA-256|
|---|---|---|
{hashes}

The complete exact Git source diff is included as complete-source.diff,
alongside actual changed files and current bounded U2 source context.
The 4,774 other eligible source entries are unchanged. Native C/H, canonical
A22 policy/terms, R39, runtime pins, SQLite schemas, persisted layouts, Guard
SQL, Store opening, Health and other protected application areas are unchanged.

## Required ordering proofs

|Criterion|Status|Evidence|
|---|---|---|
{table}

AST proof requires the literal canonical call to be the first body statement
in BOTH entry points. In begin, every subsequent statement is identical to
the original function body; therefore all token creation and retained-slot
assignment occur only after admission. Its budget parameter is required,
with no default/caller bypass. An empty module-level registry is not a session;
no claim of zero JS allocations is made. Original post-acquisition logic,
all unrelated factory/module statements and exact Store refusal are unchanged.

The runtime profiler runs in-process, without a network listener. Across three
direct begin calls and three factory calls, zero production inherited-image
resolutions occurred. One explicit negative resolver witness AFTER those calls
calibrates the actual V8 counter: total=1, known witness=1, entry calls=0.
No module/function mock or successful canonical admission is involved.
The raw native probe is separately labeled and runs AFTER refusal measurements;
its private-peer refusal occurs after the actual native active/lost/reference
guard, confirming no retained native acquisition. Other native tests remain
honest raw negative boundaries, not evidence that native C implements A22.

No Guardian process is started by these entrypoints/tests. No claim is made
that this correction stops an already-running actor launched externally.
The real future production launcher remains a separate unqualified integration
prerequisite, not substituted by a fixture launcher.

## Focused results, reuse and preserved failures

* Approved Node26.13.0 affected maintained suite: **14 passed, 0 failed**.
* Directly affected strict TS5.9.3 noEmit roots: zero diagnostics, plus actual
  AST order/preservation checks. Node22 was tooling only.
* git diff --check: passed. No hosted CI, actor launch, SQLite open,
  native rebuild or qualification ran.
* Unchanged native helper artifact and C/H/include identities verified against
  its prior successful receipt; it was reused for the original negative N-API
  tests. No native compile/protocol/R5 batch was rerun. Actual historical
  compile/test receipts and artifacts are included, clearly labeled prior.
  The old Guardian compile is NOT promoted to a current TS-binding/qualification
  receipt. PER_CASE_RESULTS.json lists all fourteen current cases.

First run: 10 passed, 4 failed due a NEW TEST DEFECT, not production admission.
The new oracle split the message on ';', but one canonical term contains ';'.
The exact message assertion had already passed. Original terms/policy were
left unchanged; only structured-term comparison was corrected.

Second run: 13 passed, 1 failed due another NEW TEST OBSERVER DEFECT. It
unconditionally required a wholly uncalled module in V8 coverage, but it was
not reported. That absence was not taken as proof of zero calls. The final
test adds one controlled real negative witness and REQUIRES the exact counter,
so it cannot pass on absent coverage or an extra production resolution.

Both first failures, source runner versions, raw stdout/stderr, exit codes and
explicit triage records are preserved unchanged. Production code did not need
repair between attempts. Only the affected test file and directly affected TS
checks were repeated after their inputs changed. Final production/test inputs
have not changed since passing checks. A short lesson was appended to existing
ignored agent tooling memory, not application/Git source.

## Runtime, originals and cleanup

Before/after test execution, hashlib plus sha256sum verified approved Node:
`0adde40d1b7dfa57c8bc83cbc319758c3ec6ebba21363bb2fa752ea6b267ad1b`.
Approved retained support library:
`39ee6c3b4cc4ad39b797c561df097360dd4e45b6dfb78fe252910710b810e621`.
Resolved paths, ELF headers, inode/device/size and actual loaded support path
and hash are recorded. LD_LIBRARY_PATH remained command-scoped. Mapping
backing identity is NOT inferred. No runtime pin was changed.

All current runs used allowlisted credential-free child environments and
canonical random 0700 test roots. Five successful final raw-file fixtures
preserve MAIN/WAL/SHM/lock bytes and recorded identities/times across refusal.
There were zero SQLite constructor audit records, including in-memory.
Final root and both empty failed-run roots were removed with exact conditional
cleanup, never recursive unknown-object deletion or canonical capacity release.
No live database/provider/R2 access, migrations, service restart or deployment.
No current SQLite engine result is claimed from a test that opened no database.

## Remaining R4 prerequisites and gate state

The bounded ordering defect is corrected. The production chain still lacks
accepted preventive A22/whole-engine maximum-live evidence. It must continue
to refuse before acquiring any new production session through these APIs.
Actual Owner startup/runtime/image binding, trusted source topology and
quiescence/close-effects proof, same-engine Guardian-routed bounded Backup,
registered Scratch identities/page envelope, Scratch-only profile/limits/
preflight/physical comparison and independent cleanup/original verification/
terminal lease release remain unqualified connected integration work.
REMAINING_R4_PREREQUISITES.json preserves the detailed prior matrix and marks
only this ordering correction; it does not turn source construction into
acceptance. Local engineering gaps are not relabeled as external blockers.
Provider authority and operational Oracle/runtime evidence remain independent
missing inputs; no capacity receipt or readiness was fabricated.

U1=CLOSED preserved. R3/R4/R5/F02/U2=OPEN. U3/U4=INACTIVE.
Application admission=CLOSED; native materialization=REFUSED;
capacity=NOT_RESERVED; accounting.complete=false.
Positive authenticated session, R4 acceptance, integrated U2 acceptance and
Native Qualification are **NOT RUN**, never PASS.

Hosted CI for this uncommitted candidate: NOT RUN; no dispatch, retry, workflow
change or network call. No stage/commit/push/reset/restore/rebase/amend/cherry-pick,
Main promotion or Git-internals write occurred. Local refs and graph remain
identical; remote tips were not reobserved and no synchronization is claimed.

This complete bounded package contains {context} actual current U2 context
files, all changed source, full diff/before-images, exact input and preservation
manifests, all 21 path hashes, eight skill mirror hashes, raw attempts/triage,
calibrated runtime/ordering/cleanup evidence and the remaining-prerequisite matrix.
"""
put("REPORT.md",report.encode())
for n,e in after["files"].items():
 if e["kind"]=="file":assert sha((ROOT/n).read_bytes())==e["sha256"]
assert git("rev-parse","HEAD").decode().strip()==b["head_commit"]
assert sha((ROOT/".git/index").read_bytes())==b["index_sha256"]
assert sha((PRIOR/"RAHAL_P2.12_U2_R4_TRUSTED_SESSION_SOURCE_AND_EVIDENCE.zip").read_bytes())=="14bba48283cbaa9003ae9ff1f07d5fa75d82ccafbcb48f996d245f86288be216"
for p in list(OUT.glob("before-*"))+list((OUT/"before-images").rglob("*")):
 if p.is_file():p.chmod(0o444)
paths=sorted(p for p in OUT.rglob("*")if p.is_file())
for p in paths:
 if p.stat().st_size<8*1024*1024:assert not re.search(rb"\b(?:github_pat_[A-Za-z0-9_]{20,}|gh[pousr]_[A-Za-z0-9]{30,})\b",p.read_bytes())
sums={str(p.relative_to(OUT)):sha(p.read_bytes())for p in paths}
save("SHA256SUMS.json",sums)
put("SHA256SUMS","".join(f"{h}  {n}\n"for n,h in sums.items()).encode())
archive=OUT/"RAHAL_P2.12_U2_R4_EARLY_A22_ORDERING_SOURCE_AND_EVIDENCE.zip"
with zipfile.ZipFile(archive,"x",compression=zipfile.ZIP_DEFLATED,compresslevel=6)as z:
 for n in [*sums,"SHA256SUMS","SHA256SUMS.json"]:z.write(OUT/n,n)
with zipfile.ZipFile(archive)as z:
 assert z.testzip()is None
 assert all(sha(z.read(n))==h for n,h in sums.items())
delivery={"path":str(archive.relative_to(ROOT)),"bytes":archive.stat().st_size,"sha256":sha(archive.read_bytes()),
 "checksummedEntries":len(sums),"changedSourceFiles":3,"affectedTestsPassed":14,
 "entryHEAD":a["head_commit"],"exitHEAD":b["head_commit"],"R4":"OPEN","U2":"OPEN"}
save("DELIVERY.json",delivery)
print(json.dumps(delivery,indent=2))
