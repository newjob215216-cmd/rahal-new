"""Package exact source/evidence without staging, committing or modifying source."""
from pathlib import Path
import hashlib,json,subprocess,re,zipfile,shlex,os
ROOT=Path.cwd();OUT=Path(__file__).resolve().parent
ENTRY="3dd95389d9c45d3cc78e61e1b15bb9ce058d0b3a"
APPROVED="824a3344244ea1ac205a6c2c53ebc5c04a98bb62"
CUMULATIVE="b67ce9af78cfbdd0c2965334c04129eee22c10cf"
P="artifacts/rahal/lib/rawEvidence/persistence/"
GIT=["git","--no-optional-locks","-c","core.fsmonitor=false","-c","core.untrackedCache=false","-c","diff.autoRefreshIndex=false"]
def digest(b):return hashlib.sha256(b).hexdigest()
def filehash(path):
 h=hashlib.sha256()
 with Path(path).open("rb") as f:
  for b in iter(lambda:f.read(1024*1024),b""):h.update(b)
 return h.hexdigest()
def read(n):return json.loads((OUT/n).read_text())
def put(n,b):
 path=OUT/n;path.parent.mkdir(parents=True,exist_ok=True)
 if path.exists():
  assert path.read_bytes()==b,("REFUSE_DIFFERENT_EVIDENCE_OVERWRITE",n)
  return
 with path.open("xb") as f:f.write(b)
def save(n,x):put(n,(json.dumps(x,indent=2,ensure_ascii=True)+"\n").encode())
def git(*args,allowed=(0,)):
 r=subprocess.run(GIT+list(args),stdout=subprocess.PIPE,stderr=subprocess.PIPE)
 if r.returncode not in allowed:raise RuntimeError((args,r.returncode,r.stderr.decode()))
 return r.stdout
before=read("before-source-manifest.json")["files"];after=read("after-source-manifest.json")["files"]
bi=read("before-identity.json");ai=read("after-identity.json")
assert bi["head_commit"]==ai["head_commit"]==ENTRY
assert bi["parent"]==ai["parent"]==APPROVED
assert git("merge-base","--is-ancestor",APPROVED,ENTRY)==b""
for k in ["branch","head_tree","index_sha256","repository_root"]:assert bi[k]==ai[k],k
for n in ["refs.txt","graph.txt","index-entries.bin","index-flags.txt","staged.diff"]:
 assert (OUT/("before-"+n)).read_bytes()==(OUT/("after-"+n)).read_bytes(),n
assert not (OUT/"before-staged.diff").read_bytes()
assert not set(before)-set(after)
changed=sorted(n for n in after if after[n]!=before.get(n))
added=[n for n in changed if n not in before];modified=[n for n in changed if n in before]
assert (len(changed),len(modified),len(added))==(21,16,5),(changed,added)
assert all(n.startswith((P,"scripts/p212/")) for n in changed)
assert all(filehash(n)==after[n]["sha256"] for n in after if after[n].get("sha256"))
for n in modified:
 original=git("show",ENTRY+":"+n)
 assert digest(original)==before[n]["sha256"]
 put("before-images/"+n,original);(OUT/"before-images"/n).chmod(0o444)
save("absent-before.json",added)
def diff(base):
 out=git("diff",base,"--binary","--full-index","--no-ext-diff","--no-textconv","--")
 for n in added:
  out+=git("diff","--no-index","--binary","--full-index","--no-ext-diff","--no-textconv","--","/dev/null",n,allowed=(1,))
 return out
inc=diff(ENTRY);cum=diff(CUMULATIVE)
put("SOURCE_DIFF.patch",inc);put("CUMULATIVE_FROM_APPROVED_PARENT.patch",cum)
cum_paths=sorted(n.decode() for n in re.findall(rb"^\+\+\+ b/(.+)$",cum,re.M))
existed=set(git("ls-tree","-r","--name-only",CUMULATIVE,"--",*cum_paths).decode().splitlines())
for n in existed:put("before-approved-parent/"+n,git("show",CUMULATIVE+":"+n))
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
  out.extend(old[cursor:])
  assert "".join(out).encode()==Path(n).read_bytes(),n
  verified.append(n)
 return verified
assert set(reconstruct(inc,lambda n:git("show",ENTRY+":"+n) if n in before else b""))==set(changed)
assert set(reconstruct(cum,lambda n:git("show",CUMULATIVE+":"+n) if n in existed else b""))==set(cum_paths)
save("diff-reconstruction.json",{"incremental":len(changed),"cumulative":len(cum_paths),
 "method":"Independently reconstructed both full unified diffs in memory from original bytes and compared every current byte"})
save("changed-files.json",[{"path":n,"state":"ADDED" if n in added else "MODIFIED",
 "before":before.get(n),"after":after[n]} for n in changed])
prior=Path("generated-artifacts/p212-u2-integrated-20261129")
bundle=prior/"RAHAL_P2.12_U2_INTEGRATED_L1_L2_L3_SOURCE_AND_CHANGE_PACKAGE.zip"
assert filehash(bundle)=="db84df34b781c206c9b750b9f847711bd820204322e324073c06c79ee0792f98"
prior_manifest=json.loads((prior/"after-source-manifest.json").read_text())["files"]
assert before==prior_manifest
preservation={
 "branch":bi["branch"],"head":ENTRY,"parent":APPROVED,"tree":bi["head_tree"],"indexSHA256":bi["index_sha256"],
 "liveDescendantPreserved":True,"priorPackageSHA256":filehash(bundle),"priorSourceEntriesMatched":len(before),
 "eligibleSourceEntriesBefore":len(before),"eligibleSourceEntriesAfter":len(after),
 "changed":len(changed),"modified":len(modified),"added":len(added),"deleted":0,
 "untouchedBaselineEntriesMatched":len(before)-len(modified),
 "refsGraphIndexEntriesIndexFlagsAndStagedDiffUnchanged":True,
 "currentStagedChanges":0,"protectedSourceDifferences":[],
 "protectedScope":"Every eligible baseline entry outside the 21 explicit changed paths, including Health V9/V2, Task8, API/mobile/schema/SQL/workflows/config/pins/Guard approvals",
 "noGitWrites":True,"noRemoteOrHostedCI":True,"noRuntimeConfigurationChange":True,
 "noGuardianOwnerWorkerOrStoreLaunch":True,"noSQLiteOpen":True,"noProviderR2OrLiveDatabase":True,
 "noIntegratedAcceptance":True,"noU3U4Activation":True,
 "historicalLimit":"Prior source ZIP rehashed and all eligible source/evidence paths compared. No claim of exhaustive rehash of all ignored historical generated outputs",
 "memoryScope":"Ignored private agent-methodology note updated; excluded from source/Git manifests. No application or Owner policy change",
}
save("preservation.json",preservation)
source_names=sorted(n for n in after if n.startswith(("artifacts/rahal/lib/rawEvidence/","scripts/p212/")) or n in changed or n in
 ["package.json","pnpm-lock.yaml","pnpm-workspace.yaml","artifacts/rahal/package.json","artifacts/api-server/package.json"])
for n in source_names:put("source/"+n,Path(n).read_bytes())
save("source-inventory.json",{"count":len(source_names),"files":{n:after[n] for n in source_names},
 "scope":"Complete eligible Raw Evidence and P2.12 script source plus all cumulative changes/package inputs; no database files, credentials, dependencies, historical large binaries or unrelated app checkout"})
assert set(cum_paths).issubset(set(source_names)),set(cum_paths)-set(source_names)
for name,source in [
 ("authority/current-directive.txt","attached_assets/Pasted--RAHAL-P2-12-U2-Production-Integration-Continuation-Con_1795949857356.txt"),
 ("authority/controlling-plan.md","attached_assets/0_RAHAL_U2_LOCAL_GAPS_AND_EXECUTION_START_2026-11-28_1795901043801.md"),
 ("authority/replit.md","replit.md")]:put(name,Path(source).read_bytes())
commands=sorted(OUT.glob("*.receipt.json"))
save("all-command-receipts.json",[json.loads(p.read_text()) for p in commands])
save("first-failures.json",[
 {"name":"export-final","classification":"EVIDENCE_EXPORTER_SYNTAX_ERROR",
  "raw":"export-final.stderr","cause":"Unwanted escaped quote in generated evidence helper",
  "solution":"Corrected only the new exporter; preserved original failed raw log","final":"model-release succeeded"},
 {"name":"export-corrected","classification":"STALE_SOURCE_BINDING_CONFIRMED_AND_CORRECTED",
  "raw":"export-corrected.stderr","cause":"Catalog consumer correctly refused the changed private loader source. Earlier optional/default proof calls did not exercise this populated branch",
  "solution":"Reviewed unchanged before-open refusal/loader changes, rebound the exact source and added populated-consumer/stale-loader regression; no guard suppression",
  "final":"semantic-binding-repair: 8/8; real model consumer exported all groups"},
 {"name":"source lookup failures","classification":"READ_ONLY_LOOKUP_BOUNDARY",
  "cause":"Lookups for nonexistent optional metadata/binding files returned not found",
  "solution":"Located actual existing headers/helpers; no archived source restored"},
 {"name":"package-first","classification":"EXISTING_BEFORE_IMAGE_WRITE_REFUSED",
  "transcriptExcerpt":"package-first.stderr",
  "cause":"Entry capture already preserved original catalogAllocationProof bytes; exclusive creation correctly refused overwrite",
  "solution":"Packager now compares existing evidence byte-for-byte and proceeds only on identity; no file overwritten"}
])
deps={}
for name in ["guardian","host"]:
 raw=(OUT/("dependencies-"+name+"-release.stdout")).read_text().replace("\\\n"," ")
 paths=shlex.split(raw.split(":",1)[1]);deps[name]={n:{"sha256":filehash(n),"bytes":Path(n).stat().st_size} for n in paths}
save("native-release-input-bindings.json",deps)
node=json.loads(subprocess.check_output(["node","--input-type=module","-e",
 "import fs from 'node:fs';import crypto from 'node:crypto';console.log(JSON.stringify({version:process.version,path:process.execPath,realPath:fs.realpathSync(process.execPath),sha256:crypto.createHash('sha256').update(fs.readFileSync(process.execPath)).digest('hex')}));"]))
save("toolchain-identities.json",{"toolingNode":node,
 "compiler":subprocess.check_output(["cc","--version"]).decode(),"compilerExecutable":str(Path(subprocess.check_output(["which","cc"]).decode().strip()).resolve()),
 "approvedNode26Executed":False,"approvedRuntimeSupportLoaded":False,
 "runtimeQualification":"NOT_RUN","nativeABIQualification":"NOT_RUN",
 "approvedRuntimeIdentityReference":"Prior supplied package runtime-and-build-input-identities.json; no qualification runtime used in this wave",
 "nativeCompileInputs":"native-release-input-bindings.json","scopedTypeScript":"compile-only-binding-repair.json",
 "modules":"Some retained source checks import node:sqlite in tooling context; no Database constructed/opened",
 "actorAndDatabaseBoundary":"No actual process.dlopen in source-extracted loader tests; no Guardian/Owner/Worker launched"})
inventory=read("model-final/inventory-summary.json")
assert inventory["sites"]==1188 and inventory["semantic"]["examined"]==101
assert inventory["errors"]==[]
proof=read("model-final/source-bound-resource-ledger.json")
assert proof["memory"]["maximumBytes"] is None and len(proof["wholeEngineSixCategoryGraph"]["categories"])==6
assert len(read("model-final/ten-category-lifecycle-matrix.json"))==10
binding=json.loads((OUT/"binding-release.stdout").read_text())
assert binding["sourceSHA256"]==inventory["sourceSHA256"]
faults=[json.loads(line) for line in (OUT/"receipt-faults.jsonl").read_text().splitlines()]
assert len(faults)==12,len(faults)
save("fault-evidence-summary.json",{
 "records":len(faults),"actualStageIdentityRecords":True,"rawJSONL":"receipt-faults.jsonl",
 "replacementIdentityMismatches":sum(not r["observedStage"]["exactCreatedObject"] for r in faults),
 "cases":"zero/partial short-write; ENOSPC first/after chunk; equal-length byte-digest mutation; accessor validation; payload/directory fsync; payload/directory close; final/stage replacement; recovery/retry",
 "deletionGuarantee":"Production writer performs no unlink/rmdir/rename cleanup. Private staging retained on failure AND success, never deletes a replacement",
 "authority":"Ordinary disposable filesystem evidence only; no Guardian storage/provider/admission claim"})
save("authority-reconciliation.json",[
 {"requirement":"Current Owner continuation","operation":"Sequential current-workspace production source and focused changed-group checks; no substitute roadmap",
  "reference":"authority/current-directive.txt","unresolved":"Complete L1-L8 implementation and evidence still required"},
 {"requirement":"Latest checkpoint descendant","operation":"Preserved exact prior source; no archive restored",
  "reference":"before-identity.json; preservation.json","unresolved":"None for source continuity; no remote synchronization asserted"},
 {"requirement":"Receipt finite policy and custody","operation":"Connected bounded staged publication/quarantine",
  "reference":"source/artifacts/rahal/lib/rawEvidence/persistence/runtimeReceiptIO.node.ts",
  "unresolved":"No approved finite launcher policy or authenticated Guardian-reserved producer; missing policy refuses before I/O"},
 {"requirement":"Provider and Guard authority","operation":"No provider calls or operational Guard mutation",
  "reference":"model-final/remaining-dependency-matrix.json",
  "unresolved":"Actual provider contract/provenance, exact operational Guard approvals and Permit conflict; no receipts or Owner decisions invented"}
])
report=f"""# RAHAL P2.12 U2 — production integration continuation

## Status, separately
| Status | Result |
|---|---|
| SOURCE COMPLETE | **NO** — connected production increments delivered; L1–L8 still have local work/dependencies |
| BUILD VERIFIED | **YES, scoped only** — owning TypeScript context, actual Guardian/host compilation and current source-binding header |
| TEST VERIFIED | **YES, changed paths only** — receipts below; not admitted production runtime or complete unit acceptance |
| UNIT CLOSED | **NO** — U2 OPEN; U3/U4 NOT ACTIVATED |

Application admission CLOSED; native materialization REFUSED; capacity NOT_RESERVED;
accounting.complete=false; A22 remains REFUSED. U1 remains CLOSED.

## Baseline reconciliation and preservation
Actual entry/exit HEAD `{ENTRY}`; parent `{APPROVED}`; branch `{bi['branch']}`;
committed tree `{bi['head_tree']}`; index SHA-256 `{bi['index_sha256']}`.
The Owner-stated HEAD is this live checkpoint's parent. Every one of the previous
package's {len(before)} source entries matched, including the retained 18-file
increment. Its ZIP still hashes to `{filehash(bundle)}`.
No historical archive was restored. No Git state was written.
Refs, parent graph, index entries/flags/checksum and empty staged diff matched
entry/exit. {len(modified)} existing files modified; {len(added)} files added; no deletion.
All {len(before)-len(modified)} other eligible baseline entries matched.
No authenticated remote query, CI dispatch, API restart, deployment, migration,
provider/R2/live-database access, Store/SQLite open or positive actor/session launch.
The current workspace is Main Version development, not Main integration/promotion.

## Production implementation
1. **Receipt custody**: the actual `emitRuntimeReceipt29 → writeRuntimeReceipt →
   publishRuntimeReceipt` chain now validates and hashes the bounded output before
   I/O, writes under a new private 0700 staging directory, pins parent and stage
   directories through proc-FD paths, verifies the created file, drains short
   writes, compares exact two-pass SHA-256 and size, fsyncs, and closes the payload
   before atomic exclusive hardlink publication. No rename-overwrite or pathname
   deletion is used. Payload/parent/stage descriptor numbers are consumed once;
   ambiguous close is never retried.
2. **Failure custody/recovery**: every post-creation failure returns an immutable
   local quarantine description with created dev/inode, parent/stage identities,
   bytes, publication and close/durability observations. Stage is retained on
   failure **and success**, so no false physical-release claim. Read-only recovery
   checks actual identities and reports absent/same/different destination; it
   grants no deletion, release, overwrite or reuse authority. Retrying after an
   unpublished failure creates a new stage and preserves previous evidence.
   An existing or post-link uncertain destination remains occupied, never erased.
3. **Guardian producers**: both real named and SQLite-temp creation callbacks now
   use one connected finalization path. It performs materialization, sync/physical
   identity, committed checkpoint and pool adoption before giving a result to its
   caller. Every failure marks both local object and canonical obligation
   quarantined. Actual DELETE now follows local release with exact metadata
   retirement before successful completion; it never calls terminal `r39_destroyed`.
4. **Metadata/recovery**: checkpoints additionally bind actual object dev/inode/
   mount/FD before the durable callback. Cold recovery checks accepted reservation,
   object, epoch, physical identity, source token and **all** memory/storage category
   charges; it cannot manufacture dimensions from a combined byte count. Unknown
   inventory remains quarantined. No A403/A402/A418 serialized layout changed.
5. **SHM/holders**: real traversal now validates MAIN reservation/generation plus
   namespace/epoch relation before accepting old/current backing graphs. Null and
   malformed graph roots refuse. This is not complete kernel/all-actor closure.
6. **Runtime/loader**: observer counters/limits/cache/closure are now actual private
   fields, not writable JavaScript lookalikes. Native host N-API authorizer checks
   scalar construction status instead of returning an uninitialized value.
   Real host loading retains loading/quarantine state before dlopen, prevents
   reentry/retry after uncertainty, validates all 12 required exports without
   invoking getters, and installs only after pin verification. Cached Guardian
   registration rechecks its inherited pin without opening another SQLite anchor.
7. **L1 review**: exact-source manual runtime/custody/native/loader review increased
   from 61 to 101 sites. Hash, loader, directory and hardlink effects are now visible
   to the scanner. Four exact dynamic build imports have individual non-admitting
   dispositions. There are {inventory['sites']} discovered sites:
   {inventory['byReachability']['SOURCE_REACHABLE_FROM_EXPLICIT_ROLE']} source-reachable and
   {inventory['byReachability']['UNRESOLVED_REACHABILITY_NOT_PROVEN_DEAD']} unresolved, NOT dead.
   {inventory['semantic']['outsideRuntimeReview']} sites remain outside this runtime
   review; catalog review remains separately recorded by the real consumer.
   Existing fixed inventory approvals remain 2; no automatic approval was added.

## Receipt security/capacity limits
The quarantine design never performs a check-then-unlink on either final or
staging names. Identity replacement can cause refusal/retention, not deletion of
the replacement. Exclusive link cannot overwrite an existing destination.
The private directory excludes other UIDs; hostile same-UID writers are not a
security boundary that Node pathname APIs can establish. Identity mismatch during
publication is reported as uncertain quarantine, not successful custody.
Quarantine directories and successful stage hardlinks remain charged. Their
aggregate retry/global/allocator/kernel cost is UNKNOWN and explicitly included
in the existing maximum-live graph. A retained artifact is not free capacity.
No approved finite production receipt policy was supplied. The retained launcher
still refuses BEFORE trace/input/output I/O; no fixture policy was borrowed.
Local filesystem publication is **not** an authenticated Guardian reservation.
WorkerFiles/Other remain refused until legitimate native producers and custody
authority exist. There is no fabricated provider receipt, deletion confirmation,
operational Guard approval or successful admission.

## Verification receipts — do not add overlapping counts
- First coherent group: **82/82** JavaScript tests passed, scoped TypeScript zero
  diagnostics, Guardian/host syntax passed, **59/59** native predicate/direct-refusal
  assertions, source-check-a34 **10** and a35 **13** source cases.
- Second changed dependency group: **27/27** receipt/loader/semantic tests passed;
  scoped TypeScript zero diagnostics; current native compiler/header **59/59**.
- Catalog-binding correction: **8/8** semantic tests passed, including populated
  real-consumer plus stale-loader negative; scoped TypeScript zero diagnostics.
- Final changed fault-evidence file: **15/15** receipt tests; **{len(faults)}**
  independent JSONL records with actual stage identities, hashes and sizes.
- Final model consumer exported all applicable catalog/runtime groups; final
  inventory/source-binding identity `{inventory['sourceSHA256']}`.
- Final native source-binding header regenerated, Guardian and host syntax passed,
  current-input native fixture rebuilt and **59/59** assertions passed.
- `git diff --check` passed. No full historical or integrated U2 acceptance run.
  Native predicate/direct-refusal execution is NOT Native Qualification.
Source-extracted loader tests substitute ONLY a throwing/malformed in-memory
dlopen boundary; the real process.dlopen, DSO load and SQLite constructor are never
called. Native fixtures call real invalid-argument/pre-admission production
functions but never start Guardian/Owner or manufacture provider admission.

### Preserved first failures
Both evidence-export failures are retained: an exporter syntax mistake, then
the real consumer's correct stale-catalog-source refusal after the loader edit.
The latter was fixed by reviewing/rebinding the exact changed source and adding
the populated-consumer regression; no refusal was suppressed. Raw stderr and
command receipts remain in the package. Passing earlier optional/default source
checks were not represented as proof of the unexecuted populated branch.
The initial packaging attempt also refused exclusive creation over an original
before-image already captured at entry. Existing bytes were independently
compared, not overwritten. Its shell-response excerpt is labeled as an excerpt,
separately from automatically captured raw command stderr.

## Remaining dependencies — local work is not all external
`model-final/remaining-dependency-matrix.json` records exact source locations,
hashes, missing input and impact for L1–L9, receipt custody and provider authority.
Full reachable allocation semantics/implicit allocation interception/global
maximum-live proof remains incomplete. Complete distinct ten-category producer,
holder, recovery and terminal paths, dynamic pool/alias reuse, all-holder kernel
closure, trusted Inspector and dual-handle production Backup are not complete.
L7 physical acceptance and L8 exact Guard approvals/Permit conflict remain open.
External requirements remain the authenticated provider reserve/verify/release/
recovery contract and provenance; admissible exact kernel backing/COW identity;
approved finite receipt policy and missing Owner-governed decisions. No invented
period, receipt, Oracle approval, runtime identity or terminal meaning fills them.
L9 remains design-review only. This delivery does **not** exhaust independent local
work, finish L1/L2/L3, run final acceptance or close U2.

## Delivered contents
`source/` contains {len(source_names)} complete relevant source/input files.
`SOURCE_DIFF.patch`: {len(changed)} paths from the preserved live entry.
`CUMULATIVE_FROM_APPROVED_PARENT.patch`: {len(cum_paths)} paths from `{CUMULATIVE}`.
Both diffs independently reconstruct every current byte. Before-images, absence
records, before/after full eligible manifests, hashes, baseline identities,
current-input compiler dependencies, authority sources, raw attempts and receipts,
six-category graph, ten-category lifecycle matrix, metadata/recovery matrix,
actual caller crosswalk, quarantine JSONL and preservation evidence are included.

### Exact incremental files
"""+"\n".join("- `"+n+"`" for n in changed)+"\n"
put("TECHNICAL_REPORT.md",report.encode())
# Final source/Git identity check before constructing the archive.
assert git("rev-parse","HEAD").decode().strip()==ENTRY
assert filehash(".git/index")==bi["index_sha256"]
assert git("ls-files","--stage","-z")==(OUT/"before-index-entries.bin").read_bytes()
assert git("diff","--cached","--binary","--no-ext-diff","--no-textconv")==(OUT/"before-staged.diff").read_bytes()
contents={str(p.relative_to(OUT)):{"sha256":filehash(p),"bytes":p.stat().st_size}
 for p in sorted(OUT.rglob("*")) if p.is_file() and p.suffix!=".zip" and p.name!="ZIP_RECEIPT.json"}
save("CONTENTS_SHA256.json",contents)
zip_path=OUT/"RAHAL_P2.12_U2_PRODUCTION_INTEGRATION_SOURCE_AND_CHANGE_PACKAGE.zip"
with zipfile.ZipFile(zip_path,"x",compression=zipfile.ZIP_DEFLATED,compresslevel=6) as z:
 for n in sorted([*contents,"CONTENTS_SHA256.json"]):z.write(OUT/n,n)
with zipfile.ZipFile(zip_path) as z:
 assert z.testzip() is None
 for n,v in contents.items():assert digest(z.read(n))==v["sha256"],n
 assert all("source/"+n in z.namelist() for n in changed)
receipt={"file":str(zip_path.relative_to(ROOT)),"bytes":zip_path.stat().st_size,
 "sha256":filehash(zip_path),"entries":len(contents)+1,"sourceFiles":len(source_names),
 "incrementalChangedFiles":len(changed),"cumulativeChangedFiles":len(cum_paths),
 "head":ENTRY,"indexSHA256":bi["index_sha256"],
 "SOURCE_COMPLETE":False,"BUILD_VERIFIED":"SCOPED","TEST_VERIFIED":"CHANGED_GROUP_ONLY","UNIT_CLOSED":False}
save("ZIP_RECEIPT.json",receipt)
print(json.dumps(receipt,indent=2))
