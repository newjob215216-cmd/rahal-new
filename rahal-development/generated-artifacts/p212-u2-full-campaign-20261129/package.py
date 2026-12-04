"""Read-only Git/source reconciliation and self-contained change delivery."""
from pathlib import Path
import ast,hashlib,json,subprocess,re,zipfile,shlex,os
ROOT=Path.cwd();OUT=Path(__file__).resolve().parent
GIT=["git","--no-optional-locks","-c","core.fsmonitor=false","-c","core.untrackedCache=false","-c","diff.autoRefreshIndex=false"]
library=Path("generated-artifacts/p212-u2-production-continuation-20261129/package.py")
exec(compile(ast.Module(body=[n for n in ast.parse(library.read_text()).body
 if isinstance(n,ast.FunctionDef)],type_ignores=[]),str(library),"exec"))
P="artifacts/rahal/lib/rawEvidence/persistence/"
bi=read("before-identity.json");ai=read("after-identity.json")
ENTRY="c0684e867876caac2a318da54595ad0a73271a4d"
PARENT="db0701b9a0fda193a10c59f3a027051395495e23"
BASE="b67ce9af78cfbdd0c2965334c04129eee22c10cf"
assert bi["head_commit"]==ai["head_commit"]==ENTRY
assert bi["parent"]==ai["parent"]==PARENT
for k in ["branch","head_tree","index_sha256","repository_root"]:assert bi[k]==ai[k],k
for n in ["refs.txt","graph.txt","index-entries.bin","index-flags.txt","staged.diff"]:
 assert (OUT/("before-"+n)).read_bytes()==(OUT/("after-"+n)).read_bytes(),n
assert not (OUT/"after-staged.diff").read_bytes()
before=read("before-source-manifest.json")["files"]
after=read("after-source-manifest.json")["files"]
prior=Path("generated-artifacts/p212-u2-l6-dual-handle-20261129")
assert before==json.loads((prior/"after-source-manifest.json").read_text())["files"]
priorzip=prior/"RAHAL_P2.12_U2_L6_DUAL_HANDLE_SOURCE_AND_CHANGE_PACKAGE.zip"
assert priorzip.stat().st_size==5192414
assert filehash(priorzip)=="03069de35e4936c688ef09a95e2848ddbfd2abca9584670589c20f7683b0ca98"
assert not set(before)-set(after)
changed=sorted(n for n in after if after[n]!=before.get(n))
added=[n for n in changed if n not in before];modified=[n for n in changed if n in before]
assert (len(changed),len(modified),len(added))==(14,10,4),(changed,added)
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
 "method":"Reconstructed every unified patch in memory from before-bytes and compared complete live bytes; no patch applied to the workspace"})
save("changed-files.json",[{"path":n,"state":"ADDED" if n in added else "MODIFIED",
 "before":before.get(n),"after":after[n]} for n in changed])
names=sorted(set(cp)|{n for n in after if n.startswith(("artifacts/rahal/lib/rawEvidence/","scripts/p212/"))}|
 {"package.json","pnpm-lock.yaml","pnpm-workspace.yaml","artifacts/rahal/package.json",
 "artifacts/api-server/package.json","docs/authority/guardDecisionRegister.node.ts"})
for n in names:put("source/"+n,Path(n).read_bytes())
save("source-inventory.json",{"count":len(names),"files":{n:after[n] for n in names},
 "scope":"Complete Raw Evidence/P2.12 source and every cumulative changed file, package inputs and Guard view; not an unrelated full app/dependency/database checkout"})
preservation={"branch":bi["branch"],"HEAD":ENTRY,"parent":PARENT,"tree":bi["head_tree"],
 "indexSHA256":bi["index_sha256"],"priorZIP":str(priorzip),"priorZIPBytes":priorzip.stat().st_size,
 "priorZIPSHA256":filehash(priorzip),"beforeMatchesPriorDeliveryEntries":len(before),
 "eligibleEntriesAfter":len(after),"modified":len(modified),"added":len(added),"deleted":0,
 "unchangedBaselineEntries":len(before)-len(modified),"protectedDifferences":[],
 "refsGraphIndexEntriesIndexFlagsAndStagedDiffUnchanged":True,
 "noGitWritesOrRemoteOperations":True,"noAPIOrApplicationStartupOrRestart":True,
 "noActorSQLiteDatabaseProviderR2OrNetworkOperation":True,"noU2AcceptanceOrU3U4Activation":True,
 "scope":"Every eligible baseline entry outside the explicit changed paths compared; prior ZIP rehashed, not an exhaustive rehash of ignored historical outputs",
 "memory":"Ignored existing project-methodology note extended with a source-proof import-rewrite lesson; no product, authority or tracked-source change"}
save("preservation.json",preservation)
for n,p in [
 ("authority/current-directive.txt","attached_assets/Pasted--RAHAL-P2-12-FULL-U2-IMPLEMENTATION-CAMPAIGN-Owner-Dire_1795957856507.txt"),
 ("authority/controlling-plan.md","attached_assets/0_RAHAL_U2_LOCAL_GAPS_AND_EXECUTION_START_2026-11-28_1795901043801.md"),
 ("authority/replit.md","replit.md"),
 ("authority/successor.md","docs/authority/RAHAL_P2_12_OWNER_AUTHORITY_SUCCESSOR_v1.0.md")]:put(n,Path(p).read_bytes())
def loc(file,anchor):
 n=P+file;text=Path(n).read_text();at=text.index(anchor)
 return {"path":n,"sha256":filehash(n),"anchor":anchor,"offset":at,"line":text[:at].count("\n")+1}
def dep(key,kind,file,anchor,remaining,missing):
 return {"item":key,"type":kind,"location":loc(file,anchor),"remaining":remaining,
  "preciseMissingInput":missing,"sourceComplete":False,"gateAccepted":False}
matrix=read("model-current/remaining-dependency-matrix.json")
matrix.extend([
 dep("PROVIDER_COLD_RECONCILIATION","LOCAL_AND_EXTERNAL","providerReservationA40.node.h","static inline int r427_request_begin",
 "Same retained intent retries/reconciles locally; process-restart reconstruction and real durable transport backend are not implemented.",
 "Local authenticated durable-intent restoration work; real provider endpoint/operations/signing provenance/receipt schema/capacity and release contract remain unsupplied."),
 dep("PROVIDER_AUTHORITY","EXTERNAL","providerReservationA40.node.h","typedef struct",
 "Private proposed native request/receipt fields are not a verified Replit API. Provider verifier and all transport callbacks remain NULL in production.",
 "Authenticated provider contract, trusted signature root and canonical signed bytes, workspace/volume/lease binding, quantity guarantees, idempotency and release authority."),
 dep("LOCAL_VERSUS_GLOBAL_RETAINERS","LOCAL_AND_KERNEL","guardianHoldersA428.node.h","static int r428_local_retired",
 "Actual local tables now veto release; they cannot prove whole-process mappings, allocator/loader release, remote actors or global kernel retirement.",
 "Complete producer-to-holder-to-terminal evidence across all actors, kernel/DSO/allocator/COW and bootstrap journals. Existing terminal_authority424 remains NULL."),
 dep("ORIGINAL_SOURCE_ISSUER","LOCAL_AND_ADMISSION","inspectionGuardianA27.node.c","static int engine_admit39",
 "Real original-source authentication/issuer, complete admitted Source/Scratch pairing and positive Owner control chain remain unfinished.",
 "Production source-authority issuer and actual tuple/engine/host/VFS/Owner receipt chain, with all admission preconditions proved."),
 dep("RUNTIME_OBSERVER_GLOBAL_BOUND","LOCAL","runtimeObserverBudget.node.ts","export class RuntimeObserverBudget",
 "Observer arenas narrowed before encoding; instance counts, metadata, object graphs, failed attempts and GC overlap are still unknown.",
 "Source-complete finite actor/instance/lifetime and allocator/kernel bound derivations; no numeric maximum or admission invented."),
 dep("PAYLOAD_TEST_PROVENANCE","CORRECTED_MAINTAINED_TEST","resourceCatalogProofA34.node.test.ts","test('A24 Readiness preserves",
 "Historical d635d... projection pin did not match the pre-edit live descendant. Before-module evaluation reproduced e52ade...; exact three source-identity fields normalized.",
 "None for this source projection correction. Original failed receipts and before-images retained; not native or U2 acceptance.")
])
save("CURRENT_BLOCKER_MATRIX.json",matrix)
inventory=read("model-current/inventory-summary.json")
assert inventory["sourceSHA256"]==json.loads((OUT/"binding-current.stdout").read_text())["sourceSHA256"]
assert inventory["sites"]==1191 and inventory["semantic"]["examined"]==107
assert inventory["semantic"]["examinedAdmissible"]==0 and inventory["errors"]==[]
ledger=read("model-current/source-bound-resource-ledger.json")
assert ledger["memory"]["maximumBytes"] is None and ledger["accountingComplete"] is False
assert len(ledger["wholeEngineSixCategoryGraph"]["categories"])==6
assert len(read("model-current/ten-category-lifecycle-matrix.json"))==10
receipts=[json.loads(p.read_text()) for p in sorted(OUT.glob("*.receipt.json"))]
save("all-command-receipts.json",receipts)
save("first-failures.json",[
 {"receipt":"js","classification":"BOUND_ERROR_CONTRACT_AND_STALE_POLICY_PIN",
  "cause":"Four exact maintained observer-byte-limit assertions caught a changed exception contract; populated resource consumer refused stale sourcePolicy.",
  "correction":"Translate only A24_READY_BOUND to RUNTIME_OBSERVER_BYTE_LIMIT with original cause; rebind exact reviewed sourcePolicy bytes. No broadened accepted errors."},
 {"receipt":"readiness","classification":"INSUFFICIENT_SELECTOR_AND_STALE_POLICY_PIN",
  "cause":"Lowercase readiness selector did not cover uppercase Readiness cases. Its two selected checks refused stale policy.",
  "correction":"Use [Rr]eadiness and actual TAP test identities; do not count unexecuted tests."},
 {"receipt":"readiness-repaired","classification":"STALE_PREEXISTING_PROJECTION_PIN",
  "cause":"29 passed; one whole-model historical pin stale against the actual pre-edit descendant.",
  "correction":"Evaluate original module from immutable before-images, compare every non-readiness field except exactly three policy identity fields; preserve old failed logs."},
 {"receipt":"readiness-preservation","classification":"INCOMPLETE_PIN_PROJECTION",
  "cause":"Initial repair normalized two policy bindings but omitted nested Process source identity; historical aggregate pin also predated live baseline.",
  "correction":"Normalize exactly three independently verified current policy pins; bind preserved payload to reproduced pre-edit model, not an arbitrary new hash."},
 {"receipt":"baseline-payload-proof","classification":"EVIDENCE_HELPER_IMPORT_REWRITE",
  "cause":"Broad textual import rewrite also changed quoted imports inside the historical source-proof projection.",
  "correction":"Rewrite actual anchored import declarations only; before-module reproducibility and field equality then passed."},
 {"receipt":"model-export-current","classification":"EVIDENCE_OUTPUT_BOUNDARY_REFUSAL",
  "cause":"Helper supplied an absolute output path to a source exporter requiring generated-artifacts-relative output.",
  "correction":"Normalize only new evidence output path; original exporter boundary retained, final populated model export passed."},
 {"receipt":"package-first-tool-transcript.txt","classification":"EVIDENCE_LOCATION_LOOKUP",
  "cause":"Package matrix looked for static int where the real provider function is static inline int.",
  "correction":"Use exact actual function declaration. Existing before-images, complete patches and source files compared on rerun rather than overwritten."}
])
node=json.loads(subprocess.check_output(["node","--input-type=module","-e",
 "import fs from'node:fs';import c from'node:crypto';console.log(JSON.stringify({version:process.version,path:process.execPath,realPath:fs.realpathSync(process.execPath),sha256:c.createHash('sha256').update(fs.readFileSync(process.execPath)).digest('hex')}))"]))
cc=Path(subprocess.check_output(["which","cc"]).decode().strip()).resolve()
save("toolchain-identities.json",{"toolingNode":node,"compilerPath":str(cc),"compilerSHA256":filehash(cc),
 "compilerVersion":subprocess.check_output(["cc","--version"]).decode(),
 "TypeScript":read("compile.json"),"approvedRuntimeExecuted":False,"nativeABIQualified":False,
 "GuardianCurrentUnqualifiedBinarySHA256":filehash(OUT/"guardian-current-unqualified"),
 "runtimeBoundaries":"Tooling identities only. Current Guardian linked, never executed. Native tests invoke private pure predicates with fixture-only callbacks; no actors, SQLite opens, providers or native addon loads."})
current={"sourceSHA256":inventory["sourceSHA256"],"eligibleUmbrella":read("after-umbrella.json"),
 "compiledGuardian":"link-guardian-current.receipt.json","fixtureInputs":"native-inputs-final.json",
 "fixtureDependencyFilesRehashedUnchangedAfterCompilation":True,"TypeScript":"compile.json",
 "javascript":{"runtimeTests":30,"readinessTests":30,"receipts":["js-repaired.receipt.json","readiness-current.receipt.json"]},
 "nativePredicates":{"provider":55,"retainers":25,"storage":79,"physicalOrProductionAuthority":False},
 "fullIntegratedU2Acceptance":"NOT_RUN_SOURCE_INCOMPLETE_AND_UNADMITTED",
 "SOURCE_COMPLETE":False,"U2":"OPEN","U3":"NOT_ACTIVATED","U4":"NOT_ACTIVATED",
 "accountingComplete":False,"capacityStatus":"NOT_RESERVED","nativeMaterialization":"REFUSED","applicationAdmission":"CLOSED"}
save("current-results.json",current)
rows="\n".join(f"| {d['item']} | {d['type']} | `{d['location']['path']}:{d['location']['line']}` | {d['remaining']} | {d['preciseMissingInput']} |" for d in matrix)
files="\n".join(f"- `{n}` — {after[n]['sha256']}" for n in changed)
report=f"""# RAHAL P2.12 U2 — source-construction delivery

## Exact status and limits

**SOURCE COMPLETE: NO. U2 OPEN. U3/U4 NOT ACTIVATED.** This is substantial
source progress, not fulfillment of the Owner's complete-campaign objective.
Independent local implementation remains; it is not all an external blocker.
No final U2 acceptance was run because source and positive admission are incomplete.
All six maximum-live values remain UNKNOWN/null; accounting incomplete,
capacity NOT_RESERVED, native materialization REFUSED, application admission CLOSED.

## Baseline reconciliation and preservation

HEAD `{ENTRY}`, parent `{PARENT}`, committed tree `{bi['head_tree']}`;
branch `{bi['branch']}`. Before capture exactly matched the previous delivery's
{len(before):,} eligible entries. Its actual {priorzip.stat().st_size:,}-byte ZIP
rehashes to `{filehash(priorzip)}`. No archive was restored.

{len(changed)} changed paths ({len(modified)} modified, {len(added)} new), zero deleted.
{len(before)-len(modified):,} existing entries are byte-identical. Git HEAD, branch,
tree, refs/graph, index SHA `{bi['index_sha256']}`, entries, flags and empty staged
diff are unchanged. Health V9/V2, Task 8, SQL/Guard definitions/approvals, runtime
pins, API, configuration, workflows, migrations and deployments remain untouched.
No remote, hosted CI, provider/R2, live database, positive session, SQLite open,
Guardian/Owner/Worker launch, API restart, Git write or acceptance operation ran.

## Actual connected implementation

1. **Provider lifecycle and production callers.** The prior native adapter
   now tracks a private immutable request/intent/config snapshot, identity tuple,
   all ten four-dimensional quantities, idempotency, journal-before-send ordering,
   uncertain response, same-intent retry/lookup, verified reservation, linked
   verified release, checkpoint ambiguity/quarantine and reentrancy/mutation
   refusal. Submitted requests do not reserve capacity. Expired reservations
   refuse new effects but can still enter authenticated cleanup. Creation,
   bootstrap and metadata callers now require authenticated CONFIRMED state,
   exact tuple and backing object instead of trusting a RESERVED flag.
   Guardian resumes its SAME held root after a pending provider answer; it
   does not issue another root hold or mistake empty bootstrap for ready control.
   Provider verifier, transport and checkpoint callbacks remain unconfigured:
   **this private struct is not a verified Replit API or receipt contract.**
   Cold-process intent restoration and actual authenticated backend remain absent.
   No persisted A403/A402/A418 layout or capacity guarantee was changed.

2. **Real local retainer integration.** Guardian's actual fixed session,
   reference/FD/SHM, launch, shared-object, local-object, metadata, pool-alias and
   source-control tables now produce a tuple-bound retainer veto before provider
   release. Open, uncertain, quarantined and failed-cleanup state refuses release.
   This is a necessary LOCAL view only. It does not replace the independent
   all-holder/kernel/loader/allocator authority; `terminal_authority424` and pool
   terminal authority remain NULL. No terminal/global release is asserted.

3. **Pre-effect observer arenas.** The actual bounded readiness serializer
   accepts an explicitly narrowing ceiling, refuses invalid/enlarged ceilings
   before Buffer allocation, and bounds BigInt conversion against the remaining
   ceiling. Runtime observer passes min(per-event, remaining aggregate budget)
   before encoding, refuses proxy limits without invoking traps, and preserves
   the maintained exact observer error contract. Failed encodings retain nothing.
   Additional threshold temporaries and native provider/retainer/static workspace
   are source-recorded unknown costs, not omitted from a fabricated finite maximum.

4. **Current models and historical continuity.** Actual populated payload,
   catalog and runtime proof consumers bind current source; 1,191 sites,
   107 semantically examined, zero admitted by that review, 1,084 outside it.
   The maintained Readiness preservation pin already differed from the pre-edit
   descendant. `baseline-payload-comparison.json` evaluates the ORIGINAL module
   from immutable before-images and proves every non-readiness field unchanged
   except exactly three explicit policy source-identity fields. No historical
   source or failed receipt was rewritten. The current canonical Guard view
   carries all 76 candidates with unchanged definitions/approval state and
   unresolved naming conflict; it is NOT operational approval.

## Verification and failures

- Current focused runtime/source JavaScript: **30/30**.
- Current focused readiness/serialization/source-model JavaScript: **30/30**.
- Scoped TypeScript 5.9.3: **zero diagnostics, no emit** (`compile.json`).
- Guardian C11 O2 `-Wall -Wextra -Werror -mtls-dialect=gnu` linked with
  `-Wl,-z,defs` against a freshly regenerated current source binding; never run.
- Private provider fixture: **55/55**; native local-holder fixture **25/25**;
  changed-dependency native storage predicates **79/79**.
  Actual dependency bytes were rehashed after subsequent TS/test-only changes,
  not re-executed unchanged. These are pure fixtures/predicates, NOT physical,
  provider, trusted inspection, SQLite, actor-death or global-release qualification.
- Full populated current model export and both complete patch reconstructions
  succeeded; `git diff --check` passed.
- All first failures and helper boundary failures remain in raw logs and
  `first-failures.json`. Do not interpret an earlier failing receipt as PASS.
  The lowercase initial selector was inadequate; only the final actual 30-case
  readiness TAP transcript establishes that changed-group result.
- No approved Node26/support runtime executed or addon loaded. Tooling Node22,
  SDK headers and successful link do NOT establish frozen runtime/ABI qualification.

## Populated matrices, source graph and residual dependencies

`model-current/` contains the fully populated resource ledger, six-category
maximum-live graph, phase resource matrix, disk obligations, ten-category
lifecycle matrix, metadata/recovery matrix, semantic inventory and exact
source reachability graph. These are SOURCE derivations, not acceptance.
Its inherited caller-crosswalk `evidence` labels describe older source context,
not tests executed here; authoritative NEW receipts are `all-command-receipts.json`
and `current-results.json`. No historical test batch was rerun to imply freshness.

`CURRENT_BLOCKER_MATRIX.json` is the delivery's consolidated dependency matrix.
Every location has exact source SHA, anchor, byte offset and line. Local engineering
must continue through the existing L1–L8 plan; this report does not classify local
unfinished work as an Owner/provider dependency. Exact SQL operational approval,
provider trust and kernel backing evidence cannot be invented.

| Item | Classification | Exact source | Remaining impact | Missing work/input |
|---|---|---|---|---|
{rows}

## Complete source/change contents

`source/` contains {len(names)} complete relevant source/input files, including
every incremental and cumulative changed path; this is not just a hash manifest.
`SOURCE_DIFF.patch`: complete current {len(changed)}-path diff from entry HEAD.
`CUMULATIVE_FROM_APPROVED_PARENT.patch`: complete {len(cp)}-path cumulative diff
from `{BASE}`. Both patches independently reconstruct the live bytes in memory,
without modifying a worktree or Git index. Before-images, absence records, source
hashes, raw successful AND failed logs, compiler inputs, runtime tooling identities,
Guard review data, preservation results and this report are included.

{files}

## Closure decision

No L1–L8 unit, R3, R4, R5 or U2 is declared CLOSED. No positive provider or global
terminal receipt exists. U3/U4 are inactive. Remaining local source work includes
the original-source issuer/positive Owner path, crash reconstruction/backend,
full holder and physical-release lifecycle, all ten category producer/recovery
paths, whole-engine limits and the source prerequisites of final acceptance.
The full campaign is **incomplete**, notwithstanding this delivery's passing
focused checks. Existing predecessor gates remain authoritative.
"""
put("TECHNICAL_REPORT.md",report.encode())
save("packaging-provenance.json",{"functionLibrary":str(library),"sha256":filehash(library),
 "operation":"Extracted pure helper definitions with AST; no prior packaging module top-level executed"})
assert git("rev-parse","HEAD").decode().strip()==ENTRY
assert filehash(".git/index")==bi["index_sha256"]
assert git("ls-files","--stage","-z")==(OUT/"before-index-entries.bin").read_bytes()
assert not git("diff","--cached","--binary","--no-ext-diff","--no-textconv")
contents={str(p.relative_to(OUT)):{"sha256":filehash(p),"bytes":p.stat().st_size}
 for p in sorted(OUT.rglob("*")) if p.is_file() and p.suffix!=".zip"
 and p.name not in ["ZIP_RECEIPT.json","CONTENTS_SHA256.json"]}
save("CONTENTS_SHA256.json",contents)
zpath=OUT/"RAHAL_P2.12_U2_FULL_CAMPAIGN_SOURCE_AND_CHANGE_PACKAGE.zip"
with zipfile.ZipFile(zpath,"x",compression=zipfile.ZIP_DEFLATED,compresslevel=6) as z:
 for n in sorted([*contents,"CONTENTS_SHA256.json"]):z.write(OUT/n,n)
with zipfile.ZipFile(zpath) as z:
 assert z.testzip() is None
 for n,v in contents.items():assert digest(z.read(n))==v["sha256"],n
 assert all("source/"+n in z.namelist() for n in changed)
receipt={"file":str(zpath.relative_to(ROOT)),"bytes":zpath.stat().st_size,"sha256":filehash(zpath),
 "entries":len(contents)+1,"completeSourceFiles":len(names),"incrementalChangedPaths":len(changed),
 "cumulativeChangedPaths":len(cp),"HEAD":ENTRY,"parent":PARENT,"branch":bi["branch"],
 "indexSHA256":bi["index_sha256"],"SOURCE_COMPLETE":False,"U2":"OPEN","U3":"NOT_ACTIVATED","U4":"NOT_ACTIVATED"}
save("ZIP_RECEIPT.json",receipt);print(json.dumps(receipt,indent=2))
