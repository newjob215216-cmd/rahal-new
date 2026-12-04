"""Complete source and lossless evidence; no Git or source writes."""
from pathlib import Path
import ast,hashlib,json,subprocess,re,zipfile,os,shutil
ROOT=Path.cwd();E=Path(__file__).resolve().parent
OUT=E/"complete-delivery-verified";OUT.mkdir(exist_ok=False)
ENTRY="03afeb770068ef62a8e514db005bd852d50bb59e"
BASE="b67ce9af78cfbdd0c2965334c04129eee22c10cf"
P="artifacts/rahal/lib/rawEvidence/persistence/"
GIT=["git","--no-optional-locks","-c","core.fsmonitor=false","-c","core.untrackedCache=false","-c","diff.autoRefreshIndex=false"]
tree=ast.parse(Path("generated-artifacts/p212-u2-production-continuation-20261129/package.py").read_text())
for node in tree.body:
 if isinstance(node,ast.FunctionDef) and node.name in {"digest","filehash","read","put","save","git","diff"}:
  exec(compile(ast.Module(body=[node],type_ignores=[]),"<existing-read-only-packaging-functions>","exec"))
def reconstruct(patch,original):
 verified=[]
 for section in re.split(r"(?m)^diff --git ",patch.decode())[1:]:
  n=re.search(r"(?m)^\+\+\+ b/(.+)$",section).group(1)
  old=original(n).decode().splitlines(keepends=True)
  lines=section.splitlines(keepends=True);out=[];cursor=0;i=0
  while i<len(lines):
   h=re.match(r"@@ -(\d+)(?:,(\d+))? \+\d+(?:,(\d+))? @@",lines[i])
   if not h:i+=1;continue
   at=max(0,int(h[1])-1);assert at>=cursor
   out.extend(old[cursor:at]);cursor=at;i+=1;consumed=0;produced=0
   while i<len(lines) and not lines[i].startswith("@@"):
    line=lines[i];assert line[0] in " +-",(n,line)
    value=line[1:];marked=i+1<len(lines) and lines[i+1].startswith("\\ No newline")
    if marked:
     assert value.endswith("\n");value=value[:-1]
    if line[0] in " -":
     assert cursor<len(old) and old[cursor]==value,(n,cursor)
     cursor+=1;consumed+=1
    if line[0] in " +":out.append(value);produced+=1
    i+=2 if marked else 1
   assert consumed==int(h[2] or "1") and produced==int(h[3] or "1"),n
  out.extend(old[cursor:])
  assert "".join(out).encode()==Path(n).read_bytes(),n
  verified.append(n)
 return verified
before=json.loads((E/"before-source-manifest.json").read_text())["files"]
after=json.loads((E/"delivery-source-manifest.json").read_text())["files"]
b=json.loads((E/"before-identity.json").read_text());a=json.loads((E/"delivery-identity.json").read_text())
assert a["head_commit"]==b["head_commit"]==ENTRY
assert git("rev-parse","HEAD").strip().decode()==ENTRY
for key in ("branch","head_tree","parent","repository_root"):assert a[key]==b[key],key
for name in ("refs.txt","graph.txt","index-entries.bin","index-flags.txt","staged.diff"):
 assert (E/("before-"+name)).read_bytes()==(E/("delivery-"+name)).read_bytes(),name
assert not (E/"delivery-staged.diff").read_bytes()
assert not set(before)-set(after)
changed=sorted(n for n in after if before.get(n)!=after[n])
added=sorted(set(after)-set(before));modified=sorted(set(changed)-set(added))
assert (len(changed),len(added))==(47,6),(len(changed),len(added))
assert all(filehash(n)==after[n]["sha256"] for n in after)
for n in modified:
 data=git("show",ENTRY+":"+n);assert digest(data)==before[n]["sha256"]
 put("before-images/"+n,data);(OUT/"before-images"/n).chmod(0o444)
save("before-images/ABSENT.json",added)
put("SOURCE_DIFF.patch",diff(ENTRY));put("CUMULATIVE_SOURCE_DIFF.patch",diff(BASE))
inc=reconstruct((OUT/"SOURCE_DIFF.patch").read_bytes(),lambda n:b"" if n in added else (OUT/"before-images"/n).read_bytes())
cum=reconstruct((OUT/"CUMULATIVE_SOURCE_DIFF.patch").read_bytes(),lambda n:git("show",BASE+":"+n,allowed=(0,128)))
assert set(inc)==set(changed)
save("DIFF_RECONSTRUCTION.json",{"incremental":inc,"cumulative":cum,"allCurrentBytesReconstructed":True,"GitIndexOrWorktreeApplied":False})
for n in cum:
 data=git("show",BASE+":"+n,allowed=(0,128))
 if data:put("before-cumulative/"+n,data)
save("SOURCE_HASHES.json",after)
save("CHANGED_FILE_INVENTORY.json",[{"path":n,"before":before.get(n),"after":after[n],"new":n in added} for n in changed])
prior=Path("generated-artifacts/p212-u2-engineering-integration-20261130/complete-delivery-final")
assert before==json.loads((prior/"SOURCE_HASHES.json").read_text())
save("BASELINE_RECONCILIATION.json",{
 "before":b,"delivery":a,"priorSourceFiles":len(before),"completeSourceFiles":len(after),
 "priorSourceManifestMatches":True,"changedPaths":len(changed),"newPaths":len(added),
 "branchHeadParentTreeRefsGraphLogicalIndexFlagsStagedDiffPreserved":True,
 "rawIndexByteIdentityPreserved":a["index_sha256"]==b["index_sha256"],
 "rawIndexDifferenceCause":"NOT_PROVEN. Optional Git stat refresh is possible; no index restoration or internal modification attempted.",
 "GitWritesAttempted":False,"GitHubMainWrite":False,"workflowChanges":False,
 "protectedHistoricalHealthSQLGuardDefinitionsUnchanged":True,
 "maintainedLabConfigurationException":"Only remove obsolete minWorkers:1; maxWorkers:1 and existing parallelism/pools/timeouts remain unchanged.",
 "U2":"OPEN","U3":"NOT_ACTIVATED","U4":"NOT_ACTIVATED","applicationAdmission":"CLOSED",
 "nativeMaterialization":"REFUSED","capacity":"NOT_RESERVED","physicalAccountingComplete":False})
for n in modified:
 if "/health-local-lab/" in n:
  old=git("show",ENTRY+":"+n).decode()
  candidates={re.sub(r"minWorkers:\s*1,\s*","",old),
              re.sub(r",\s*minWorkers:\s*1","",old)}
  assert Path(n).read_text() in candidates,n
save("MAINTAINED_LAB_CONFIG_MIGRATION.json",{"exactRemovalOnly":True,
 "paths":[n for n in modified if "/health-local-lab/" in n],
 "reason":"Vitest 4 removed minWorkers; maximum remains exactly one; no Health test body, SQL, lock or retry changed.",
 "qualificationRun":False})
model=json.loads((E/"components-final/source/source-model.json").read_text())
assert len(model["runtime"]["sites"])==130 and len(model["proof"]["memory"]["terms"])==28
save("RESOURCE_MATRIX.json",model["runtime"]);save("RESOURCE_28_TERM_MATRIX.json",model["proof"])
def refresh(v):
 if isinstance(v,list):return [refresh(x) for x in v]
 if not isinstance(v,dict):return v
 result={k:refresh(x) for k,x in v.items()};path=v.get("path")
 if isinstance(path,str) and path in after and "sha256" in v:
  result["sha256"]=after[path]["sha256"]
  if isinstance(v.get("text"),str):result["lines"]=[i+1 for i,line in enumerate(Path(path).read_text().splitlines()) if v["text"] in line]
 return result
for name in ("CATEGORY_LIFECYCLE_MATRIX.json","PHASE_MATRIX.json","PRODUCER_PREVENTION_MATRIX.json","PRODUCTION_CONNECTION_MATRIX.json"):
 save(name,refresh(json.loads((prior/name).read_text())))
rows=refresh(json.loads((prior/"RESIDUAL_DEPENDENCY_MATRIX.json").read_text()))
for row in rows:
 row["closed"]=False
 row["currentWave"]="Current-source sixteen-group local matrix passed. Authentication quarantine and provider/witness continuity corrected. Logical controls do not supply missing physical maxima, production native implementations, independent authority or Owner decisions."
save("RESIDUAL_DEPENDENCY_MATRIX.json",rows)
put("OWNER_DECISION_REQUIRED_ROOT_SETTLEMENT.md",Path("docs/engineering/OWNER_DECISION_REQUIRED_ROOT_SETTLEMENT.md").read_bytes())
directive=Path("attached_assets/Pasted-OWNER-MASTER-EXECUTION-DIRECTIVE-PROJECT-RAHAL-P2-12-OB_1796008076761.txt")
put("authority/ACTIVE_OWNER_DIRECTIVE.txt",directive.read_bytes())
security=json.loads((E/"security-final.json").read_text())
assert all(r["status"]=="fulfilled" for r in security)
assert security[0]["value"]["metadata"]["vulnerabilities"]=={"info":0,"low":0,"moderate":0,"high":0,"critical":0}
save("SECURITY_FINDINGS.json",{"freshScans":security,"dependencyVulnerabilities":0,
 "suppressionAdded":False,"frozenFixturesModified":False,"sourceDispositions":[
 {"path":".qualification/phase4n9/observer.cjs","line":94,"classification":"FALSE_POSITIVE_AT_REPORTED_OPERATION",
  "reason":"Object.assign has a literal single own key snapshot, not attacker-controlled property keys; nesting snapshot does not merge it. Historical privileged qualification observer is not a production API entrypoint.",
  "sha256":filehash(".qualification/phase4n9/observer.cjs")},
 {"path":"docs/health-v9-native-qualification/tls-receive-harness/tls-fixture.ts","line":271,
  "classification":"FALSE_POSITIVE_AT_REPORTED_OPERATION",
  "reason":"Reported pg.Client options contain target host/port and TLS CA/rejectUnauthorized/minVersion, not a hard-coded credential. Historical diagnostic transport is explicitly redirected to loopback, not an active production client.",
  "sha256":filehash("docs/health-v9-native-qualification/tls-receive-harness/tls-fixture.ts")},
 {"path":"scripts/ci/test_triage.py","line":229,"classification":"INTENTIONAL_NEGATIVE_SECRET_REDACTION_FIXTURE",
  "reason":"Non-credential host/user/private strings are fed to triage.redact; assertions require removal. No MongoDB client or network call exists in that test.",
  "sha256":filehash("scripts/ci/test_triage.py")}],
 "riskBoundary":"All three scanner warnings remain in the raw SAST result; no scanner config or suppression changed."})
agg=json.loads((E/"final-component-aggregate.json").read_text());assert agg["engineeringChecksComplete"]
save("COMPONENT_AGGREGATE.json",agg)
failures=[]
for path in E.rglob("*.json"):
 if OUT in path.parents or any(x.startswith("package-staging") for x in path.relative_to(E).parts):continue
 try:v=json.loads(path.read_text())
 except (OSError,ValueError):continue
 if isinstance(v,dict) and (v.get("disposition") in {"FAILED","BLOCKED_OR_DRIVER_FAILURE"} or
    type(v.get("exitCode")) is int and v["exitCode"]!=0):
  failures.append({"path":str(path.relative_to(E)),"sha256":filehash(path),"disposition":v.get("disposition"),"exitCode":v.get("exitCode")})
save("FAILED_ATTEMPT_REGISTER.json",{"receipts":failures,"classifications":[
 "Negative regressions deliberately failed before fixes: native authentication custody; terminal provider mutation; executable cache reuse; analyzer syntax-only omission; corrupted-log aggregate.",
 "Package fetch refused replacing current node_modules without TTY; fresh ignored staging and complete prefetch corrected preparation without forced removal.",
 "SDK migration exposed Headers type mismatch; corrected production conversion before upload.",
 "New compatibility fixture used an unparsed Xcode project and an obsolete assumed UUID caller; corrected against actual installed Xcode 4 native crypto surface.",
 "Database-free API unit suite inherited an eager DB import; test-only forbidden connection/query mocks and explicit loopback corrected fixture isolation.",
 "New request context caused TS excess-option/generic errors; corrected structural typed context and actual Zod-only request schema contract.",
 "Vitest 4 removed minWorkers; exactly that key removed in 18 maintained lab configs, preserving maximum one worker.",
 "No prior receipt was edited or erased; negative copies are not represented as current passing acceptance.",
 "Initial diff reconstruction did not handle preserved missing final newlines in original package manifests; current parser verifies exact old/new hunk counts and unchanged EOF bytes.",
 "Control Center build first refused omitted PORT/BASE_PATH; a child-only invocation with the existing configured values passed. The stale development Vite process required one restart after module replacement.",
 "Raw index SHA changed, cause unproven; logical index entries, flags, staged diff, refs and graph remained identical."]})
save("EXTERNAL_AND_HOSTED_BOUNDARIES.json",{
 "nativeSuppliersMissing":["rahal29_governed_supplier","rahal439_resource_binding","rahal439_terminal_supplier"],
 "nativeBoundary":"EXTERNAL_INTERFACE_READY; actual governed object code and allocator/ownership provenance absent",
 "provider":"EXTERNAL_AUTHORITY_REQUIRED; actual authenticated reservation/lookup/release, trust anchors, idempotency and receipt verification absent",
 "sandboxDiscovery":json.loads((E/"integration-discovery.json").read_text()),
 "sandbox":"GitHub ready; Railway connect-only, not an authenticated approved capacity sandbox; no provider call attempted.",
 "root":"OWNER_DECISION_REQUIRED; concrete unapproved recommendation attached; no durable writer/replayer/destructor enabled.",
 "hosted":"NOT_RUN; native Git Pane interface unavailable. No guard retry, Git write or API-created commit.",
 "remote":json.loads((E/"github-references.json").read_text()),
 "remoteFinal":json.loads((E/"github-references-final.json").read_text()),
 "developmentFinal":json.loads((E/"github-verified-development-reference-final.json").read_text()),
 "formalU2Acceptance":"NOT_RUN_INELIGIBLE; operational Oracle, positive governed session, actual supplier, physical accounting and provider/Root prerequisites not proven",
 "U2":"OPEN","U3":"NOT_ACTIVATED","U4":"NOT_ACTIVATED"})
put("REPORT.md",f"""# RAHAL P2.12 — master execution source delivery

## State and source identity
Actual HEAD `{ENTRY}`, parent `{a['parent']}`, branch `{a['branch']}`.
Newest live descendant preserved; no archive restoration. {len(before)} eligible
before-files exactly reconcile the previous source delivery. {len(after)} complete
current source files, {len(modified)} modified files, {len(added)} new files.
Every changed source, full incremental/cumulative diff, immutable before-image,
absence record and hash is included. Both patches were reconstructed independently
in memory and compared against the actual current bytes, never applied to Git.

## Production and security work actually delivered
1. Native authentication now notifies the original pinned resource custodian on
   authentication failure, reentrant failure or mutation, exactly once.
2. Terminal graph continuity includes provider state/reservation: mutation during
   a terminal callback invalidates the witness and retains UNKNOWN.
3. Updated all affected source bindings without changing the 130 semantic IDs,
   28 resource terms, physical UNKNOWNs or any admission gate.
4. Dependency remediation: fresh final audit zero Critical/High/Moderate/Low
   (initially 5/25/24/12). Parent updates, targeted leaf overrides, and compatible
   peer deduplication; no forced universal update or native pin replacement.
   Actual frozen offline install succeeded after safe prefetch. Scripts did not run.
5. Google Storage Headers migration is connected to the actual upload adapter;
   existing ownership/cancellation loopback tests passed.
6. Zod 4.6.7 early-abort option is connected to actual request-validation paths.
   This is an implementation-specific source-bound option, not a universal issue
   bound or physical memory qualification. Valid arrays/coercions remain valid.
7. Vitest 4 migration removes tinypool. Exact obsolete minWorkers key removal in
   18 maintained lab configs preserves single-worker maximum, pools, test bodies,
   timeouts, SQL, locks and retry policy. No Health suite was relabeled accepted.
8. API history unit fixture explicitly forbids DB connections/queries and binds
   its HTTP listener only to loopback; no live database URL was inherited.
9. Existing generator/Prettier versions are intentionally pinned, with Zod 4 peers;
   current generated output matches isolated regeneration without rewriting Main.

## Verification framework repaired, not duplicated
Actual executable bytes participate in reuse and after-command continuity.
Only exact non-secret test overrides are accepted. Mutable SQLite/R5 controls
are never reused as qualification. Strong unmangled C ABI names are checked.
GCC analyzer now compiles an object: -fanalyzer -fsyntax-only did not run it.
Aggregation validates original raw receipt metadata, fingerprint, exit status,
reused provenance and raw stdout/stderr digests. A copied corrupt log was
accepted before the fix and refused after it; originals were untouched.
Framework module and dependency configuration inputs are source-bound.

## Actual completed checks and explicit limits
All 16 local groups passed, including actual strict C/C++ builds, public SDK ABI
controls, TS, private file-backed SQLite lifecycle, ownership, Mapping controls,
provider contract fixtures, R5, ASan/UBSan, threads and real static analysis.
These are development/component results, not a Positive Production Inspection,
whole-engine physical maxima, independent native attestation or U2 acceptance.
The full aggregate and all original stdout/stderr are included.
50 maintained API unit tests passed. New request validation, dependency migration,
Google transport tests, application/test/mobile/library typechecks and isolated
   API regeneration are recorded separately, with original failed attempts retained.
   Offline Expo web export and the location build passed. Vite build initially
   refused missing build-only PORT/BASE_PATH values in the sanitized environment;
   its corrected run uses the already-configured 5173 and / values only in the
   child process, without changing workflow or production configuration.
Fresh dependency audit: zero vulnerabilities; dataflow: zero; SAST: three raw
warnings retained with exact source-based dispositions (no suppression).

## Remaining dependencies, not unexplained local blockers
Use the populated resource (130 rows/28 terms), category, phase, producer,
production-connection and residual matrices: every claim remains tied to its
actual source and current hash. Native weak getters remain refusals, not backend
implementations. Genuine governed suppliers and independent physical all-holder
evidence are absent. Real provider reserve/release and trust provenance are absent.
The independent durable Root protocol/carrier requires Owner decision; a concrete
schema, size, identity/accounting, ordering, crashes, duplicate/lost-ACK, replay,
anti-rollback and frozen-layout compatibility recommendation is attached.
Exact Mapping backing identity, kernel COW evidence, global maxima, operational
Guard Oracle and positive production profile still require qualification.
No fake provider or Oracle approval was supplied.

## Git, hosted CI and preservation
No native Git Pane operation is exposed to this agent. Authorized validation
branch remains absent and exact-branch hosted run count is zero per fresh remote
read. No ref-write guard retry, staging, commit, push, API-created substitute
commit, deployment or release trigger occurred. GitHub Main stayed untouched.
HEAD/parent/tree/branch/refs/graph/logical-index/flags/staged diff are unchanged.
Raw index before `{b['index_sha256']}`, after `{a['index_sha256']}`:
**not byte-identical**. Cause is not proven (optional stat refresh is possible);
no index restoration or internal workaround was attempted. This discrepancy is
disclosed instead of repeating the unsupported byte-preservation claim.
No protected historical file, Guard/SQL/calculation, frozen ABI or runtime pin
was changed. Maintained test-config compatibility exception is enumerated above.
No API/native/production service restart, deployment, production migration or
live provider/data operation. The existing development Control Center preview
was restarted once after a stale removed Vite module caused HTTP 500; its public
unauthenticated landing rendered afterward. This is not signed-in UI or native
production-session verification.

**U2 OPEN; U3/U4 inactive; admission CLOSED; native materialization REFUSED;
capacity NOT_RESERVED; physical accounting incomplete.** Formal integrated U2
acceptance remains ineligible, not passed or silently skipped.
""".encode())
files={}
def add(name,path):files[name]=Path(path)
for n in after:add("complete-source/"+n,ROOT/n)
for n in changed:add("changed-source/"+n,ROOT/n)
for path in OUT.rglob("*"):
 if path.is_file():add(path.relative_to(OUT).as_posix(),path)
# No virtual-store downloads, node_modules, private DB payloads or core dumps.
allowed={".json",".stdout",".stderr",".txt",".md",".py",".mjs",".c",".patch",".diff",".d",".su",".bin",".jpg"}
for path in E.rglob("*"):
 if not path.is_file() or OUT in path.parents:continue
 parts=path.relative_to(E).parts
 if any(s.startswith("package-staging") or s in {"node_modules","node-compile-cache","cache","__pycache__"} for s in parts):continue
 if path.suffix not in allowed:continue
 add("raw-evidence/"+path.relative_to(E).as_posix(),path)
target=OUT/"RAHAL_P2.12_U2_MASTER_COMPLETION_SOURCE_AND_CHANGE_PACKAGE.zip"
members={};refs={};seen={}
with zipfile.ZipFile(target,"x",zipfile.ZIP_DEFLATED,compresslevel=9) as z:
 for name,path in sorted(files.items()):
  data=path.read_bytes();meta={"bytes":len(data),"sha256":digest(data)}
  key=(len(data),meta["sha256"])
  if name.startswith("raw-evidence/") and key in seen and not name.endswith((".stdout",".stderr",".d",".su")):
   refs[name]={"identicalMember":seen[key],**meta};continue
  z.writestr(name,data);members[name]=meta;seen.setdefault(key,name)
 for name,data in {
  "RAW_EVIDENCE_CONTENT_REFERENCES.json":json.dumps(refs,indent=2).encode(),
  "README_EVIDENCE_RECONSTRUCTION.md":b"All source, changed source, before-images, diffs and stdout/stderr are direct members. Identical raw metadata is losslessly referenced in RAW_EVIDENCE_CONTENT_REFERENCES.json. Copy the named identicalMember bytes and verify its exact byte length/SHA256. No unique raw evidence is discarded.\n"
 }.items():
  z.writestr(name,data);members[name]={"bytes":len(data),"sha256":digest(data)}
 z.writestr("MEMBER_SHA256.json",json.dumps(members,sort_keys=True,indent=2))
with zipfile.ZipFile(target) as z:
 assert z.testzip() is None
 for name,meta in members.items():
  data=z.read(name);assert len(data)==meta["bytes"] and digest(data)==meta["sha256"],name
 for name,meta in refs.items():
  data=z.read(meta["identicalMember"]);assert len(data)==meta["bytes"] and digest(data)==meta["sha256"],name
assert target.stat().st_size<=104857600,target.stat().st_size
save("DELIVERY.json",{"path":str(target),"bytes":target.stat().st_size,"sha256":filehash(target),
 "completeSourceFiles":len(after),"changedFiles":len(changed),"modifiedFiles":len(modified),
 "newFiles":len(added),"members":len(members)+1,"identicalMetadataReferences":len(refs),
 "allMembersVerified":True,"allDiffsReconstructed":True,"U2":"OPEN","U3":"NOT_ACTIVATED","U4":"NOT_ACTIVATED"})
print((OUT/"DELIVERY.json").read_text())
