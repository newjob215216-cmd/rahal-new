"""Complete source bytes/diffs/receipts; no Git or application operations."""
from pathlib import Path
import ast,hashlib,json,subprocess,re,zipfile,shlex,os
ROOT=Path.cwd();OUT=Path(__file__).resolve().parent
GIT=["git","--no-optional-locks","-c","core.fsmonitor=false","-c","core.untrackedCache=false","-c","diff.autoRefreshIndex=false"]
library=Path("generated-artifacts/p212-u2-production-continuation-20261129/package.py")
exec(compile(ast.Module(body=[n for n in ast.parse(library.read_text()).body
 if isinstance(n,ast.FunctionDef)],type_ignores=[]),str(library),"exec"))
P="artifacts/rahal/lib/rawEvidence/persistence/"
bi=read("before-identity.json");ai=read("after-identity.json")
ENTRY="dbebc64bc4fce5ce5f1cf1fb405053d38163db2c"
PARENT="c0684e867876caac2a318da54595ad0a73271a4d"
BASE="b67ce9af78cfbdd0c2965334c04129eee22c10cf"
assert bi["head_commit"]==ai["head_commit"]==ENTRY
assert bi["parent"]==ai["parent"]==PARENT
for k in ["branch","head_tree","index_sha256","repository_root"]:assert bi[k]==ai[k],k
for n in ["refs.txt","graph.txt","index-entries.bin","index-flags.txt","staged.diff"]:
 assert (OUT/("before-"+n)).read_bytes()==(OUT/("after-"+n)).read_bytes(),n
assert not (OUT/"after-staged.diff").read_bytes()
before=read("before-source-manifest.json")["files"];after=read("after-source-manifest.json")["files"]
prior=Path("generated-artifacts/p212-u2-full-campaign-20261129")
assert before==json.loads((prior/"after-source-manifest.json").read_text())["files"]
priorzip=prior/"RAHAL_P2.12_U2_FULL_CAMPAIGN_SOURCE_AND_CHANGE_PACKAGE.zip"
assert priorzip.stat().st_size==6141838
assert filehash(priorzip)=="b327392d031053afc1b46ab0124973e48af8465f95c46727c54c74ebaa7363d1"
assert not set(before)-set(after)
changed=sorted(n for n in after if after[n]!=before.get(n))
added=[n for n in changed if n not in before];modified=[n for n in changed if n in before]
assert (len(changed),len(modified),len(added))==(9,5,4),(changed,added)
assert all(n.startswith((P,"scripts/p212/")) for n in changed)
assert all(filehash(n)==after[n]["sha256"] for n in after if after[n].get("sha256"))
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
 "method":"Pure memory reconstruction from complete original bytes matched all live bytes; no worktree/index patch applied"})
save("changed-files.json",[{"path":n,"state":"ADDED" if n in added else "MODIFIED",
 "before":before.get(n),"after":after[n]} for n in changed])
names=sorted(set(cp)|{n for n in after if n.startswith(("artifacts/rahal/lib/rawEvidence/","scripts/p212/"))}|
 {"package.json","pnpm-lock.yaml","pnpm-workspace.yaml","artifacts/rahal/package.json",
 "artifacts/api-server/package.json","docs/authority/guardDecisionRegister.node.ts"})
for n in names:put("source/"+n,Path(n).read_bytes())
save("source-inventory.json",{"count":len(names),"files":{n:after[n] for n in names},
 "scope":"Complete Raw Evidence/P2.12 code and every cumulative changed file plus package inputs; not unrelated app, dependency, secret or database bytes"})
preservation={"branch":bi["branch"],"HEAD":ENTRY,"parent":PARENT,"tree":bi["head_tree"],
 "indexSHA256":bi["index_sha256"],"priorZIPBytes":priorzip.stat().st_size,"priorZIPSHA256":filehash(priorzip),
 "beforeMatchesAcceptedDeliveryEntries":len(before),"eligibleEntriesAfter":len(after),
 "modified":len(modified),"added":len(added),"deleted":0,"unchangedBaselineEntries":len(before)-len(modified),
 "protectedDifferences":[],"refsGraphIndexEntriesFlagsStagedContentUnchanged":True,
 "noGitWritesOrRemoteOrHostedCI":True,"noApplicationStartupOrRestart":True,
 "noActorSQLiteProviderR2DatabaseDeploymentOrMigration":True,"noU2AcceptanceOrU3U4Activation":True,
 "scope":"All eligible source/evidence entries; previous actual ZIP rehashed, not a claim to exhaustively rehash all ignored historical generated outputs"}
save("preservation.json",preservation)
for n,p in [
 ("authority/current-directive.txt","attached_assets/Pasted--RAHAL-P2-12-FULL-U2-CONSTRUCTION-AND-COMPLETION-CAMPAI_1795960716838.txt"),
 ("authority/controlling-plan.md","attached_assets/0_RAHAL_U2_LOCAL_GAPS_AND_EXECUTION_START_2026-11-28_1795901043801.md"),
 ("authority/replit.md","replit.md"),("authority/successor.md","docs/authority/RAHAL_P2_12_OWNER_AUTHORITY_SUCCESSOR_v1.0.md")]:
 put(n,Path(p).read_bytes())
def loc(file,anchor):
 n=P+file;text=Path(n).read_text();at=text.index(anchor)
 return {"path":n,"sha256":filehash(n),"anchor":anchor,"offset":at,"line":text[:at].count("\n")+1}
def row(item,kind,file,anchor,implemented,remaining):
 return {"item":item,"classification":kind,"location":loc(file,anchor),
  "implemented":implemented,"remainingWorkOrInput":remaining,"sourceComplete":False,"accepted":False}
matrix=[
 row("ORIGINAL_MAIN_AUTHORITY","LOCAL","originalSourceCustodyA431.node.h","static int r431_prepare",
 "Connected existing authenticated A27 handoff to one-use custody, baseline checkpoint and exact source identity before descriptor replacement.",
 "Complete authenticated original logical namespace, SQLite engine/file-role association, actual Owner read-only opener, Reader source authorization and Backup binding. Custody is NOT that completed issuer."),
 row("PROVIDER_DURABLE_BACKEND","LOCAL_AND_EXTERNAL","providerReservationA40.node.h","typedef struct",
 "Cleanup-only cold intent reconstruction, exact retry identity, signature revalidation and linked release recovery connected to Guardian.",
 "Actual approved durable journal reader/writer and authentication backend remain absent. Initial pending intent must be durable before provider submission, while bootstrap journal provisioning requires provider evidence. Establish a legitimate durable control-plane location without changing frozen journals or waiving that dependency. This is not solved by credentials."),
 row("PROVIDER_EXTERNAL_CONTRACT","EXTERNAL","providerReservationA40.node.h","static inline int r429_provider_recover",
 "Private native contract refuses absent trust/functions; no transport auto-submit during restoration.",
 "Authenticated actual provider endpoints/operations, signed canonical format and trust roots, quantity/lease/object guarantees, idempotency, reconciliation and release contract. No actual backend installed or provider receipt fabricated."),
 row("ALL_HOLDER_TERMINAL","LOCAL_AND_KERNEL","guardianHoldersA428.node.h","static R428Holders r428_local_holders",
 "Actual local tables plus raw cold obligations and source custody veto release; exact old identities retained without reviving FD/PID capabilities.",
 "Connect real Owner/Inspector/Worker/Broker/loader and SQLite-wrapper close observations, inherited OFDs/VMAs, mappings, in-flight operations, journal aliases and revalidation. terminal_authority424 remains NULL; no synthetic ACK."),
 row("TEN_CATEGORIES","LOCAL","inspectionGuardianA27.node.c","static void engine_file_plans40",
 "Accepted distinct existing producers and canonical plans preserved; original FD handoff and recovery lifecycle extended.",
 "Finish outstanding producer/metadata/alias/holder/recovery/terminal integrations from populated ten-category matrix. WorkerFiles and Other remain denied absent legitimate producers; no new placeholder producer."),
 row("L6_BACKUP","LOCAL_AND_ADMISSION","productionBackupA426.node.h","static int r426_native_binding426",
 "Accepted same-engine Backup body unchanged byte-for-byte; no filesystem copy or second engine substituted.",
 "Positive original MAIN/engine/Owner association and resource admission still absent; native_binding still refuses and actual Backup route remains incomplete."),
 row("RESOURCE_R3","LOCAL_AND_RUNTIME","runtimeAllocationProof.node.ts","const SPECS",
 "Existing inventory/model retained and recomputed for changed source; new native arenas included in actual root sizeof request; all six maxima unknown.",
 "Complete reachable/implicit producer multiplicity, payload, allocator/kernel overhead, overlap and terminal lifetime proofs; no numeric maximum invented."),
 row("MAPPING_AND_COW","KERNEL_AND_LOCAL","inspectionGuardianA27.node.c","static int engine_admit39",
 "Existing admission and mapping/device mismatch refusals preserved; no unchanged UFFD probe repeated.",
 "Exact runtime/support/DSO/backing-object/mm/OFD identity and COW resource qualification under the approved runtime remain required."),
 row("PHYSICAL_R5","LOCAL_AND_APPROVAL","productionBackupA426.node.h","static int r426_backup426",
 "Accepted comparator, profile and physical-catalog implementations/fixtures preserved; no unchanged fixture batch replayed.",
 "Full connected original-to-Scratch topology/Backup/catalog, file-backed failure/recovery/owned cleanup and final mandatory evidence; physical Guard equality remains approval-dependent."),
 row("GUARD_R3","OWNER","guardAuthority.node.ts","export",
 "All Guard definition/approval source bytes preserved; prior complete 76-candidate review carried with input continuity checks.",
 "Exact outstanding definition decisions, historical Permit conflict/original authority evidence; never infer operational approval from source or fixture equality.")
]
save("CURRENT_CONSTRUCTION_MATRIX.json",matrix)
put("PREVIOUS_REMAINING_PLAN_SOURCE_VIEW.json",(OUT/"model-current/remaining-dependency-matrix.json").read_bytes())
# Preserve original Guard register metadata as historical; do not fabricate a
# new approval or rewrite its HEAD. Verify the specific source inputs instead.
gpath=prior/"GUARD_DECISION_REGISTER_CURRENT.json";guard=json.loads(gpath.read_text())
gdiff=[n for n,h in guard["sourceHashes"].items() if not Path(n).is_file() or filehash(n)!=h]
assert guard["total"]==76 and not guard["operationallyAccepted"] and not guard["installed"]
put("GUARD_DECISION_REGISTER_RETAINED.json",gpath.read_bytes())
save("guard-review-continuity.json",{"priorSHA256":filehash(gpath),"total":76,
 "sourceInputDifferences":gdiff,"exactDefinitionSourceUnchanged":True,"operationallyAccepted":False,
 "metadata":"Retained original generator/HEAD metadata, not represented as a new generation or Owner approval"})
inventory=read("model-current/inventory-summary.json")
assert inventory["sites"]==1192 and inventory["semantic"]["examined"]==107 and inventory["errors"]==[]
assert inventory["semantic"]["examinedAdmissible"]==0
assert inventory["sourceSHA256"]==json.loads((OUT/"binding-current.stdout").read_text())["sourceSHA256"]
ledger=read("model-current/source-bound-resource-ledger.json")
assert ledger["memory"]["maximumBytes"] is None and ledger["accountingComplete"] is False
assert len(ledger["wholeEngineSixCategoryGraph"]["categories"])==6
assert len(read("model-current/ten-category-lifecycle-matrix.json"))==10
assert before[P+"productionBackupA426.node.h"]==after[P+"productionBackupA426.node.h"]
save("all-command-receipts.json",[json.loads(p.read_text()) for p in sorted(OUT.glob("*.receipt.json"))])
save("first-failures.json",[{"receipt":"before-close-counterexample",
 "classification":"EVIDENCE_HELPER_LANGUAGE_ERROR","raw":"before-close-counterexample.stderr",
 "cause":"An evidence-only JS helper attempted to evaluate unchanged C unsigned literal 1U.",
 "correction":"Compiled the exact unchanged pre-edit C statement with an inert close action instead; preserved failing helper output.",
 "final":"before-c-witness.receipt.json"},
 {"classification":"INITIAL_TEST_COUNT_LABELS_SUPERSEDED","raw":["predicates-recovered-holders.stdout","predicates-original-custody.stdout"],
 "cause":"New fixtures initially printed literal count labels, not instrumented assertion counts. Assertions passed but printed totals were not independently counted.",
 "correction":"Instrumented REQUIRE counters, reran only the two changed test files; final actual counts are 13 and 20.",
 "final":["predicates-holder-counted.receipt.json","predicates-source-counted.receipt.json"]}])
save("current-results.json",{"SOURCE_COMPLETE":False,"BUILD_VERIFIED":"SCOPED_NATIVE_LINK_ONLY",
 "TEST_VERIFIED":"FOCUSED_CONTRACTS_ONLY","UNIT_CLOSED":False,"U2":"OPEN","U3":"NOT_ACTIVATED","U4":"NOT_ACTIVATED",
 "applicationAdmission":"CLOSED","nativeMaterialization":"REFUSED","capacityStatus":"NOT_RESERVED",
 "accountingComplete":False,"inventory":inventory,
 "newChecks":{"providerRecovery":49,"rawHolderObligations":13,"originalCustody":20,"semanticSourceModel":8},
 "retainedChangedDependencyChecks":"Original provider, local-holder and storage predicates passed; see raw stdout, not additive unique-coverage claims",
 "Typescript":"Exact source/compiler/executable inputs matched prior zero-diagnostic receipt; not rerun",
 "fullIntegratedAcceptance":"NOT_RUN_SOURCE_INCOMPLETE_AND_ADMISSION_UNPROVED",
 "counterexample":"Original actual close statement published a replacement despite inert close=-1; current private transition retains uncertainty instead"})
node=json.loads(subprocess.check_output(["node","--input-type=module","-e",
 "import fs from'node:fs';import c from'node:crypto';console.log(JSON.stringify({version:process.version,path:process.execPath,sha256:c.createHash('sha256').update(fs.readFileSync(process.execPath)).digest('hex')}))"]))
cc=Path(subprocess.check_output(["which","cc"]).decode().strip()).resolve()
save("toolchain-identities.json",{"toolingNode":node,"compiler":str(cc),"compilerSHA256":filehash(cc),
 "compilerVersion":subprocess.check_output(["cc","--version"]).decode(),
 "currentGuardianSHA256":filehash(OUT/"guardian-current"),"sourceBindingSHA256":filehash(OUT/"source-catalog-current.h"),
 "approvedNode26Executed":False,"addonLoaded":False,"nativeQualified":False,
 "scope":"Tooling and compile/link identities only. Native executables that ran were inert contract/predicate fixtures, never Guardian, Owner, Worker or SQLite."})
crosswalk=[
 {"flow":"Owner existing SCM source -> Guardian -> custody -> ACK","calls":[loc("inspectionGuardianA27.node.c","if(m.type==A27_SOURCE)"),
  loc("originalSourceCustodyA431.node.h","static int r431_prepare"),loc("originalSourceCustodyA431.node.h","static int r431_complete")],
  "limit":"Positive SQLite wrapper/engine/Backup binding remains unfinished."},
 {"flow":"Guardian admission/recovery -> authenticated local journal restore -> same intent -> lookup/retry/release","calls":[
  loc("inspectionGuardianA27.node.c","static int engine_provider_ready427"),loc("providerReservationA40.node.h","static inline int r429_provider_recover"),
  loc("providerReservationA40.node.h","static inline int r427_request_reconcile")],
  "limit":"Actual journal and external transport/verifier backends remain disabled."},
 {"flow":"Raw base/reference recovery -> retained holder obligations -> actual local terminal veto","calls":[
  loc("recoveryHandoffWave4.node.h","static int r424_recovery_handoff"),loc("recoveryHandoffWave4.node.h","static R430RecoveryHolders r430_recovery_holders"),
  loc("guardianHoldersA428.node.h","static R428Holders r428_local_holders")],
  "limit":"No terminal authority or whole-process release inferred from local records."}
]
save("CURRENT_PRODUCTION_CALLER_CROSSWALK.json",crosswalk)
rows="\n".join(f"| {r['item']} | {r['classification']} | `{r['location']['path']}:{r['location']['line']}` | {r['remainingWorkOrInput']} |" for r in matrix)
files="\n".join(f"- `{n}` — `{after[n]['sha256']}`" for n in changed)
report=f"""# RAHAL P2.12 U2 construction — actual source delivery

## Formal status

| Status | Result |
|---|---|
| SOURCE COMPLETE | **NO** |
| BUILD VERIFIED | **SCOPED ONLY**: changed Guardian linked; not a complete U2 build/qualification |
| TEST VERIFIED | **SCOPED ONLY**: deterministic native contracts and source-model checks |
| UNIT CLOSED | **NO** |

U2 OPEN; U3/U4 NOT ACTIVATED. All six maxima UNKNOWN/null. Application admission
CLOSED, materialization REFUSED, capacity NOT_RESERVED, accounting incomplete.
**The complete campaign requested by the Owner has not been achieved.**
Independent local production work remains; it is not all an external blocker.

## Accepted descendant and immutable continuity

Owner named `{PARENT}`. The live clean descendant was `{ENTRY}`, whose parent is
that exact commit; branch `{bi['branch']}`, tree `{bi['head_tree']}`.
All {len(before):,} captured eligible entries exactly matched the last accepted
delivery's after-manifest. Its actual ZIP ({priorzip.stat().st_size:,} bytes)
rehashes to `{filehash(priorzip)}`. No archive restored.

HEAD/branch/refs/graph, index SHA `{bi['index_sha256']}`, staged entries/flags
and empty staged diff stayed unchanged. {len(changed)} paths changed: {len(modified)}
modified and {len(added)} added, zero deleted; {len(before)-len(modified):,} baseline
entries unchanged. Protected Health V9/V2, Task 8, API/mobile/SQL/Guard definitions
and approvals, workflows, runtime pins and A403/A402/A418 layouts were not changed.
No Git write, push, hosted CI, API restart, database/R2/provider operation, actor
launch, SQLite open, deployment, migration or unit acceptance ran.

## Production implementation

### Cold provider intent state machine

The accepted request/idempotency/quantity/release model was extended, not replaced.
Actual Guardian admission and its explicit cold recovery branch call the native
restorer only when private local-journal functions exist. Restoration:

- accepts only one authenticated, nonzero-sequence canonical intent;
- validates all ten quantity dimensions and full request identity;
- preserves the exact idempotency key across lost-response lookup and retry;
- reconstructs pending/uncertain state WITHOUT submitting automatically;
- independently re-verifies original provider-signed reservation/release bytes;
- refuses conflicting expected receipt hashes before publishing the outcome;
- restores linked release intent against the original reservation and key;
- permits expired authentic grants only for cleanup, not renewed admission;
- retains uncertain checkpoint outcomes in quarantine;
- blocks reentrancy across provider objects using one bounded decoding arena;
- never reanimates an old actor's resource grant: recoveryOnly forbids
  production new-effect admission even when the old receipt is authentic.

This is a **native authenticated-journal decoder/reconciler**, NOT a completed
durable storage backend. The actual local reader/writer/authenticator are still
NULL, as are real provider callbacks. The decoded structure is not a new on-disk
format, provider API, receipt, registry or alteration of frozen persisted layouts.
The pre-provider durability/bootstrap dependency remains explicit in the matrix.
Claiming actual durable process-restart recovery is not supported by these fixtures.

### Existing Owner-to-Guardian original descriptor path

The real A27 SCM_RIGHTS handler now checks one-use custody against the retained
baseline source identity, accepted baseline checkpoint, canonical held root,
authenticated metadata/provider gates and a read-only incoming FD before
replacing its original pin. It records both descriptors BEFORE consuming either.
The real close syscall result now controls whether the new pin/count/mask can
be published. On uncertainty, both identities remain recorded and no ACK/retry
is allowed. Actual final Guardian source close updates the custody record only
on unambiguous success; it does not assert Owner wrapper/global closure.

The original code ignored close failure. `before-close-witness.c` contains its
EXACT pre-edit statement, replayed with an inert close returning -1; it published
the replacement and incremented count/mask anyway. This is a bound statement
counterexample, not original actor execution or qualification.

This advances descriptor custody, **not** completed authenticated original
MAIN issuance, SQLite engine/file-role association, positive Owner opener or
Backup handoff. Those remain LOCAL unfinished production work.

### Raw cold holder reconstruction

Before normalization, the existing accepted raw base/reference pair now feeds a
tuple- and sequence-bound inventory of sessions, refs/OFD obligations, in-flight
operations, observations, shared descriptors/pages/mappings, quarantines,
unreaped actors, original-wrapper uncertainty and four still-retained journal
aliases. The actual local terminal scan consumes these retained obligations.
No journal FD/PID becomes a live capability. Local table emptiness cannot erase
old kernel/Owner obligations. `terminal_authority424` remains non-authoritative.
New static recovery/custody payloads are included in actual native root sizeof
admission requests. Allocator, callback, kernel and global lifetime costs remain
UNKNOWN; no finite whole-engine proof was invented.

## Checks and evidence scope

- Current Guardian compiled C11/O2 `-Wall -Wextra -Werror -mtls-dialect=gnu`,
  linked with `-Wl,-z,defs` against current source binding; **never executed**.
- New provider recovery contract: **49** counted checks, plus the changed-
  dependency retained provider contract. No live backend, file durability,
  provider receipt or external reservation was demonstrated.
- New raw-holder contract: **13** counted checks; source-custody transitions:
  **20** counted checks. Existing changed-dependency local-holder/storage
  predicates passed. No actual source-authority/actor/SQLite qualification.
- Current semantic/source-model tests: **8/8**, including fully populated
  payload/catalog/runtime binding consumer and unchanged canonical refusal.
- TypeScript was NOT rerun: every source/compiler/executable byte in the previous
  zero-diagnostic scoped receipt was rehashed and matched. Exact reuse evidence
  is included. No unchanged broad runtime, catalog, Guard or UFFD batch replayed.
- 1,192 source sites, 107 semantically reviewed, zero promoted to admissible,
  1,085 outside that review. Reused the existing generator, did not rebuild it.
- Both full patches independently reconstruct live bytes. `git diff --check`
  passed. All new raw stdout/stderr, commands, input bindings and compiler
  identities included. Initial hardcoded test count labels were replaced with
  real counters; superseded transcripts retained and not used as final counts.
- The first counterexample helper failed because C's 1U is not JavaScript.
  Its original stderr is preserved; the correction compiled the unchanged C
  statement rather than modifying production assertions or the old source.
- No approved Node26/support runtime executed. Node22 tooling and inert API
  predicates are NOT Native Qualification, positive production inspection,
  integrated U2 acceptance or physical kernel/storage evidence.

## Current system crosswalk, matrices and original evidence

`CURRENT_PRODUCTION_CALLER_CROSSWALK.json` binds new real callers to exact current
source SHA/line/offset. `model-current/` contains populated six-category, phase,
disk, metadata/recovery, ten-category, semantic and reachability matrices. Its
inherited evidence-label prose refers to prior source context; it is NOT new
test provenance. New authoritative receipts are `all-command-receipts.json`.
Previously accepted comparator, Backup body, Guard definitions and successful
fixture work were preserved, not reopened or replayed.

The retained complete 76-candidate Guard decision register carries its ORIGINAL
historical HEAD/generator metadata. `guard-review-continuity.json` rechecks its
specific source inputs; this does not fabricate new generation or Owner approval.
Historical Permit editions/naming conflict and unresolved operational approvals
remain unchanged.

## Remaining construction and precise dependencies

| Area | Classification | Current exact location | Missing work/input |
|---|---|---|---|
{rows}

These are remaining engineering/authority dependencies, not new L-level gates.
Full integrated changed-group and mandatory final U2 acceptance were NOT run:
the source is incomplete and positive runtime/resource/authority preconditions
are unproved. U3/U4 cannot activate. Existing source and accepted progress were
not discarded to manufacture a clean result.

## Package contents and exact changed source

{len(names)} complete relevant source/input files; all {len(changed)} new changed
paths and {len(cp)} cumulative changed paths included as actual source bytes.
`SOURCE_DIFF.patch` starts at `{ENTRY}`.
`CUMULATIVE_FROM_APPROVED_PARENT.patch` starts at `{BASE}`.
Every original modified file is included as a sealed before-image; additions
have explicit absence records. Source hashes, eligible manifests, raw commands,
build/test inputs, preserved first helper failure, state/protection comparisons,
all populated matrices and this report are included. This is not the unrelated
whole app/dependency/database checkout, nor merely a hash manifest.

{files}
"""
put("TECHNICAL_REPORT.md",report.encode())
save("packaging-provenance.json",{"pureFunctionLibrary":str(library),"sha256":filehash(library),
 "operation":"Extracted function definitions via AST; no prior packaging script top-level executed"})
assert git("rev-parse","HEAD").decode().strip()==ENTRY
assert filehash(".git/index")==bi["index_sha256"]
assert git("ls-files","--stage","-z")==(OUT/"before-index-entries.bin").read_bytes()
assert not git("diff","--cached","--binary","--no-ext-diff","--no-textconv")
contents={str(p.relative_to(OUT)):{"sha256":filehash(p),"bytes":p.stat().st_size}
 for p in sorted(OUT.rglob("*")) if p.is_file() and p.suffix!=".zip"
 and p.name not in ["ZIP_RECEIPT.json","CONTENTS_SHA256.json"]}
save("CONTENTS_SHA256.json",contents)
zpath=OUT/"RAHAL_P2.12_U2_CONSTRUCTION_SOURCE_AND_CHANGE_PACKAGE.zip"
with zipfile.ZipFile(zpath,"x",compression=zipfile.ZIP_DEFLATED,compresslevel=6) as z:
 for n in sorted([*contents,"CONTENTS_SHA256.json"]):z.write(OUT/n,n)
with zipfile.ZipFile(zpath) as z:
 assert z.testzip() is None
 for n,v in contents.items():assert digest(z.read(n))==v["sha256"],n
 assert all("source/"+n in z.namelist() for n in changed)
receipt={"file":str(zpath.relative_to(ROOT)),"bytes":zpath.stat().st_size,"sha256":filehash(zpath),
 "entries":len(contents)+1,"completeSourceFiles":len(names),"incrementalChangedPaths":len(changed),
 "cumulativeChangedPaths":len(cp),"HEAD":ENTRY,"parent":PARENT,"branch":bi["branch"],
 "indexSHA256":bi["index_sha256"],"SOURCE_COMPLETE":False,"BUILD_VERIFIED":"SCOPED_ONLY",
 "TEST_VERIFIED":"FOCUSED_ONLY","UNIT_CLOSED":False,"U2":"OPEN","U3":"NOT_ACTIVATED","U4":"NOT_ACTIVATED"}
save("ZIP_RECEIPT.json",receipt);print(json.dumps(receipt,indent=2))
