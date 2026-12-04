"""Immutable source bytes and honest scoped receipts, without Git writes."""
from pathlib import Path
import ast,hashlib,json,subprocess,re,zipfile,shlex,os
ROOT=Path.cwd();OUT=Path(__file__).resolve().parent
GIT=["git","--no-optional-locks","-c","core.fsmonitor=false","-c","core.untrackedCache=false","-c","diff.autoRefreshIndex=false"]
library=Path("generated-artifacts/p212-u2-production-continuation-20261129/package.py")
exec(compile(ast.Module(body=[n for n in ast.parse(library.read_text()).body if isinstance(n,ast.FunctionDef)],type_ignores=[]),str(library),"exec"))
P="artifacts/rahal/lib/rawEvidence/persistence/"
ENTRY="3f0b69dd3019e65890d21a482f7084b14482a41b"
PARENT="dbebc64bc4fce5ce5f1cf1fb405053d38163db2c"
BASE="b67ce9af78cfbdd0c2965334c04129eee22c10cf"
bi=read("before-identity.json");ai=read("after-identity.json")
assert bi["head_commit"]==ai["head_commit"]==ENTRY and bi["parent"]==ai["parent"]==PARENT
for k in ["branch","head_tree","index_sha256","repository_root"]:assert bi[k]==ai[k],k
for n in ["refs.txt","graph.txt","index-entries.bin","index-flags.txt","staged.diff"]:
 assert (OUT/("before-"+n)).read_bytes()==(OUT/("after-"+n)).read_bytes(),n
assert not (OUT/"after-staged.diff").read_bytes()
before=read("before-source-manifest.json")["files"];after=read("after-source-manifest.json")["files"]
prior=Path("generated-artifacts/p212-u2-construction-20261129")
assert before==json.loads((prior/"after-source-manifest.json").read_text())["files"]
priorzip=prior/"RAHAL_P2.12_U2_CONSTRUCTION_SOURCE_AND_CHANGE_PACKAGE.zip"
assert priorzip.stat().st_size==5748424 and filehash(priorzip)=="2c2632cdad58ea81917f5dbc93efb2defa2b636f294993361ee509d66f898bb9"
assert not set(before)-set(after)
changed=sorted(n for n in after if after[n]!=before.get(n))
added=[n for n in changed if n not in before];modified=[n for n in changed if n in before]
assert (len(changed),len(modified),len(added))==(11,7,4),(changed,added)
assert all(n.startswith((P,"scripts/p212/")) for n in changed)
assert all(filehash(n)==after[n]["sha256"] for n in after)
for n in modified:
 b=git("show",ENTRY+":"+n);assert digest(b)==before[n]["sha256"]
 put("before-images/"+n,b);(OUT/"before-images"/n).chmod(0o444)
save("absent-before.json",added)
inc=diff(ENTRY);cum=diff(BASE)
put("SOURCE_DIFF.patch",inc);put("CUMULATIVE_FROM_APPROVED_PARENT.patch",cum)
cp=sorted(n.decode() for n in re.findall(rb"^\+\+\+ b/(.+)$",cum,re.M))
existed=set(git("ls-tree","-r","--name-only",BASE,"--",*cp).decode().splitlines())
for n in existed:put("before-approved-parent/"+n,git("show",BASE+":"+n))
assert set(reconstruct(inc,lambda n:git("show",ENTRY+":"+n) if n in before else b""))==set(changed)
assert set(reconstruct(cum,lambda n:git("show",BASE+":"+n) if n in existed else b""))==set(cp)
save("diff-reconstruction.json",{"incremental":len(changed),"cumulative":len(cp),
 "method":"Pure in-memory patch reconstruction from original bytes matched every live changed byte; no patch applied"})
save("changed-files.json",[{"path":n,"state":"ADDED" if n in added else "MODIFIED","before":before.get(n),"after":after[n]} for n in changed])
names=sorted(set(cp)|{n for n in after if n.startswith(("artifacts/rahal/lib/rawEvidence/","scripts/p212/"))}|
 {"package.json","pnpm-lock.yaml","pnpm-workspace.yaml","artifacts/rahal/package.json","artifacts/api-server/package.json","docs/authority/guardDecisionRegister.node.ts"})
for n in names:put("source/"+n,Path(n).read_bytes())
save("source-inventory.json",{"count":len(names),"files":{n:after[n] for n in names},
 "scope":"Complete relevant Raw Evidence/P2.12 source and cumulative changed source; no unrelated app, secrets, dependencies or live data"})
save("preservation.json",{"branch":bi["branch"],"HEAD":ENTRY,"parent":PARENT,"tree":bi["head_tree"],
 "indexSHA256":bi["index_sha256"],"priorZIPBytes":priorzip.stat().st_size,"priorZIPSHA256":filehash(priorzip),
 "priorSourceEntriesMatched":len(before),"eligibleEntriesAfter":len(after),"modified":len(modified),"added":len(added),"deleted":0,
 "unchangedBaselineEntries":len(before)-len(modified),"protectedDifferences":[],
 "refsGraphIndexEntriesFlagsAndStagedBytesUnchanged":True,"noGitWritesRemoteHostedCIOrPublication":True,
 "noApplicationStartupRestartOrConfigurationChanges":True,"noProductionActorsSQLiteProviderR2LiveDatabaseMigrationDeployment":True,
 "noIntegratedAcceptanceOrU3U4Activation":True,
 "historicalScope":"All eligible source/evidence entries and prior actual ZIP rehashed. Not an exhaustive rehash of every ignored historical generated output.",
 "memoryScope":"Ignored agent-methodology memory updated to preserve the bootstrap dependency/replay lesson; not an application, Git or Owner policy change."})
for n,p in [
 ("authority/current-directive.txt","attached_assets/Pasted-You-are-continuing-as-the-lead-implementation-engineer-_1795962558648.txt"),
 ("authority/controlling-plan.md","attached_assets/0_RAHAL_U2_LOCAL_GAPS_AND_EXECUTION_START_2026-11-28_1795901043801.md"),
 ("authority/replit.md","replit.md"),("authority/successor.md","docs/authority/RAHAL_P2_12_OWNER_AUTHORITY_SUCCESSOR_v1.0.md")]:
 put(n,Path(p).read_bytes())
def loc(file,anchor):
 n=P+file;text=Path(n).read_text();at=text.index(anchor)
 return {"path":n,"sha256":filehash(n),"anchor":anchor,"offset":at,"line":text[:at].count("\n")+1}
def row(item,kind,file,anchor,implemented,remaining,missing):
 return {"item":item,"classification":kind,"location":loc(file,anchor),"implemented":implemented,
 "remainingWork":remaining,"preciseMissingOwnerOrProviderInput":missing,"sourceComplete":False,"accepted":False}
matrix=[
 row("ORIGINAL_MAIN_AUTHORITY","LOCAL","originalSourceCustodyA431.node.h","static int r431_prepare",
 "Existing SCM custody retained; correlated before/after actual Owner close observations connected without retrying uncertain close.",
 "Complete positive original logical namespace, exact SQLite file/engine role and actual read-only Owner/Reader opening; Source prepare still refuses.",
 "No new broad decision requested. Accepted original-source contracts still require local positive implementation and exact backing evidence."),
 row("PROVIDER_LOCAL_JOURNAL","LOCAL_INTEGRATION_AND_EXTERNAL_PROVISIONING","providerJournalA432.node.h","static int r432_provider_store_bind",
 "Actual two-bank explicit codec, preallocated FD/object/mount/block checks, OFD locks, per-effect authorization, full write/sync/readback, authenticated load, floor and terminal descriptor custody. Preserves the existing provider state machine.",
 "Whole-engine cold-root admission and actual --recover startup must install the real backend without adopting old actor rights. Physical control-plane files remain owned by their authority, not falsely garbage-collected by closing an FD.",
 "Native authenticated pre-provisioned RecoveryMetadata pair, genuine resource/lifetime/parent authority, crypto seal/verify implementation and trust provenance, durable monotonic rollback floor and terminal/retention contract."),
 row("PROVIDER_EXTERNAL_CONTRACT","EXTERNAL","inspectionGuardianA27.node.c","rahal_provider_contract433",
 "Optional link-time private native supplier connected behind canonical resource admission; real response polling goes through original signature/outcome checks before adoption.",
 "No actual supplier is linked/configured and no external contract is invented; default production still refuses. Local allocation is not remote reservation.",
 "Actual authenticated reservation/lookup/release APIs, canonical signed formats/trust roots/key provenance, workspace/volume/lease binding, dimensions/guarantees, idempotency/reconciliation, request derivation and supported native implementation."),
 row("COLD_GUARDIAN_ENTRY","LOCAL","inspectionGuardianA27.node.c",'if(argc==3&&!strcmp(argv[1],"--recover"))',
 "R429 decoder and real file backend independently reopen the same original request; replay suppresses destructive intermediate checkpoints.",
 "Explicit Guardian cold CLI still lacks the connected pre-admitted provider store/root recovery installation. Do not reset the ledger or rewrite old PID/start/epoch to make it pass.",
 "External authenticated control-plane contract above is required for positive execution, but local cold-root/CLI construction is also unfinished."),
 row("ALL_HOLDER_TERMINAL","LOCAL_AND_KERNEL","originalSourceCustodyA431.node.h","static int r431_owner_close_event",
 "Existing Owner close interposer routes one-use serial-correlated events to actual Guardian custody; failed close retained; wrapperUnknown is deliberately never cleared from an FD event.",
 "SQLite wrapper closure, actual OFD/dup/inherited/secondary holders, VMAs, loader/DSO references and global terminal authority still incomplete.",
 "Exact all-actor/backing/kernel evidence remains required; no Owner waiver or fixture approval fabricated."),
 row("TEN_CATEGORIES","LOCAL","inspectionGuardianA27.node.c","static void engine_file_plans40",
 "Existing distinct category producers preserved; actual outer RecoveryMetadata pair now represented in the same ten-category disk consumer, without relabeling it Scratch.",
 "Finish remaining production/metadata/alias/recovery/cleanup bindings for all legitimate producers. WorkerFiles/Other remain refused without a real producer; no dummy producer added.",
 "Genuine category-specific bounded policies and authority where not provided; local integrations are not replaced with a blanket external blocker."),
 row("L6_BACKUP","LOCAL_AND_ADMISSION","productionBackupA426.node.h","static int r426_native_binding426",
 "Accepted same-engine dual-handle Backup body preserved; no copied-file replacement or second SQLite.",
 "native_binding still refuses; actual positive original MAIN/Owner/engine binding and preventive resource admission are unfinished.",
 "No invented positive ticket. Accepted architecture supplies the local construction direction; runtime/backing evidence and resource maxima still required."),
 row("RESOURCE_R3","LOCAL_AND_RUNTIME","resourceProofA34.node.ts","id:'ProviderJournalArenas'",
 "Real provider arenas in canonical native root sizeof and actual memory graph categories 0/5, all eight phases; same ten-category RecoveryMetadata consumer connected.",
 "107 reviewed sites, 1090 outside targeted review out of 1197 discovered sites. All six maxima remain null; full implicit/allocator/kernel/actor multiplicity and terminal lifetimes unproved.",
 "Actual source/toolchain/runtime/allocator/kernel evidence and legitimate admitted limits; no finite scalar or zero cost invented."),
 row("MAPPING_COW_RUNTIME","LOCAL_AND_KERNEL","inspectionGuardianA27.node.c","static int engine_admit39",
 "Canonical A22/mapping refusal retained; no unchanged UFFD probe or runtime pin change.",
 "Complete actor/loader/DSO/mm/OFD/exact backing identity and COW coverage under approved native runtime.",
 "Kernel/platform evidence for previously mismatched device/backing identity and missing COW authority; no pathname/hash substitute."),
 row("PHYSICAL_CATALOG","LOCAL_AND_APPROVAL","productionBackupA426.node.h","static int r426_backup426",
 "Physical-catalog/comparator source preserved. New real journal files/crash tests are metadata IO, not SQLite catalog acceptance.",
 "Complete positive original-to-Scratch topology/Backup/catalog, file-backed SQLite failures/recovery/owned cleanup and final independent physical Guard evidence.",
 "Exact Guard/oracle decisions and physical acceptance evidence where still missing; no positive authenticated production session was launched."),
 row("GUARD_AUTHORITY","OWNER","guardAuthority.node.ts","export",
 "Guard definitions/approval source unchanged; complete prior 76-candidate register retained with source input continuity.",
 "Outstanding original definitions/Permit naming conflict and operational approval remain unresolved.",
 "Exact outstanding Owner definition decisions/original authority and operational Guard Oracle evidence. Passing fixtures cannot supply them.")
]
save("CURRENT_CONSTRUCTION_MATRIX.json",matrix)
save("CURRENT_PRODUCTION_CALLER_CROSSWALK.json",[
 {"flow":"Canonical admission -> native supplier -> file store -> initial durable intent -> original provider send/lookup -> actual signed reply -> checkpoint -> release -> descriptor retirement",
 "locations":[loc("inspectionGuardianA27.node.c","static int engine_provider_ready427"),loc("providerJournalA432.node.h","static int r432_provider_store_bind"),
 loc("providerReservationA40.node.h","static inline int r433_provider_poll"),loc("providerJournalA432.node.h","static int r432_provider_store_close")],
 "limit":"Native supplier and whole-engine admission absent; Guardian cold CLI remains incomplete; no actual provider authority claimed."},
 {"flow":"Actual Owner close interposer -> correlated A27 channel -> Guardian source observation -> conservative retained wrapper/holder uncertainty",
 "locations":[loc("inspectionLeaseA27.node.c","int close("),loc("originalSourceCustodyA431.node.h","static int r431_owner_close_event")],
 "limit":"No actual positive Owner opened or addon loaded; wrapper/OFD/VMA/global proof not replaced by an FD-close ACK."}
])
gpath=prior/"GUARD_DECISION_REGISTER_RETAINED.json";guard=json.loads(gpath.read_text())
assert guard["total"]==76 and not guard["operationallyAccepted"] and not guard["installed"]
put("GUARD_DECISION_REGISTER_RETAINED.json",gpath.read_bytes())
save("guard-review-continuity.json",{"retainedSHA256":filehash(gpath),"total":76,
 "sourceInputDifferences":[n for n,h in guard["sourceHashes"].items() if not Path(n).is_file() or filehash(n)!=h],
 "definitionApprovalSourceUnchanged":True,"operationallyAccepted":False,
 "metadata":"Historical original packet retained, not regenerated approval or new operational authority."})
inventory=read("model-current/inventory-summary.json")
assert inventory["sites"]==1197 and inventory["semantic"]["examined"]==107
assert inventory["semantic"]["examinedAdmissible"]==0 and inventory["errors"]==[]
assert inventory["sourceSHA256"]==json.loads((OUT/"binding-current.stdout").read_text())["sourceSHA256"]
ledger=read("model-current/source-bound-resource-ledger.json")
assert ledger["memory"]["maximumBytes"] is None and ledger["disk"]["maximumBytes"] is None and not ledger["accountingComplete"]
assert len(ledger["wholeEngineSixCategoryGraph"]["categories"])==6
assert len(read("model-current/ten-category-lifecycle-matrix.json"))==10
assert before[P+"productionBackupA426.node.h"]==after[P+"productionBackupA426.node.h"]
save("all-command-receipts.json",[json.loads(p.read_text()) for p in sorted(OUT.glob("*.receipt.json"))])
save("failed-attempts.json",[{"receipt":"file-journal.receipt.json","classification":"EXTERNAL_FIXTURE_KNOWLEDGE_ERROR",
 "raw":"file-journal.stderr","exit":-6,
 "cause":"Parent fake provider knowledge retained a prior release request; it did not reflect actual child-process submission after fork.",
 "correction":"First assert independently constructed full original request equals recovered request; then seed external fake provider knowledge with that independent original. No production state/check weakened.",
 "final":"test-provider-files-current.receipt.json"},
 {"classification":"EVIDENCE_PACKAGER_SOURCE_LOCATOR_ERROR","exit":1,
 "cause":"Initial packager searched for argc==4 in the existing cold CLI; actual unchanged CLI uses argc==3. ValueError: substring not found.",
 "provenance":"Original ShellExec error retained in conversation; this record is a faithful summary, not a fabricated raw stderr file.",
 "correction":"Corrected generated evidence locator only; no production source/test or command changed."}])
save("current-results.json",{"SOURCE_COMPLETE":False,"BUILD_VERIFIED":"SCOPED_NATIVE_AND_TYPESCRIPT",
 "TEST_VERIFIED":"FOCUSED_CONTRACTS_AND_REAL_ISOLATED_METADATA_IO","UNIT_CLOSED":False,
 "U2":"OPEN","U3":"NOT_ACTIVATED","U4":"NOT_ACTIVATED","applicationAdmission":"CLOSED",
 "nativeMaterialization":"REFUSED","capacityStatus":"NOT_RESERVED","accountingComplete":False,
 "currentInputChecks":{"providerFileAssertions":418,"ownerCustodyAssertions":34,"coldHolderAssertions":13,
 "storageAssertions":79,"modelAndSemanticTests":11,"typescriptDiagnostics":0},
 "retainedSuccessfulChangedDependencyChecks":"Actual stdout and unchanged dependency hashes preserved; provider recovery 52 and provider adapter 56; no rerun of unchanged application/historical campaigns.",
 "notPerformed":["production actor launch","SQLite open","live provider/R2/database call","integrated U2 acceptance","U3/U4 activation","native qualification"]})
node=json.loads(subprocess.check_output(["node","--input-type=module","-e",
 "import fs from'node:fs';import c from'node:crypto';console.log(JSON.stringify({version:process.version,path:process.execPath,sha256:c.createHash('sha256').update(fs.readFileSync(process.execPath)).digest('hex')}))"]))
cc=Path(subprocess.check_output(["which","cc"]).decode().strip()).resolve()
save("toolchain-identities.json",{"toolingNode":node,"compiler":str(cc),"compilerSHA256":filehash(cc),
 "compilerVersion":subprocess.check_output(["cc","--version"]).decode(),
 "guardianBinarySHA256":filehash(OUT/"guardian-current"),"sourceBindingHeaderSHA256":filehash(OUT/"source-catalog-current.h"),
 "approvedNode26Executed":False,"addonLoaded":False,"nativeQualified":False})
rows="\n".join(f"| {r['item']} | {r['classification']} | `{r['location']['path']}:{r['location']['line']}` | {r['remainingWork']} | {r['preciseMissingOwnerOrProviderInput']} |" for r in matrix)
files="\n".join(f"- `{n}` — `{after[n]['sha256']}`" for n in changed)
report=f"""# RAHAL P2.12 connected U2 source construction

## Exact closure state

**SOURCE COMPLETE: NO. UNIT CLOSED: NO. U2 remains OPEN. U3/U4 remain inactive.**
The requested complete remaining U2 campaign is **not fulfilled** by this delivery.
Independent local work is still unfinished; it is not all an external blocker.
Scoped build and checks passed, not full integrated acceptance or qualification.
Application admission CLOSED, native materialization REFUSED, capacity NOT_RESERVED,
accounting incomplete; all six resource maxima remain UNKNOWN/null.

## Actual implementation

- Existing provider machine connected to a real bounded two-bank native file
  backend, original canonical receipt/signature bytes, authenticated store identity,
  immutable callback/configuration snapshots, exact FD/dev/inode/mount/mode/size and
  guest-block checks, exclusive OFD locks, per-effect permit, full write, fdatasync,
  readback and authenticated checkpoint. No environment/JS setter or path opener.
- Genuine bootstrap-cycle correction: outer pending intent cannot depend on the
  inner journal that itself requires the not-yet-existing provider grant. A private
  authenticated pre-provisioned control-plane RecoveryMetadata pair is required.
  Its actual external supplier, keys, rollback floor, resource authority and
  provider contract are NOT supplied or fabricated here. New private record codec
  version 432 does not edit frozen A403/A402/A418 definitions or historical files.
- Actual response receive path feeds original reserve/release verification and
  staging/checkpoint. Only a compiled, approved private native supplier can supply
  the missing actual provider/control-plane contract; absent supplier refuses.
- Fixed a genuine restart defect: replaying the old signed reservation during a
  pending release could persist an intermediate state that lost the release key.
  Recovery now suppresses intermediate writes and persists only the final validated
  original intent. Failed verification never renews/reissues the grant.
- Native Owner close interposer and actual Guardian observation handler exchange
  correlated one-use before/after messages using the existing transient A27 layout.
  Exactly one actual close; even EINTR is not retried. Unknown outcomes retain
  uncertainty. FD-close success does NOT clear wrapper/OFD/alias/VMA uncertainty.
- Real memory consumer now includes provider journal/reply/decoded receipt arenas
  in bootstrap and receipt/recovery/teardown categories, with conservative overlap
  in all eight phases. Same ten-category disk consumer includes outer metadata
  without pretending it uses inner Scratch topology. Unknowns remain null.

## Current verification, not gate acceptance

- Zero TypeScript diagnostics in six current direct roots and their actual source
  dependency graph; exact compiler/executable/source hashes in compile.json.
- Strict current Guardian executable and four changed-dependent native fixtures
  compiled and linked. Owner addon and Reader shared image compiled earlier in
  this wave; every actual compiler-reported dependency rehashed unchanged before
  reusing their receipts. Neither loaded/executed.
- Real isolated provider journal IO: **418** instrumented assertions. Actual child
  crash exit **73**, independent reopen, exact old-intent lookup, verified staged
  outcome recovery, torn/tampered bank fallback, monotonic floor refusal, real OFD
  contention, actual sparse/preallocation checks, real short/truncated backing,
  operation admission/acknowledgement failures and terminal descriptor custody.
  Fixture uses real local files and guest allocation ONLY. External crypto,
  metadata authority and provider responses are explicit **test adapters**.
  This is not real provider capacity, power-loss proof, SQLite or catalog acceptance.
- Changed custody **34**, cold retained-holder **13**, storage predicates **79**;
  retained local-table **25** groups shown individually, not added as unique coverage.
- Current accounting/semantic tests **11/11**, earlier changed lifecycle/runtime
  checks preserved; no unchanged broad campaign rerun. Prior provider
  recovery **52** and adapter **56** reused with exact unchanged dependencies.
- git diff --check clean. First failed fixture attempt and all successful raw logs
  retained. No failed attempt relabeled PASS. No actual Owner/Guardian/Worker,
  approved Node26 runtime, SQLite, live provider, R2 or live database was launched.

## Remaining construction/dependencies

The populated matrix gives current exact SHA-bound source locations and separates
unfinished LOCAL work from actual Owner/provider/kernel dependencies. No new broad
architecture question, roadmap, admission waiver, operational approval or finite
maximum is inferred from source progress.

| Item | Classification | Exact source | Remaining work | Missing input |
|---|---|---|---|---|
{rows}

Original MAIN positive issuer and actual Owner/Reader/Backup chain remain incomplete;
`r426_native_binding426` still refuses. Explicit cold Guardian startup is not fully
connected to the new pre-admitted provider control store/root. All-holder release,
full allocation-site accounting and physical catalog integration remain unfinished.
No integrated U2 acceptance was run because source/admission are not complete.

## Source and preservation

HEAD `{ENTRY}`; parent `{PARENT}`; branch `{bi['branch']}`.
Index SHA-256 `{bi['index_sha256']}` unchanged. Prior delivered actual ZIP
`{filehash(priorzip)}` ({priorzip.stat().st_size:,} bytes) independently rehashed;
all {len(before):,} baseline eligible entries match its final source map.
{len(modified)} modified / {len(added)} new / no deleted source paths;
all other {len(before)-len(modified):,} eligible baseline entries identical.
Refs, graph, staged bytes, index entries/flags, branch, HEAD and tree preserved.
No Git write, publication, hosted CI, API/workflow restart, configuration change,
production migration, deploy or live data access. Health V9/V2, Task8, SQL/Guard
definitions/approval files, runtime pins and frozen historical evidence unchanged.
Ignored agent-methodology memory records the non-obvious durability lesson.

{len(names)} complete relevant source/input files, {len(changed)} current changed
paths and {len(cp)} cumulative changed paths are actual ZIP contents, not links.
Full incremental/cumulative unified diffs, sealed before-images, explicit absence
records, all source hashes, raw commands/logs, runtime/toolchain identities,
populated consumer matrices, exact failure records and preservation evidence
included. Both complete diffs reconstructed in memory and matched to live bytes.

{files}
"""
put("TECHNICAL_REPORT.md",report.encode())
assert git("rev-parse","HEAD").decode().strip()==ENTRY
assert filehash(".git/index")==bi["index_sha256"]
assert git("ls-files","--stage","-z")==(OUT/"before-index-entries.bin").read_bytes()
assert not git("diff","--cached","--binary","--no-ext-diff","--no-textconv")
contents={str(p.relative_to(OUT)):{"sha256":filehash(p),"bytes":p.stat().st_size}
 for p in sorted(OUT.rglob("*")) if p.is_file() and p.suffix!=".zip" and p.name not in ["ZIP_RECEIPT.json","CONTENTS_SHA256.json"]}
save("CONTENTS_SHA256.json",contents)
zpath=OUT/"RAHAL_P2.12_U2_CONNECTED_SOURCE_AND_CHANGE_PACKAGE.zip"
with zipfile.ZipFile(zpath,"x",compression=zipfile.ZIP_DEFLATED,compresslevel=6) as z:
 for n in sorted([*contents,"CONTENTS_SHA256.json"]):z.write(OUT/n,n)
with zipfile.ZipFile(zpath) as z:
 assert z.testzip() is None
 for n,v in contents.items():assert digest(z.read(n))==v["sha256"],n
 assert all("source/"+n in z.namelist() for n in changed)
receipt={"file":str(zpath.relative_to(ROOT)),"bytes":zpath.stat().st_size,"sha256":filehash(zpath),
 "entries":len(contents)+1,"completeSourceFiles":len(names),"incrementalChangedPaths":len(changed),
 "cumulativeChangedPaths":len(cp),"HEAD":ENTRY,"parent":PARENT,"branch":bi["branch"],
 "indexSHA256":bi["index_sha256"],"SOURCE_COMPLETE":False,"UNIT_CLOSED":False,"U2":"OPEN","U3":"NOT_ACTIVATED","U4":"NOT_ACTIVATED"}
save("ZIP_RECEIPT.json",receipt);print(json.dumps(receipt,indent=2))
