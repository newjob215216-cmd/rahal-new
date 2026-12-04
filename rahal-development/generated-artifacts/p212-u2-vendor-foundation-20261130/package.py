"""Complete current source + immutable before-images + lossless raw evidence."""
from pathlib import Path
import ast,hashlib,json,subprocess,re,zipfile,os,sys
ROOT=Path.cwd();E=Path(__file__).resolve().parent
OUT=E/("consolidated-delivery"+(sys.argv[1] if len(sys.argv)>1 else ""));OUT.mkdir(exist_ok=False)
ENTRY="6664dfdee00e507cf8f3bc09588276fb660e5f89"
BASE="b67ce9af78cfbdd0c2965334c04129eee22c10cf"
P="artifacts/rahal/lib/rawEvidence/persistence/"
GIT=["git","--no-optional-locks","-c","core.fsmonitor=false","-c","core.untrackedCache=false","-c","diff.autoRefreshIndex=false"]
tree=ast.parse(Path("generated-artifacts/p212-u2-production-continuation-20261129/package.py").read_text())
for node in tree.body:
 if isinstance(node,ast.FunctionDef) and node.name in {"digest","filehash","read","put","save","git","diff"}:
  exec(compile(ast.Module(body=[node],type_ignores=[]),"<existing-read-only-package-functions>","exec"))
tree=ast.parse(Path("generated-artifacts/p212-u2-master-completion-20261130/package.py").read_text())
for node in tree.body:
 if isinstance(node,ast.FunctionDef) and node.name=="reconstruct":
  exec(compile(ast.Module(body=[node],type_ignores=[]),"<independent-exact-diff-reconstruction>","exec"))
before=json.loads((E/"before-source-manifest.json").read_text())["files"]
after=json.loads((E/"delivery-source-manifest.json").read_text())["files"]
b=json.loads((E/"before-identity.json").read_text());a=json.loads((E/"delivery-identity.json").read_text())
assert a["head_commit"]==b["head_commit"]==ENTRY
for k in ("branch","parent","head_tree","index_sha256","repository_root"):assert a[k]==b[k],k
for n in ("refs.txt","graph.txt","index-entries.bin","index-flags.txt","staged.diff"):
 assert (E/("before-"+n)).read_bytes()==(E/("delivery-"+n)).read_bytes(),n
assert not (E/"delivery-staged.diff").read_bytes()
assert not set(before)-set(after)
changed=sorted(n for n in after if before.get(n)!=after[n])
added=sorted(set(after)-set(before));modified=sorted(set(changed)-set(added))
assert (len(changed),len(added))==(31,18)
assert all(filehash(n)==after[n]["sha256"] for n in after)
prior=Path("generated-artifacts/p212-u2-master-completion-20261130/complete-delivery-verified")
assert before==json.loads((prior/"SOURCE_HASHES.json").read_text())
for n in modified:
 original=(E/"entry-source"/n).read_bytes()
 assert digest(original)==before[n]["sha256"]
 assert git("show",ENTRY+":"+n)==original
 put("before-images/"+n,original);(OUT/"before-images"/n).chmod(0o444)
save("before-images/ABSENT.json",added)
put("SOURCE_DIFF.patch",diff(ENTRY));put("CUMULATIVE_SOURCE_DIFF.patch",diff(BASE))
inc=reconstruct((OUT/"SOURCE_DIFF.patch").read_bytes(),lambda n:b"" if n in added else (OUT/"before-images"/n).read_bytes())
cum=reconstruct((OUT/"CUMULATIVE_SOURCE_DIFF.patch").read_bytes(),lambda n:git("show",BASE+":"+n,allowed=(0,128)))
assert set(inc)==set(changed)
for n in cum:
 value=git("show",BASE+":"+n,allowed=(0,128))
 if value:put("before-cumulative/"+n,value)
save("DIFF_RECONSTRUCTION.json",{"incremental":inc,"cumulative":cum,"exactCurrentBytesReconstructed":True,"appliedToGitOrWorkspace":False})
save("SOURCE_HASHES.json",after)
save("CHANGED_FILE_INVENTORY.json",[{"path":n,"before":before.get(n),"after":after[n],"new":n in added} for n in changed])
save("BASELINE_AND_PRESERVATION.json",{"entry":b,"final":a,
 "entrySourceFiles":len(before),"finalSourceFiles":len(after),"modified":len(modified),"new":len(added),
 "previousDeliverySourceExactlyMatchesEntry":True,
 "HEADBranchParentTreeRefsGraphRawIndexLogicalIndexFlagsStagedDiffPreserved":True,
 "GitWritesAttempted":False,"historicalSourceRestoration":False,"schemaOrGuardSQLChanges":False,
 "protectedHistoricalHealthTask8Phase1Phase2AndNativePinsChanged":False,
 "authorizedWorkflowChange":"Only explicit include-hidden-files:false on existing aggregate artifact upload",
 "U1":"CLOSED","U2":"OPEN","U3":"NOT_ACTIVATED","U4":"NOT_ACTIVATED",
 "admission":"CLOSED","nativeMaterialization":"REFUSED","capacity":"NOT_RESERVED","physicalAccountingComplete":False})
def bind(path,text):
 lines=Path(path).read_text().splitlines()
 return {"path":path,"sha256":filehash(path),"lines":[i+1 for i,l in enumerate(lines) if text in l],"text":text}
def refresh(v):
 if isinstance(v,list):return [refresh(x) for x in v]
 if not isinstance(v,dict):return v
 result={k:refresh(x) for k,x in v.items()};path=v.get("path")
 if path in after and "sha256" in v:
  result["sha256"]=after[path]["sha256"]
  if isinstance(v.get("text"),str):result["lines"]=bind(path,v["text"])["lines"]
 return result
for n in ("CATEGORY_LIFECYCLE_MATRIX.json","PHASE_MATRIX.json","PRODUCER_PREVENTION_MATRIX.json","PRODUCTION_CONNECTION_MATRIX.json"):
 save(n,refresh(json.loads((prior/n).read_text())))
model=json.loads((E/"components-delivery-final/source/source-model.json").read_text())
assert len(model["runtime"]["sites"])==130 and len(model["proof"]["memory"]["terms"])==28
save("RESOURCE_130_SITE_MATRIX.json",model["runtime"]);save("RESOURCE_28_TERM_MODEL.json",model["proof"])
save("NEW_RESOURCE_PATHS_SUPPLEMENT.json",{
 "canonicalIdsChanged":False,"newPhysicalMaximaClaimed":False,"newPositiveNativeRoutes":False,
 "rows":[
  {"path":P+"rootSettlementRecovery.node.ts","admission":"Injected existing-R39 workspace interface before codec/copies; production activation refused",
   "status":"INTERFACE READY","physicalMaxima":"UNKNOWN","remaining":"Actual governed allocator, heap/crypto overhead, concurrency and independent carrier custody proof"},
  {"path":"scripts/p212/fixtures/settlementCarrier.fixture.ts","admission":"Development fixture only",
   "status":"IMPLEMENTED AND TESTED","remaining":"Not a physical-capacity receipt or production metadata allocator"},
  {"path":"lib/db/src/relationalPort.ts","admission":"Existing API pg pool; not a new admitted P2.12 native allocation route",
   "status":"IMPLEMENTED AND TESTED","remaining":"Live pooler/provider behavior not tested"},
 ]})
rootcodec=P+"rootSettlementCodec.node.ts";rootrecovery=P+"rootSettlementRecovery.node.ts"
residual=[
 {"item":"Operational Guard specification","status":"OWNER DECISION REQUIRED","source":bind(P+"guardSpecification.node.ts","complete: false"),
  "missing":"Exact accepted operational definitions/dispositions and provenance; existing non-null 27-denial design is not an accepted successful-transition Oracle","localWorkRemaining":"Typed successful transition reductions remain incomplete; do not invent their semantics or activate U3"},
 {"item":"Whole-engine resource proof","status":"PHYSICAL QUALIFICATION REQUIRED","source":bind(P+"resourceProofA34.node.ts","unknown"),
  "missing":"Finite source-bound maxima, actual allocator/loader/actor counts and independent physical verification for 130 sites/28 terms plus new future paths",
  "localWorkRemaining":"Unknown terms remain explicitly null; source inventory is not reviewed/complete"},
 {"item":"Governed Core supplier","status":"EXTERNAL AUTHORITY REQUIRED","source":bind(P+"connectionHostA29.node.c","rahal29_governed_supplier"),
  "missing":"Real authenticated Core implementation, custody/identity/verifier provenance, backing identity and governed R39/native resource objects; test strong symbols are not production authority"},
 {"item":"Governed resource binding","status":"EXTERNAL AUTHORITY REQUIRED","source":bind(P+"nativeResourceBoundary.node.h","rahal439_resource_binding"),
  "missing":"Real current-engine grant/reserve/verify callbacks and full tracked allocator authority, not a local positive fixture"},
 {"item":"Terminal witness supplier","status":"EXTERNAL AUTHORITY REQUIRED","source":bind(P+"guardianTerminalBoundary.node.h","rahal439_terminal_supplier"),
  "missing":"Live all-holder admission fence, original source, per-reference and no-gap query proof; not a caller-authored witness"},
 {"item":"Authenticated provider B03 contract","status":"EXTERNAL AUTHORITY REQUIRED","source":bind("artifacts/api-server/src/lib/infrastructure/blockVolumePort.ts","interface"),
  "missing":"Approved sandbox/provider identity, signed reserve/verify/lookup/release protocol, idempotency, durability and original-byte receipt provenance; none supplied"},
 {"item":"Production Root carrier and trust","status":"EXTERNAL AUTHORITY REQUIRED","source":bind(rootrecovery,"PRODUCTION_ACTIVATION_NOT_AUTHORIZED"),
  "missing":"Independent governed metadata carrier, actual current Head/floor/fence authority, algorithm/key/issuer trust policy and production activation",
  "designDecision":"OWNER APPROVED DESIGN BASELINE; local implementation authorized; no longer awaiting design approval"},
 {"item":"Mapping/MM/COW backing identity","status":"PHYSICAL QUALIFICATION REQUIRED",
  "missing":"Exact backing-object/device provenance and qualified kernel/loader/COW behavior; original device mismatch refusal remains unchanged"},
 {"item":"559 historical scanner candidates","status":"FORMAL ACCEPTANCE REQUIRED","source":bind("scripts/security/secret-preflight.mjs","UNREVIEWED"),
  "missing":"Per-candidate semantic/custody adjudication against original ranges, including potential historical UUID credential capabilities",
  "localWorkRemaining":"559 remain unreviewed. This is unfinished LOCAL security review, NOT an external authority gap; no blanket exception or historical rewrite was applied"},
 {"item":"Cloud adapter and pooler conformance","status":"INTERFACE READY","source":bind("artifacts/api-server/src/lib/infrastructure/providerContracts.ts","interface"),
  "missing":"Authorized configured nonproduction sandbox per provider; SDK mock/component results are not real cloud contractual conformance"},
 {"item":"Migration cutover/retirement","status":"INTERFACE READY","source":bind("artifacts/api-server/src/lib/infrastructure/migration.ts","PRODUCTION"),
  "missing":"Actual provider inventory, consistent DB/native backup, verified transfer/restore/rollback and separately approved cutover; synthetic 10-phase test is not production migration"},
 {"item":"Hosted pipeline publication","status":"FORMAL ACCEPTANCE REQUIRED",
  "missing":"Supported native Git Pane operation in this session and eligible reviewed candidate. No branch, commit, push or run was created. No hosted run ID; current source group is not green"},
 {"item":"Final integrated U2 acceptance","status":"FORMAL ACCEPTANCE REQUIRED",
  "missing":"All actual production/Oracle/whole-engine/resource/session prerequisites and complete accepted security evidence. NOT RUN, not passed or waived"},
]
save("RESIDUAL_DEPENDENCY_MATRIX.json",residual)
save("ROOT_SETTLEMENT_MATRIX.json",{"designStatus":"OWNER APPROVED DESIGN BASELINE","productionActivation":False,
 "codec":bind(rootcodec,"RAHAL_R39_ROOT_SETTLEMENT_EVIDENCE"),
 "recovery":bind(rootrecovery,"class RootSettlementRecovery"),
 "fixture":bind("scripts/p212/fixtures/settlementCarrier.fixture.ts","class FileSettlementFixture"),
 "tests":bind("scripts/p212/root-settlement.test.ts","test("),
 "remaining":["Actual independent carrier/Head","Trust policy and key provenance","All-holder governed native witness","Provider release evidence","Complete physical R39 accounting"],
 "logicalRecordBytes":65536,"logicalRecordLimitIsPhysicalGrant":False})
capabilities=[
 {"boundary":"PostgreSQL","current":"applicationDatabasePort wraps SAME existing pg pool; no new pool or Health executor",
  "status":"IMPLEMENTED AND TESTED","tests":"13 port conformance tests include pooler refusal, ordinary writes, SQL framing, COMMIT/release uncertainty",
  "cloudCandidates":["Cloud SQL PostgreSQL","Supabase PostgreSQL","RDS PostgreSQL"],"cloudConformance":"INTERFACE READY; none contacted"},
 {"boundary":"Object storage","current":"ObjectStorageService.portable wraps SAME adapter; actual metadata/generation GET, scanner put and generation-conditional GCS delete",
  "status":"IMPLEMENTED AND TESTED","optionalUnsupported":["list","copy","multipart","signed read","retention lock","customer encryption guarantee"],
  "cloudCandidates":["GCS","Cloudflare R2","S3","Supabase Storage"],"cloudConformance":"Existing SDK mocks/loopback components only; no cloud sandbox"},
 {"boundary":"B03 block volume","status":"INTERFACE READY","current":"Explicit attach/snapshot/fencing/custody/lookup/release contract; no enabled provider",
  "cloudCandidates":["Persistent Disk","Hyperdisk","EBS","CSI"]},
 {"boundary":"Identity, notifications, backup","status":"INTERFACE READY","current":"Future narrow contracts only; current Clerk authentication not replaced"},
 {"boundary":"Maps and AI","status":"INTERFACE READY","current":"Reuse existing MapProvider and AIProvider; no competing provider registry"},
 {"boundary":"Root evidence","status":"IMPLEMENTED AND TESTED","current":"Real isolated file-backed development adapter; injected production authority interfaces are not activated"},
]
save("PROVIDER_CAPABILITY_MATRIX.json",capabilities)
save("B03_CAPABILITY_MATRIX.json",{"status":"INTERFACE READY","contract":bind("artifacts/api-server/src/lib/infrastructure/blockVolumePort.ts","interface"),
 "required":["reserve","describe","verify","attach","detach","snapshot","lease/fence","release","lookup/reconcile","audit/original receipts"],
 "allActualProviderGuarantees":"UNKNOWN","actualReservations":"NOT_RESERVED","providerCalls":0})
save("MIGRATION_AND_RESTORE_MANIFEST.json",{"status":"INTERFACE READY",
 "source":bind("artifacts/api-server/src/lib/infrastructure/migration.ts","interface"),
 "test":bind("artifacts/api-server/src/lib/infrastructure/ports.test.ts","migration"),
 "phases":["EXPORT","VALIDATE","IMPORT","VERIFY","SHADOW_READ","COMPARE","CONTROLLED_CUTOVER","OLD_PROVIDER_READ_ONLY","RESTORE_DRILL","VERIFIED_RETIREMENT"],
 "actualDataMoved":False,"retirementOrDeletionExecuted":False,"activeSQLiteMainWALSHMObjectCopyPermitted":False,
 "realRollbackWindowAndProviderRetention":"UNKNOWN; not invented"})
security=json.loads((E/"security-before.json").read_text());final=json.loads((E/"security-final-exact.json").read_text())
scan=json.loads((E/"components-delivery-final/source/secret-scan.json").read_text())
assert len(scan["findings"])==559 and scan["rawFindings"]==2689
assert all(r["status"]=="fulfilled" for r in final)
save("SECURITY_COMPARISON.json",{"before":security,"final":final,
 "lockfileUnchanged":before["pnpm-lock.yaml"]==after["pnpm-lock.yaml"],
 "dependencyAdvisoriesBefore":0,"dependencyAdvisoriesAfter":0,
 "secretRaw":2689,"secretClassifiedNonSecretMetadata":2130,"secretUnreviewed":559,
 "sourceScanExitCode":1,"blanketSuppressionAdded":False,"reviewedExceptionsStillEmpty":True,
 "serverBuildArtifactScan":"PASSED; 0 findings; actual final API bundle and maps scanned",
 "warningDispositions":[
 {"source":bind(".qualification/phase4n9/observer.cjs","Object.assign"),"disposition":"False positive at reported operation: literal own key snapshot is nested, not merged from untrusted property names; historical observer retained"},
 {"source":bind("docs/health-v9-native-qualification/tls-receive-harness/tls-fixture.ts","new pg.Client"),"disposition":"Reported TLS pg.Client options are not an embedded credential; loopback protocol fixture, not active production transport; raw warning retained"},
 {"source":bind("scripts/ci/test_triage.py","mongodb://user:private"),"disposition":"Synthetic redaction sentinel with no MongoDB client/network; raw warning retained"}]})
agg=json.loads((E/"components-delivery-final-aggregate.json").read_text())
assert sum(g["disposition"]=="PASSED" for g in agg["groups"])==15
assert not agg["engineeringChecksComplete"]
save("FINAL_COMPONENT_AGGREGATE.json",agg)
put("INDEPENDENT_REVIEW_ORIGINAL.json",(E/"INDEPENDENT_REVIEW_ORIGINAL.json").read_bytes())
save("REVIEW_CORRECTION_BINDINGS.json",{"independentReviewRetained":"FAIL; not rerun or relabeled PASS",
 "corrections":[
 {"finding":"Ordinary UPDATE rejected by SET keyword match","source":bind("lib/db/src/relationalPort.ts","singleOwnedStatement"),"test":bind("artifacts/api-server/src/lib/infrastructure/ports.test.ts","frames owned")},
 {"finding":"Release failure downgraded lost COMMIT acknowledgement","source":bind("lib/db/src/relationalPort.ts","committed || committing"),"test":bind("artifacts/api-server/src/lib/infrastructure/ports.test.ts","preserves UNKNOWN")},
 {"finding":"Recursive replay dropped authenticated floor","source":bind(rootrecovery,"minimum = await"),"test":bind("scripts/p212/root-settlement.test.ts","retains the verified rollback floor")}],
 "followupValidation":"Current strict types and regression tests passed; implementer verified corrections, not a second independent approval",
 "repairAttemptFailure":"A post-append replay call initially lacked its new floor argument; TS2554/runtime negative receipts retained, call corrected and focused checks passed"})
failures=[]
for path in E.rglob("*.json"):
 if OUT in path.parents or "entry-source" in path.parts or "security-source" in path.parts or "selected-components" in path.parts:continue
 try:value=json.loads(path.read_text())
 except (OSError,ValueError):continue
 if isinstance(value,dict) and (value.get("disposition") in {"FAILED","BLOCKED_OR_DRIVER_FAILURE","RAW_EVIDENCE_FAILURE"} or
    type(value.get("exitCode")) is int and value["exitCode"]!=0):
  failures.append({"path":path.relative_to(E).as_posix(),"sha256":filehash(path),"exitCode":value.get("exitCode"),"disposition":value.get("disposition")})
save("FAILED_ATTEMPT_REGISTER.json",{"receipts":failures,"classifications":[
 "Original workflow validator reproducibly rejected the existing seventh workflow inventory; preserved original negative control, strict dedicated validation added.",
 "Initial new test import depth and migration test type corrected before focused pass.",
 "New workflow policy required an explicit hidden-file exclusion at existing aggregate upload; a single workflow line makes it explicit.",
 "New lock validator incorrectly required string 9 rather than actual pnpm lock 9.0; policy syntax corrected and regression passed.",
 "Source secret scan failed 577 candidates initially; exact source ranges and .cts/.mts hash-metadata recognition corrected; 559 remain UNREVIEWED and FAILED.",
 "Read-only independent review found three real defects; all three corrected with focused regressions.",
 "New replay floor argument was initially omitted at the post-append call; compiler/runtime caught it; actual caller corrected.",
 "A generated build-evidence helper tried hashing a directory after the actual API build passed; input selection corrected and artifact scan executed without rerunning that unchanged build.",
 "GitHub branch lookup Main returned 404 due to case; repository metadata then independently verified default branch main status200. Failed request retained.",
 "No failed receipt, scanner finding or independent review was removed or relabeled as successful formal acceptance."]})
directive=Path("attached_assets/Pasted-OWNER-MASTER-ENGINEERING-DIRECTIVE-PROJECT-RAHAL-PROGRA_1796063787791.txt")
put("authority/ACTIVE_OWNER_DIRECTIVE.txt",directive.read_bytes())
put("ROOT_SETTLEMENT_DESIGN_ADDENDUM_v1.md",Path("docs/authority/ROOT_SETTLEMENT_DESIGN_ADDENDUM_v1.md").read_bytes())
labels=[
 "Exact live entry and final HEAD","Branch and parent","Complete changed production files","Incremental and cumulative diffs","Before-images","Source hashes",
 "Native build receipts","TypeScript receipts","Local test receipts","Hosted Actions run IDs/artifacts","Security comparison","Three SAST dispositions",
 "Guard Catalog source","Safe Scratch source/tests","Physical Catalog evidence","Resource source-to-consumer matrix","130-site resource connections","28-term resource model",
 "Ten-category producer lifecycle","Guardian/all-holder lifecycle","Mapping/MM/COW","SQLite statement/resource lifecycle","Root design approval","Settlement codec/state-machine tests",
 "Infrastructure ports","Provider capability matrix","Cloud adapter conformance","Migration/restore manifest","B03 capabilities","External supplier requirements","Final U2 source/test matrix","Formal/physical dependencies"]
refs=[
 "BASELINE_AND_PRESERVATION.json","BASELINE_AND_PRESERVATION.json","changed-source/","SOURCE_DIFF.patch; CUMULATIVE_SOURCE_DIFF.patch","before-images/; before-cumulative/","SOURCE_HASHES.json",
 "raw-evidence/components-delivery-final/{guardian,reader,host-abi,r39,storage,ownership,provider,sanitizers,threads}/",
 "raw-evidence/components-delivery-final/types/; raw-evidence/review-correction-focused/",
 "raw-evidence/components-delivery-final/; raw-evidence/supplemental-final/","raw-evidence/github-final.json; raw-evidence/github-main-verified-final.json",
 "SECURITY_COMPARISON.json","SECURITY_COMPARISON.json","complete-source/"+P+"guardSpecification.node.ts",
 "complete-source/"+P+"; raw-evidence/components-delivery-final/{sqlite,r5}/","raw-evidence/components-delivery-final/{sqlite,r5}/",
 "RESOURCE_130_SITE_MATRIX.json; PRODUCTION_CONNECTION_MATRIX.json","RESOURCE_130_SITE_MATRIX.json","RESOURCE_28_TERM_MODEL.json",
 "CATEGORY_LIFECYCLE_MATRIX.json","raw-evidence/components-delivery-final/{guardian,ownership}/","raw-evidence/components-delivery-final/mapping/",
 "raw-evidence/components-delivery-final/{sqlite,r5}/","ROOT_SETTLEMENT_DESIGN_ADDENDUM_v1.md","ROOT_SETTLEMENT_MATRIX.json; raw-evidence/components-delivery-final/node/",
 "changed-source/artifacts/api-server/src/lib/infrastructure/; changed-source/lib/db/src/relationalPort.ts",
 "PROVIDER_CAPABILITY_MATRIX.json","raw-evidence/components-delivery-final/types/; raw-evidence/supplemental-final/",
 "MIGRATION_AND_RESTORE_MANIFEST.json","B03_CAPABILITY_MATRIX.json","RESIDUAL_DEPENDENCY_MATRIX.json","U2_REQUIREMENT_SOURCE_TEST_MATRIX.json","RESIDUAL_DEPENDENCY_MATRIX.json"]
states={10:"FORMAL ACCEPTANCE REQUIRED",13:"OWNER DECISION REQUIRED",14:"PHYSICAL QUALIFICATION REQUIRED",15:"PHYSICAL QUALIFICATION REQUIRED",16:"PHYSICAL QUALIFICATION REQUIRED",17:"PHYSICAL QUALIFICATION REQUIRED",18:"PHYSICAL QUALIFICATION REQUIRED",20:"PHYSICAL QUALIFICATION REQUIRED",21:"PHYSICAL QUALIFICATION REQUIRED",25:"INTERFACE READY",26:"INTERFACE READY",27:"INTERFACE READY",28:"INTERFACE READY",29:"INTERFACE READY",30:"EXTERNAL AUTHORITY REQUIRED",31:"FORMAL ACCEPTANCE REQUIRED",32:"FORMAL ACCEPTANCE REQUIRED"}
save("DELIVERABLE_32_ITEM_MATRIX.json",[{"id":i,"requirement":label,"evidence":ref,"status":states.get(i,"IMPLEMENTED AND TESTED"),
 "qualificationOrAcceptance":False} for i,(label,ref) in enumerate(zip(labels,refs),1)])
criteria=[
 ("Expected physical catalog/Guard definitions",P+"guardSpecification.node.ts","complete: false","sqlite; r5","OWNER DECISION REQUIRED"),
 ("Actual trusted source/native Owner session",P+"connectionHostA29.node.c","rahal29_governed_supplier","host-abi; guardian","EXTERNAL AUTHORITY REQUIRED"),
 ("Original source, coherent Scratch backup, cleanup",P+"sqlite.node.ts","Scratch","sqlite; r5","PHYSICAL QUALIFICATION REQUIRED"),
 ("Nine tables/46 indexes/8 autoindexes/39 FK/deferred COMMIT",P+"sqlite.node.ts","foreign","sqlite; r5","PHYSICAL QUALIFICATION REQUIRED"),
 ("Whole-engine maxima and preventive admission",P+"resourceProofA34.node.ts","unknown","r39; static","PHYSICAL QUALIFICATION REQUIRED"),
 ("Provider capacity and release", "artifacts/api-server/src/lib/infrastructure/blockVolumePort.ts","interface","provider; types","EXTERNAL AUTHORITY REQUIRED"),
 ("Approved non-destructive settlement implementation",rootrecovery,"class RootSettlementRecovery","node; types","IMPLEMENTED AND TESTED"),
 ("Final security and acceptance evidence","scripts/security/secret-preflight.mjs","UNREVIEWED","source","FORMAL ACCEPTANCE REQUIRED"),
]
save("U2_REQUIREMENT_SOURCE_TEST_MATRIX.json",[{"requirement":r,"source":bind(p,t),"componentGroups":g,"status":s,
 "actualTrustedProductionAcceptance":False} for r,p,t,g,s in criteria])
put("REPORT.md",f"""# RAHAL P2.12 — consolidated implementation and evidence

## Result — not U2 closure
Implemented **31 source/configuration paths: 13 modified, 18 new**. Complete
eligible source: **{len(after)} files**. Entry/final HEAD `{ENTRY}`, parent
`{a['parent']}`, tree `{a['head_tree']}`, branch `{a['branch']}`.
The entry source exactly matches the preceding complete source delivery;
the newest descendant was preserved, not restored from an archive.

**U1 CLOSED; U2 OPEN; U3/U4 NOT ACTIVATED.** Admission CLOSED, native
materialization REFUSED, capacity NOT_RESERVED, physical accounting incomplete.
SOURCE COMPLETE is **not established**. Formal integrated U2 acceptance was
NOT RUN because mandatory prerequisites are missing. No production activation.

## Connected implementation
1. Root design is now OWNER APPROVED DESIGN BASELINE, LOCAL IMPLEMENTATION
   AUTHORIZED, PRODUCTION ACTIVATION NOT AUTHORIZED. A current addendum links the
   preserved historical unapproved proposal without rewriting history.
2. Strict closed settlement codec: canonical ASCII RFC8785 subset, uint64
   decimal strings, exact phase schemas, signature payload/hash, no unknown or
   duplicate keys, truncation/noncanonical encoding refused before interpretation.
   The 65,536-byte ceiling is a local logical parser limit, NOT an R39 grant or
   finite physical heap bound.
3. Shared non-destructive state/replay/CAS controller: original byte lookup,
   fixed release-operation identity, monotonic authenticated floors on EVERY
   replay read, stale fence refusal, duplicate/conflict quarantine, lost-ACK
   reconciliation, bounded four-record membership verification. Production append
   and terminal authorization remain disabled. Workspace callbacks are an
   injected existing-R39 INTERFACE, not an actual supplied native grant.
4. Real isolated local file-backed adapter: exclusive append serialization,
   actual fsync/file/directory operations, exact-directory identity, partial-frame
   retention, reopen and original-byte replay. It is development-only and does
   NOT establish independent production Head authority or remote reservation.
5. PostgreSQL port wraps the SAME application pg pool; no second pool, registry
   or Health transaction system. Explicit direct/session/transaction pooler
   capabilities; UNKNOWN refuses session/prepared requirements. Single transaction,
   no implicit retry, parameterized owned DML framing, escaped/dollar quoted values
   and comments, confirmed COMMIT command tag, scope-finalized facade. The framing
   check is not an authorization parser for untrusted SQL or stored functions.
6. Actual ObjectStorageService wraps its SAME configured adapter through portable
   logical references. Actual metadata, generation-pinned reads, scanner writes,
   and conditional generation deletion are wired. GCS delete sends the actual SDK
   precondition; unsupported adapters/features never fall back to unsafe deletion.
   Optional list/copy/multipart/signed-read/retention capabilities are explicitly
   unsupported here, not falsely claimed implemented.
7. B03, identity, notification and consistent-backup contracts are INTERFACE READY.
   No new cloud SDK registry or resources; Maps/AI reuse existing provider types.
   Clerk/authentication and current provider configuration are unchanged. No actual
   cloud sandbox or provider conformance was asserted.
8. Closed migration manifest and ten-phase receipt/CAS coordinator with original
   identity/hash ownership, verified parity, read-only old-source preservation,
   lost-ACK/duplicate handling and restore evidence interfaces. Active SQLite
   MAIN/WAL/SHM ordinary object copy is refused. The test copies synthetic bytes;
   it is NOT an actual cloud migration, consistency proof, cutover or retirement.
9. Existing 16-group pipeline repaired rather than replaced. General CI validator
   had rejected its seventh existing workflow. Dedicated strict validation now
   checks branch fence, permissions, pinned actions/runtime, 16-group matrix and
   exact evidence commands/upload paths. Only workflow edit: explicitly exclude
   hidden files at the existing aggregate upload.
10. Read-only lock consistency checker verifies manifest/catalog/override and SRI
    metadata syntax, not installed tarball authenticity. Source scan uses canonical
    credential-excluding snapshot policy. Gitleaks retains actual match ranges;
    bounded residual-range rescans cannot broadly suppress adjacent token findings.

## Independent review and corrections
One separate read-only architect performed the Owner's three separately reasoned
A/source, B/security and C/evidence reviews. The original verdict is **FAIL** and
is retained verbatim. It independently checked actual source, production callers
and 38 raw log hashes, not merely implementation summaries.

Three genuine findings were fixed: ordinary UPDATE rejected by whole-string SET
matching; COMMIT uncertainty downgraded by a throwing release; authenticated replay
floor lost on a later Head read. New regressions exercise all three. A missing new
floor argument at the post-append call initially caused TS2554/runtime failures;
the real caller was corrected and those failed receipts are retained.
Current compiler/tests verify the fixes; **no second independent approval is
claimed**. The source-bound catalog includes all persistence source facts, so the
final matrix was rebuilt after changed Root bytes, not relabeled from old hashes.

## Verification — exact scope
- Current 16-group engineering matrix: **15 PASSED, source FAILED**; 83 raw command
  receipts. Overall engineeringChecksComplete is FALSE.
- Current node group: **44 passed, zero skipped**, including **12 Root tests**.
- Current PostgreSQL/object/migration/conditional-delete conformance: **13 passed**.
- Maintained API units: **50 passed**. Actual existing R2/GCS storage regressions:
  **56 passed**. CI tooling: **78 passed**; manifest regressions passed.
- Secret policy: **17 passed**; strict workflow/lock regressions **4 passed**.
- Current API application and maintained test TypeScript plus strict persistence
  TypeScript checks passed. Actual current API bundle built successfully.
- Actual final server bundle/source maps secret scan: **zero findings**.
- Mirrors, manifest checks, native builds, sanitizer/thread/static/component
  receipts and diff integrity are included. These are development components,
  not qualified production suppliers, formal acceptance or native qualification.
- Public Control Center landing rendered; signed-in UI was NOT verified.
  No service was restarted for this delivery.

## Security — do not mistake warnings for acceptance
Dependency audit before/after: **zero advisories of every severity**; lock unchanged.
SAST retains the same three findings with source-specific dispositions. Dataflow
reported no vulnerabilities. These are scan results, not proof of absence.

Expanded source secret scan: **2,689 raw candidates; 2,130 classified non-secret
integrity metadata; 559 UNREVIEWED**, exit 1. None originated in newly added source
or changed source bytes. Historical UUID transfer-credential-like values, test
sentinels, prose and minified manifest matches require exact semantic/custody review;
we cannot assume all are leaks or all are harmless. Historical receipts were not
changed, no reviewed exception was added, no broad allowlist or scanner suppression
was used. This remaining LOCAL security review is explicitly unfinished, not hidden
as an external dependency. It blocks a green source group and publication candidate.

## Remaining U2 work and authority
The complete source includes the current non-null Guard design catalog, 27 denial
definitions and physical pre-enforcement catalog, Safe Scratch/Inspector and native
Owner/VFS/Guardian/storage sources. **This wave did not fabricate operational Guard
definitions or modify their SQL.** Actual accepted successful-transition Oracle
semantics remain unproven. Complete current 130-site/28-term/ten-category matrices,
physical component receipts and new-resource supplement are attached.

The three real native supplier implementations, independent all-holder witness,
actual provider reserve/lookup/release/trust and Root carrier/Head authority,
finite whole-engine maxima, exact mapping backing identity and physical/native
qualification remain unestablished. Interface signatures and local fixtures do not
satisfy them. There is no genuine configured authorized capacity-provider sandbox.
See exact source bindings, missing input and local-work fields in the residual
matrix. Identity/notification/B03/backup/cloud adapters remain interfaces where
actual platform contracts or a separately authorized integration are missing.

## Git, hosted CI and preservation
Raw index before/after `{a['index_sha256']}`: byte-identical. HEAD, parent, tree,
branch, refs, graph, index entries/flags and staged diff unchanged; no staged paths.
GitHub default `main` verified separately through repository metadata and exact
ref status 200; unchanged `{json.loads((E/'github-main-verified-final.json').read_text())['sha']}`.
Development remains `{json.loads((E/'github-final.json').read_text())[1]['sha']}`.
An initial case-sensitive Main request returned 404; actual default main was then
verified, rather than inferring a missing branch.

No native Git Pane operation is available in the tools exposed to this session.
No shell/API/alternate-index substitute was used. No branch, commit, push, merge,
hosted run, deployment, migration, production data/R2/provider operation, cloud
resource or destructive Root action occurred. Dedicated validation refs were empty;
workflow-runs lookup returned 404. There is **no hosted Run ID or hosted CI claim**.
Even with publication tooling, the source/security gate is not green.

## Package contents
Complete source, all 31 changed paths, immutable entry and cumulative before-images,
both exact diffs, hashes and independently reconstructed diff bytes; all raw
commands/stdout/stderr/metadata, first failures, runtime identities, full matrices,
32-item deliverable index, independent review and corrections. Duplicate raw
metadata may be losslessly referenced; **stdout/stderr, source and diffs are direct
members**. Large binaries, transient SQLite/private payloads, credential stores,
node_modules and duplicate source scan forests are excluded, not application source.
""".encode())
files={}
def add(n,p):files[n]=Path(p)
for n in after:add("complete-source/"+n,ROOT/n)
for n in changed:add("changed-source/"+n,ROOT/n)
for p in OUT.rglob("*"):
 if p.is_file():add(p.relative_to(OUT).as_posix(),p)
allowed={".json",".stdout",".stderr",".txt",".md",".py",".mjs",".c",".patch",".diff",".d",".su",".bin",".jpg",".tmpl"}
for p in E.rglob("*"):
 if not p.is_file() or OUT in p.parents:continue
 parts=p.relative_to(E).parts
 if "entry-source" in parts or any(x in {"node_modules","node-compile-cache","cache","__pycache__"} for x in parts):continue
 if "security-source" in parts and "source" in parts[parts.index("security-source")+1:]:continue
 if p.suffix not in allowed:continue
 add("raw-evidence/"+p.relative_to(E).as_posix(),p)
target=OUT/"RAHAL_P2.12_U2_VENDOR_FOUNDATION_SOURCE_AND_CHANGE_PACKAGE.zip"
members={};refs={};seen={}
with zipfile.ZipFile(target,"x",zipfile.ZIP_DEFLATED,compresslevel=9) as z:
 for n,p in sorted(files.items()):
  data=p.read_bytes();meta={"bytes":len(data),"sha256":digest(data)};key=(len(data),meta["sha256"])
  if n.startswith("raw-evidence/") and key in seen and not n.endswith((".stdout",".stderr",".d",".su")):
   refs[n]={"identicalMember":seen[key],**meta};continue
  z.writestr(n,data);members[n]=meta;seen.setdefault(key,n)
 for n,data in {
  "RAW_EVIDENCE_CONTENT_REFERENCES.json":json.dumps(refs,indent=2).encode(),
  "README_EVIDENCE_RECONSTRUCTION.md":b"Source, before-images, changed files, diffs, stdout and stderr are direct members. For identical raw metadata, recreate each named file using identicalMember bytes, checking size and SHA256 from RAW_EVIDENCE_CONTENT_REFERENCES.json. No unique raw command evidence is discarded.\n",
 }.items():
  z.writestr(n,data);members[n]={"bytes":len(data),"sha256":digest(data)}
 z.writestr("MEMBER_SHA256.json",json.dumps(members,indent=2,sort_keys=True))
with zipfile.ZipFile(target) as z:
 assert z.testzip() is None
 for n,m in members.items():
  data=z.read(n);assert len(data)==m["bytes"] and digest(data)==m["sha256"],n
 for n,m in refs.items():
  data=z.read(m["identicalMember"]);assert len(data)==m["bytes"] and digest(data)==m["sha256"],n
assert target.stat().st_size<=104857600
save("DELIVERY.json",{"path":str(target),"bytes":target.stat().st_size,"sha256":filehash(target),
 "completeSourceFiles":len(after),"changedFiles":len(changed),"modified":len(modified),"new":len(added),
 "directMembers":len(members)+1,"identicalRawMetadataReferences":len(refs),"allMembersVerified":True,"bothDiffsReconstructed":True,
 "engineeringGroupsPassed":15,"engineeringGroupsFailed":1,"U2":"OPEN","U3":"NOT_ACTIVATED","U4":"NOT_ACTIVATED"})
print((OUT/"DELIVERY.json").read_text())
