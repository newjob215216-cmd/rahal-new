from pathlib import Path
import ast,json,hashlib,subprocess,re,zipfile,stat,shlex,difflib,os
ROOT=Path.cwd();OUT=Path(__file__).resolve().parent
ENTRY="d84075455f9752afb34d7d312cc1552f557bcc30"
PARENT="090989d2315ed58604162f5451061242c774ab1d"
BASE="b67ce9af78cfbdd0c2965334c04129eee22c10cf"
P="artifacts/rahal/lib/rawEvidence/persistence/"
GIT=["git","--no-optional-locks","-c","core.fsmonitor=false","-c","core.untrackedCache=false","-c","diff.autoRefreshIndex=false"]
tree=ast.parse(Path("generated-artifacts/p212-u2-production-continuation-20261129/package.py").read_text())
for f in tree.body:
 if isinstance(f,ast.FunctionDef) and f.name in {"digest","filehash","read","put","save","git","diff","reconstruct"}:
  exec(compile(ast.Module(body=[f],type_ignores=[]),"<retained-read-only-functions>","exec"))
before=read("before-source-manifest.json")["files"];after=read("final-source-manifest.json")["files"]
b=read("before-identity.json");a=read("final-identity.json")
assert a["head_commit"]==b["head_commit"]==ENTRY and a["parent"]==b["parent"]==PARENT
for k in ["head_tree","branch","index_sha256","repository_root"]:assert a[k]==b[k],k
for n in ["refs.txt","graph.txt","index-entries.bin","index-flags.txt","staged.diff"]:
 assert (OUT/("before-"+n)).read_bytes()==(OUT/("final-"+n)).read_bytes(),n
assert not (OUT/"before-staged.diff").read_bytes()
old=Path("generated-artifacts/p212-u2-producer-effects-20261129/final-revision")
assert before==json.loads((old/"final-source-manifest.json").read_text())["files"]
prior=old/"RAHAL_P2.12_U2_CONNECTED_PRODUCER_EFFECTS_SOURCE_AND_CHANGE_PACKAGE.zip"
assert filehash(prior)=="8d329159143d75bd7d5d602e9b30a0b95d11b7a885b9919f0122581b5420fa9e"
changed=sorted(n for n in after if after[n]!=before.get(n));added=[n for n in changed if n not in before]
expected={P+n for n in [
 "catalogAllocationProof.node.ts","catalogReaderA28.node.c","connectionHostA29.node.c",
 "guardianHoldersA428.node.h","guardianServiceA415.node.h","inspectionGuardianA27.node.c",
 "ownedReadStatement.node.ts","privateConnectionA29.node.ts","runtimeAllocationProof.node.ts"
]}|{"scripts/p212/"+n for n in [
 "native-read-references.test.c","owned-execution-lifetimes.test.mjs",
 "reader-execution-fixture.c","session-retirement.test.c"]}
assert set(changed)==expected,(set(changed)-expected,expected-set(changed))
assert set(before)<=set(after)
for n,facts in after.items():assert filehash(n)==facts["sha256"],n
for n in changed:
 put("changed-source/"+n,Path(n).read_bytes())
 if n not in added:
  data=git("show",ENTRY+":"+n);assert digest(data)==before[n]["sha256"]
  put("before-images/"+n,data);(OUT/"before-images"/n).chmod(0o444)
save("before-images/ABSENT.json",added)
increment=diff(ENTRY);cumulative=diff(BASE)
put("INCREMENTAL_FULL.diff",increment);put("CUMULATIVE_FULL.diff",cumulative)
iv=reconstruct(increment,lambda n:b"" if n in added else (OUT/"before-images"/n).read_bytes())
cv=reconstruct(cumulative,lambda n:git("show",BASE+":"+n,allowed=(0,128)))
existed=set(git("ls-tree","-r","--name-only",BASE,"--",*cv).decode().splitlines())
for n in sorted(existed):
 put("before-cumulative/"+n,git("show",BASE+":"+n));(OUT/"before-cumulative"/n).chmod(0o444)
save("before-cumulative/ABSENT.json",sorted(set(cv)-existed))
save("DIFF_RECONSTRUCTION.json",{"method":"In-memory reconstruction; final bytes compared for every section; no git apply/index writes",
 "incremental":iv,"cumulative":cv})
save("CHANGED_FILES.json",[{"path":n,"status":"ADDED" if n in added else "MODIFIED",
 "before":before.get(n),"after":after[n]} for n in changed])
def loc(file,needle):
 path=P+file
 lines=[i+1 for i,s in enumerate(Path(path).read_text().splitlines()) if needle in s]
 assert lines,(file,needle)
 return {"path":path,"sha256":after[path]["sha256"],"lines":lines,"text":needle}
connections=[
 ("Native Reader prepare","catalogReaderA28.node.c","static int prepare_statement438",
  "All actual preflight/scalar/inventory/cursor prepares share existing owned Reader slot; partial output retained before callbacks can resume."),
 ("Native Reader execution","catalogReaderA28.node.c","static int step_statement438",
  "Exact owned statement, actual SQLite evaluation result, checked observations and post-callback poison refusal; no row after poison."),
 ("Native Reader terminal","catalogReaderA28.node.c","s->preparedStatements!=s->finalizedStatements",
  "Finish and payload retirement require balanced consumed statements; active/uncertain payload is not recycled. No R39/provider refund."),
 ("Actual private read caller","privateConnectionA29.node.ts","return executeOwnedRead29",
  "Actual private connection read uses new adapter; no test-only source switch, alternate opener, or replacement engine."),
 ("Owner read lifecycle","ownedReadStatement.node.ts","export function executeOwnedRead29",
  "Native transaction/digest before prepare, exact native statement ref through result and one close; dual failures retained."),
 ("Native host identity","connectionHostA29.node.c","static napi_value read_bind29",
  "Existing fixed context only, no second ledger; readonly authorizer list unchanged, read phases added; exact N-API identity is NOT inferred sqlite3 pointer identity."),
 ("Exact local child retirement","guardianServiceA415.node.h","static int r417_session_local_drained",
  "Actual reference/mapping/packet/observation tables checked before normal exact pidfd reap; errors/unknowns quarantine. No resource/slot refund."),
 ("Actual kernel maintenance","guardianServiceA415.node.h","if(waitid(P_PIDFD",
  "Kernel child identity, start-bound launch custody, no repeated wait/close; local drain is not fork/VMA/COW/provider proof."),
 ("Production polling","inspectionGuardianA27.node.c","!(s->identity.lifecycle&R418_ACTOR_REAPED)",
  "Already reaped session is not treated as an unexpectedly vanished live channel; primary-owner recovery remains unchanged."),
 ("Pending descriptor retirement","guardianHoldersA428.node.h","if(s->packet.fdCount)",
  "Actual SCM_RIGHTS receive workspace contributes open/unknown alias flags before reference binding, even on invalid/dead sessions."),
 ("Source resource consumers","runtimeAllocationProof.node.ts","const SPECS:",
  "130 semantic sites / 25 populated inputs, 15 additive site reviews; no scanner regeneration, allocation approval, maxima or inventory closure."),
 ("Physical allocation consumer","catalogAllocationProof.node.ts","CATALOG_ALLOCATION_BINDINGS",
  "Current Reader/private caller hashes and one inherited stale session hash reconciled; all existing refusal/order checks retained.")
]
save("PRODUCTION_CONNECTION_MATRIX.json",[{"component":n,"source":loc(f,k),"implementation":s,
 "qualified":False} for n,f,k,s in connections])
resource=[
 ("SQLite owned Reader statement",connections[0],"One actual Reader slot per extension image, all 86 project queries",
  "Prepare/step/finalize, partial prepare, reentry, metrics overflow, poison, permanent payload retirement",
  "SQLite allocator/VDBE/parser/sorter/pagecache/native/JS overlap and global multiplicity still require complete R39 admission"),
 ("Owner native strong reference",connections[5],"16 existing native contexts; 532240 bytes each, module 40 bytes (ABI observations, NOT whole-engine maxima)",
  "Before prepare -> bind actual JS statement object -> result -> exact close ack -> reference deletion",
  "Node wrapper/native ownership and frozen-runtime qualification, complete whole-actor memory and authenticated grant"),
 ("Owner JS read result",connections[4],"Existing caller; one get/all operation, result objects remain caller-owned",
  "Evaluation/close failures aggregated, prepare/bind uncertainty quarantined, GC cannot stand in for close",
  "Result arrays, strings, crypto, V8/N-API backing and physical reclamation unknown; no approved finite global byte claim"),
 ("Secondary session",connections[6],"Actual existing eight-session table, no slot recycling",
  "References/SHM/packet must already be locally drained; waitid exact child, launch pidfd and socket consumed once",
  "Normal child exit is NOT all-holder/native mapping/COW/provider or memory release"),
 ("Pending SCM_RIGHTS aliases",connections[9],"At most four observed receive descriptors per actual session workspace",
  "Open/unknown terminal flags from actual packet; pending receive descriptor survives actor reap and stays quarantined",
  "Kernel queued/fork-inherited/OFD/mapping closure remains separate qualified native authority"),
 ("Whole-engine and all-site accounting",connections[10],"130 semantic sites in this consumer, catalog consumer populated separately",
  "Source hashes/unique anchors current; complete inventory and allocation approval remain false",
  "Complete source-bound semantic inventory joins, role maxima, implicit allocations, supported allocator path, independent acceptance")
]
save("RESOURCE_MATRIX.json",[{"resource":n,"source":r[0],"sourceBinding":loc(r[1],r[2]),
 "knownScopedFact":bound,"lifetime":life,"remaining":missing,"allocationApproved":False}
 for n,r,bound,life,missing in resource])
# Preserve category producer sites, while distinguishing an enclosing
# Guardian file's new shared session poll condition from producer changes.
categories=json.loads((old/"CATEGORY_LIFECYCLE_MATRIX.json").read_text())
for row in categories:
 path=row["source"]["path"]
 if before[path]!=after[path]:
  entry=git("show",ENTRY+":"+path).decode().splitlines()
  current=Path(path).read_text().splitlines()
  mapping={}
  for block in difflib.SequenceMatcher(None,entry,current,autojunk=False).get_matching_blocks():
   for i in range(block.size):mapping[block.a+i+1]=block.b+i+1
  row["entryProducerLines"]=row["source"]["lines"]
  assert all(i in mapping for i in row["entryProducerLines"]),path
  row["source"]["lines"]=[mapping[i] for i in row["entryProducerLines"]]
  row["sourceScope"]="Exact producer source lines unchanged; enclosing Guardian file has new shared session polling integration"
 else:row["sourceScope"]="Entire producer file byte-identical to accepted entry"
 row["retainedSourceSHA256"]=after[path]["sha256"]
 row["baselineEvidence"]=row.pop("newEvidence")
 row["newEvidence"]="Current shared session/descriptor/terminal integration compiled and checked; no new positive production category invocation or reservation."
 row["currentSharedIntegration"]=loc("guardianHoldersA428.node.h","if(s->packet.fdCount)")
 row["acceptance"]="NOT_ACCEPTED; SOURCE_SCOPED_ONLY; U2_OPEN"
save("CATEGORY_LIFECYCLE_MATRIX.json",categories)
save("PHYSICAL_CATALOG_MATRIX.json",[
 {"stage":"Actual file-backed retained schema","source":loc("catalogReaderA28.node.c","static int query"),
 "evidence":"physical-86-current.stdout","result":"86 actual native queries, exact expected widths/rows; 86 owned prepares and finalizations",
 "engine":"Single SQLite API supplied by development Node extension loader; actual existing production query function, no second engine",
 "notProven":"Positive trusted Inspector/Owner/Guardian production session, approved Guard Oracle execution, physical final acceptance"},
 {"stage":"Interrupted execution and recovery","source":loc("catalogReaderA28.node.c","static int step_statement438"),
 "evidence":"owned-execution-current.stdout","result":"Native interruption evaluation/finalize status checked; fresh isolated invocation succeeds",
 "notProven":"Production recovery or globally released capacity"},
 {"stage":"Poison and reentry","source":loc("catalogReaderA28.node.c","return s->failed||s->statementMetricsUnknown?SQLITE_ABORT:rc"),
 "evidence":"owned-execution-current.stdout","result":"Actual engine progress callback poisons owned Reader; zero returned rows; statement consumed once",
 "notProven":"Global allocator or native COW release"}
])
residual=[
 ("R3-WHOLE-ENGINE","LOCAL_ENGINEERING_AND_APPROVED_PROFILE","privateConnectionA29.node.ts","requireWholeInspectionMaterialization29",
 "Owned statements and fixed arenas are not complete whole-engine accounting.",
 "Complete actual actor/site joins, finite process/allocator/heap/result/statement overlaps and existing native R39 supplier.",
 "Source-bound full inventory and maxima, actual approved Owner/Inspector resource grant and native enforcement; unknown paths remain refused.","R3/accounting incomplete"),
 ("SQLITE-PREINIT","SUPPORTED_RUNTIME_CONTRACT_AND_LOCAL_ADAPTER","guardianAnchorA413.node.ts","new Database(",
 "Host N-API initializer is earlier than anchor, but no supported public same-engine allocator handoff was found in actual source. Import ordering alone is not initialization proof.",
 "Use a supported exact frozen-engine pre-initialization hook and native R39 grant; no shutdown, hidden-symbol/engine-identity workaround, second engine or invented max.",
 "Exact supported frozen-runtime API/startup trust binding and finite allocator arena/grant; source/vendor ownership decision if public runtime cannot provide it.","Implicit/global allocation prevention unproved"),
 ("OWNER-NATIVE","QUALIFIED_ACTOR_AND_CORE_CAPABILITY","connectionHostA29.node.c","TRUSTED_CORE_CAPABILITY_ISSUER_DISABLED",
 "New actual read reference lifecycle does not create trusted DML or positive Owner opening authority.",
 "Connect only the already-governed authenticated production role/core supplier after full resource/profile and exact runtime identity evidence.",
 "Qualified actual role/native grant and trusted production bootstrap evidence; no synthetic JS authority or opaque-object-to-sqlite pointer inference.","Admission CLOSED/materialization REFUSED"),
 ("RUNTIME-MAPPING-COW","LOCAL_AND_KERNEL_QUALIFICATION","guardianHoldersA428.node.h","static R428Holders r428_local_holders",
 "Local drain, child reap and receive aliases are necessary, not all-holder/fork/VMA/COW identity and release.",
 "Complete native qualified actor/loader/MM/OFD/backing proof and all-holder terminal callback; preserve raw device/mount discrepancy and charges.",
 "Actual exact backing/actor/MM/DSO/descriptor lineage and qualified COW lifetime/reclamation evidence; unsupported/unknown scope must stay refused.","Native terminal accounting incomplete"),
 ("PROVIDER","EXTERNAL_AUTHENTICATED_CONTRACT","providerReservationA40.node.h","UNKNOWN",
 "Local holds, physical extents, close and hole punch are not authenticated external capacity reservation/release.",
 "Supply authenticated provider operation schema, trust provenance, durable idempotency, reservation/release receipts and terminal obligations.",
 "Actual Replit provider reservation/release contract and credentials/trust provenance through approved integration; no live call was made.","Capacity NOT_RESERVED; provider UNKNOWN"),
 ("TEN-CATEGORY","SOURCE_COVERAGE_AND_ACCEPTANCE","storageSitesA403.node.h","R39_WORKER_FILES",
 "All ten current scoped categories retained; no genuine WorkerFiles/Other producer invented.",
 "Wire each genuine admitted producer to exact category/source/lifetime; if no genuine producer, preserve denial.",
 "Any genuine missing producer-specific implementation/finite profile and independent acceptance; not broad fabricated creators.","Ten-category acceptance OPEN"),
 ("PHYSICAL-CATALOG","INDEPENDENT_ACCEPTANCE","catalogReaderA28.node.c","static void finish(",
 "86 file-backed development query shapes and owned lifetimes are not operational Guard Oracle approval.",
 "Complete trusted production Inspector/Owner chain and source-bound physical Guard Catalog acceptance after source stabilization.",
 "Qualified trusted scope, independently reviewed actual physical/catalog evidence and governing Owner acceptance; preserved SQL/Guard definitions unchanged.","R5/U2 OPEN"),
 ("FINAL-U2","MANDATORY_ACCEPTANCE_DEFERRED","runtimeAllocationProof.node.ts","inventoryComplete:false",
 "Source construction and focused witnesses do not close the unit.",
 "Finish remaining local source and required contracts; run mandatory integrated U2 acceptance once only after stable identity and authority.",
 "Complete acceptance evidence and independent review; no later unit may activate before genuine predecessor closure.","U3/U4 inactive")
]
save("RESIDUAL_DEPENDENCY_MATRIX.json",[{"id":i,"kind":kind,"source":loc(f,k),"remainingCondition":condition,
 "engineeringSolution":solution,"preciseMissingInputOrWork":missing,"impact":impact,"closed":False}
 for i,kind,f,k,condition,solution,missing,impact in residual])
failures=[
 {"receipts":["package-attempt-1.stderr"],"classification":"EVIDENCE_ASSERTION_SCOPE_ERROR",
 "facts":"Category producer site was unchanged but its enclosing Guardian file gained session polling integration.",
 "correction":"Verify exact retained producer lines against entry with unchanged-line mapping; record current enclosing-file hash and shared integration separately."},
 {"receipts":["owned-execution-1.stdout"],"classification":"NEW_FIXTURE_EXPECTATION_ERROR",
 "facts":"10/11 passed; inner SQLite interrupt/finalize results were observable without the outer SQL UDF call throwing.",
 "correction":"Assert actual native rc=SQLITE_INTERRUPT and actual finalize result, balanced ownership and fresh recovery. No production assertion/gate weakened."},
 {"receipts":["current-binding-final.stderr"],"classification":"IMMUTABLE_OUTPUT_COLLISION",
 "facts":"Exclusive create correctly refused a second write to historical binding header.",
 "correction":"Preserved original header and created binding-stable/; did not disable evidence immutability."},
 {"receipts":["build-reader-final.receipt.json","build-host-final.receipt.json","build-guardian-final.receipt.json","build-lease-final.receipt.json"],
 "classification":"MECHANICAL_BUILD_ONLY_STALE_BINDING_PREREQUISITE",
 "facts":"First final driver continued after binding prerequisite failed; those builds do NOT establish current source binding.",
 "correction":"Fail-fast subsequent drivers; rebuild all four production targets with verified fresh binding-stable header. Earlier artifacts/receipts retained."},
 {"receipts":["semantic-final.stderr"],"classification":"SEMANTIC_ANCHOR_COLLISION",
 "facts":"Second legitimate native statement-reference call made old bare-call anchor ambiguous.",
 "correction":"Bind distinct surrounding source; preserve unique-anchor requirement and old site identity."},
 {"receipts":["semantic-stable.stderr"],"classification":"INHERITED_STALE_EVIDENCE_BINDING",
 "facts":"productionInspectionSession binding already stale at entry; that production file remains byte-identical to accepted baseline.",
 "correction":"Re-reviewed existing gate ordering and updated only source-fact hash, without changing producer or admission behavior."}
]
save("FAILED_ATTEMPTS_AND_DISPOSITIONS.json",failures)
binding=json.loads((OUT/"binding-stable/current-binding-receipt.json").read_text())
for row in binding["rows"]:assert filehash(row["path"])==row["sha256"]
assert binding["inventoryReviewed"] is False and binding["allocationApproved"] is False
deps={}
for name in ["reader-current","host-current","guardian-current","lease-current",
 "reader-fixture-physical","native-read-payload","session-identities"]:
 d=OUT/(name+".d");text=d.read_text().replace("\\\n"," ")
 paths=shlex.split(text.split(":",1)[1])
 deps[name]={"dependencyFile":str(d),"sha256":filehash(d),"inputs":{
  p:{"sha256":filehash(p),"bytes":Path(p).stat().st_size} for p in paths},
  "current":True}
save("CURRENT_NATIVE_INPUTS.json",deps)
for target in ["reader-current.so","host-current.so","guardian-current","lease-current.so",
 "reader-fixture-physical.so","native-read-payload","session-identities"]:assert (OUT/target).exists()
save("CURRENT_BUILD_OUTPUTS.json",[{ "path":str(OUT/n),"sha256":filehash(OUT/n),"bytes":(OUT/n).stat().st_size}
 for n in ["reader-current.so","host-current.so","guardian-current","lease-current.so","reader-fixture-physical.so",
 "native-read-payload","session-identities"]])
records=[]
for name in ["receipts-1.json","receipts-final.json","receipts-stable-failed.json","receipts-current.json","receipts-extra.json"]:
 records.extend(read(name))
save("ALL_NEW_COMMAND_RECEIPTS.json",records)
assert all(r["exit"]==0 for r in read("receipts-current.json")+read("receipts-extra.json"))
protected=[n for n in before if n not in changed]
assert all(before[n]==after[n] for n in protected)
preservation={
 "head":ENTRY,"parent":PARENT,"tree":b["head_tree"],"branch":b["branch"],"indexSHA256":b["index_sha256"],
 "headTreeBranchRefsHistoryIndexFlagsEntriesAndStagedBytesUnchanged":True,
 "entrySourceEqualsAcceptedFinalManifest":True,"entrySourceFiles":len(before),"currentSourceFiles":len(after),
 "changedSourceFiles":len(changed),"newFiles":len(added),"allOtherEligibleSourceBytesAndModesUnchanged":True,
 "protectedHealthV9V2Task8ApiMobileSqlGuardDefinitionsApprovalsPinsWorkflowsFrozenLayoutsUnchanged":True,
 "acceptedMainBackupMetadataJournalRecoveryStorageBodiesUnchanged":True,
 "narrowAcceptedReaderPrivateHostChanges":"Confirmed missing owned prepare/step/finalize and read/retirement production integration; guards not removed",
 "sourceRestores":0,"stagedPaths":0,"gitWrites":False,"commits":0,"pushes":0,"hostedCI":False,
 "productionGuardianOwnerLaunches":0,"componentKernelChildReapsInCurrentIdentityReceipt":3,
 "positiveProductionInspectionSessions":0,"qualifiedProductionSqliteOpens":0,
 "developmentFileBackedSqliteOpens":"Only new explicitly non-production component fixtures; raw logs included",
 "liveProviderDatabaseR2Calls":0,"deploymentMigrationApiRestarts":0,
 "historicalEvidence":"Original delivery ZIP included verbatim; all new failures retained; first failed-prerequisite builds explicitly not current evidence",
 "ignoredMemoryNote":"Source-proof uniqueness lesson extended; not application/Git/qualification state",
 "retainedArchive":{"path":str(prior),"bytes":prior.stat().st_size,"sha256":filehash(prior)}}
save("PRESERVATION.json",preservation)
semantic=json.loads((OUT/"static-current/runtime-semantic-review.json").read_text())
catalog=json.loads((OUT/"static-current/catalog-semantic-review.json").read_text())
save("FINAL_VERIFICATION.json",{"sourceStable":True,"productionTargetsCompiled":4,
 "currentNativeArtifacts":7,"typeScriptDiagnostics":0,"typeScript":"typescript-current.json",
 "newDevelopmentJavaScriptCases":13,"receipts":["owned-execution-current.stdout","physical-86-current.stdout"],
 "nativeReadComponentCases":5,"nativeSessionComponentCases":11,"kernelChildIdentityReceipt":"session-identities.stdout",
 "physicalCatalogNativeProjections":86,"runtimeSemanticSites":len(semantic["sites"]),
 "runtimeSemanticInputs":len(semantic["bindings"]),"catalogSemanticInputs":len(catalog["bindings"]),
 "retainedNativeBindingRows":len(binding["rows"]),"bindingAggregateSHA256":binding["aggregateSHA256"],
 "diffCheck":"diff-check-delivery.stdout","sourceBindingInventoryReviewed":False,"allocationApproved":False,
 "fullIntegratedAcceptanceRun":False,"nativeQualificationRun":False,
 "U1":"CLOSED","U2":"OPEN","U3":"INACTIVE","U4":"INACTIVE","admission":"CLOSED",
 "materialization":"REFUSED","capacity":"NOT_RESERVED","accounting":"INCOMPLETE"})
report=f"""# RAHAL P2.12 U2 — native read execution and retirement construction

## Result and limits

Actual connected production changes: **9 production files and 4 focused test
files** ({len(added)} new files), not a diagnostic-only increment.
**U2 remains OPEN; R3/R4/R5 are not accepted or closed. U3/U4 are inactive.**
Application admission CLOSED, native materialization REFUSED, capacity
NOT_RESERVED, accounting INCOMPLETE; provider authority UNKNOWN.
This does **not** claim the complete U2 construction campaign is finished.
The remaining matrix distinguishes local engineering, runtime, Owner and
external dependencies rather than describing every unfinished item as external.

## Exact baseline and preservation

HEAD `{ENTRY}`; parent `{PARENT}`; tree `{b['head_tree']}`.
Branch `{b['branch']}`; index SHA-256 `{b['index_sha256']}`.
Entry was clean and its {len(before)} source facts exactly equal the accepted
producer-effects delivery. No archive restored over live source.
Final {len(after)} eligible source files are included under `complete-source/`.
Every other eligible source byte and mode, index entry/flag, staged byte,
ref/graph, HEAD/tree/parent and branch was compared unchanged.
No Git writes, commits, pushes, network/provider/R2/database calls, migrations,
deployments, hosted CI, API restarts or positive production sessions.
No Guardian/Owner application entrypoint was launched; native tests used three
ordinary local kernel children in the final identity receipt, with controlled
component session/launch records, not authenticated production authority.
Health V9/V2, Task8, SQL/Guards/approvals, accepted storage/Backup/metadata/
journal/recovery bodies, runtime pins, workflows and frozen layouts unchanged.

## Connected implementation

1. Reader inventory, scalar preflight and every catalog cursor now share the
   actual existing Reader statement slot. Partial prepares remain owned;
   overlapping/reentrant prepare/step/finalize refused. Actual VM/sort and
   statement-byte observations use checked counters, not heap-limit claims.
   A callback-poisoned Reader cannot return a row. Finish/arena retirement
   require balanced prepared/finalized statements and no active native phase.
   No SQL/Guard query definition or wire layout was changed.
2. The actual private Owner read delegates to the connected read adapter.
   Existing native host context checks transaction/digest before prepare,
   retains exact N-API statement identity through evaluation and close, and
   consumes the reference only after the exact close acknowledgement. Failed
   prepare/bind/close/ref deletion/GC invalidation retains uncertainty.
   Read authorizer permissions remain the same; no DML issuer is enabled and
   opaque JS identity is not misrepresented as sqlite3-pointer identity.
3. Actual pidfd maintenance distinguishes already-drained, zero-exit local
   sessions from crashes or outstanding obligations. Start-bound launch
   custody, kernel child identity and one-shot FD closure remain mandatory.
   Reaped secondary sessions are not later treated as vanished live channels.
   Primary-owner recovery remains unchanged. No session slot, canonical
   object, global budget, mapping, COW or provider hold is released by reap.
4. Pending native receive descriptors now participate in the existing actual
   all-holder LOCAL view before reference binding. Invalid/dead sessions do
   not hide buffered rights. Open/unknown alias flags block terminal claims.
5. Actual populated resource consumers were reconciled, not bypassed:
   130 runtime semantic sites across 25 exact source inputs (15 additive
   reviews), plus the catalog consumer. Existing statement-reference anchor
   was disambiguated with source context; uniqueness guard preserved.
   One session hash was already stale at entry; its production body was not
   edited. Hash updates/semantic review are not allocation or inventory approval.

## Focused current evidence

* TypeScript: zero diagnostics, exact transitive input/compiler hashes recorded.
* Current strict native builds: Guardian executable, Reader DSO, host addon and
  lease DSO; -Wall/-Wextra/-Werror, affected input/dependency hashes recorded.
* 13 new JS/development file cases: 12 lifetime/failure/recovery cases and one
  selected full-projection case. The latter invokes **all 86 actual native
  retained query definitions**, checks exact widths/expected rows and 86
  distinct prepare/finalize lifetimes on a real retained-schema file in the
  loader's one development engine. Not a production opener or Guard Oracle.
* Native reference unit: 5 cases; controlled N-API values, not loader/Owner
  authentication. Host sizeof=532240, 16 existing slots, module sizeof=40;
  these are partial ABI payload facts, NOT whole-engine/physical maxima.
* Native session unit: 11 cases and three real exact child reaps; normal exit,
  failed exit and pending descriptor. Actual child identities/statuses in
  `session-identities.stdout`. Pending descriptor stays live/quarantined.
* Current 40 native binding rows refreshed as source facts only; review and
  allocation-approved flags remain false.
* `git diff --check` clean. Full integrated acceptance, historical batches,
  native qualification and UFFD probes were not run.

Development Node is `{read('RUNTIME_IDENTITIES.json')['version']}`; actual
binary/version libraries, kernel/compiler identity and SDK dependency hashes
are attached. Frozen Node SDK headers do NOT prove frozen-runtime loading.
See `CURRENT_NATIVE_INPUTS.json`, `CURRENT_BUILD_OUTPUTS.json` and raw receipts.

## Startup/allocator boundary — actual source, not just extension header

Inspected retained callers, private loader, N-API initializer, registration
anchor, actual extension entry and SQLite identity source. The maintained
inspection entry calls the pinned host loader before opening the registration
anchor. That ordering is **not** proof the statically imported builtin engine
was still uninitialized, nor a positive application bootstrap witness.
No supported public exact-engine allocator handoff exists in this source
chain/N-API SDK; the actual SQLite extension API table reaches an already open
anchor and exposes db_config, not global config. Source ordering and SDK
declarations were retained in `same-engine-startup-source-evidence.json`.
No shutdown/reinitialize, hidden-symbol identity workaround, vendor patch,
second engine, invented finite grant or frozen pin replacement was introduced.
Supported project-owned prepare/step/finalize/cleanup boundaries were completed
here instead. Implicit whole-engine prevention and the precise missing runtime
and resource authority remain explicit open rows, not zero-cost assumptions.

## Failures preserved and honestly classified

The first new interrupt fixture expected the OUTER SQL call to throw; actual
inner evaluation/finalize evidence is the strict requirement and now checked.
Evidence exclusive-create rejected overwrite, an added native call collided
with an old bare-call anchor, and a populated catalog consumer caught its
inherited stale session digest. First failed-prerequisite builds were mechanical
compile results ONLY, not current-binding evidence. Fresh immutable binding
directory, strict unique anchors, current populated consumers and fresh builds
resolved these evidence issues. All original logs/available attempt inputs and
images remain included. No previous failed receipt was relabelled PASS.

## Remaining work

`RESIDUAL_DEPENDENCY_MATRIX.json` gives exact current source lines, engineering
solution and precise missing inputs/work. It includes whole-engine/site
coverage, supported frozen-engine allocator handoff, actual role/core opening
authority, complete actor/loader/MM/OFD/mapping/COW terminal proof, authenticated
external provider contract, genuine ten-category coverage, trusted physical
catalog/Oracle and final mandatory acceptance. WorkerFiles/Other remain denied
where no genuine admitted producer exists; no artificial creator was added.
The same native exact-backing/device disagreement remains refused.
No independent local remainder is claimed complete merely because focused
checks passed; none of these receipts activates U3/U4.

## Complete delivery contents

All {len(after)} eligible current source files, all {len(changed)} changed files,
exact before-images/explicit absent markers, full incremental diff and cumulative
diff from `{BASE}`, before-images for both, in-memory diff reconstruction,
full source hashes, populated connection/resource/category/physical/residual
matrices, SDK/current build inputs, exact output hashes, raw new command logs,
initial failures, runtime identities, preservation proof and this report.
The accepted previous ZIP is included byte-for-byte, preserving its complete
earlier source/evidence chain rather than rerunning or rewriting old receipts.
"""
put("TECHNICAL_REPORT.md",report.encode())
name="RAHAL_P2.12_U2_NATIVE_EXECUTION_SOURCE_AND_CHANGE_PACKAGE.zip"
archive=OUT/name
# Snapshot output roster before archive, so it cannot include itself.
evidence=[p for p in sorted(OUT.rglob("*")) if p.is_file() and p!=archive and p.suffix!=".zip"
 and p.name not in {"package.stdout","package.stderr","DELIVERY.json"}]
members={}
with zipfile.ZipFile(archive,"x",compression=zipfile.ZIP_DEFLATED,compresslevel=6,
 allowZip64=True,strict_timestamps=False) as z:
 for n,facts in sorted(after.items()):
  assert filehash(n)==facts["sha256"];arc="complete-source/"+n;z.write(n,arc);members[arc]=facts["sha256"]
 for p in evidence:
  arc="evidence/"+p.relative_to(OUT).as_posix();z.write(p,arc);members[arc]=filehash(p)
 z.write(prior,"retained-baseline/"+prior.name,compress_type=zipfile.ZIP_STORED)
 members["retained-baseline/"+prior.name]=filehash(prior)
 z.writestr("MEMBER_SHA256.json",json.dumps(members,indent=2))
with zipfile.ZipFile(archive) as z:
 assert z.testzip() is None
 for n,h in members.items():assert hashlib.sha256(z.read(n)).hexdigest()==h,n
info={"path":str(archive),"bytes":archive.stat().st_size,"sha256":filehash(archive),
 "members":len(members)+1,"completeCurrentSourceFiles":len(after),"changedFiles":len(changed),
 "cumulativeDiffFiles":len(cv),"incrementalDiffFiles":len(iv),"crcAndEveryMemberSHA256Verified":True}
save("DELIVERY.json",info)
print(json.dumps(info,indent=2))
