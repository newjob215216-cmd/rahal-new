"""Actual complete source, independently reconstructed diffs and raw evidence."""
from pathlib import Path
import ast,hashlib,json,subprocess,re,zipfile,os,shutil
ROOT=Path.cwd();E=Path(__file__).resolve().parent;OUT=E/"complete-delivery-final";OUT.mkdir(exist_ok=False)
ENTRY="800bdf2ab19e999efe856a10ee74ce811f865d87"
BASE="b67ce9af78cfbdd0c2965334c04129eee22c10cf"
P="artifacts/rahal/lib/rawEvidence/persistence/"
GIT=["git","--no-optional-locks","-c","core.fsmonitor=false","-c","core.untrackedCache=false","-c","diff.autoRefreshIndex=false"]
tree=ast.parse(Path("generated-artifacts/p212-u2-production-continuation-20261129/package.py").read_text())
for node in tree.body:
 if isinstance(node,ast.FunctionDef) and node.name in {"digest","filehash","read","put","save","git","diff","reconstruct"}:
  exec(compile(ast.Module(body=[node],type_ignores=[]),"<read-only-packaging-functions>","exec"))
before=json.loads((E/"before-source-manifest.json").read_text())["files"]
after=json.loads((E/"delivery-source-manifest.json").read_text())["files"]
b=json.loads((E/"before-identity.json").read_text());a=json.loads((E/"delivery-identity.json").read_text())
assert a["head_commit"]==b["head_commit"]==ENTRY
for key in ("branch","head_tree","parent","repository_root"):assert b[key]==a[key],key
for name in ("refs.txt","graph.txt","index-entries.bin","index-flags.txt","staged.diff"):
 assert (E/("before-"+name)).read_bytes()==(E/("delivery-"+name)).read_bytes(),name
assert not (E/"delivery-staged.diff").read_bytes()
assert not set(before)-set(after)
changed=sorted(n for n in after if before.get(n)!=after[n]);added=sorted(set(after)-set(before))
assert len(changed)==25 and len(added)==10
assert all(filehash(n)==after[n]["sha256"] for n in after)
for n in changed:
 if n not in added:
  original=git("show",ENTRY+":"+n);assert digest(original)==before[n]["sha256"]
  put("before-images/"+n,original);(OUT/"before-images"/n).chmod(0o444)
save("before-images/ABSENT.json",added)
inc=diff(ENTRY);cum=diff(BASE)
put("SOURCE_DIFF.patch",inc);put("CUMULATIVE_SOURCE_DIFF.patch",cum)
iv=reconstruct(inc,lambda n:b"" if n in added else (OUT/"before-images"/n).read_bytes())
cv=reconstruct(cum,lambda n:git("show",BASE+":"+n,allowed=(0,128)))
for n in sorted(set(re.findall(rb"^\+\+\+ b/(.+)$",cum,re.M))):
 name=n.decode();data=git("show",BASE+":"+name,allowed=(0,128))
 if data:put("before-cumulative/"+name,data)
save("DIFF_RECONSTRUCTION.json",{"incremental":iv,"cumulative":cv,"indexOrWorktreeApplied":False})
save("SOURCE_HASHES.json",after)
save("CHANGED_FILE_INVENTORY.json",[{"path":n,"before":before.get(n),"after":after[n],
 "production":n.startswith(P),"new":n in added} for n in changed])
prior=Path("generated-artifacts/p212-u2-supported-lifecycle-20261130/complete-delivery")
priorzip=prior/"RAHAL_P2.12_U2_SUPPORTED_LIFECYCLE_SOURCE_AND_CHANGE_PACKAGE.zip"
assert priorzip.stat().st_size==99768525 and filehash(priorzip)=="cbc1f22481d9fb5357a10a2ec6b5f9b90c0aa69f23c2b9782fb3b7477968d587"
assert before==json.loads((prior/"delivery-source-manifest.json").read_text())["files"]
save("BASELINE_RECONCILIATION.json",{"entry":b,"final":a,"priorPackage":{"path":str(priorzip),
 "bytes":priorzip.stat().st_size,"sha256":filehash(priorzip),"sourceManifestMatchesAll4874":True},
 "completeSourceFiles":len(after),"changed":len(changed),"added":len(added),
 "GitWriteGuard":{"exit":254,"branchCreationDenied":True,"stageCommitPushReached":False,
 "bypassAttempted":False},"refsGraphLogicalIndexAndFlagsByteIdentical":True,
 "rawIndexSHA256Before":b["index_sha256"],"rawIndexSHA256After":a["index_sha256"],
 "rawIndexBytesUnchanged":b["index_sha256"]==a["index_sha256"],
 "rawIndexDifferenceCause":"NOT_PROVEN; no raw-index restoration or internal modification attempted",
 "protectedFilesOutside25PathsUnchanged":True,"U2":"OPEN","U3":"NOT_ACTIVATED","U4":"NOT_ACTIVATED",
 "applicationAdmission":"CLOSED","nativeMaterialization":"REFUSED","capacity":"NOT_RESERVED"})
directive=Path("attached_assets/Pasted-OWNER-MASTER-ENGINEERING-EXECUTION-ORDER-PROJECT-RAHAL-_1796003079302.txt")
put("authority/ACTIVE_OWNER_DIRECTIVE.txt",directive.read_bytes())
save("authority/ACTIVE_OWNER_DIRECTIVE_SHA256.json",{"source":str(directive),"sha256":filehash(directive)})

selected=E/"selected-final-results";selected.mkdir()
groups=("source","guardian","reader","host-abi","types","node","sqlite","r39","storage","ownership",
 "mapping","provider","r5","sanitizers","threads","static")
component_rows=[]
for group in groups:
 source=E/("component-"+group+"-revision-final")/"summary.json"
 data=json.loads(source.read_text());assert data["disposition"]=="PASSED"
 target=selected/group;target.mkdir();shutil.copy2(source,target/"summary.json")
 component_rows.append({"group":group,"path":str(source),"sha256":filehash(source),
 "records":len(data["records"]),"disposition":"PASSED","qualification":False})
aggregate=subprocess.run(["python3","-B","-m","scripts.p212.verification.run","aggregate",
 "--inputs",str(selected),"--out",str(OUT/"AGGREGATE.json")],capture_output=True)
put("aggregate.stdout",aggregate.stdout);put("aggregate.stderr",aggregate.stderr);assert aggregate.returncode==0
save("TEST_AND_BUILD_RECEIPTS.json",component_rows)
failures=[]
for path in sorted(E.rglob("*.json")):
 if OUT in path.parents:continue
 try:value=json.loads(path.read_text())
 except (OSError,ValueError):continue
 if isinstance(value,dict) and (value.get("disposition") in {"FAILED","BLOCKED_OR_DRIVER_FAILURE"}
         or ("exit" in value and value["exit"] not in (0,None))):
  failures.append({"path":str(path.relative_to(E)),"sha256":filehash(path),
                   "originalDisposition":value.get("disposition"),"originalExit":value.get("exitCode",value.get("exit"))})
save("FAILED_ATTEMPT_REGISTER.json",{"receipts":failures,"classes":[
 {"issue":"Wrong-hold quarantine argument","classification":"PRODUCTION_SOURCE_DEFECT","state":"CORRECTED",
  "source":[P+"connectionHostA29.node.c",P+"nativeResourceBoundary.node.h"]},
 {"issue":"JS source regex misread as C include; incomplete generated storage facts",
  "classification":"VERIFICATION_IMPLEMENTATION_DEFECT","state":"CORRECTED","source":["scripts/p212/verification/engine.py"]},
 {"issue":"Uninitialized fixture ledger; stale holder/adapter expectations",
  "classification":"MAINTAINED_FIXTURE_DEFECT","state":"CORRECTED",
  "source":["scripts/p212/local-category-root.test.c","scripts/p212/guardian-holder-retainers.test.c","scripts/p212/recovered-holder-obligations.test.c"]},
 {"issue":"ASan inherited Node preload; development child dropped support and used historical root",
  "classification":"VERIFICATION_ENVIRONMENT_DEFECT","state":"CORRECTED",
  "source":["scripts/p212/verification/engine.py","scripts/p212/storage-catalog-recovery.node.test.ts","scripts/p212/storage-crash-worker.mjs"]},
 {"issue":"Aggregate invoked before selection directory existed","classification":"EVIDENCE_FAILURE",
  "state":"PRESERVED_AND_CORRECTED_BY_COMPLETE_16_GROUP_AGGREGATION"},
 {"issue":"Non-ASCII bytes literal in packaging script","classification":"EVIDENCE_GENERATION_SYNTAX_FAILURE","state":"CORRECTED"},
 {"issue":"False assumption that raw index hash stayed identical","classification":"PRESERVATION_EVIDENCE_FAILURE",
  "state":"NOT_RESOLVED; LOGICAL_ENTRIES_UNCHANGED; RAW_BYTE_DIFFERENCE_DISCLOSED"},
 {"issue":"Native Git ref write guard denied authorized branch creation","classification":"PLATFORM_WRITE_BOUNDARY",
  "state":"UNRESOLVED_NO_BYPASS_NO_HOSTED_RUN"}]})
model=json.loads((E/"component-source-revision-final/source-model.json").read_text())
assert len(model["runtime"]["sites"])==130 and len(model["proof"]["memory"]["terms"])==28
save("RESOURCE_MATRIX.json",model["runtime"])
save("RESOURCE_28_TERM_MATRIX.json",model["proof"])
def refresh(value):
 if isinstance(value,list):return [refresh(v) for v in value]
 if not isinstance(value,dict):return value
 result={k:refresh(v) for k,v in value.items()}
 path=value.get("path")
 if isinstance(path,str) and path in after and "sha256" in value:
  result["sha256"]=after[path]["sha256"]
  if isinstance(value.get("text"),str):
   result["lines"]=[i+1 for i,line in enumerate(Path(path).read_text().splitlines()) if value["text"] in line]
 return result
mapping={"R3-WHOLE-ENGINE":"EXTERNAL_INTERFACE_READY","OWNER-NATIVE":"EXTERNAL_INTERFACE_READY",
 "SQLITE-SUPPLIER":"EXTERNAL_INTERFACE_READY","SQLITE-PREINIT":"QUALIFICATION_EVIDENCE_REQUIRED",
 "RUNTIME-MAPPING-COW":"QUALIFICATION_EVIDENCE_REQUIRED","PROVIDER":"EXTERNAL_AUTHORITY_REQUIRED",
 "ROOT-BOOTSTRAP-SETTLEMENT":"OWNER_DECISION_REQUIRED","TEN-CATEGORY":"EXTERNAL_INTERFACE_READY",
 "PHYSICAL-CATALOG":"QUALIFICATION_EVIDENCE_REQUIRED","ANONYMOUS-MOUNT-IDENTITY":"QUALIFICATION_EVIDENCE_REQUIRED",
 "FINAL-U2":"QUALIFICATION_EVIDENCE_REQUIRED"}
rows=refresh(json.loads((prior/"RESIDUAL_DEPENDENCY_MATRIX.json").read_text()))
for row in rows:
 row["classification"]=mapping[row["id"]];row["closed"]=False
 row["currentWave"]="Original-hold quarantine corrected; current native builds and development component evidence added. No genuine supplier, authority, operational approval or gate was synthesized."
save("RESIDUAL_DEPENDENCY_MATRIX.json",rows)
for name in ("CATEGORY_LIFECYCLE_MATRIX.json","PHASE_MATRIX.json","PRODUCER_PREVENTION_MATRIX.json",
             "PRODUCTION_CONNECTION_MATRIX.json"):
 save(name,refresh(json.loads((prior/name).read_text())))
save("CURRENT_SOURCE_DEPENDENCY_STATUS.json",{"unchangedSemanticSites":130,"unchangedTerms":28,
 "sourceScopeCompleteWithoutConditions":False,"localChangesCompleted":[
 "Native Core quarantine passes an immutable original capability, not mutable supplier output.",
 "Native resource quarantine passes an isolated original reservation snapshot.",
 "Maintained fixtures use generation-owned outputs and current holder invariants.",
 "Verified development child support and private file-root are propagated without credentials.",
 "16 source-bound component entrypoints plus strict aggregation and test-only hosted workflow."],
 "stillNotImplementedOrProven":[
 "Genuine production Native Core/resource/terminal supplier bodies are not installed by this wave; weak getter refusal is not a backend.",
 "Whole-engine allocator/kernel/VM maxima and native ownership closure are not established by logical/component controls.",
 "The current historical qualification sentinel is not a complete integrated U2 acceptance runner; this development layer is not falsely promoted into one.",
 "No authenticated provider reservation/release contract or sandbox credentials/provenance were supplied.",
 "No final durable root settlement schema/authority approval, positive production session or operational Guard Oracle approval was fabricated."],
 "CI":{"classification":"EXTERNAL_AUTHORITY_REQUIRED","specificBoundary":"Workspace Git ref write guard exit 254 before staging/commit/push; REST authentication works.",
 "branch":"ci/p212-u2-validation-800bdf2a-20261130","remoteBranchExists":False,"runCount":0},
 "finalAcceptance":"NOT_RUN_INELIGIBLE_PREREQUISITES","U2":"OPEN","U3":"NOT_ACTIVATED","U4":"NOT_ACTIVATED"})
put("OWNER_DECISION_REQUIRED_ROOT_SETTLEMENT.md",(prior/"OWNER_DECISION_REQUIRED_ROOT_SETTLEMENT.md").read_bytes()+
 """\n\n## Current recommendation — NOT APPROVED / NOT IMPLEMENTED\n
Adopt an independently versioned root-settlement evidence specification under
the existing R39 authority. Preserve every A403 v2 byte and reader interpretation.
Do not introduce a second issuer or invent a new journal in this wave.
Keep the root reservation charged until both an authenticated independent native
all-holder witness and the actual provider release confirmation settle the exact
root identity. Local descriptor closure alone remains insufficient.

Approval must identify: the durable carrier and version/encoding/size bound;
epoch/namespace/generation and reservation bindings; exact dev/inode/mount and
source-plan identity; independent witness provenance; provider reservation and
release evidence; crash/replay/duplicate and UNKNOWN semantics; and accounting
of the record itself. Explicitly decide whether this is compatible with the
existing carrier or needs a separately approved successor. No accepted frozen
format, success state or reservation is changed by this recommendation.
""".encode())
security=json.loads((E/"security-results.json").read_text())
save("SECURITY_FINDINGS.json",{"dependencyAudit":security[0],"sast":security[1],"dataflow":security[2],
 "securityClean":False,"protectedHistoricalFixturesNotRewritten":True,
 "criticalPackages":["handlebars 4.7.9 (2 findings)","proxy-addr 2.0.7","tinypool 1.1.1 (2 findings)"],
 "remediationBoundary":"No global lockfile/dependency upgrade or historical evidence rewrite was silently included in this Native/verification candidate."})
put("REPORT.md",f"""# RAHAL P2.12 engineering integration — actual delivery

## Exact state
Entry/final HEAD `{ENTRY}`, parent `{a['parent']}`, branch `{a['branch']}`.
Configured origin: `{a['remotes_redacted']['origin']['fetch'][0]}`.
Source baseline: 4,874 eligible files exactly matched the previous verified
archive, SHA-256 `cbc1f22481d9fb5357a10a2ec6b5f9b90c0aa69f23c2b9782fb3b7477968d587`.
No archived source was restored. Final source count: {len(after)}.
25 changed/new paths: 5 production source/binding files, 10 maintained
fixture/worker files, 7 verification files, one new concurrency fixture,
one test-only workflow and one engineering document. Original versions of
all 15 modified files and absence records for all 10 new files are included.

## Actual connected production correction
Both actual native adapters called a pinned quarantine callback with mutable
supplier output. A callback could therefore quarantine the wrong reservation.
Before fixes, the newly strengthened Core and resource controls each aborted
on the original-hold assertion. Raw failing commands, signals and logs remain.
The Core adapter now chooses the original authenticated operation/custody
contract (or the reported partial acquisition when no authenticated original
exists), copies it privately, and calls the pinned callback with that copy.
The resource adapter likewise copies its pinned original binding. Supplier
mutation cannot replace the original hold; UNKNOWN custody remains charged.
No public ABI, journal layout or production admission semantics were weakened.

## Current-source verification
All **16** canonical local groups passed: strict Guardian/Reader/Host builds,
unmangled supplier ABI compile/link-symbol evidence, TypeScript, Node controls,
same-engine file-backed SQLite, R39 custody, canonical storage, actual holder
tables, mapping/loader negatives, provider cold replay, retained-schema R5,
ASan/UBSan, independent-ledger threads/TSan and compiler/static checks.
See TEST_AND_BUILD_RECEIPTS.json for actual per-command evidence, dependency
closures and raw exits. The populated consumer retained the exact original
130 semantic IDs (fingerprint checked) and 28 terms. Inventory/physical
accounting remain incomplete, not zero-cost and not qualified.

The new verification layer acquires only existing pinned public inputs;
verifies executable and SQLite headers; discovers actual compiler/TypeScript
dependencies; records source/runtime/compiler identities; sanitizes test
environments; retains raw output and failed attempts; and refuses invalid,
empty, null, mismatched or corrupt cache evidence. SHA-256 checks include the
original recorded raw digest, not only a replacement cache digest. Git reads
retain ordinary workspace guard context.

Fixture corrections preserve current production invariants rather than accepting
arbitrary failures: an unready reference journal remains unknown; descriptor
closure cannot settle a fabricated SHM reservation lacking its actual graph;
installed terminal adapters are not confused with absent native authority.
The current pinned Node development child receives only its verified support
library and private owned-file root, never credentials. ASan executables do not
inherit Node's library preload. All original failures remain separately recorded.

## Hosted CI — NOT RUN
The new workflow has sixteen separate matrix jobs and an aggregate job, pinned
action revisions verified through authenticated GitHub reads, read-only job
permissions, dedicated validation-branch triggers and no deployment/release.
Only logs/JSON/dependency/stack evidence is uploaded, not application binaries.
Existing workflow triggers and all twenty outgoing ancestor commits were audited.

Ordinary `git switch -c ci/p212-u2-validation-800bdf2a-20261130` was denied by the
workspace Git write guard (tool exit 254) at the new ref lock. No suggested
override, alternate index, API-created substitute commit or other workaround
was used. Staging, commit and push were never reached. Authenticated REST reads
work. Final remote evidence proves the branch is absent and has zero runs.
GitHub Main remains `f53eabb3c6a552b603d9d169a146281a765d2f86`; remote development
remains `965c5c3d323e53bf4c3f5e74ef2c9e568ad49ef5`. No synchronization claim.

Supported next publication action: use the native Replit Git pane to create that
dedicated branch from the existing HEAD, include exactly CHANGED_FILE_INVENTORY,
review the staged diff and commit/push **only** that validation branch. No Main
push or deployment is authorized by this instruction. The exact 25-path scope
and reviewed triggers are included. Hosted logs/artifacts cannot be supplied
because no hosted run exists.

## Security is not clean
Actual dependency audit found 5 critical, 25 high, 24 moderate and 12 low findings.
Critical packages include handlebars, proxy-addr and tinypool; the latter needs
a major upgrade according to the audit. SAST returned three findings in existing
historical/tooling fixtures; the privacy/dataflow scan returned zero. Original
reports are included. Global application dependency upgrades and frozen evidence
rewrites were not silently mixed into this scoped candidate.

## Remaining work and authority — no unconditional completion certificate
The eleven residual groups retain full exact source locations, missing inputs
and impacts in RESIDUAL_DEPENDENCY_MATRIX. Source hashes/locations are refreshed.
The five required classification names are used; no row is marked closed.
The genuine Core/resource/terminal suppliers remain uninstalled; source-level
interfaces and compile controls are not falsely described as production bodies.
Whole-engine VM/allocator/kernel admission and complete ownership/mapping/COW
qualification remain unproven. Provider reserve/release authority is UNKNOWN.
The final durable root evidence specification needs the precise Owner decision
in the attached record. Physical catalog component evidence is not operational
Guard Oracle approval. Development validation is not the mandatory integrated
acceptance procedure, and the old hardcoded qualification sentinel is not
misrepresented as a complete acceptance runner.

Thus there is **no** unconditional assertion that every local implementation
requirement or all eleven residual groups are complete. Missing trust inputs,
governed decisions, real native bodies and qualification evidence are stated
explicitly rather than reclassified as PASS. Final U2 acceptance was not run
under unsatisfied prerequisites. U2 remains OPEN; U3/U4 NOT ACTIVATED;
admission CLOSED, materialization REFUSED, capacity NOT_RESERVED.

## Preservation and packaging
HEAD, parent, tree, branch, logical index entries/flags, refs, graph and staged
diff are identical before/after. **Raw index bytes are NOT identical**:
before `{b['index_sha256']}`, after `{a['index_sha256']}`. All 579,162 bytes of
the recorded logical index listing and 345,184 bytes of flags listing match,
and the staged diff is empty. The cause of the raw-byte change is not proven;
no index restoration or Git-internal modification was attempted. This is
disclosed rather than described as complete index-byte preservation.
All source outside the exact 25 paths is unchanged.
Health V9/V2, Task #8, Phase 1/2, accepted/frozen layouts and historical receipts
were not modified. No provider/R2/live-database operations, migrations,
deployments, production actor launches or API restarts occurred.
The original complete source and change packages remain intact.

The ZIP contains complete current source; changed sources; exact before-images;
incremental and cumulative diffs independently reconstructed against live bytes;
hash inventories; actual new raw command logs, failures and fixed receipts;
runtime/compiler identities; matrices; workflow; SDK/header inputs and this
report. It deliberately excludes executable application candidates and mutable
test databases. No success, receipt, hosted ID, operational approval or closure
was fabricated.
""".encode())

# Add all new raw evidence without executables, SQLite databases or recursive ZIPs.
extensions={".json",".stdout",".stderr",".md",".txt",".diff",".patch",".py",".mjs",".h",".d",".su"}
for path in sorted(E.rglob("*")):
 if not path.is_file() or OUT in path.parents or "__pycache__" in path.parts:continue
 if path.suffix not in extensions and not path.name.endswith("index-entries.bin"):continue
 put("raw-evidence/"+str(path.relative_to(E)),path.read_bytes())
# Public build headers from the exact approved development inputs.
for base in (ROOT/"generated-artifacts/p212-a34/sqlite-sdk",
 ROOT/"generated-artifacts/p212-a33/runtime-recovery-public-verifier/headers/node-v26.13.0/include/node"):
 for path in sorted(base.rglob("*.h")):
  put("build-input-headers/"+str(path.relative_to(ROOT)),path.read_bytes())
archive=OUT/"RAHAL_P2.12_U2_ENGINEERING_INTEGRATION_SOURCE_AND_CHANGE_PACKAGE.zip";members={}
def add(z,path,name):
 assert name not in members
 data=Path(path).read_bytes();z.writestr(name,data);members[name]={"bytes":len(data),"sha256":digest(data)}
with zipfile.ZipFile(archive,"x",zipfile.ZIP_DEFLATED,compresslevel=6,strict_timestamps=False) as z:
 for name in sorted(after):add(z,name,"complete-source/"+name)
 for name in changed:add(z,name,"changed-source/"+name)
 for path in sorted(OUT.rglob("*")):
  if path.is_file() and path!=archive:add(z,path,str(path.relative_to(OUT)))
 z.writestr("MEMBER_SHA256.json",json.dumps(members,indent=2,sort_keys=True))
with zipfile.ZipFile(archive) as z:
 assert z.testzip() is None
 for name,meta in members.items():
  data=z.read(name);assert len(data)==meta["bytes"] and digest(data)==meta["sha256"]
delivery={"file":str(archive),"bytes":archive.stat().st_size,"sha256":filehash(archive),
 "completeSourceFiles":len(after),"changed":len(changed),"productionChanges":5,"added":len(added),
 "members":len(members)+1,"everyMemberCRCAndSHA256Verified":True,"HEAD":ENTRY,"branch":a["branch"],
 "logicalIndexAndRefsUnchanged":True,"rawIndexUnchanged":False,
 "localGroupsPassed":16,"hostedRuns":0,"securityClean":False,
 "U2":"OPEN","U3":"NOT_ACTIVATED","U4":"NOT_ACTIVATED","unconditionalAllLocalCompletionCertified":False}
save("DELIVERY.json",delivery);print(json.dumps(delivery,indent=2))
