"""Complete current U2 source delivery; all writes remain in this new directory."""
from pathlib import Path
import collections,hashlib,json,re,subprocess,zipfile
ROOT=Path.cwd()
OUT=Path(__file__).resolve().parent
P="artifacts/rahal/lib/rawEvidence/persistence/"
ENTRY="b67ce9af78cfbdd0c2965334c04129eee22c10cf"
PARENT="965c5c3d323e53bf4c3f5e74ef2c9e568ad49ef5"
GIT=["git","--no-optional-locks","-c","core.fsmonitor=false","-c","core.untrackedCache=false","-c","diff.autoRefreshIndex=false"]
def sha(b):return hashlib.sha256(b).hexdigest()
def hashed(p):return sha(Path(p).read_bytes())
def git(*args,allowed=(0,)):
 r=subprocess.run(GIT+list(args),stdout=subprocess.PIPE,stderr=subprocess.PIPE)
 if r.returncode not in allowed:raise RuntimeError((args,r.returncode,r.stderr.decode()))
 return r.stdout
def put(n,b):
 p=OUT/n;p.parent.mkdir(parents=True,exist_ok=True)
 with p.open("xb") as f:f.write(b)
def save(n,x):put(n,(json.dumps(x,indent=2)+"\n").encode())
def load(n):return json.loads((OUT/n).read_text())
before=load("before-source-manifest.json")["files"]
after=load("after-source-manifest.json")["files"]
bi=load("before-identity.json");ai=load("after-identity.json")
assert bi["head_commit"]==ai["head_commit"]==ENTRY
assert bi["parent"]==ai["parent"]=="736db84ec966e9cbf286a484809f064dd0292eaa"
for key in ["branch","head_tree","index_sha256","repository_root"]:assert bi[key]==ai[key],key
for name in ["refs.txt","graph.txt","index-entries.bin","index-flags.txt","staged.diff"]:
 assert (OUT/("before-"+name)).read_bytes()==(OUT/("after-"+name)).read_bytes(),name
assert not (OUT/"before-staged.diff").read_bytes()
deleted=sorted(set(before)-set(after));assert not deleted
changed=sorted(n for n in after if after[n]!=before.get(n))
added=[n for n in changed if n not in before];modified=[n for n in changed if n in before]
assert len(changed)==10 and len(added)==4 and len(modified)==6,(changed,added)
for n in modified:
 original=git("show",ENTRY+":"+n)
 assert sha(original)==before[n]["sha256"]
 path=OUT/"before-images"/n
 if path.exists():assert path.read_bytes()==original
 else:put("before-images/"+n,original)
def diff(base):
 data=git("diff",base,"--binary","--full-index","--no-ext-diff","--no-textconv","--")
 for n in added:
  data+=git("diff","--no-index","--binary","--full-index","--no-ext-diff","--no-textconv",
   "--","/dev/null",n,allowed=(1,))
 return data
inc=diff(ENTRY);cumulative=diff(PARENT)
put("SOURCE_DIFF.patch",inc);put("CUMULATIVE_FROM_APPROVED_PARENT.patch",cumulative)
cumulative_paths=sorted(n.decode() for n in re.findall(rb"^\+\+\+ b/(.+)$",cumulative,re.M))
exists=set(git("ls-tree","-r","--name-only",PARENT,"--",*cumulative_paths).decode().splitlines())
for n in exists:put("before-approved-parent/"+n,git("show",PARENT+":"+n))
def reconstruct(patch,original):
 verified=[]
 for section in re.split(r"(?m)^diff --git ",patch.decode())[1:]:
  n=re.search(r"(?m)^\+\+\+ b/(.+)$",section).group(1)
  old=original(n).decode().splitlines(keepends=True)
  lines=section.splitlines(keepends=True);out=[];cursor=0;i=0
  while i<len(lines):
   h=re.match(r"@@ -(\d+)(?:,\d+)? \+\d+(?:,\d+)? @@",lines[i])
   if not h:i+=1;continue
   at=max(0,int(h[1])-1);assert at>=cursor
   out.extend(old[cursor:at]);cursor=at;i+=1
   while i<len(lines) and not lines[i].startswith("@@"):
    line=lines[i]
    if line.startswith((" ","-")):
     assert cursor<len(old) and old[cursor]==line[1:],(n,cursor)
     if line.startswith(" "):out.append(line[1:])
     cursor+=1
    elif line.startswith("+"):out.append(line[1:])
    else:raise AssertionError((n,line))
    i+=1
  out.extend(old[cursor:]);assert "".join(out).encode()==(ROOT/n).read_bytes(),n
  verified.append(n)
 return sorted(verified)
assert reconstruct(inc,lambda n:(OUT/"before-images"/n).read_bytes() if n in before else b"")==changed
assert reconstruct(cumulative,lambda n:(OUT/"before-approved-parent"/n).read_bytes() if n in exists else b"")==cumulative_paths
git("diff","--check")
save("absent-before.json",{"entry":added,"approvedParent":[n for n in cumulative_paths if n not in exists]})
save("changed-files.json",[{"path":n,"change":"ADDED" if n in added else "MODIFIED","before":before.get(n),"after":after[n]} for n in changed])
prior=ROOT/"generated-artifacts/p212-u2-l1-resume-20261129/RAHAL_P2.12_U2_L1_RESUME_SOURCE_AND_CHANGE_PACKAGE.zip"
assert hashed(prior)=="fd24eafe5eb49908f5dbf844d834953ce55b1af601b5f552952f6de6848ffeb6"
with zipfile.ZipFile(prior) as z:
 previous=json.loads(z.read("evidence/changed-files.json"))
 assert len(previous)==13
 for row in previous:assert before[row["path"]]==row["after"],row["path"]
runtime=ROOT/"generated-artifacts/p212-runtime-pin-reconciliation-20261128/RAHAL_U2_RUNTIME_PIN_RECONCILIATION_SOURCE_AND_CHANGE_PACKAGE.zip"
assert hashed(runtime)=="dc40072e8a1a164efdb3949dbaad2c020dffdc8fb3e63cdd4a596ef722dccfdc"
traces={"scripts/p212/guard-test-trace.node.ts":"fb80f79ff30491abffa9c120d4bb63e5b128eb28ab9b410b1f0ab2804bb9c110",
 "scripts/p212/guard-test-trace.node.test.ts":"c31163ae3d97e661b34fbf0ceffec2dcf6f6ce91663ac4c8311bb8ad92b01d02"}
for n,h in traces.items():assert hashed(ROOT/n)==h
save("preservation.json",{
 "entry":bi,"exit":ai,"all13AcceptedSourceEntriesMatchedAtEntry":True,
 "historicalPackageSHA256":hashed(prior),"runtimePinPackageSHA256":hashed(runtime),
 "branchHeadTreeIndexBytesAndEntriesPreserved":True,"refsFullGraphIndexFlagsStagedDiffPreserved":True,
 "eligibleSourceFilesBefore":len(before),"eligibleSourceFilesAfter":len(after),"changed":len(changed),
 "modified":len(modified),"added":len(added),"deleted":0,
 "unchangedEligibleEntriesMatched":all(before[n]==after[n] for n in before if n not in changed),
 "incrementalAndCumulativeDiffsReconstructedInMemory":True,"guardTraceBindings":traces,
 "sourceSkillMirrorsMatched":load("after-skills.json")==load("before-skills.json"),
 "gitWritesOrRemoteCalls":False,"actorsSQLiteOpensProviderCallsOrQualification":False,
 "historicalEvidencePreservation":"Only this new generated directory was written; prior delivered ZIPs rehashed; not every old generated artifact rehashed"})
inventory=load("semantic-inventory.json");ledger=load("source-bound-resource-ledger.json")
save("resource-matrix.json",{"runtime":ledger["runtimeSemanticAllocation"],"catalog":ledger["catalogSemanticAllocation"],
 "wholeEngineMemory":ledger["memory"],"discoveredSites":len(inventory["sites"]),
 "sourceBindings":len(inventory["bindings"]),"semanticCounts":inventory["semanticCounts"],
 "inventoryReasonCounts":dict(collections.Counter(r["reason"] for r in inventory["sites"])),
 "maximumEngineBytes":None,"accountingComplete":False})
def location(n,text):
 s=(ROOT/n).read_text();at=s.index(text)
 return {"path":n,"line":s[:at].count("\n")+1,"symbol":text,"sha256":hashed(ROOT/n)}
old_matrix=json.loads((prior.parent/"remaining-dependency-matrix.json").read_text())
for row in old_matrix:
 for ref in row["sources"]:
  n=ref["path"];ref.update(location(n,ref["symbol"]))
 if row["item"]=="L1":
  row["sources"] += [location(P+"runtimeAllocationProof.node.ts","export function runtimeAllocationProof"),
    location(P+"runtimeReceiptA29.node.ts","const runtime=collectCurrentRuntime28")]
  row["remainingRequirement"]=(
   "45 runtime/Supervisor creator sites now have exact-source semantic review, all unbounded and not approved. "
   f"Current inventory has {len(inventory['sites'])} sites, 37 bindings, two fixed allowlist matches, "
   f"{inventory['semanticCounts']['outsideRuntimeReview']} outside this runtime review. "
   "Catalog's 13 selected semantic sites remain a separate slice, not extra inventory approvals. "
   "Review remaining creators plus implicit JS/native/kernel allocation paths and actual Worker/Supervisor overlap. "
   "Implement preventive actor/global budgets, complete six mandatory terms, alignment/allocator overhead and terminal retainer proof. "
   "Owner receipt readFileSync/JSON.parse and result serialization remain locally unbounded; connect a trusted source-bound "
   "receipt budget/reader/encoder from the existing policy before those effects. No invented default budget. "
   "Direct exported observer calls lack the collector's event-count cap; old tables, finish snapshots and teardown still coexist.")
 row["gateAccepted"]=False
save("remaining-dependency-matrix.json",old_matrix)
# Preserve unchanged ten-category evidence; validate its original source identities.
category=json.loads((prior.parent/"ten-category-catalog-matrix.json").read_text())
for row in category:assert hashed(ROOT/row["source"]["path"])==row["source"]["sha256"]
save("ten-category-catalog-matrix.json",category)
save("authority-reconciliation.json",[
 {"requirement":"Continue L1 from accepted 13-file increment","authority":"2026-11-29 current uploaded Owner directive",
  "permitted":"Sequential production changes, semantic source review, focused regressions and scoped compile",
  "unresolved":"Whole-engine bounds and remaining U2 source work","consequence":"No A22 admission or gate closure"},
 {"requirement":"L2-L8 predecessor order","authority":"RAHAL U2 LOCAL GAPS AND EXECUTION START 2026-11-28",
  "permitted":"Continue existing plan; preserve accepted L2/L3 changes","unresolved":"L1 remains incomplete",
  "consequence":"No final integrated acceptance, U3/U4 inactive"},
 {"requirement":"No Git writes or launch/production operations","authority":"Latest continuation Boundaries",
  "permitted":"Read-only local Git and pure source checks only","unresolved":None,"consequence":"No publication or remote audit claimed"}])
save("failed-attempt-classification.json",[
 {"receipt":"runtime-before.tap","classification":"EXPECTED_PRE_IMPLEMENTATION_REGRESSION",
  "observed":"10 cases: 3 passed, 7 failed; early FD custody, post-mutation cap and generation overflow"},
 {"receipt":"receipt-before.tap","classification":"EXPECTED_PRE_IMPLEMENTATION_REGRESSION",
  "observed":"13 cases: 10 passed, 3 failed; operation kind validated after collection"},
 {"receipt":"focused-current.stdout","classification":"CONFIRMED_MAINTAINED_FIXTURE_CONTRACT_MISMATCH",
  "observed":"56 cases: 31 passed, 25 failed; see exact unchanged production predicate binding in lineage-failure-triage.json"},
 {"receipt":"lineage-repair.stdout","classification":"CURRENT_CHANGED_DEPENDENCY_REGRESSION",
  "observed":"27 passed; scope assertions retained and missing/contradictory native lineage refusal added"},
 {"receipt":"tool transcript export invocation","classification":"EVIDENCE_EXPORT_INPUT_OMISSION",
  "observed":"First pure ledger export omitted catalogColumnAttributes text and refused with A34_CATALOG_SOURCE_INPUT; corrected exporter loads all maintained binding groups. No source or guard weakened."},
 {"receipt":"tool transcript read-only lookup","classification":"READ_ONLY_LOOKUP_FAILURE",
  "observed":"No resourceProofA34.node.test.ts existed; located maintained source-check-a34.ts without creating or restoring source"},
 {"receipt":"focused-current.stdout and export-current.stderr","classification":"EXISTING_TOOLING_MODULE_FORMAT_WARNING",
  "observed":"Node22 syntax-detected ESM; no package/runtime configuration change"},
])
# Reuse historical runtime identity observations explicitly, never call them current execution.
identity=prior.parent/"runtime-and-header-identities.json"
if identity.exists():
 save("retained-runtime-identities.json",{"provenance":"Copied read-only from accepted previous source delivery; not re-executed or requalified",
  "originalSHA256":hashed(identity),"record":json.loads(identity.read_text()),
  "currentLoadedSupportPathObserved":False,"sqliteOrNapiExecutionPerformed":False})
put("authority/controlling-plan.md",(ROOT/"attached_assets/0_RAHAL_U2_LOCAL_GAPS_AND_EXECUTION_START_2026-11-28_1795901043801.md").read_bytes())
report=f"""# RAHAL U2 L1 runtime/actor semantic continuation

## Status (separate claims)
- SOURCE COMPLETE: **NO**. This delivery is a connected source increment, not L1 or L1-L8 completion.
- BUILD VERIFIED: **scoped TypeScript only**, baseline 0/current 0 diagnostics. Ten changed source files parsed without syntax diagnostics. No native/runtime build or launch.
- TEST VERIFIED: **30 current focused cases passed**, plus **27 repaired maintained collector cases passed**. These are 57 distinct current cases across separate receipts, NOT a claim that the original failing 56-case command passed. No integrated acceptance.
- UNIT CLOSED: **NO**. U1 CLOSED, U2 OPEN, U3/U4 NOT ACTIVATED.
- applicationAdmission=CLOSED; nativeMaterialization=REFUSED; capacityStatus=NOT_RESERVED; accounting.complete=false.

## Baseline reconciliation and authority
Latest Owner continuation accepts the prior 13-file increment, not gate closure.
Live entry is its direct descendant `{ENTRY}`, parent `{bi['parent']}`. It was clean
at capture and contains all 13 prior final source hashes. No archived source was restored.
Branch `{bi['branch']}`, tree `{bi['head_tree']}`, index `{bi['index_sha256']}` stayed exact.
The current source manifest has {len(after)} eligible entries ({len(before)} at entry).
Eight canonical skills/mirrors matched. Selected authority, baseline-integrity,
development-loop, U2 construction, gate grouping and independent evidence review;
CI/triage procedures were read for the plan and failures, not as CI execution authority.

## Connected production changes
1. `runtimeClosureA28.node.ts`: finish fallible Buffer/hash/observer/decoder setup
   before opening the owned trace FD. The successful open immediately enters try/finally.
   No formerly unguarded setup failure can leave that FD owned. This does not prove
   physical kernel/OFD or JS/native allocator release.
2. `mappingEvidenceA33.node.ts`: enforce the existing 100000-key history ceiling before
   inserting a generation or creating its descriptor table; refuse non-safe-integer
   generation increments before mutation. Existing keys still advance at capacity.
   Mapping predicates/device-mismatch refusal and physical-release=false are unchanged.
3. `runtimeReceiptA29.node.ts`: validate the allowed operation kind before collector
   invocation or file reads. Unbounded Owner JSON read/parse/serialization remains an
   explicit LOCAL source obligation, not an alleged external-only blocker.
4. `runtimeAllocationProof.node.ts`: examine 45 explicit creators across actual
   collector, descriptor/mapping, controlled transport, native supplemental consumers,
   dedicated qualification supervisor and receipt entrypoint. Seven exact file hashes,
   source symbols/anchors/positions, actor/image uncertainty, resource kind, per-producer
   count/payload facts, retained edges, lifetime/overlap and all six A22 categories.
   Class field initializers are per observer instance even where the old scanner's
   lexical producer says `<module>`. No hash/name-only row becomes an approval.
5. `resourceProofA34.node.ts`: consume the runtime semantic model alongside the Catalog
   model, and conservatively include four previously implicit whole-engine obligations:
   post-trace receipt graph, observer finish snapshots, Supervisor/child pipes/buffers
   and trace-descriptor kernel state. All phases coexist, maxima and overhead stay null.
   The maintained source-check matrix expectation now includes 27 terms × 8 phases;
   that multi-purpose historical check was not executed.
6. `runtime-semantic-inventory.mjs`: exact SHA/position/line/site join to the maintained
   creator inventory. Current total {len(inventory['sites'])}, 37 source bindings,
   45 semantically examined/unbounded rows, 2 unchanged fixed approvals,
   {sum(s['reason']=='UNREVIEWED_SITE' for s in inventory['sites'])} UNREVIEWED_SITE
   allocation-approval dispositions. {inventory['semanticCounts']['outsideRuntimeReview']}
   rows lie outside the 45-site runtime review, including the pre-existing fixed
   approvals and separate selected Catalog slice. These counts are intentionally not added together
   as an approval or whole-engine semantic-completion claim.

## Failures and focused verification
The pre-fix 10-case receipt had 7 failures. After those changes the initial 17-case
batch passed. Three new invalid-kind cases then failed before their production fix.
The later combined changed-dependency command passed 31/56 and failed 25 old A30
cases because their synthetic clone events omitted native parentMM/parentTable/flags.
The mapping observe method is byte-identical before/after; its hash and the actual
native tracer emitter are bound in `lineage-failure-triage.json`.
Only maintained fixture event rows were corrected to actual native event shape;
scope assertions and production validators were not relaxed. A new missing/contradictory
lineage negative case was added. All 27 current collector cases passed in
`lineage-repair.stdout`. The other 30 passing cases were not pointlessly rerun.
Original failures stay present and are never relabelled PASS.

Scoped TypeScript 0/0 and ten syntax parses passed. No emit files or analyzed producer
imports. Tooling Node22 is NOT frozen Node qualification. `git diff --check` is clean;
full incremental/cumulative patches reconstructed every resulting file in memory.
The first ledger export was refused for omitted comparator-helper source text; the
fixed exporter loads all current binding groups without changing any accepted pins.
All relevant raw receipts and exact source/input manifests are packaged.

## Remaining local and external dependencies
`remaining-dependency-matrix.json` carries all L1-L9 rows and exact source locations.
L1 still needs the rest of the semantic creator review, implicit runtime/library/kernel
effects, real production actor/global preventive policies, allocator/alignment costs,
simultaneous Node/SQLite/Worker/Supervisor/loader graphs and terminal physical retainer
proof. An observer's local event/Map/payload ceiling is not whole-engine admission.
Unbounded owner-receipt input/output and standalone observer lifetime remain local work.
L2-L8 are not declared complete: ten-category producer/lifecycle integration, dynamic
metadata topology/recovery, all-holder SHM release, trusted Inspector, dual-role Backup,
remaining physical-catalog qualification and exact Guard decisions remain open.
The previous L2/L3 source improvements and unchanged receipts were preserved.

External/Owner items remain separate: authenticated provider reservation/release/trust
and recovery/idempotency contract; exact kernel mapping/backing/COW evidence; 75 exact
Guard approvals and Permit DELETE conflict; specifically reviewed persisted-control
semantics. No provider receipt, Guard authority or finite unproved cost was invented.

## Package and preservation
{len(changed)} incremental files ({len(modified)} modified, {len(added)} new), full
incremental diff, {len(cumulative_paths)} cumulative paths since `{PARENT}`,
before-images, original absence records, source hashes, raw receipts and matrices.
`source/` contains COMPLETE current Raw Evidence and scripts/p212 source trees,
every incremental/cumulative changed file and relevant package inputs. It is not an
archive of the unrelated entire application or historical database/transfer binaries;
their eligible source identities remain in the complete baseline manifests.
`CONTENTS_SHA256.json` binds every archive member; separate ZIP receipt binds final size/hash.
No Git state writes, remote/CI calls, source restore, API restart, configuration change,
Store/Guardian/Owner/Worker launch, SQLite open, provider/live DB/R2 call, migration,
deployment or U3/U4 activation occurred. Prior generated artifacts were not rewritten;
the two delivered historical ZIPs were rehashed, not every old generated output.
"""
put("TECHNICAL_REPORT.md",report.encode())
source_paths={n for n in after if n.startswith(("artifacts/rahal/lib/rawEvidence/","scripts/p212/"))}
source_paths.update(changed);source_paths.update(cumulative_paths)
source_paths.update(n for n in ["package.json","pnpm-lock.yaml","pnpm-workspace.yaml","artifacts/rahal/package.json","artifacts/rahal/tsconfig.json"] if n in after)
archive=OUT/"RAHAL_P2.12_U2_L1_RUNTIME_SOURCE_AND_CHANGE_PACKAGE.zip"
entries={}
for n in sorted(source_paths):
 assert hashed(ROOT/n)==after[n]["sha256"]
 entries["source/"+n]=ROOT/n
for p in OUT.rglob("*"):
 if p.is_file() and p.name not in [archive.name,"ZIP_RECEIPT.json","CONTENTS_SHA256.json","package.stdout","package.stderr"]:
  entries["evidence/"+str(p.relative_to(OUT))]=p
content={n:{"sha256":hashed(p),"bytes":p.stat().st_size} for n,p in sorted(entries.items())}
save("CONTENTS_SHA256.json",content)
with zipfile.ZipFile(archive,"x",zipfile.ZIP_DEFLATED,compresslevel=6) as z:
 for n,p in sorted(entries.items()):z.write(p,n)
 z.write(OUT/"CONTENTS_SHA256.json","CONTENTS_SHA256.json")
with zipfile.ZipFile(archive) as z:
 assert z.testzip() is None
 assert len(z.namelist())==len(set(z.namelist()))==len(entries)+1
 for n,e in content.items():assert sha(z.read(n))==e["sha256"]
assert git("rev-parse","HEAD").decode().strip()==ENTRY
assert hashed(ROOT/".git/index")==ai["index_sha256"]
save("ZIP_RECEIPT.json",{"file":str(archive.relative_to(ROOT)),"bytes":archive.stat().st_size,"sha256":hashed(archive),
 "zipEntries":len(entries)+1,"sourceEntries":len(source_paths),"allMembersVerified":True,
 "incrementalPaths":len(changed),"cumulativePaths":len(cumulative_paths),
 "U2":"OPEN","U3":"NOT_ACTIVATED","U4":"NOT_ACTIVATED"})
print((OUT/"ZIP_RECEIPT.json").read_text())
