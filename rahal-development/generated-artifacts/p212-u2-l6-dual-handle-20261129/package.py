"""Reconstruct source patches, verify preservation, package without Git writes."""
from pathlib import Path
import ast,hashlib,json,subprocess,re,zipfile,shlex,os
ROOT=Path.cwd();OUT=Path(__file__).resolve().parent
GIT=["git","--no-optional-locks","-c","core.fsmonitor=false","-c","core.untrackedCache=false","-c","diff.autoRefreshIndex=false"]
library=Path("generated-artifacts/p212-u2-production-continuation-20261129/package.py")
exec(compile(ast.Module(body=[n for n in ast.parse(library.read_text()).body if isinstance(n,ast.FunctionDef)],type_ignores=[]),str(library),"exec"))
bi=read("before-identity.json");ai=read("after-identity.json")
ENTRY=bi["head_commit"];PARENT=bi["parent"];BASE="b67ce9af78cfbdd0c2965334c04129eee22c10cf"
assert ENTRY==ai["head_commit"]=="db0701b9a0fda193a10c59f3a027051395495e23"
assert PARENT==ai["parent"]=="6e6e926235f9069fad7463c88c6d6a5dce209858"
git("merge-base","--is-ancestor",PARENT,ENTRY)
before=read("before-source-manifest.json")["files"];after=read("after-source-manifest.json")["files"]
prior=Path("generated-artifacts/p212-u2-integrated-l1-l6-20261129")
assert before==json.loads((prior/"after-source-manifest.json").read_text())["files"]
priorzip=prior/"RAHAL_P2.12_U2_INTEGRATED_L1_L6_SOURCE_AND_CHANGE_PACKAGE.zip"
assert filehash(priorzip)=="9586d7e754352789f662e4a5f74532992a69e768a66a6373deb47e6818985f05"
for k in ["branch","head_tree","index_sha256"]:assert bi[k]==ai[k],k
for n in ["refs.txt","graph.txt","index-entries.bin","index-flags.txt","staged.diff"]:
 assert (OUT/("before-"+n)).read_bytes()==(OUT/("after-"+n)).read_bytes(),n
assert not (OUT/"before-staged.diff").read_bytes()
assert not set(before)-set(after)
changed=sorted(n for n in after if after[n]!=before.get(n))
added=[n for n in changed if n not in before];modified=[n for n in changed if n in before]
assert (len(changed),len(modified),len(added))==(8,5,3)
assert all(n.startswith(("artifacts/rahal/lib/rawEvidence/persistence/","scripts/p212/")) for n in changed)
for n,v in after.items():
 if v.get("sha256"):assert filehash(n)==v["sha256"],n
for n in modified:
 b=git("show",ENTRY+":"+n);assert digest(b)==before[n]["sha256"]
 put("before-images/"+n,b);(OUT/"before-images"/n).chmod(0o444)
save("absent-before.json",added)
inc=diff(ENTRY);cum=diff(BASE);since=diff(PARENT)
put("SOURCE_DIFF.patch",inc);put("CUMULATIVE_SOURCE_DIFF.patch",cum);put("SINCE_PREVIOUS_OWNER_HEAD.patch",since)
cp=sorted(n.decode() for n in re.findall(rb"^\+\+\+ b/(.+)$",cum,re.M))
existed=set(git("ls-tree","-r","--name-only",BASE,"--",*cp).decode().splitlines())
for n in existed:put("before-approved-parent/"+n,git("show",BASE+":"+n))
assert set(reconstruct(inc,lambda n:git("show",ENTRY+":"+n) if n in before else b""))==set(changed)
assert set(reconstruct(cum,lambda n:git("show",BASE+":"+n) if n in existed else b""))==set(cp)
save("diff-reconstruction.json",{"incrementalPaths":len(changed),"cumulativePaths":len(cp),
 "result":"Full incremental and cumulative patches independently reconstructed in memory; all result bytes equal current live files"})
save("changed-files.json",[{"path":n,"state":"ADDED" if n in added else "MODIFIED","before":before.get(n),"after":after[n]} for n in changed])
names=sorted(n for n in after if n.startswith(("artifacts/rahal/lib/rawEvidence/","scripts/p212/")) or n in cp or n in
 ["package.json","pnpm-lock.yaml","pnpm-workspace.yaml","artifacts/rahal/package.json","artifacts/api-server/package.json"])
assert set(cp).issubset(after)
for n in names:put("source/"+n,Path(n).read_bytes())
save("source-inventory.json",{"count":len(names),"files":{n:after[n] for n in names},
 "scope":"Complete relevant Raw Evidence/P2.12 source, all cumulative files and package inputs; other eligible source covered by full before/after manifests"})
for n,p in [
 ("authority/current-directive.txt","attached_assets/Pasted--RAHAL-P2-12-L6-Production-Dual-Handle-Backup-Implement_1795954845673.txt"),
 ("authority/controlling-plan.md","attached_assets/0_RAHAL_U2_LOCAL_GAPS_AND_EXECUTION_START_2026-11-28_1795901043801.md"),
 ("authority/successor.md","docs/authority/RAHAL_P2_12_OWNER_AUTHORITY_SUCCESSOR_v1.0.md"),
 ("authority/replit.md","replit.md")]:put(n,Path(p).read_bytes())
deps=read("native-reuse.json")
for group,entries in deps["dependencies"].items():
 for n,h in entries.items():assert filehash(n)==h,(group,n)
for name in ["current-js","current-compile","current-binding","current-diff-check","syntax-reader",
 "predicates-l6","predicates-inspector","link-reader","reader-dynamic-dependencies","export"]:
 assert read(name+".receipt.json")["exit"]==0,name
js=(OUT/"current-js.stdout").read_text();assert re.search(r"^# tests 27$",js,re.M) and re.search(r"^# pass 27$",js,re.M)
assert json.loads((OUT/"predicates-l6.stdout").read_text())["checks"]==61
assert json.loads((OUT/"predicates-inspector.stdout").read_text())["checks"]==26
summary=read("model/inventory-summary.json")
assert summary["sites"]==1191 and summary["semantic"]["examined"]==107 and not summary["errors"]
assert read("l1-preservation.json")["original104ExactlyPreserved"]
assert read("l1-preservation.json")["sixMaximumBytes"]==[None]*6
assert len(read("model/ten-category-lifecycle-matrix.json"))==10
sourceIdentity=json.loads((OUT/"current-binding.stdout").read_text())["sourceSHA256"]
assert sourceIdentity==summary["sourceSHA256"]
save("final-coverage.json",{
 "sourceIdentity":sourceIdentity,"javascript":{"cases":27,"receipt":"current-js.receipt.json"},
 "nativeLifecycle":{"assertions":61,"receipt":"predicates-l6.receipt.json","scope":"Inert SQLite API doubles and private native predicates; NOT actual Backup step or actor/DB execution"},
 "nativeInspector":{"assertions":26,"receipt":"predicates-inspector.receipt.json","scope":"Actual pure authorizer predicates"},
 "nativeReuse":"native-reuse.json; exact dependency, SDK and fixture hashes reverified",
 "build":"Linked current combined extension with -shared -fPIC -Wl,-z,defs; NOT loaded",
 "linkedImage":{"path":"catalogReader-l6-unqualified.so","sha256":filehash(OUT/"catalogReader-l6-unqualified.so"),"qualified":False},
 "sqliteDynamicDependency":False,"positiveSqliteOpens":0,"unitAcceptance":False,
 "sourceComplete":False,"L6Closed":False,"U2Closed":False})
save("runtime-identities.json",{
 "tooling":read("compile-current.json"),"nativeInputs":read("native-inputs.json"),
 "approvedNode26Executed":False,"approvedSupportRuntimeLoaded":False,"SQLiteRuntimeQualification":"NOT_RUN",
 "NAPIOrExtensionLoad":"NOT_RUN","nativeBuildOnly":"catalogReader-l6-unqualified.so",
 "compiler":subprocess.check_output(["cc","--version"]).decode(),
 "dynamicDependencies":(OUT/"reader-dynamic-dependencies.stdout").read_text()})
save("preservation.json",{
 "branch":bi["branch"],"head":ENTRY,"parent":PARENT,"tree":bi["head_tree"],"indexSHA256":bi["index_sha256"],
 "eligibleBefore":len(before),"eligibleAfter":len(after),"modified":len(modified),"added":len(added),"deleted":0,
 "unchangedEligibleEntries":len(before)-len(modified),"priorManifestExact":True,
 "priorZIP":str(priorzip),"priorZIPBytes":priorzip.stat().st_size,"priorZIPSHA256":filehash(priorzip),
 "refsGraphIndexEntriesFlagsUnchanged":True,"stagedChanges":0,
 "workingTreeStatus":ai["working_tree_status_porcelain"],
 "protectedChanges":[], "scope":"All eligible entries outside explicit 8 source/test paths unchanged; prior package rehashed, no exhaustive rehash of all ignored historical data claimed",
 "noGitWrites":True,"noRemotes":True,"noHostedCI":True,"noProductionDatabaseProviderR2Access":True,
 "noSQLiteOpenOrGuardianOwnerWorkerLaunch":True,"noWorkflowsConfigurationsMigrationsDeploymentsChanged":True,
 "preservedMappingRefusal":True})
save("all-command-receipts.json",[json.loads(p.read_text()) for p in sorted(OUT.glob("*.receipt.json"))])
save("first-failure.json",{
 "rawReceipt":"js.receipt.json","result":"26 of 27 passed; populated consumer rejected A34_CATALOG_COMPETING_CLAIM",
 "classification":"SOURCE_PROOF_EXPECTATION_STALE_AFTER_SAFE_READER_CLAIM_EXTENSION",
 "cause":"Old exact proof required Reader arena declaration immediately after the atomic claim; new retained-Backup veto correctly intervened under that acquired claim",
 "solution":"Explicitly verify atomic BUSY refusal, retained-Backup guard, release of only the newly acquired claim on refusal, then Reader arena binding. No wildcard or removal of ownership predicate",
 "followup":"27/27 passed in current-js; native dependencies unchanged and rehashed instead of rerunning unchanged successful native fixtures"})
report=f"""# RAHAL P2.12 — L6 native dual-handle source increment

## Status — not closure
| Classification | Exact result |
|---|---|
| SOURCE COMPLETE | **NO**. Native Backup body and direct-MAIN Reader caller are constructed; original-role supplier, positive Owner opener and all-holder terminal service remain incomplete |
| BUILD VERIFIED | **SCOPED**. Current native combined extension linked with no undefined symbols; TypeScript owning-context compilation passed |
| TEST VERIFIED | **CHANGED GROUP ONLY**. 27 JS cases, 61 inert-API/native lifecycle assertions, 26 authorizer assertions |
| UNIT CLOSED | **NO**. L6 and U2 remain OPEN; U3/U4 NOT ACTIVATED |

U1 CLOSED. A22 REFUSED; admission CLOSED; materialization REFUSED;
capacity NOT_RESERVED; accounting incomplete; exact mapping-device/COW refusal retained.

## Authority and live baseline
| Requirement | Actual reference | Permitted action / consequence |
|---|---|---|
| L6 implementation | Attached L6 directive, included verbatim | Independent source construction and changed-group checks; not positive admission |
| Preserve source descendant | Supplied package SHA 9586d7e754352789f662e4a5f74532992a69e768a66a6373deb47e6818985f05 | All {len(before)} eligible entries matched before editing; never restore archive |
| Authority separation and layouts | Owner Authority Successor and L6 directive | No new provider issuer or persisted A403/A402/A418 layout |
| No positive operations/Git | L6 verification and baseline limits | No SQLite opens, actor launches, runtime loading, Git writes, network/CI/provider operations |

Entry and exit HEAD `{ENTRY}`, parent `{PARENT}`, branch `{bi['branch']}`.
This is a legitimate descendant of the supplied HEAD, with all previous source
already checkpointed. No claim is made about the checkpoint's UI author.
Committed tree `{bi['head_tree']}`; raw index SHA-256 `{bi['index_sha256']}`.
Refs/graph, staged diff, raw index entries/flags/checksum matched before/after.
Exactly 5 modified and 3 new source/test paths; no deletion, staging or commit.
All {len(before)-len(modified)} other eligible baseline entries matched.
Protected Health V9/V2, Task #8/Phase 1/2, SQL/schema, APIs/mobile, runtime pins,
Guard definitions, workflows and production configuration were not changed.
The prior package was rehashed without modification.

## Actual connected code, not the qualification ownership route
`catalogReaderA28.node.c` includes the new private
`productionBackupA426.node.h`. The actual direct-MAIN `begin` branch invokes
`r426_backup426(original426)` after existing source profile checks and before
catalog inventory. Legacy ATTACH fixtures remain separate. No qualification
ownership routine was renamed/wrapped/promoted.

The native source body implements:
1. Native-only original/Scratch role pair predicates: exact epoch, distinct
   namespace, namespace generation, object generation, object/reservation,
   producer token and same SQLite API pointer.
2. Exact original MAIN/WAL/SHM identity/presence/absence and accepted checkpoint
   continuity. These pure matching predicates do NOT authenticate their input.
3. A separate natively owned writable destination through the actual registered
   Guardian VFS, using its existing acquire/producer/metadata path. Fixed canonical
   Scratch `catalog.sqlite`, not a caller pathname, ATTACH or filesystem copy.
4. Actual Guardian VFS slot/grant readback: owned slot, category, connection,
   reservation, generation, token and authenticated namespace/epoch.
5. Native connection-limit/configuration and PRAGMA scalar readbacks on both
   connections, with mmap zero, exact API/VFS and source-readonly checks.
6. Native `sqlite3_backup_init` / `backup_step(-1)` / `backup_finish`, with original
   kept in its existing read transaction. DONE and successful finish are both
   required. BUSY/LOCKED/interruption/partial copy never become success or retry.
7. Post-copy revalidation of original topology/checkpoint and target grant.
8. Query-only Scratch read transaction and actual Reader catalog handoff. Reader
   queries use the private Scratch connection; original remains borrowed.
9. Statement/Backup/destination retirement as independent consumed-once
   operations. Partial-open destination is retained for one close attempt.
   A failed close retains its pointer and cannot be retried; no close_v2 zombie
   success, double finalization, close retry or premature slot reuse.
10. Original closure stays with its owning Node wrapper; native destructor
    retains source-close uncertainty. Guardian remains responsible for actual
    alias/metadata/physical cleanup and provider release.

The Reader atomic claim is acquired before inspecting Backup state, preventing
cross-thread unsynchronized reuse checks. Retained Backup state vetoes arena
reuse and releases only the newly acquired Reader claim.

## Precise refused capabilities — crucial limitations
The actual A413 supplier authenticates only its existing Scratch namespace.
It does not currently issue a separate original-source role, accepted checkpoint,
typed MAIN/WAL/SHM source handoff, fresh target grant or whole-engine admission.
`r426_native_binding426` therefore returns AUTH **before** profile statement
allocation, destination opening or Backup allocation.

Consequently the positive native copy branch is currently unreachable; an
optimizer may eliminate it. A linked image or source body is NOT evidence of an
operational positive Backup. This delivery does not claim complete L6 integration.
The actual Owner entry continues to refuse at canonical A22 before acquiring a
lease or opening either source or destination. It has not been replaced with an
unauthenticated path opener or public capability callback.

`r426_terminal426` also refuses without a real native all-holder acknowledgement.
Neither local successful close, a function destructor, a fault model, actor exit,
matching numbers/hashes nor provider-like local allocation can release or reuse.
Actual source-wrapper confirmation and authenticated recovery remain local work.

These are specific unfinished native/caller/service integrations, **not solely
external provider blockers**. Completing them is part of the already authorized
plan; this report does not request another architecture decision or claim all
independent engineering is exhausted.

## Resource and lifetime accounting
All original **104** runtime review rows were compared byte-for-byte and retained.
Three manually reviewed native sites add source-bound SQLite profile preparation,
Scratch connection and Backup allocation records: **107 reviewed / 1191 scanned**.
No autoapproval or dead-code disposition was added. Fixed allocation allowlist
matches remain 2; newly admitted sites remain 0.
The preceding 1084 sites outside runtime review remain outside this increment.
The three new records retain null payload/global/allocator/alignment/live maxima,
source/destination/Backup/statement overlap, and unproved physical reclamation.
Implicit `sqlite3_exec`, path/authority stack copies, native static state, Guardian
tickets, metadata and source/destination/destructor/death retainers are explicit
unknown obligations. All six A22 maximum-live category values remain null.

## Current-input verification
- 27/27 changed-group JavaScript tests passed, including actual Reader/Owner
  caller wiring, profile/copy/retirement order, exact old 104 + new 3 source rows,
  and the real populated payload/catalog/runtime accounting consumer.
- Scoped TypeScript: no diagnostics, no emit/configuration change.
- Native combined Reader linked with `-fPIC -shared -Wl,-z,defs`, without adding
  sqlite3.c or -lsqlite3. Offline dynamic-dependency inspection found no separate
  SQLite library. The output is named **unqualified** and was never loaded.
- 61 native assertions passed using pure predicates and inert SQLite API doubles:
  topology replacement, namespaces/epochs/roles, engine pointer, reservation/token,
  profile/limit mismatch, fault retention, independent failed cleanup, primary FULL
  retention, one-close semantics, destructor and no premature terminal/reuse.
- 26 actual pure authorizer policy assertions passed.
- Successful native fixture/SDK/dependency hashes were reverified after the
  TypeScript-only proof repair, not rerun unchanged.
- Fresh source-binding inventory, complete source model export and
  `git diff --check` passed. Both full patches independently reconstruct live bytes.

**Not tested/qualified:** real Backup init/step/finish, source/destination SQLite
opens, real storage exhaustion or short writes, real actor death/reap, source
wrapper close completion, provider cleanup or exact mapping/COW identity.
Fault classification and inert-API tests do not substitute for those receipts.
No approved Node 26 executable or support runtime was executed; Node 22 tooling
and the recorded compiler/SDK identities are not qualification identities.
No U2/U3/U4 acceptance, UFFD probe, hosted CI, API restart or live operation ran.

## Original failure preserved
The first group passed native checks/compilation and 26/27 JS cases. The populated
payload model correctly rejected `A34_CATALOG_COMPETING_CLAIM`: its exact source
proof expected the arena declaration immediately after the original atomic
claim, while the new retained-Backup guard intervened.
The maintained proof now explicitly verifies **both** ownership conditions,
release on retained-state refusal and subsequent arena binding. It was not
weakened into a wildcard or unconditional success. All original logs remain.
The repaired 27-case group and owning TypeScript compile passed.

## Remaining work and required inputs
See `remaining-dependencies.json` with exact source anchors/hashes:
- LOCAL: authenticated original-role/epoch/namespace/topology/checkpoint and
  actual Owner read-only source opening/handoff.
- LOCAL/PROOF: fresh Scratch producer/target grant and native per-effect
  whole-engine admission; unknown dimensions are not invented.
- LOCAL: source-wrapper close confirmation, Guardian all-holder terminal/recovery
  service and exact cross-actor alias/FD/OFD/SHM/VMA/reap closure.
- EXTERNAL: genuine provider reservation/verification/release/recovery contract,
  trust provenance, volume binding and finite approved policy.
- QUALIFICATION: approved runtime/SQLite/N-API/DSO identity and exact kernel
  backing/device/COW evidence; current refusals stay.
- PLAN: remaining L1–L5 source/physical catalog obligations, R3 Guard decisions
  and final mandatory U2 acceptance. U3/U4 cannot activate.

## Package contents
{len(names)} complete relevant source/input files; all 8 changed files;
full incremental diff, {len(cp)}-path cumulative diff from `{BASE}`, previous-head
continuity diff, complete before-images/absence records, hashes, eligible
before/after manifests, raw commands, compiler identities, unqualified linked
image, source-bound resource/ten-category/metadata matrices, actual caller
crosswalk, dual-handle flow, fault/recovery/terminal matrix and dependencies.
`CONTENTS_SHA256.json` binds every member. No placeholder is an acceptance claim.

### Incremental paths
"""+"\n".join("- `"+n+"`" for n in changed)+"\n"
put("TECHNICAL_REPORT.md",report.encode())
save("packaging-provenance.json",{"functionLibrary":str(library),"sha256":filehash(library),
 "operation":"Extracted pure function definitions with AST; no historical module top-level or output writes"})
assert git("rev-parse","HEAD").decode().strip()==ENTRY
assert filehash(".git/index")==bi["index_sha256"]
assert git("ls-files","--stage","-z")==(OUT/"before-index-entries.bin").read_bytes()
assert not git("diff","--cached","--binary","--no-ext-diff","--no-textconv")
contents={str(p.relative_to(OUT)):{"sha256":filehash(p),"bytes":p.stat().st_size}
 for p in sorted(OUT.rglob("*")) if p.is_file() and p.suffix!=".zip" and p.name not in ["ZIP_RECEIPT.json","CONTENTS_SHA256.json"]}
save("CONTENTS_SHA256.json",contents)
zpath=OUT/"RAHAL_P2.12_U2_L6_DUAL_HANDLE_SOURCE_AND_CHANGE_PACKAGE.zip"
with zipfile.ZipFile(zpath,"x",compression=zipfile.ZIP_DEFLATED,compresslevel=6) as z:
 for n in sorted([*contents,"CONTENTS_SHA256.json"]):z.write(OUT/n,n)
with zipfile.ZipFile(zpath) as z:
 assert z.testzip() is None
 for n,v in contents.items():assert digest(z.read(n))==v["sha256"],n
 assert all("source/"+n in z.namelist() for n in changed)
receipt={"file":str(zpath.relative_to(ROOT)),"bytes":zpath.stat().st_size,"sha256":filehash(zpath),
 "entries":len(contents)+1,"completeSourceFiles":len(names),"incrementalChangedPaths":len(changed),
 "cumulativeChangedPaths":len(cp),"branch":bi["branch"],"head":ENTRY,"parent":PARENT,
 "indexSHA256":bi["index_sha256"],"SOURCE_COMPLETE":False,"BUILD_VERIFIED":"SCOPED_LINK_AND_TYPESCRIPT",
 "TEST_VERIFIED":"CHANGED_GROUP_ONLY","L6_CLOSED":False,"U2":"OPEN","U3":"NOT_ACTIVATED","U4":"NOT_ACTIVATED"}
save("ZIP_RECEIPT.json",receipt);print(json.dumps(receipt,indent=2))
