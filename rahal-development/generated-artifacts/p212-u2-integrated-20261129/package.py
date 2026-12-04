"""Integrated source/evidence archive. Git is READ ONLY throughout."""
from pathlib import Path
import json,hashlib,re,subprocess,zipfile
ROOT=Path.cwd();OUT=Path(__file__).resolve().parent
ENTRY="824a3344244ea1ac205a6c2c53ebc5c04a98bb62"
PARENT="965c5c3d323e53bf4c3f5e74ef2c9e568ad49ef5"
P="artifacts/rahal/lib/rawEvidence/persistence/"
GIT=["git","--no-optional-locks","-c","core.fsmonitor=false","-c","core.untrackedCache=false","-c","diff.autoRefreshIndex=false"]
def sha(b):return hashlib.sha256(b).hexdigest()
def hashed(p):return sha(Path(p).read_bytes())
def put(n,b):
 p=OUT/n;p.parent.mkdir(parents=True,exist_ok=True)
 with p.open("xb") as f:f.write(b)
def save(n,x):put(n,(json.dumps(x,indent=2)+"\n").encode())
def load(n):return json.loads((OUT/n).read_text())
def git(*args,allowed=(0,)):
 r=subprocess.run(GIT+list(args),stdout=subprocess.PIPE,stderr=subprocess.PIPE)
 if r.returncode not in allowed:raise RuntimeError((args,r.returncode,r.stderr.decode()))
 return r.stdout
before=load("before-source-manifest.json")["files"];after=load("after-source-manifest.json")["files"]
bi=load("before-identity.json");ai=load("after-identity.json")
assert bi["head_commit"]==ai["head_commit"]==ENTRY
assert bi["parent"]==ai["parent"]=="b67ce9af78cfbdd0c2965334c04129eee22c10cf"
for k in ["branch","head_tree","index_sha256","repository_root"]:assert bi[k]==ai[k],k
for n in ["refs.txt","graph.txt","index-entries.bin","index-flags.txt","staged.diff"]:
 assert (OUT/("before-"+n)).read_bytes()==(OUT/("after-"+n)).read_bytes(),n
assert not (OUT/"before-staged.diff").read_bytes()
assert not set(before)-set(after)
changed=sorted(n for n in after if after[n]!=before.get(n))
added=[n for n in changed if n not in before];modified=[n for n in changed if n in before]
assert (len(changed),len(modified),len(added))==(18,13,5),(changed,added)
assert all(n.startswith((P,"scripts/p212/")) for n in changed)
for n in modified:
 original=git("show",ENTRY+":"+n);assert sha(original)==before[n]["sha256"]
 path=OUT/"before-images"/n
 if path.exists():assert path.read_bytes()==original
 else:put("before-images/"+n,original)
def diff(base):
 b=git("diff",base,"--binary","--full-index","--no-ext-diff","--no-textconv","--")
 for n in added:b+=git("diff","--no-index","--binary","--full-index","--no-ext-diff","--no-textconv","--","/dev/null",n,allowed=(1,))
 return b
inc=diff(ENTRY);cum=diff(PARENT)
put("SOURCE_DIFF.patch",inc);put("CUMULATIVE_FROM_APPROVED_PARENT.patch",cum)
cum_paths=sorted(n.decode() for n in re.findall(rb"^\+\+\+ b/(.+)$",cum,re.M))
existed=set(git("ls-tree","-r","--name-only",PARENT,"--",*cum_paths).decode().splitlines())
for n in existed:put("before-approved-parent/"+n,git("show",PARENT+":"+n))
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
assert reconstruct(cum,lambda n:(OUT/"before-approved-parent"/n).read_bytes() if n in existed else b"")==cum_paths
save("absent-before.json",{"entry":added,"approvedParent":[n for n in cum_paths if n not in existed]})
save("changed-files.json",[{"path":n,"change":"ADDED" if n in added else "MODIFIED",
 "before":before.get(n),"after":after[n]} for n in changed])
history=[
 ("generated-artifacts/p212-u2-l1-runtime-20261129/RAHAL_P2.12_U2_L1_RUNTIME_SOURCE_AND_CHANGE_PACKAGE.zip",
  "af4151fdf8c6d96acdf703487d86c6ce5e56825896abd2c91d7a79eb58bbbce5"),
 ("generated-artifacts/p212-u2-l1-resume-20261129/RAHAL_P2.12_U2_L1_RESUME_SOURCE_AND_CHANGE_PACKAGE.zip",
  "fd24eafe5eb49908f5dbf844d834953ce55b1af601b5f552952f6de6848ffeb6"),
 ("generated-artifacts/p212-runtime-pin-reconciliation-20261128/RAHAL_U2_RUNTIME_PIN_RECONCILIATION_SOURCE_AND_CHANGE_PACKAGE.zip",
  "dc40072e8a1a164efdb3949dbaad2c020dffdc8fb3e63cdd4a596ef722dccfdc")]
historical=[]
for n,h in history:
 assert hashed(ROOT/n)==h,n
 historical.append({"path":n,"bytes":(ROOT/n).stat().st_size,"sha256":h})
with zipfile.ZipFile(ROOT/history[0][0]) as z:
 previous=json.loads(z.read("evidence/changed-files.json"));assert len(previous)==10
 for row in previous:assert before[row["path"]]==row["after"],row["path"]
trace={"scripts/p212/guard-test-trace.node.ts":"fb80f79ff30491abffa9c120d4bb63e5b128eb28ab9b410b1f0ab2804bb9c110",
 "scripts/p212/guard-test-trace.node.test.ts":"c31163ae3d97e661b34fbf0ceffec2dcf6f6ce91663ac4c8311bb8ad92b01d02"}
for n,h in trace.items():assert hashed(ROOT/n)==h
assert load("before-skills.json")==load("after-skills.json")
save("preservation.json",{
 "entry":bi,"exit":ai,"prior10DeliveredSourceEntriesMatchedAtEntry":True,
 "historicalZIPsRehashed":historical,"allHistoricalGeneratedFilesRehashed":False,
 "branchHeadTreeIndexRawEntriesFlagsRefsFullGraphStagedDiffPreserved":True,
 "eligibleSourceFilesBefore":len(before),"eligibleSourceFilesAfter":len(after),
 "incrementalChanged":len(changed),"modified":len(modified),"added":len(added),"deleted":0,
 "unchangedEligibleEntriesMatched":all(before[n]==after[n] for n in before if n not in changed),
 "incrementalAndCumulativeDiffsIndependentlyReconstructedInMemory":True,
 "protectedHealthV9HealthV2Task8ApiMobileSchemaAndSqlChanged":False,
 "skillMirrorsUnchanged":True,"guardTraceBindings":trace,
 "gitStateWritesOrNetworkCallsPerformed":False,
 "historicalGeneratedOutputWritesPerformed":False,
 "ignoredProjectMemoryNoteUpdated":"Existing frozen-node-tooling topic: native constants are not automatically JS APIs",
 "nativeQualificationOrUnitAcceptancePerformed":False,
})
initial=load("current-command-receipts.json");corrected=load("correction-command-receipts.json")
native=load("final-native-command-receipts.json")
for r in initial:assert r["exit"]==(1 if r["name"]=="compile-only" else 0)
assert all(r["exit"]==0 for r in corrected+native)
assert load("compile-only-corrected.json")["before"]==[]
assert load("compile-only-corrected.json")["after"]==[]
assert json.loads((OUT/"source-check-a34-current.stdout").read_text())["focusedCases"]==10
assert json.loads((OUT/"source-check-a35-current.stdout").read_text())["focusedCases"]==13
assert json.loads((OUT/"native-predicates-final.stdout").read_text())["checks"]==38
assert json.loads((OUT/"storage-policy-final.stdout").read_text())["checks"]==16
proof=load("source-bound-resource-ledger.json");inv=load("inventory-summary.json")
assert proof["memory"]["maximumBytes"] is None and len(proof["memory"]["terms"])==27
assert inv["sites"]==1084 and inv["semantic"]["examined"]==61
assert json.loads((OUT/"binding-final.stdout").read_text())["sourceSHA256"]==inv["sourceSHA256"]
extra=[
 {"name":"new-boundaries-initial","command":["node","--experimental-strip-types","--test","scripts/p212/integrated-runtime-boundaries.test.mjs"],
  "exit":1,"classification":"ONE_JSON_BYTE_COMPATIBILITY_FAILURE_FIXED","cases":17,"passed":16},
 {"name":"source-check-a35-current","command":["node","--experimental-strip-types","scripts/p212/source-check-a34.ts","--a35-only"],
  "exit":0,"classification":"CHANGED_DESCRIPTOR_AND_PHASE_BRANCH_SOURCE_ONLY","cases":13},
 {"name":"export-current","command":["node","--experimental-strip-types",str(OUT/"export-evidence.mjs")],
  "exit":1,"classification":"EXPORTER_SOURCE_ANCHOR_ERROR_NOT_APPLICATION_FAILURE"},
 {"name":"export-corrected","command":["node","--experimental-strip-types",str(OUT/"export-evidence.mjs")],
  "exit":0,"classification":"PURE_RESOURCEPROOF34_AND_SOURCE_INVENTORY_EXECUTION"}]
for r in extra:
 for ext in ["stdout","stderr"]:
  p=OUT/(r["name"]+"."+ext);r[ext+"SHA256"]=hashed(p)
save("command-receipts-consolidated.json",{"initial":initial,"changedDependencyCorrection":corrected,
 "finalChangedNativeBinding":native,"additional":extra,
 "finalNativeHeaderReason":"Receipt compiler repair changed hashes in generated source-binding header; only that changed native input cohort was rebuilt, not unchanged application/qualification suites"})
save("failed-attempt-classification.json",[
 {"receipt":"new-boundaries-initial.stdout","classification":"REAL_NEW_ENCODER_BYTE_COMPATIBILITY_BUG_FIXED",
  "cause":"New encoder emitted newline as Unicode escape instead of retained JSON.stringify short escape",
  "solution":"Preserved canonical short escapes in production encoder, not a weakened test","final":"24 changed-dependency tests passed"},
 {"receipt":"compile-only.json; types-current.log","classification":"UNSUPPORTED_PUBLIC_NODE_CONSTANT_FIXED",
  "cause":"Two O_CLOEXEC accesses absent from owning Node declarations; undefined bitwise flag would silently be zero",
  "solution":"Removed unsupported JS constant without casts or invented numeric native flag; inherited-FD proof explicitly unresolved",
  "final":"Before/current scoped compilation zero diagnostics"},
 {"receipt":"export-current.stderr","classification":"EVIDENCE_EXPORT_ANCHOR_NAME_ERROR",
  "cause":"Exporter requested nonexistent r403_site_lookup; actual function is r403_site_request",
  "solution":"Corrected exporter only. Already-written valid proof files compared byte-for-byte, never overwritten",
  "final":"Complete current source ledger and matrices exported"},
 {"receipt":"tool transcript","classification":"PATCH_CONTEXT_MISMATCH_WITH_PARTIAL_SUCCESS",
  "cause":"Combined patch applied two native file changes, then failed a no-op metadata context",
  "solution":"Applied exact separately inspected metadata context; final diff reconstructed independently"},
 {"receipt":"tool transcript","classification":"READ_ONLY_LOOKUP_FAILURES",
  "cause":"Lookups for nonexisting namespaceCheckpointA423.node.h, catalog-semantic-inventory.mjs and optional prior tsconfig; no writes",
  "solution":"Used actual available exporter and source symbols; no historical source restored"},
 {"receipt":"source-check-a35-current.stderr and tooling stderr",
  "classification":"EXISTING_NODE_MODULE_FORMAT_AND_EXPERIMENTAL_SQLITE_WARNINGS",
  "cause":"Node22 syntax-detected ESM and imported builtin SQLite through pure source-check dependencies",
  "solution":"Preserved warnings; no package configuration changes, no Database connection/open, no approved runtime qualification"},
])
save("authority-reconciliation.json",[
 {"authority":"Latest Integrated L1 Completion and L2/L3 Owner directive",
  "scope":"Connected current Main-workspace U2 source construction and focused checks; no replacement roadmap",
  "baseline":"Newest live descendant retained; previous delivery is historical reference only"},
 {"authority":"Existing accepted P2.12 contracts",
  "limits":"Native EVENTS/LOGMAX/event-line ceilings and retained bounded evidence codec reused; NOT a whole-engine physical budget",
  "receiptPolicy":"No production finite policy supplied by retained launcher; no fixture/default policy or provider authority invented"},
 {"authority":"L1-L8 controlling execution plan",
  "state":"L1-L3 remain source increments; L4-L8 unresolved; L9 design-only; no later UNIT activated"},
 {"authority":"Preservation boundaries",
  "state":"No Git writes, remote/CI, config changes, API restart, Guardian/Owner launch, Store/SQLite open, provider/R2/live DB, migration or deployment"}])
source_detail="\n".join("- `"+n+"`" for n in changed)
report=f"""# RAHAL P2.12 U2 — integrated L1 / L2 / L3 source delivery

## Exact status
U1=CLOSED; U2=OPEN; U3/U4=NOT ACTIVATED. Application admission=CLOSED,
native materialization=REFUSED, capacity=NOT_RESERVED, accounting.complete=false.
This is a substantive connected source increment, NOT L1/L2/L3 completion, final
integrated U2 acceptance, native qualification or permission to activate U3.
Source-local work remains; it is not all an external-provider blocker.

## Baseline, preservation and cumulative provenance
Entry/exit HEAD `{ENTRY}`; parent `{bi['parent']}`; branch `{bi['branch']}`;
committed tree `{bi['head_tree']}`; index SHA-256 `{bi['index_sha256']}`.
{len(before)} eligible baseline source entries, {len(after)} current entries.
All 10 files from the previous delivered package matched at entry. No archived
source was restored. The source-bearing current descendant was preserved.
{len(changed)} incremental paths: {len(modified)} modified and {len(added)} new,
with no deletions. All {len(before)-len(modified)} other eligible baseline entries
matched. The complete refs, full graph, staged diff, index entries/flags and
index raw hash matched before/after. Health V9/V2, Task #8, API/mobile/schema/SQL,
workflows/configuration, runtime pins, Guard definitions/approvals and their
unchanged trace bindings were not modified. Historical ZIP rehashes and exact
source-baseline reconciliation are in preservation.json. This does not claim a
fresh hash of every historical generated file.

## Connected production changes
1. All four exported observers now own private budget and mutation/snapshot
   boundaries. Existing native ceilings are reused: 100000 events, 268435456
   encoded bytes, 65535 bytes/event, plus the retained bounded evidence codec.
   Input graphs are bounded/copied/frozen before mutation; callers cannot invoke
   the private unbudgeted methods. Repeated finish returns one immutable cached
   revision. Snapshot revisions are count-bounded; externally retained older
   results and physical allocator release remain unknown. close is NOT a
   physical release claim.
2. Mapping split/normalization, fork-copy and remap insertion bounds are checked
   before array growth. Descriptor fork/exec rejects reused table identities;
   copied exec bindings enter bounded generation history. Exact mapping
   device/backing/COW mismatch refusal remains unchanged.
3. Actual trace collector closes all observers on success/error and checks
   lineage/scope insertion bounds before growing new keys. No bootstrap/actor
   cost disappeared merely because the collector executes post-trace.
4. The retained receipt producer calls bounded policy-first input/output code.
   Input size is fstat-checked before allocation, decode and duplicate-aware
   parse; exact descriptor/file identity and EOF are rechecked. Output is a
   synchronous validating/counting pass plus fixed-chunk streaming, not a whole
   unbounded JSON string. BigInt conversion and retained JSON escaping match
   existing receipt representation. Owner-death recovery still cannot become
   inspection success. No production receipt policy is supplied by the
   retained Python launcher: its actual CLI refuses BEFORE trace/owner/output
   I/O. A shape-valid Policy argument is not proof of Owner approval, provider
   authority or application admission.
5. Runtime semantic accounting binds 61 exact creator sites across 12 source
   files. The existing resourceProof34 has a six-category producer/maximum-live
   graph referencing its SAME 27 simultaneous obligations and eight phases,
   not a new allocator/ledger. Global multiplicity, physical overhead/alignment,
   engine bytes and physical retainers remain null/unproved.
6. Native temp aliases are bounded before scanning; zero output capacity is
   refused. Actual local release rejects an in-flight copy, wrong category,
   unterminated name and inconsistent FD/LOCAL_RELEASED state before reference
   callbacks, journal, hole punch or unlink.
7. Actual metadata physical creation, checkpoint and retirement now share an
   exact reservation/object/epoch/category/token/parent/namespace/quantity/
   dimension relation. Invalid anonymous modes are refused. Local retirement
   cannot regress RELEASED/QUARANTINED/SETTLED state; anonymous shared retirement
   is SHM-specific. Legitimate SOURCE recovery control objects remain distinct.
   Unknown cold-recovery dimensions/category remain quarantined, never zero
   capacity, and terminal reuse still needs actual provider release.

## Reachability and accounting, without inflated completion
The current inventory has 1084 discovered sites: 645 source-reachable from
explicit roles and 439 unresolved (NOT proven dead/unreachable). Role-specific
import/include witnesses, lexical/class producer context and ten unresolved
graph edges are populated in the source graph and every inventory row.
Static reachability over-approximates execution; generated code, exec/dlopen,
function-level reachability and actual application wiring are not proved by it.
61 runtime sites were manually examined; 1023 lie outside that runtime review,
including the separately bound catalog analysis. Only the existing two fixed
inventory approvals remain approved. No site was auto-approved or deleted.
All six A22 terms remain mandatory; unknown maxima are null, not zero.

## Actual commands and results
- First new boundary cohort: 16/17; JSON newline byte-compatibility failure
  preserved and corrected in the encoder, not by weakening its assertion.
- Stabilized focused group: 74/74 (new observers/receipt paths, direct bypass,
  fork/exec limits, collector custody, stale/unknown source proof and mandatory
  A22 refusal).
- After the compiler-only receipt flag correction: only the 24 affected
  boundary/semantic dependencies rerun, 24/24.
- source-check-a34 actually executed: 10 source cases; its changed
  --a35-only descriptor/phase branch actually executed: 13 cases.
- resourceProof34 actually executed with complete current source groups:
  27 obligations, 8 phases, six category graph, maximum bytes=null.
- Scoped compiler: baseline 0 diagnostics; first current pass 2 unsupported
  constant diagnostics; corrected baseline/current 0/0, no suppressions or emit.
- Final changed generated native source-binding header matches current inventory
  identity `{inv['sourceSHA256']}`. Guardian and native-host syntax passed with
  -Wall/-Wextra/-Werror. Exact preprocessor dependencies and hashes retained.
- Native pure lifecycle/recovery predicates: 38 checks, 0 failures.
- Native canonical storage-site predicates: 16 checks, 0 failures.
- git diff --check passed. Complete incremental and cumulative diffs were
  independently reconstructed in memory against before-images, not Git-applied.

The native header was regenerated after the receipt compiler repair changed
source hashes; only that CHANGED native-input cohort was rebuilt. Unchanged
application/hosted CI/historical qualification suites were not rerun.
All failed receipts, warnings, exact commands and classifications remain in
the ZIP. Early native 29-check and intermediate 38-check outputs are historical
attempts, not additional independent acceptance counts.

## Runtime/toolchain identity limits
Approved Node26 and support-library current bytes were independently rehashed
with sha256sum and OpenSSL; canonical hashes matched. Node26 was NOT executed,
the support library was NOT loaded, and LD_LIBRARY_PATH/global settings were
not changed. Actual tooling used Node22. SQLite/N-API SDK inputs and exact native
dependencies were hashed; this is NOT SQLite runtime/source-ID/N-API loading or
native qualification. The A35 pure check imports the built-in SQLite module
through existing dependencies and emits its experimental warning; no database
connection/open or actor launch was performed.

## Remaining source work and required authority
The detailed matrix gives current source paths, exact anchors, lines and hashes
for L1-L9; every unresolved inventory site also has its exact source position.
- L1: complete manual semantic disposition and actual preventive allocation/
  release coverage for all reachable actors and implicit V8/native/SQLite paths,
  approved per-actor/global finite policies, alignment/overhead and physical
  all-retainer evidence. Observer logical ceilings are NOT that proof.
- Receipt: retained launcher has no approved finite policy; trusted production
  policy/controller binding remains required. Bounded filesystem output is not
  an authenticated Guardian-reserved WorkerFiles/Other producer. Existing
  canonical descriptors still identify the retained receipt module. Completing
  actual Guardian-routed output/custody and reservation is local integration
  work, not justified merely by a passing encoder test or Policy argument.
- L2: populated ten-category matrix identifies real canonical producer
  descriptors, namespaces, current source/cleanup/recovery cross-references,
  holders, transfer obligations and category-specific gaps. Bootstrap/anonymous
  SHM routes are distinct; shared named-file predicates do not prove every
  category traverses them. Full actual producer/controller/holder/terminal
  integration and end-to-end evidence remain incomplete.
- L3: positive dynamic-pool/control/topology/recovery/reuse and all-holder
  disappearance are not established by pure negative predicates. Existing
  persisted-control semantics remain governed; no new frozen layout chosen.
- L4: all-holder SHM/refcount/OFD/VMA lifecycle remains open.
- L5/L6: trusted Inspector/production-session and dual-role Owner/Backup remain
  subject to actual admission/custody and unresolved whole-engine proofs.
- L7/L8: physical Guard Catalog and mandatory integrated U2 acceptance deferred;
  75 exact operational Guard approvals and the Permit DELETE conflict remain
  Owner-governed. No operational approval was fabricated.
- External: real authenticated provider reservation/release, trust provenance,
  quantities, recovery/idempotency and exact kernel backing/COW evidence remain
  UNKNOWN/unverified. Local allocation, fsync, hole punch and unlink are not
  external capacity reservation or release.

No Guardian, Owner, production lease, Positive Authenticated Production
Inspection Session, Store/SQLite connection, provider/R2/live database call,
migration, deployment, API restart, Git write or remote/hosted CI action occurred.
U3/U4 remain inactive. No final integrated acceptance was run prematurely.

## Changed files
{source_detail}

## Archive contents
SOURCE_DIFF.patch covers all 18 changed paths; CUMULATIVE_FROM_APPROVED_PARENT.patch
covers {len(cum_paths)} paths since `{PARENT}`. Before-images, absence records,
complete source hashes/manifests, receipts, matrices, callsite crosswalk and report
are included. source/ contains the complete current Raw Evidence and scripts/p212
trees, every cumulative changed file, and relevant package inputs. This is the
complete U2 source/evidence delivery, not an unrelated full application checkout
or an archive of live databases. The whole eligible repository baseline is
hash-bound in the before/after manifests. Every ZIP member is independently
verified against CONTENTS_SHA256.json; final ZIP size/hash are in the separate
ZIP_RECEIPT.json because an archive cannot include its own final hash.
"""
put("TECHNICAL_REPORT.md",report.encode())
source_paths={n for n in after if n.startswith(("artifacts/rahal/lib/rawEvidence/","scripts/p212/"))}
source_paths.update(changed);source_paths.update(cum_paths)
source_paths.update(n for n in ["package.json","pnpm-lock.yaml","pnpm-workspace.yaml","artifacts/rahal/package.json","artifacts/rahal/tsconfig.json"] if n in after)
archive=OUT/"RAHAL_P2.12_U2_INTEGRATED_L1_L2_L3_SOURCE_AND_CHANGE_PACKAGE.zip"
entries={"source/"+n:ROOT/n for n in sorted(source_paths)}
for n in source_paths:assert hashed(ROOT/n)==after[n]["sha256"]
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
save("ZIP_RECEIPT.json",{"file":str(archive.relative_to(ROOT)),"bytes":archive.stat().st_size,
 "sha256":hashed(archive),"zipEntries":len(entries)+1,"sourceEntries":len(source_paths),
 "allMembersVerified":True,"incrementalPaths":len(changed),"cumulativePaths":len(cum_paths),
 "head":ENTRY,"parent":bi["parent"],"indexSHA256":ai["index_sha256"],
 "U2":"OPEN","U3":"NOT_ACTIVATED","U4":"NOT_ACTIVATED"})
print((OUT/"ZIP_RECEIPT.json").read_text())
