"""Full source/diff/evidence package. No Git or application-state writes."""
from pathlib import Path
import ast,hashlib,json,subprocess,re,zipfile,shlex,os
ROOT=Path.cwd();OUT=Path(__file__).resolve().parent
ENTRY="6e6e926235f9069fad7463c88c6d6a5dce209858"
APPROVED="3dd95389d9c45d3cc78e61e1b15bb9ce058d0b3a"
CUMULATIVE="b67ce9af78cfbdd0c2965334c04129eee22c10cf"
GIT=["git","--no-optional-locks","-c","core.fsmonitor=false","-c","core.untrackedCache=false","-c","diff.autoRefreshIndex=false"]
# Reuse ONLY pure function definitions; never execute historical packaging.
library=Path("generated-artifacts/p212-u2-production-continuation-20261129/package.py")
tree=ast.parse(library.read_text())
exec(compile(ast.Module(body=[n for n in tree.body if isinstance(n,ast.FunctionDef)],type_ignores=[]),str(library),"exec"))
bi=read("before-identity.json");ai=read("after-identity.json")
before=read("before-source-manifest.json")["files"];after=read("after-source-manifest.json")["files"]
assert bi["head_commit"]==ai["head_commit"]==ENTRY
assert bi["parent"]==ai["parent"]==APPROVED
git("merge-base","--is-ancestor",APPROVED,ENTRY)
for k in ["branch","head_tree","index_sha256","parent"]:assert bi[k]==ai[k],k
for n in ["refs.txt","graph.txt","index-entries.bin","index-flags.txt","staged.diff"]:
 assert (OUT/("before-"+n)).read_bytes()==(OUT/("after-"+n)).read_bytes(),n
assert not (OUT/"before-staged.diff").read_bytes()
assert not set(before)-set(after)
changed=sorted(n for n in after if after[n]!=before.get(n))
added=[n for n in changed if n not in before];modified=[n for n in changed if n in before]
assert (len(changed),len(modified),len(added))==(16,14,2)
assert all(n.startswith(("artifacts/rahal/lib/rawEvidence/persistence/","scripts/p212/")) for n in changed)
for n,v in after.items():
 if v.get("sha256"):assert filehash(n)==v["sha256"],n
prior=Path("generated-artifacts/p212-u2-production-continuation-20261129")
priorzip=prior/"RAHAL_P2.12_U2_PRODUCTION_INTEGRATION_SOURCE_AND_CHANGE_PACKAGE.zip"
assert filehash(priorzip)=="f77ee603282795b18a2d53baa5d3c380327702afe1782118040b04493f2edacc"
assert before==json.loads((prior/"after-source-manifest.json").read_text())["files"]
for n in modified:
 b=git("show",ENTRY+":"+n);assert digest(b)==before[n]["sha256"]
 put("before-images/"+n,b);(OUT/"before-images"/n).chmod(0o444)
save("absent-before.json",added)
incremental=diff(ENTRY);cumulative=diff(CUMULATIVE);owner=diff(APPROVED)
put("SOURCE_DIFF.patch",incremental);put("CUMULATIVE_FROM_APPROVED_PARENT.patch",cumulative)
put("SINCE_OWNER_BASELINE_COMMIT.patch",owner)
cp=sorted(n.decode() for n in re.findall(rb"^\+\+\+ b/(.+)$",cumulative,re.M))
existed=set(git("ls-tree","-r","--name-only",CUMULATIVE,"--",*cp).decode().splitlines())
for n in existed:put("before-approved-parent/"+n,git("show",CUMULATIVE+":"+n))
assert set(reconstruct(incremental,lambda n:git("show",ENTRY+":"+n) if n in before else b""))==set(changed)
assert set(reconstruct(cumulative,lambda n:git("show",CUMULATIVE+":"+n) if n in existed else b""))==set(cp)
save("diff-reconstruction.json",{"incremental":len(changed),"cumulative":len(cp),
 "method":"Reconstructed both complete patches in memory from original bytes; every result byte equals live source"})
save("changed-files.json",[{"path":n,"state":"ADDED" if n in added else "MODIFIED",
 "before":before.get(n),"after":after[n]} for n in changed])
source_names=sorted(n for n in after if n.startswith(("artifacts/rahal/lib/rawEvidence/","scripts/p212/")) or n in cp or n in
 ["package.json","pnpm-lock.yaml","pnpm-workspace.yaml","artifacts/rahal/package.json","artifacts/api-server/package.json"])
assert set(cp).issubset(after)
for n in source_names:put("source/"+n,Path(n).read_bytes())
save("source-inventory.json",{"count":len(source_names),"files":{n:after[n] for n in source_names},
 "scope":"Complete eligible Raw Evidence/P2.12 source plus every changed cumulative file and package inputs; rest of repository bound by full manifest"})
save("preservation.json",{
 "branch":bi["branch"],"head":ENTRY,"parent":APPROVED,"tree":bi["head_tree"],
 "indexSHA256":bi["index_sha256"],"beforeEligible":len(before),"afterEligible":len(after),
 "modified":len(modified),"added":len(added),"deleted":0,
 "unmodifiedBaselineEntries":len(before)-len(modified),
 "priorSourceEntriesExact":len(before),"priorZIP":str(priorzip),"priorZipSHA256":filehash(priorzip),
 "stagedChanges":0,"refsGraphAndIndexEntriesFlagsUnchanged":True,
 "protectedSourceChanges":[],
 "limits":"All eligible baseline source/evidence outside the 16 explicit paths matched. Prior ZIP rehashed; no exhaustive rehash claimed for all ignored historical outputs",
 "noGitWrites":True,"noRemoteOperations":True,"noHostedCI":True,"noProductionOrProviderOperations":True,
 "noSQLiteOpenOrActorLaunch":True,"noConfigurationOrProtectedHealthChange":True,
 "workingTreePorcelainNUL":ai["working_tree_status_porcelain"],
 "privateMemory":"Ignored tooling-methodology notes updated, excluded from source/Git manifests; no Owner policy changed"})
for n,s in [("authority/current-directive.txt","attached_assets/Pasted--RAHAL-P2-12-Integrated-L1-L6-Production-Construction-W_1795951946862.txt"),
 ("authority/controlling-plan.md","attached_assets/0_RAHAL_U2_LOCAL_GAPS_AND_EXECUTION_START_2026-11-28_1795901043801.md"),
 ("authority/successor.md","docs/authority/RAHAL_P2_12_OWNER_AUTHORITY_SUCCESSOR_v1.0.md"),
 ("authority/replit.md","replit.md")]:put(n,Path(s).read_bytes())
save("all-command-receipts.json",[json.loads(p.read_text()) for p in sorted(OUT.glob("*.receipt.json"))])
save("first-failures.json",[
 {"classification":"NEW_TEST_AND_TYPE_ERRORS","receipts":"receipts.json",
 "detail":"Wrong named test-policy export, escaped test quotes, duplicate C fixture name; strict optional-property/numeric descriptor narrowing; first raw outputs retained",
 "solution":"Fixed imports/syntax/local fixture name and preserved narrowed descriptor/identity locals; no production guard weakened"},
 {"classification":"SCANNER_LEXICAL_BINDING","receipt":"changed-js.receipt.json",
 "detail":"Recovery opens moved into nested observe; former outer lexical site IDs correctly refused",
 "solution":"Reconciled actual scanner IDs/offsets/hashes, no automatic approval"},
 {"classification":"REPAIR_EXPECTATIONS","receipts":"receipts-repair.json",
 "detail":"Copy static slice ended at earlier declaration; positive released-label fixture lacked canonical ownership; final optional path narrowing remained",
 "solution":"Bound slice after actual function; asserted lack of ownership still refuses; captured immutable staging path"},
 {"classification":"POPULATED_PAYLOAD_BINDING_REFUSAL","receipt":"export-model.receipt.json",
 "detail":"Full consumer correctly rejected stale Reader digest in separate payload submodel; earlier test populated only catalog/runtime groups",
 "solution":"Reviewed/rebound unchanged payload anchors and exercised ALL three input groups, with independent stale-payload and stale-catalog negatives"},
 {"classification":"EVIDENCE_RUNNER_SELECTOR_ERROR","receipts":"stable-receipts.json",
 "detail":"Generated runner renamed two JS selectors and one native input. Installed Node returned zero for only 70 real cases; C compiler correctly rejected missing source",
 "solution":"No 93-case claim from that run. Explicitly validated real paths; ran omitted 23 JS cases and rebuilt/ran actual native fixture against current header. Original logs preserved"}
])
stable=(OUT/"stable-js.stdout").read_text();explicit=(OUT/"final-explicit-js.stdout").read_text()
cases=lambda text:re.findall(r"^# Subtest: (.+)$",text,re.M)
assert len(cases(stable))==70 and len(cases(explicit))==23
assert len(set(cases(stable)+cases(explicit)))==93
for label in ["stable-js","stable-compile","stable-binding","stable-guardian-syntax",
 "final-explicit-js","final-explicit-native-build","final-explicit-native","export-complete-current"]:
 assert read(label+".receipt.json")["exit"]==0,label
assert json.loads((OUT/"final-explicit-native.stdout").read_text())["checks"]==79
reader=read("reader-reused-exact-inputs.json")
assert all(filehash(p)==h for p,h in reader["productionDependencies"].items())
assert filehash(reader["test"])==reader["testSHA256"]
save("final-coverage.json",{"currentSourceIdentity":json.loads((OUT/"stable-binding.stdout").read_text())["sourceSHA256"],
 "js":{"passedUnique":93,"actualBatches":[{"receipt":"stable-js.receipt.json","cases":70},
 {"receipt":"final-explicit-js.receipt.json","cases":23}],"names":cases(stable)+cases(explicit)},
 "nativeLifecycle":{"passed":79,"receipt":"final-explicit-native.receipt.json","scope":"pure predicates and actual pre-admission refusal calls, not positive actors"},
 "nativeInspector":{"passed":26,"receipt":"predicates-l5.receipt.json","reusedExactInputs":"reader-reused-exact-inputs.json"},
 "sourceComplete":False,"nativeQualification":False,"unitAcceptance":False})
save("runtime-identities.json",{"tooling":read("compile-stable.json"),
 "approvedNode26Executed":False,"approvedSupportLoaded":False,"SQLiteRuntimeQualification":"NOT_RUN",
 "nativeABINAPILoading":"NOT_RUN","compiler":subprocess.check_output(["cc","--version"]).decode(),
 "nativeDependencies":"native-inputs.json","currentGuardianBindingHeader":"source-catalog-stable.h",
 "readerInputs":"reader-reused-exact-inputs.json"})
summary=read("model/inventory-summary.json")
assert summary["sites"]==1188 and summary["semantic"]["examined"]==104 and not summary["errors"]
assert summary["sourceSHA256"]==read("final-coverage.json")["currentSourceIdentity"]
assert len(read("model/ten-category-lifecycle-matrix.json"))==10
report=f"""# RAHAL P2.12 — connected production construction

## Exact status
| Classification | Outcome |
|---|---|
| SOURCE COMPLETE | **NO** — this is an actual connected source increment, not completion of L1–L6 |
| BUILD VERIFIED | **SCOPED** — modified TypeScript dependencies and Guardian/Reader native source |
| TEST VERIFIED | **CHANGED GROUP ONLY** — 93 distinct JS cases, 79 lifecycle assertions, 26 Inspector policy assertions |
| UNIT CLOSED | **NO** — U2 OPEN, U3/U4 NOT ACTIVATED |

U1 CLOSED; A22 REFUSED; application admission CLOSED; native materialization
REFUSED; capacity NOT_RESERVED; accounting.complete=false.

## Live baseline and authority reconciliation
| Requirement | Actual authority | Operation / unresolved consequence |
|---|---|---|
| Continue source construction | Attached Integrated L1–L6 directive, included verbatim | Current-workspace source edits and focused checks, NOT release or qualification |
| Preserve accepted baseline | Supplied package SHA f77ee603282795b18a2d53baa5d3c380327702afe1782118040b04493f2edacc | All {len(before)} entries matched; existing increment retained through descendant, never restored |
| Authority separation / layouts | Owner Authority Successor v1.0 and current directive | No provider authority, persisted-layout amendment or Guard approval fabricated |
| Strict predecessor gates | Current directive and controlling plan | No U3/U4 activation; final U2 acceptance NOT RUN |

Actual entry/exit HEAD `{ENTRY}`, parent `{APPROVED}`, branch `{bi['branch']}`.
This is a legitimate direct descendant, not the stale supplied HEAD.
Committed tree `{bi['head_tree']}`; index SHA-256 `{bi['index_sha256']}`.
The entry tree was clean because the accepted changes were already checkpointed;
that is not missing source. No attribution to a UI checkpoint author is inferred.
Before/after refs, graph, staged diff, index entries/flags and checksum matched.
Exactly {len(modified)} existing files changed, {len(added)} files added, none deleted.
All {len(before)-len(modified)} other eligible entries, including protected Health,
API/mobile/schema/SQL/config/workflows, matched. No Git writes, remote operations,
CI, restart, deployment, migration, provider/R2/live-DB operation, production
Guardian/Owner/Worker launch, production extension/host DSO load or SQLite open was performed.
Private ignored methodology notes were updated separately, not application policy.

## Connected production changes
### L1 preventive resource controls
The actual shared observer budget now validates own numeric data properties
without invoking policy getters, rejects inherited/unknown policy fields, consumes
snapshot attempts before build, blocks recursive snapshot/capture, and cannot
publish after closure during build. Failed attempts remain counted.
Three actual Guardian metadata-query sites were manually reviewed and joined by
exact lexical symbol/offset/line/hash, taking runtime review from 101 to **104**.
There remain **1084 sites outside this runtime review**, including other catalog
dispositions; no source review was promoted to allocation approval.
The six-category maximum-live graph still has null global maxima.

### L2/L3 producer, metadata and alias custody
Actual Guardian copy transitions and reused extent publication now require the
durable checkpoint before reporting success. Failed transitions/checkpoints
quarantine both local object and canonical R39 obligation. Ambiguous duplicate
physical owners cannot silently select the last matching object.
The real dynamic metadata admission reconciles **every** slot's canonical
object/epoch and all ten memory/storage charges, not just the requested category.
A derivative RELEASED tag cannot hide a HELD obligation; unknown dimensions or
unowned/tampered records refuse. Materialized names bind to recorded leaf identity.
Checkpoint relations reject negative FDs except the precise local-release phase.
Anonymous settlement rejects missing inode/mount evidence.
Actual pool insert/claim paths now require canonical producer token/hash,
category, epoch, namespace, safe leaf and expected directory kind BEFORE physical
identity syscalls. Parent aliases cannot borrow a bootstrap/Scratch identity.
No A403/A402/A418 bytes/layout were altered; local retirement is not provider release.

### L4 exact SHM holder traversal
Actual map/lock/unmap service now rejects malformed backing capacity/FD state,
empty/unknown holder states, wrong MAIN relation, unbound/poisoned/dead sessions,
active holders with closed MAIN references, duplicate connection records,
out-of-visibility page bits, contradictory/out-of-range lock masks, invalid
pending offers and terminal records retaining mappings/locks.
OFD generation is a tracked fresh-open lineage, NOT a fabricated kernel OFD ID.
Owner death remains retained/quarantined; descriptor closure alone never proves
physical release. Exact kernel mapping device/COW identity remains unproved.

### L5 actual trusted Reader and authenticated entry
The installed same-engine Inspector authorizer now receives its exact Reader
context and restricts reads to fixed metadata projections and functions to the
actual fixed catalog/preflight set. Arbitrary blob/file/load functions, recursive
queries, foreign schemas, data writes, ATTACH and unknown routes are denied.
A failed Reader may still invoke its cleanup function and ROLLBACK; it cannot
resume reads. Finalizing/destroyed contexts refuse.
The actual production session consumes PREFLIGHT_RUNNING before native verify/
transport, preventing nested reuse. Its native lease and A22/Store refusals remain.
Pure policy tests are not live-engine compatibility or positive session evidence.

### L6 explicit incomplete boundary
Guardian Scratch/copy failure custody and pool identity improved, but **the
production dual-handle same-engine Backup is NOT implemented by this increment**.
The existing ownership Backup is still qualification-only, never promoted.
The actual production entry remains refused, not connected to a legitimate
read-only original MAIN plus separately authorized writable Scratch pair.
This is local composition work still required, not only an external dependency.

### Receipt recovery
The connected read-only quarantine recovery now consumes both inspection FD
numbers before closing, attempts each once even if the first close is ambiguous,
and returns UNVERIFIED_QUARANTINE on any close uncertainty. It cannot mask the
result with an escaping close exception or strand the second close attempt.
It grants no unlink, retry-close, release, overwrite, provider or reuse authority.

## Current-input verification and retained failures
- Final actual JS coverage is **70 + 23 = 93 unique cases**, with all seven real
  source selectors accounted for in `final-coverage.json`. Do not add earlier runs.
- Current TypeScript compilation: zero diagnostics in owning declaration context.
- Actual Guardian syntax/current-input predicate build passed: **79/79** assertions.
- Reader native syntax and **26/26** actual policy predicates passed; every recorded
  dependency plus fixture hash was compared before reuse, not rerun unchanged.
- The populated real accounting consumer succeeded with payload, catalog AND
  runtime source groups; stale payload/catalog negatives are explicit regressions.
- `git diff --check` passed; full patches independently reconstructed byte-for-byte.

All first failures remain in raw command logs: test setup/syntax, C fixture name,
TypeScript narrowing, nested-scope scanner identity, and stale Reader payload
binding. The latter correctly exposed a previously skipped optional input group.
No guard was bypassed to pass it.
One generated runner renamed source selectors. Node ran only 70 existing cases
and returned zero; the C compiler rejected its missing input. That is recorded as
an **evidence-runner failure**, not 93 passing cases. Only the omitted 23 valid JS
cases were subsequently run with explicit existence checks; the actual native
fixture was rebuilt against the current binding. No selector failure was hidden.
No approved runtime, SQLite/ABI loading, UFFD probe or unit acceptance was executed.

## Remaining local, Owner and external dependencies
The exact-source matrices provide locations/hashes and distinguish required work:
- L1 full reachable/implicit Node/V8/N-API/SQLite, actor overlap, mapping/FD/OFD,
  IPC, snapshots, receipt/quarantine and teardown bounds — not completed by 104 reviews.
- L2 full distinct producer/holder/transfer/recovery/terminal/reuse chains for ten
  categories; WorkerFiles/Other require genuine producers, not module placeholders.
- L3 full positive dynamic-pool/alias recovery and terminal reuse evidence.
- L4 all-actor inherited/duplicated FD/OFD/VMA/loader closure and kernel backing proof.
- L5 original MAIN/WAL/SHM authenticated topology, capability/Worker composition,
  close/reap and complete trusted Inspector handoff.
- L6 actual separate read-only source/writable Scratch same-engine Backup,
  profiles/limit readbacks, WAL checkpoint relation, cleanup/death recovery.
- L7 required physical catalog acceptance; L8 exact Guard definitions/dispositions
  and Permit DELETE conflict still need genuine Owner decisions.
- Authenticated provider reserve/verify/release/recovery contract, trust provenance,
  exact volume/namespace binding and finite approved receipt policy are not supplied.

The package does not claim these remaining local requirements are all blocked
externally or that this wave exhausts independent implementation. Full source and
acceptance work remain; no unsupported PASS/CLOSED state is reported.

## Delivered records
{len(source_names)} complete relevant source/input files, full incremental diff,
cumulative {len(cp)}-path diff from `{CUMULATIVE}`, accepted-commit continuity diff,
read-only before-images, absence records, complete eligible before/after manifests,
source hashes, actual commands/tooling identities, all raw attempts, source-bound
resource graph, ten-category lifecycle matrix, metadata/recovery matrix,
SHM all-holder graph, trusted Inspector composition, dual-handle Backup gap/flow,
actual caller crosswalk and residual dependencies are included.
See `CONTENTS_SHA256.json` for every archive member's hash.

### Exact incremental files
"""+"\n".join("- `"+n+"`" for n in changed)+"\n"
put("TECHNICAL_REPORT.md",report.encode())
save("packaging-provenance.json",{"helperLibrary":str(library),"sha256":filehash(library),
 "operation":"AST-extracted function definitions only; no historical module top-level execution or output changes"})
assert git("rev-parse","HEAD").decode().strip()==ENTRY
assert filehash(".git/index")==bi["index_sha256"]
assert git("ls-files","--stage","-z")==(OUT/"before-index-entries.bin").read_bytes()
assert not git("diff","--cached","--binary","--no-ext-diff","--no-textconv")
contents={str(p.relative_to(OUT)):{"sha256":filehash(p),"bytes":p.stat().st_size}
 for p in sorted(OUT.rglob("*")) if p.is_file() and p.suffix!=".zip" and p.name not in ["ZIP_RECEIPT.json","CONTENTS_SHA256.json"]}
save("CONTENTS_SHA256.json",contents)
zpath=OUT/"RAHAL_P2.12_U2_INTEGRATED_L1_L6_SOURCE_AND_CHANGE_PACKAGE.zip"
with zipfile.ZipFile(zpath,"x",compression=zipfile.ZIP_DEFLATED,compresslevel=6) as z:
 for n in sorted([*contents,"CONTENTS_SHA256.json"]):z.write(OUT/n,n)
with zipfile.ZipFile(zpath) as z:
 assert z.testzip() is None
 for n,entry in contents.items():assert digest(z.read(n))==entry["sha256"],n
 assert all("source/"+n in z.namelist() for n in changed)
receipt={"file":str(zpath.relative_to(ROOT)),"bytes":zpath.stat().st_size,"sha256":filehash(zpath),
 "entries":len(contents)+1,"sourceFiles":len(source_names),"incrementalChangedFiles":len(changed),
 "cumulativeChangedFiles":len(cp),"head":ENTRY,"parent":APPROVED,"branch":bi["branch"],
 "indexSHA256":bi["index_sha256"],"SOURCE_COMPLETE":False,"BUILD_VERIFIED":"SCOPED",
 "TEST_VERIFIED":"CHANGED_GROUP_ONLY","UNIT_CLOSED":False}
save("ZIP_RECEIPT.json",receipt);print(json.dumps(receipt,indent=2))
