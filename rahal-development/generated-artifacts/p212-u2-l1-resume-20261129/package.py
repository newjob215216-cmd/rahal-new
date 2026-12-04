"""Read-only source reconciliation and complete U2 source/change delivery.
All writes stay in this ignored evidence directory. Never applies a patch."""
from pathlib import Path
import collections, hashlib, json, os, re, shutil, subprocess, zipfile
ROOT=Path.cwd()
OUT=Path(__file__).resolve().parent
ENTRY="736db84ec966e9cbf286a484809f064dd0292eaa"
PARENT="965c5c3d323e53bf4c3f5e74ef2c9e568ad49ef5"
P="artifacts/rahal/lib/rawEvidence/persistence/"
def sha(b):return hashlib.sha256(b).hexdigest()
def filehash(p):
 with Path(p).open("rb") as f:return hashlib.file_digest(f,"sha256").hexdigest()
def save(name,value):
 path=OUT/name;path.parent.mkdir(parents=True,exist_ok=True)
 path.write_text(json.dumps(value,indent=2)+"\n")
def put(name,data):
 path=OUT/name;path.parent.mkdir(parents=True,exist_ok=True);path.write_bytes(data)
def git(*args,allowed=(0,)):
 command=["git","--no-optional-locks","-c","core.fsmonitor=false","-c","core.untrackedCache=false",
  "-c","diff.autoRefreshIndex=false",*args]
 r=subprocess.run(command,capture_output=True,cwd=ROOT)
 if r.returncode not in allowed:raise RuntimeError((args,r.returncode,r.stderr.decode()))
 return r.stdout
before=json.loads((OUT/"before-source-manifest.json").read_text())["files"]
after=json.loads((OUT/"after-source-manifest.json").read_text())["files"]
bi=json.loads((OUT/"before-identity.json").read_text())
ai=json.loads((OUT/"after-identity.json").read_text())
changed=sorted(n for n in before.keys()|after.keys() if before.get(n)!=after.get(n))
added=[n for n in changed if n not in before]
modified=[n for n in changed if n in before and n in after]
assert len(changed)==13 and len(modified)==10 and len(added)==3
assert bi["head_commit"]==ai["head_commit"]==ENTRY
assert all(bi[k]==ai[k] for k in ("branch","head_tree","index_sha256","parent","remotes_redacted"))
for n in changed:
 assert filehash(ROOT/n)==after[n]["sha256"],n
 if n in before:
  image=OUT/"before-images"/n
  if not image.exists():put("before-images/"+n,git("show",ENTRY+":"+n))
  assert filehash(image)==before[n]["sha256"],n
def diff(base):
 result=git("diff","--no-ext-diff","--no-textconv","--binary","--full-index",base,"--")
 for n in added:
  result+=git("diff","--no-index","--no-ext-diff","--no-textconv","--binary","--full-index",
   "--","/dev/null",n,allowed=(1,))
 return result
incremental=diff(ENTRY);cumulative=diff(PARENT)
put("SOURCE_DIFF.patch",incremental);put("CUMULATIVE_FROM_APPROVED_PARENT.patch",cumulative)
cumulative_paths=sorted(set(re.findall(rb"^\+\+\+ b/(.+)$",cumulative,re.M)))
cumulative_paths=[p.decode() for p in cumulative_paths]
existing=set(git("ls-tree","-r","--name-only",PARENT,"--",*cumulative_paths).decode().splitlines())
for n in existing:put("before-approved-parent/"+n,git("show",PARENT+":"+n))
save("absent-before.json",{"entry":added,"approvedParent":[n for n in cumulative_paths if n not in existing]})
def verify_patch(data,base_files):
 sections=re.split(r"(?m)^diff --git ",data.decode())[1:];verified=[]
 for section in sections:
  name=re.search(r"(?m)^\+\+\+ b/(.+)$",section).group(1)
  old=base_files(name).decode().splitlines(keepends=True)
  lines=section.splitlines(keepends=True);cursor=0;output=[];i=0
  while i<len(lines):
   h=re.match(r"@@ -(\d+)(?:,\d+)? \+\d+(?:,\d+)? @@",lines[i])
   if not h:i+=1;continue
   at=max(0,int(h[1])-1);assert at>=cursor
   output.extend(old[cursor:at]);cursor=at;i+=1
   while i<len(lines) and not lines[i].startswith("@@"):
    line=lines[i]
    if line.startswith((" ","-")):
     assert cursor<len(old) and old[cursor]==line[1:],(name,cursor,line)
     if line.startswith(" "):output.append(line[1:])
     cursor+=1
    elif line.startswith("+"):output.append(line[1:])
    else:raise AssertionError((name,"Unsupported patch annotation",line))
    i+=1
  output.extend(old[cursor:])
  assert "".join(output).encode()==(ROOT/name).read_bytes(),name
  verified.append(name)
 return sorted(verified)
assert verify_patch(incremental,lambda n:(OUT/"before-images"/n).read_bytes() if n in before else b"")==changed
assert verify_patch(cumulative,lambda n:(OUT/"before-approved-parent"/n).read_bytes() if n in existing else b"")==cumulative_paths
git("diff","--check")
for name in ["refs.txt","graph.txt","index-entries.bin","index-flags.txt","staged.diff"]:
 assert (OUT/("before-"+name)).read_bytes()==(OUT/("after-"+name)).read_bytes(),name
trace={"scripts/p212/guard-test-trace.node.ts":"fb80f79ff30491abffa9c120d4bb63e5b128eb28ab9b410b1f0ab2804bb9c110",
 "scripts/p212/guard-test-trace.node.test.ts":"c31163ae3d97e661b34fbf0ceffec2dcf6f6ce91663ac4c8311bb8ad92b01d02"}
assert all(filehash(ROOT/n)==digest for n,digest in trace.items())
previous=ROOT/"generated-artifacts/p212-runtime-pin-reconciliation-20261128/RAHAL_U2_RUNTIME_PIN_RECONCILIATION_SOURCE_AND_CHANGE_PACKAGE.zip"
assert filehash(previous)=="dc40072e8a1a164efdb3949dbaad2c020dffdc8fb3e63cdd4a596ef722dccfdc"
rows=[]
for n in changed:
 rows.append({"path":n,"change":"ADDED" if n in added else "MODIFIED",
  "before":before.get(n),"after":after[n]})
save("changed-files.json",rows)
save("preservation.json",{
 "entry":bi,"exit":ai,"headAndBranchPreserved":True,"indexBytesAndEntriesPreserved":True,
 "refsAndCompleteCommitGraphPreserved":True,"stagedDiffPreserved":True,
 "allUnchangedEligibleEntriesMatched":all(before[n]==after[n] for n in before if n not in changed),
 "baselineFiles":len(before),"currentFiles":len(after),"modified":len(modified),"added":len(added),
 "deleted":0,"incrementalPatchReconstructedAllFiles":True,"cumulativePatchReconstructedAllFiles":True,
 "guardTraceUnchanged":trace,"previousRuntimePackageSha256":filehash(previous),
 "gitDiffCheck":"CLEAN","remoteNetworkAuditPerformed":False,
 "noGitWritesOrConfigurationChangesPerformed":True,
 "historicalGeneratedOutputs":"Only current evidence directory was written; prior generated trees not exhaustively rehashed",
 "runtimeQualificationExecuted":False})
inventory=json.loads((OUT/"allocation-inventory-current.json").read_text())
ledger=json.loads((OUT/"source-bound-resource-ledger.json").read_text())
semantic=ledger["catalogSemanticAllocation"]
save("resource-matrix.json",{
 "scope":"Current source-bound catalog slice; NOT whole-engine completion or authority",
 "sites":semantic["sites"],"requiredA22Categories":semantic["a22Categories"],
 "overlap":semantic["overlap"],"cleanup":semantic["cleanup"],"ledger":semantic["ledger"],
 "inventorySites":len(inventory["sites"]),"registeredReviewedSites":sum(s["reviewed"] for s in inventory["sites"]),
 "inventoryReasonCounts":dict(collections.Counter(s["reason"] for s in inventory["sites"])),
 "wholeEngineMaximum":None,"accountingComplete":False,"admission":"REFUSED"})
def location(n,text):
 source=(ROOT/n).read_text();at=source.index(text)
 return {"path":n,"line":source[:at].count("\n")+1,"symbol":text,"sha256":filehash(ROOT/n)}
matrix=[
 ("L1","SOURCE_INCREMENT_NOT_COMPLETE","LOCAL_SOURCE_AND_FROZEN_RUNTIME_OR_KERNEL_EVIDENCE",
  [location(P+"catalogAllocationProof.node.ts","export function catalogAllocationProof"),
   location(P+"inspectionMemory.node.ts","A22_UNPROVED_TERMS")],
  "Finish semantic disposition of all 1,069 discovered creator sites (only two registered reviewed). "
  "The 13 selected catalog sites are not 13 newly approved inventory sites. Establish actor/image/global "
  "multiplicity, library/startup/kernel costs and all cleanup retainers without substituting payload caps for allocation proof."),
 ("L2","SOURCE_INCREMENT_NOT_COMPLETE","LOCAL_PRODUCER_AND_AUTHENTICATED_PROVIDER_INPUT",
  [location(P+"storageSitesA403.node.h","r403_sites[10]"),
   location(P+"localStorageA40.node.h","static inline int r420_local_create_kind")],
  "Bind actual creation/copy/recovery/cleanup producers and whole obligations for all ten categories. "
  "WorkerFiles/Other remain placeholder, deny-only entries, not implemented producers. Supply authenticated provider "
  "reserve/verify/release provenance; no local byte allocation or source catalog is provider authority."),
 ("L3","SOURCE_INCREMENT_NOT_COMPLETE","LOCAL_TOPOLOGY_AND_QUALIFICATION",
  [location(P+"metadataLifecycleWave2.node.h","static int r422_plan"),
   location(P+"markerLifecycleWave3.node.h","static int r423_control_reserve")],
  "Complete/review dynamic pool, temp parent-child alias, identity, recovery and terminal reuse composition. "
  "The new producer/mode validation is only pre-intent hardening. Preserve SOURCE Recovery named/anonymous controls; "
  "do not treat bootstrap metadata or acknowledgement as complete dynamic metadata authority."),
 ("L4","NOT_COMPLETED_OR_QUALIFIED_BY_THIS_BATCH","LOCAL_ALL_HOLDER_COMPOSITION_AND_KERNEL_EVIDENCE",
  [location(P+"guardianSharedA420.node.h","static int r421_shared_graph")],
  "Complete independent actor/FD/OFD/VMA/SQLite/loader holder accounting and SHM retirement proof. "
  "ACK/close/death/path absence is not physical release or authenticated provider release. Preserve mapping-device mismatch refusal."),
 ("L5","NOT_COMPLETED_OR_QUALIFIED_BY_THIS_BATCH","LOCAL_TRUSTED_SOURCE_INSPECTOR_COMPOSITION",
  [location(P+"privateConnectionA29.node.ts","requireWholeInspectionMaterialization29(memoryBudget);"),
   location(P+"productionInspectionSession.node.ts","export function beginProductionInspectionSession")],
  "Complete/review MAIN/WAL/SHM source capability, Guardian-issued Inspector/Worker, sessions, descriptor custody, "
  "close/reap and joined resource/catalog/profile/namespace admission. No positive session or SQLite open was attempted."),
 ("L6","NOT_COMPLETED_OR_QUALIFIED_BY_THIS_BATCH","LOCAL_DUAL_ROLE_BACKUP_AND_SAME_ENGINE_EVIDENCE",
  [location(P+"storeOwnership.node.ts","export async function inspectV2OwnershipFixture")],
  "Finish/review the production readonly original-MAIN and separate writable-Scratch composition, Guardian destination, "
  "same-engine backup consistency, identity/limits and cleanup. A retained qualification fixture is not positive production handoff."),
 ("L7","DEFERRED_REQUIRED_ACCEPTANCE_NOT_REPEATED","SOURCE_STABILITY_AND_PREDECESSOR_EVIDENCE",
  [location(P+"boundedComparator.node.ts","export function compareBoundedV2")],
  "Required 9-table/46-explicit-index/8-autoindex/39-FK physical catalog, adverse cases, metadata/cleanup and qualified "
  "same-engine evidence remain deferred. Reuse historical six-edge evidence only with exact source/runtime equivalence. "
  "This batch does not establish source completion or accepted physical equality."),
 ("L8","OPEN_OWNER_DECISIONS_AND_ACCEPTANCE","OWNER_EXACT_DEFINITIONS_DISPOSITIONS",
  [location("scripts/p212/guard-test-trace.node.ts","operationallyAccepted: false")],
  "Controlling plan records 76 candidates, 75 missing exact approvals and the Permit DELETE naming conflict. "
  "Trace hashes were preserved, not retested. Obtain exact G1-G10 definitions/dispositions and conflict decision before operational acceptance."),
 ("L9","DESIGN_REVIEW_ONLY_NOT_ACTIVATED","SPECIFIC_OWNER_PERSISTED_SEMANTICS_REVIEW",
  [location(P+"localStorageA40.node.h","struct R40Local {")],
  "Current Head/Genesis/Recovery design review remains separate. No new registry, admission arbiter, or A403/A402/A418 persisted layout was introduced."),
]
save("remaining-dependency-matrix.json",[
 {"item":i,"status":s,"dependencyClass":d,"sources":refs,"remainingRequirement":r,
  "gateAccepted":False} for i,s,d,refs,r in matrix])
categories=["MAIN","WAL","SHM","SQLiteTemp","WorkerFiles","Scratch","Registry","CleanupJournal","RecoveryMetadata","Other"]
source_site=(ROOT/(P+"storageSitesA403.node.h")).read_text()
native_symbols=["R39_MAIN","R39_WAL","R39_SHM","R39_SQLITE_TEMP","R39_WORKER_FILES","R39_SCRATCH",
 "R39_REGISTRY","R39_CLEANUP_JOURNAL","R39_RECOVERY","R39_OTHER"]
catalog_rows=[]
for label,symbol in zip(categories,native_symbols):
 start=source_site.index("{"+symbol+",");end=source_site.index("},",start)+2
 catalog_rows.append({"category":label,"source":location(P+"storageSitesA403.node.h","{"+symbol+","),
  "actualCanonicalDescriptor":source_site[start:end],
  "status":"DENY_ONLY_NO_ACTUAL_PRODUCER" if label in ("WorkerFiles","Other") else "EXISTING_PRODUCER_REQUIRES_COMPLETE_LIFECYCLE_EVIDENCE",
  "providerReservation":"UNKNOWN","providerRelease":"UNKNOWN","accepted":False})
save("ten-category-catalog-matrix.json",catalog_rows)
save("failed-attempt-classification.json",[
 {"receipt":"l1-before.tap","classification":"EXPECTED_PRE_IMPLEMENTATION_REGRESSION","observed":"8 cases; 6 failed"},
 {"receipt":"storage-before.stdout","classification":"EXPECTED_PRE_IMPLEMENTATION_REGRESSION","observed":"16 predicates; 6 failed"},
 {"receipt":"initial-compile-only.json","classification":"HARNESS_CONTEXT_PLUS_REAL_NEW_TYPING_DEFECT",
  "observed":"76 baseline/78 current diagnostics under missing root Node types; two new readonly target TS4104 errors corrected without suppressions"},
 {"receipt":"nodenext-context-compile-only.json","classification":"COMPILER_MODULE_CONTEXT_NOT_PRODUCT_REGRESSION",
  "observed":"2 baseline/2 current TS1470; replaced invented NodeNext mode with maintained ESNext/Bundler source-check context"},
 {"receipt":"compile-only.json","classification":"CURRENT_MAINTAINED_CONTEXT","observed":"0 baseline/0 current diagnostics"},
 {"receipt":"tool transcript","classification":"PATCH_CONTEXT_MISMATCH","observed":"One test hunk did not match its title; corresponding model hunk applied. Retried only the missing test hunk."},
 {"receipt":"tool transcript","classification":"READ_ONLY_LOOKUP_FAILURE","observed":"Nonexistent guessed source names produced ENOENT; no source restore, runtime retry or qualification conclusion."},
 {"receipt":"current-source-ledger.stderr","classification":"PRE_EXISTING_MODULE_FORMAT_WARNING_NOT_QUALIFICATION",
  "observed":"Tooling Node syntax-detected ESM; no package/runtime configuration changed to silence the warning"},
 ])
runtime_records=[]
paths=[
 ("approvedNode",ROOT/"generated-artifacts/p212-a33/runtime-recovery-public-verifier/runtime/node-v26.13.0-linux-x64/bin/node",
  "0adde40d1b7dfa57c8bc83cbc319758c3ec6ebba21363bb2fa752ea6b267ad1b"),
 ("approvedSupport",Path("/nix/store/55byk2fn6548ni8ibgd2dyzpmk4z180w-gcc-12.2.0-lib/lib/libatomic.so.1"),
  "39ee6c3b4cc4ad39b797c561df097360dd4e45b6dfb78fe252910710b810e621"),
 ("sqliteHeader",ROOT/"generated-artifacts/p212-a34/sqlite-sdk/sqlite3.h",None),
 ("napiHeader",ROOT/"generated-artifacts/p212-a33/runtime-recovery-public-verifier/headers/node-v26.13.0/include/node/node_api.h",None),
]
for label,path,expected in paths:
 row={"label":label,"requestedPath":str(path),"present":path.is_file(),"executed":False}
 if path.is_file():
  stat=path.stat();digest=filehash(path)
  command=["sha256sum",str(path)]
  measured=subprocess.run(command,capture_output=True,check=True)
  put(label+"-sha256sum.stdout",measured.stdout)
  assert measured.stdout.decode().split()[0]==digest
  row.update(resolvedPath=str(path.resolve()),sha256=digest,expectedSha256=expected,
   matchesApprovedIdentity=(digest==expected if expected else None),device=stat.st_dev,inode=stat.st_ino,
   twoHashToolsAgreed=True)
  if expected:
   r=subprocess.run(["readelf","-h","-n",str(path)],capture_output=True,check=True)
   put(label+"-elf.stdout",r.stdout);put(label+"-elf.stderr",r.stderr)
 runtime_records.append(row)
save("runtime-and-header-identities.json",{
 "files":runtime_records,"tooling":json.loads((OUT/"compile-only.json").read_text()),
 "approvedExecutableLaunched":False,"supportLoadedInApprovedProcess":"NOT_OBSERVED_THIS_WAVE",
 "LD_LIBRARY_PATHChanged":False,"mappingBackingIdentityProved":False,"sqliteOrNapiLoaded":False,
 "runtimeQualificationExecuted":False})
cc=subprocess.run(["cc","--version"],capture_output=True,check=True)
put("compiler-identity.stdout",cc.stdout);put("compiler-identity.stderr",cc.stderr)
save("scope.json",{
 "fullCurrentU2SourceIncluded":["artifacts/rahal/lib/rawEvidence/","scripts/p212/"],
 "allIncrementalAndCumulativeChangedFilesIncluded":True,
 "fullApplicationRepositoryArchive":False,
 "fullApplicationBaseline":"Bound by before/after source manifests, entry commit, accepted parent commit and hashes",
 "sourceConstructionComplete":False,"mandatoryIntegratedAcceptance":"DEFERRED_NOT_RUN",
 "gateState":{"U1":"CLOSED","R3":"OPEN","R4":"OPEN","R5":"OPEN","U2":"OPEN","U3":"INACTIVE","U4":"INACTIVE",
  "applicationAdmission":"CLOSED","nativeMaterialization":"REFUSED","capacityStatus":"NOT_RESERVED","accountingComplete":False}})
report=f"""# RAHAL P2.12 U2 — L1 resume and connected storage hardening

## Exact result and limits

Actual production source changes were implemented in allocation handling, structural
decoding, canonical storage validation and pre-intent metadata planning.
This delivery does **not** complete L1–L8, the whole-engine semantic review, ten-category
production integration, or U2. Remaining local work is not presented as an external-only
blocker. U1=CLOSED; R3/R4/R5/U2=OPEN; U3/U4=INACTIVE; application admission=CLOSED;
native materialization=REFUSED; capacity=NOT_RESERVED; accounting incomplete.

No mandatory integrated acceptance was run: source completion has not been established.
No positive actor, Guardian/Owner, approved Node executable, SQLite/N-API or provider
session was launched. Pure fixture executables and the tooling Node were run only for
the focused checks described below, not as frozen-runtime qualification.

## Baseline reconciliation

- Entry and exit HEAD: `{ENTRY}`.
- Direct parent: `{PARENT}`. Live descendant was preserved, never restored from an archive.
- Branch: `{ai["branch"]}`.
- HEAD tree: `{ai["head_tree"]}`.
- Index SHA-256: `{ai["index_sha256"]}` (unchanged).
- Previous approved runtime-pin package SHA-256 reverified:
  `{filehash(previous)}`.
- Previous accepted source manifest's 4,787 entries matched at entry.
  Current manifest has {len(after)} entries: {len(modified)} modified and {len(added)} added.
- Local refs, full commit graph, raw index entries/flags and staged diff matched exactly.
  No remote audit or synchronization was attempted. No Git writes, workflow/configuration
  changes, deployment, migration or live database/provider requests were made.
- Eligible source paths outside the 13-file change set matched exactly. This includes
  frozen/protected Health sources, SQL definitions and historical tracked evidence.
  Older generated evidence directories were not rewritten; only the prior runtime ZIP
  was independently rehashed, not every pre-existing generated artifact.

## Production changes

1. `boundedObservation.node.ts`: validate digest type and canonical SHA syntax before
   receive allocation/hash/read effects; apply the same non-coercing digest rule to the
   incremental receiver/scanner; allocate the retained 87-entry offset table only after
   frame-header validation.
2. `catalogBinary.node.ts`: enforce maintained wire-body and header-row ceilings; enforce
   cumulative row and width limits before row construction, and cell/row byte limits
   before string conversion; reject digest coercion before hash allocation. Select
   destinations without a temporary selector array per table projection (27 per complete
   frame), preserving all 86 routing identities. No byte-format, SQL or Store opener changed.
3. `resourceProofA33.node.ts`: remove the unjustified global CatalogArena maximum of one.
   Per-invocation payload is not a global actor/retainer maximum.
4. Existing `catalogAllocationProof.node.ts`: extend, rather than replace, the maintained
   model to 13 exact-hash producer sites, six source-bound A22 categories, actual decoder
   checks, actor/symbol provenance, overlap and cleanup-retainer edges. Escaped BinaryCell
   references retain the receiver backing. Unknown overheads, global multiplicities and
   physical reclamation stay null/unproved; no admission credential is produced.
5. Refresh the existing payload/review bindings only for the changed actual sources.
   The inventory still reports 1,069 discovered sites and two registered reviewed sites.
   A 13-site semantic slice is not complete inventory review or finite whole-engine cost.
6. `storageSitesA403.node.h`: require one canonical operation, not a combined operation
   mask; refuse unbound `<module>` dynamic producers; make dynamic leaf generation use
   the same producer validator. Preserve valid SHM predicate behavior. WorkerFiles/Other
   stay deny-only; no producer purpose, provider receipt or external capacity was invented.
7. `localStorageA40.node.h`: reject null context/category substitution and bound native
   leaf length before reservation, journal, create or truncate effects.
8. `metadataLifecycleWave2.node.h`: reject non-binary anonymous modes and placeholder
   producers before provider verification or pending metadata intent. Preserve the
   actual SOURCE Recovery caller, including its legitimate anonymous baseline path.
   No persisted structure, A403/A402/A418 layout or new registry/arbiter was introduced.

## Focused verification and provenance

- Current focused JS/static suite: **41 passed, zero failures/skips**.
- Current compiled native site-predicate fixture: **16 checks, zero failures**. It
  calls only actual pure predicates/name formatting, not provider or Guardian APIs.
  Its source catalog is generated from current source hashes, not fabricated authority.
- Current Guardian and Native Host: `cc -fsyntax-only`, warnings as errors, both clean.
- Scoped strict TypeScript, maintained ES2022/ESNext/Bundler context with the owning
  workspace Node declarations: **baseline 0/current 0 diagnostics**. No emit or source
  import/launch. Exact compiler/options/inputs are in `compile-only.json`.
- Full incremental and cumulative diffs independently reconstructed every changed file
  byte-for-byte against before-images, entirely in memory. `git diff --check`: clean.
- All commands and stdout/stderr for current focused/build checks are included.
- Initial negative regressions were preserved: L1 six failing cases out of eight;
  storage six failing predicates out of sixteen. The first compile context lacked
  workspace Node types and exposed two genuine new readonly-target errors, corrected
  without suppression. An invented NodeNext context then reported unchanged baseline
  TS1470 errors; the final context matches the maintained native source-check command.
  All original failing/context receipts remain separately named; none was relabelled PASS.
- The two R3 trace hashes remain exact, without repeating their unchanged test batches.
- Node/library files were only read/hashed and ELF-inspected. Independent hash tools
  agree; individual approved-identity matches are recorded, not assumed. No runtime
  exports, loaded support path, SQLite version/source ID execution, N-API loading,
  mapping identity or COW acceptance is claimed by these source checks.

## Remaining work and missing authority/evidence

The complete row-level inventory is `allocation-inventory-current.json`; the exact
producer/retainer/category model is `resource-matrix.json`. `ten-category-catalog-matrix.json`
contains all ten actual descriptor contents, source lines/hashes and acceptance state.
`remaining-dependency-matrix.json` covers every L1–L9 requirement and distinguishes
local source work, exact Owner decisions and authenticated provider/kernel evidence.

"""+ "\n".join(f"### {i} — {status}\n\n{requirement}\n\nSources: "+", ".join(
 f"`{ref['path']}:{ref['line']}`" for ref in refs)+"\n" for i,status,dep,refs,requirement in matrix)+"""
## Archive contents and preservation

`source/` contains the complete current Raw Evidence and P2.12 tooling source trees,
plus every incremental/cumulative changed file and reproducibility package inputs.
It is not an archive of the unrelated full application, transfer binaries or historical
database artifacts. Full application baseline hashes remain in the source manifests.

`before-images/` contains every changed entry-baseline file's exact original bytes.
`before-approved-parent/` binds the complete cumulative diff to the accepted parent.
New files' original absence is explicit in `absent-before.json`.

`SOURCE_DIFF.patch` includes untracked new files as well as tracked changes.
`CUMULATIVE_FROM_APPROVED_PARENT.patch` includes preserved prior runtime-pin changes.
No patch was applied, no branch reset/restored, and no index or Git object was written.
`CONTENTS_SHA256.json` binds archive entries. The archive's own size/SHA-256 are in
the separately delivered ZIP receipt; including its own final hash internally is
not possible without changing that hash.
"""
put("TECHNICAL_REPORT.md",report.encode())
source_paths={n for n in after if n.startswith(("artifacts/rahal/lib/rawEvidence/","scripts/p212/"))}
source_paths.update(changed);source_paths.update(cumulative_paths)
source_paths.update(n for n in ["package.json","pnpm-lock.yaml","pnpm-workspace.yaml","artifacts/rahal/package.json",
 "artifacts/rahal/tsconfig.json"] if n in after)
archive=OUT/"RAHAL_P2.12_U2_L1_RESUME_SOURCE_AND_CHANGE_PACKAGE.zip"
entries={}
for n in sorted(source_paths):
 assert filehash(ROOT/n)==after[n]["sha256"],n
 entries["source/"+n]=ROOT/n
for path in OUT.rglob("*"):
 if path.is_file() and path!=archive and path.name not in ("ZIP_RECEIPT.json","CONTENTS_SHA256.json","package.stdout","package.stderr"):
  entries["evidence/"+str(path.relative_to(OUT))]=path
content={n:{"sha256":filehash(p),"bytes":p.stat().st_size} for n,p in entries.items()}
save("CONTENTS_SHA256.json",content)
with zipfile.ZipFile(archive,"w",zipfile.ZIP_DEFLATED,compresslevel=6) as z:
 for n,p in sorted(entries.items()):z.write(p,n)
 z.write(OUT/"CONTENTS_SHA256.json","CONTENTS_SHA256.json")
with zipfile.ZipFile(archive) as z:
 assert z.testzip() is None
 assert len(z.namelist())==len(set(z.namelist()))==len(entries)+1
 for n,e in content.items():assert sha(z.read(n))==e["sha256"],n
final_head=git("rev-parse","HEAD").decode().strip()
assert final_head==ENTRY
assert filehash(ROOT/".git/index")==ai["index_sha256"]
save("ZIP_RECEIPT.json",{"file":str(archive.relative_to(ROOT)),"bytes":archive.stat().st_size,
 "sha256":filehash(archive),"zipEntries":len(entries)+1,"sourceEntries":len(source_paths),
 "allMembersVerified":True,"completeIncrementalPaths":len(changed),"completeCumulativePaths":len(cumulative_paths),
 "qualificationExecuted":False,"U2":"OPEN","U3":"INACTIVE","U4":"INACTIVE"})
print((OUT/"ZIP_RECEIPT.json").read_text())
