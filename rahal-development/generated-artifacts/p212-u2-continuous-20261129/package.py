"""Exact live source/evidence; no Git mutations or historical source restores."""
from pathlib import Path
import ast,hashlib,json,subprocess,re,zipfile,shlex,os
ROOT=Path.cwd();OUT=Path(__file__).resolve().parent
GIT=["git","--no-optional-locks","-c","core.fsmonitor=false","-c","core.untrackedCache=false","-c","diff.autoRefreshIndex=false"]
library=Path("generated-artifacts/p212-u2-production-continuation-20261129/package.py")
exec(compile(ast.Module(body=[n for n in ast.parse(library.read_text()).body if isinstance(n,ast.FunctionDef)],type_ignores=[]),str(library),"exec"))
P="artifacts/rahal/lib/rawEvidence/persistence/"
ENTRY="d35796131ab22785effcada0581636b0017291e0"
PARENT="3f0b69dd3019e65890d21a482f7084b14482a41b"
BASE="b67ce9af78cfbdd0c2965334c04129eee22c10cf"
bi=read("before-identity.json");ai=read("after-identity.json")
assert bi["head_commit"]==ai["head_commit"]==ENTRY
assert bi["parent"]==ai["parent"]==PARENT
assert not git("merge-base","--is-ancestor",PARENT,ENTRY)
for k in ["branch","head_tree","index_sha256","repository_root"]:assert bi[k]==ai[k],k
for n in ["refs.txt","graph.txt","index-entries.bin","index-flags.txt","staged.diff"]:
 assert (OUT/("before-"+n)).read_bytes()==(OUT/("after-"+n)).read_bytes(),n
assert not (OUT/"after-staged.diff").read_bytes()
before=read("before-source-manifest.json")["files"];after=read("after-source-manifest.json")["files"]
prior=Path("generated-artifacts/p212-u2-connected-20261129")
assert before==json.loads((prior/"after-source-manifest.json").read_text())["files"]
priorzip=prior/"RAHAL_P2.12_U2_CONNECTED_SOURCE_AND_CHANGE_PACKAGE.zip"
assert priorzip.stat().st_size==6176788
assert filehash(priorzip)=="35dd409303c4e26f3f94b605c56a86cf7e2e4d0190ad0ceaf46384128612026f"
assert not set(before)-set(after)
changed=sorted(n for n in after if after[n]!=before.get(n))
added=[n for n in changed if n not in before];modified=[n for n in changed if n in before]
assert (len(changed),len(modified),len(added))==(14,10,4)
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
 "method":"Independently reconstructed both complete unified diffs in memory, compared all current bytes; no git apply or alternate index"})
save("changed-files.json",[{"path":n,"status":"ADDED" if n in added else "MODIFIED",
 "before":before.get(n),"after":after[n]} for n in changed])
save("preservation.json",{"head":ENTRY,"parent":PARENT,"branch":bi["branch"],
 "tree":bi["head_tree"],"indexSHA256":bi["index_sha256"],
 "entrySourceEqualsAcceptedDelivery":True,"entrySourceFiles":len(before),"currentSourceFiles":len(after),
 "changedPaths":len(changed),"allOtherEligibleSourceBytesAndModesUnchanged":True,
 "protectedTrackedPathsUnchanged":True,"refsGraphIndexEntriesFlagsAndStagedBytesUnchanged":True,
 "stagedPaths":0,"gitWrites":False,"historicalZIP":{"path":str(priorzip),"bytes":6176788,"sha256":filehash(priorzip)},
 "liveProviderCalls":0,"productionActorsLaunched":0,"applicationRestarts":0,
 "liveDatabaseAccess":False,"fixtureSQLiteOnly":True,"hostedCI":False,
 "memory":"Ignored methodology memory updated for Owner-accepted baseline and non-provisioning cold custody; not application source"})
# Resolve retained scoped builds by real receipt-array keys, not guessed
# per-command receipt filenames in the early reuse notes.
deps=read("native-inputs.json");last=read("native-inputs-final.json")
for label in ["reader","backup"]:
 assert deps[label]==last[label]
 assert all(filehash(n)==h for n,h in deps[label].items())
save("REUSE_CONTINUITY.json",{"readerAndInertBackup":{"dependencySHA256":{n:deps[n] for n in ["reader","backup"]},
 "receipts":"receipts.json","buildNames":["build-reader","build-backup"],"testName":"test-backup",
 "readerBinarySHA256":filehash(OUT/"reader.so"),"backupBinarySHA256":filehash(OUT/"backup"),
 "unchangedExactInputs":True,"notRerun":True},
 "note":"Early *-reuse*.json guessed .receipt.json filenames do not exist; this record resolves their actual receipts in receipts.json plus .stdout/.stderr."})
for n,h in read("native-inputs-final.json")["guardian"].items():assert filehash(n)==h
for n,h in read("cold-provider-inputs-existing-pair.json").items():assert filehash(n)==h
compiler=read("compile.json");assert not compiler["diagnostics"]
assert all(filehash(n)==h for n,h in compiler["sources"].items())
save("runtime-identities.json",{"toolingNode":compiler["toolingNode"],"nodeExecutable":compiler["executable"],
 "nodeSHA256":compiler["executableSHA256"],"typescript":compiler["compiler"],
 "typescriptSHA256":compiler["compilerSHA256"],"developmentSQLiteNumber":3053003,
 "frozenSQLiteRequiredNumber":3054000,"frozenNodeRequired":"26.13.0",
 "developmentSQLiteIsNotFrozenQualification":True,"compilerCommand":shlex.split("cc --version"),
 "compilerVersion":subprocess.check_output(["cc","--version"],text=True),
 "libc":subprocess.check_output(["getconf","GNU_LIBC_VERSION"],text=True).strip(),
 "guardianSHA256":filehash(OUT/"guardian-final"),"readerSHA256":filehash(OUT/"reader.so"),
 "sqliteFixtureSHA256":filehash(OUT/"sqlite-file-fixture.so"),
 "sourceCatalogSHA256":re.search(r'"sourceSHA256":"([a-f0-9]{64})"',(OUT/"binding-final.stdout").read_text()).group(1)})
recordfiles=["receipts.json","receipts-corrected.json","receipts-final.json",
 "addition-receipts.json","last-receipts.json","last-receipts-existing-pair.json","final-static-receipts.json"]
records=[dict(r,receiptFile=f) for f in recordfiles for r in read(f)]
for r in records:
 for ext,key in [("stdout","stdoutSHA256"),("stderr","stderrSHA256")]:
  assert filehash(OUT/(r["name"]+"."+ext))==r[key]
save("all-command-receipts.json",records)
failures=[r for r in records if r["exit"]]
save("failed-attempts.json",{"attempts":failures,"classification":[
 {"name":"test-cold-resource","cause":"Finite fixture omitted required headroom; genuine evaluator correctly refused.","correction":"Set fixture headroom=1; no policy weakening.","current":"19 current-actor source-budget assertions passed."},
 {"name":"build-provider-files","cause":"Fixture close adapter omitted errno.h.","correction":"Include errno.h in test only.","current":"453 real-file assertions passed."},
 {"name":"backup-wiring","cause":"Examined Backup source hash was stale after actual native source change.","correction":"Rebound the same three examined allocation sites to current SHA; all 107 preserved; no budget/admission promotion.","current":"7 wiring/semantic-review tests passed."},
 {"name":"build-cold-provider-final","cause":"Composition included a historical single-inclusion SHA implementation twice.","correction":"Namespaced the fixture SHA instance only; did not modify historical SHA source.","current":"Composed fixture compiled with warnings as errors."},
 {"name":"test-cold-provider-corrected","cause":"Fixture supplier retained warm provisioning capability; actual cold caller correctly rejected fresh=1.","correction":"Supply the existing reopened pair with fresh=0; no production guard relaxation.","current":"51 composed caller/backend assertions passed."}]})
def row(id,kind,file,anchor,now,remaining,input):
 text=Path(P+file).read_text();assert anchor in text,(id,anchor)
 return {"id":id,"kind":kind,"source":P+file,"line":text[:text.index(anchor)].count("\n")+1,
 "anchor":anchor,"current":now,"remaining":remaining,"preciseMissingInput":input,"status":"OPEN"}
rows=[
 row("ORIGINAL_MAIN_SQLITE_ASSOCIATION","LOCAL","productionBackupA426.node.h","static int r426_native_binding426",
 "SCM custody checks compare all semantic source identity fields without compiler padding; current check has 39 assertions plus 25 retainer predicates.",
 "Native binding still returns SQLITE_AUTH. Original source namespace, read-only VFS role, SQLite file/engine association and actual Owner opener remain unfinished; Scratch cannot be relabeled MAIN.",
 "No new broad design decision requested. Implement under existing source namespace/identity/custody contracts; actual exact backing and runtime proof remain required."),
 row("PRODUCTION_DUAL_HANDLE_BACKUP","LOCAL","productionBackupA426.node.h","static int r426_copy_steps426",
 "Existing Backup body now uses finite 32-page progress, same handle, checked source+WAL bound, real interruption and error propagation; finish/retire preserved. Real file-backed copy/finish development fixture passed.",
 "Positive authenticated source/destination binding still blocks the actual full caller. File helper fixture is not Guardian storage, original admission, or a full production Backup qualification.",
 "Complete original association and target Guardian chain, real profiles, resource authority, verification and terminal custody; no new Owner policy invented."),
 row("COLD_GUARDIAN_ENTRY","LOCAL_EXTERNAL_AND_KERNEL","inspectionGuardianA27.node.c","static int engine_provider_recover435",
 "Actual --recover path now reserves current-actor RECOVER phase, installs non-fresh existing journal custody, restores exact old intent, looks up uncertain reserve OR release, and forbids warm admission. Old ledger is not copied or re-PIDed.",
 "Positive production startup remains unexecuted. Store supplier and complete resource model are unavailable; old-root overlap is only a charged lower-bound containment check, not all-holder proof. Recovery still quarantines rather than releases.",
 "Same real provider/control-plane contracts below; complete local source/terminal work and exact required backing/runtime evidence."),
 row("PROVIDER_CONTROL_PLANE","EXTERNAL","inspectionGuardianA27.node.c","extern int rahal_provider_contract433",
 "Hidden native supplier remains optional and unconfigured; no synthetic authority added. Same accepted file journal/state machine used.",
 "No real authenticated supplier, reservation or release authority supplied; local fixture allocation is not remote capacity.",
 "Authenticated reservation/lookup/release formats/API, canonical signed bytes/trust-key provenance, workspace/volume/lease binding, dimensions/guarantees, idempotency/outcomes; existing preadmitted metadata pair with resource/lifetime/parent custody, seal/verify, monotonic rollback floor and terminal retention authority."),
 row("METADATA_TERMINAL_CUSTODY","LOCAL_EXTERNAL_AND_KERNEL","providerJournalA432.node.h","static int r432_provider_store_close",
 "Actual store locks callback reentry, rechecks terminal state, consumes both FDs independently once, and retains closed=false/uncertain on close error so parent cannot skip retirement.",
 "Physical control-plane object deletion/retention is owned by its real authority, not proven by descriptor close; global terminal proof remains absent.",
 "Authenticated real metadata terminal/retention contract, plus full local holder and parent-release integration."),
 row("ALL_HOLDER_TERMINAL","LOCAL_AND_KERNEL","originalSourceCustodyA431.node.h","static int r431_owner_close_event",
 "Accepted correlated native close observations and real resource quarantine preserved; source identity comparison fixed without weakening any metadata field.",
 "Wrapper closure, OFD/dup/inherited aliases, Worker/Broker/loader/DSO/VMA/in-flight/recovery complete reference graph and global retirement remain unfinished.",
 "No fixture may stand in for exact all-actor/backing/kernel evidence; remaining local construction needs no invented Owner decision."),
 row("TEN_STORAGE_CATEGORIES","LOCAL","inspectionGuardianA27.node.c","static void engine_file_plans40",
 "All ten-category source/disk/lifecycle matrices remain populated; provider metadata banks and existing category producers preserved.",
 "Complete actual positive production creation/copy/recovery/cleanup of every admitted route remains incomplete; wrappers/profiles cannot mint provider or source authority.",
 "Finish existing producers and shared local metadata/parent lifetime hooks. Do not fabricate otherwise absent actors or reclassify files to obtain allowance."),
 row("WHOLE_ENGINE_R3","LOCAL","resourceEnvelopeA40.node.h","static inline int r40_phase_request",
 "Actual RECOVER phase projected with checked arithmetic; source model preserved 107 examined sites of 1197 discovered, without starting a new semantic inventory campaign.",
 "Six maxima remain null, inventoryComplete=false, accounting incomplete and admission REFUSED. Phase helper and finite fixture are not a complete production policy.",
 "Finish preventive hooks and finite complete source-to-consumer evidence on existing routes, including runtime/parser/DSO/kernel/retention overlap; keep unknown routes refused."),
 row("PHYSICAL_GUARD_CATALOG","LOCAL_AND_OWNER","productionBackupA426.node.h","static int r426_native_binding426",
 "Available development engine exercised genuine files, read-only source, copying, interruption, FK failure, rollback/retry, reopen and cleanup.",
 "This generic file fixture does NOT execute the actual physical Guard Catalog or authorize Guard Oracle results. Connected source/VFS/Owner path and full physical catalog cases remain unfinished.",
 "Complete local application chain and use existing accepted definitions unchanged; separately required operational Oracle acceptance cannot be fabricated."),
 row("FROZEN_RUNTIME_MAPPING_COW","RUNTIME_AND_KERNEL","productionBackupA426.node.h","static int r426_native_binding426",
 "Strict runtime, mapping backing identity, COW and A22 refusal preserved. Development SQLite was 3.53.3; frozen target remains 3.54.0/Node26.13.0.",
 "No native qualification, positive production inspection, UFFD retry or gate closure performed. Existing mapping-device mismatch refusal remains.",
 "Required exact frozen runtime/loader/DSO/kernel/backing/COW evidence; no runtime pin or source identity weakening authorized.")
]
save("BLOCKER_MATRIX.json",rows)
save("CURRENT_INTEGRATION_MATRIX.json",[
 {"id":r["id"],"source":r["source"],"line":r["line"],"current":r["current"],
  "remaining":r["remaining"],"kind":r["kind"],"status":r["status"]} for r in rows])
names=sorted({str(n) for root in [Path("artifacts/rahal/lib/rawEvidence"),Path("scripts/p212")]
 for n in root.rglob("*") if n.is_file() and "node_modules" not in n.parts}|set(cp))
for n in names:put("source/"+n,Path(n).read_bytes())
save("source-files.json",{"count":len(names),"files":[{"path":n,"sha256":filehash(n),"bytes":Path(n).stat().st_size} for n in names]})
sdk=set()
for f in ["native-inputs.json","native-inputs-final.json","cold-provider-inputs-existing-pair.json"]:
 data=read(f)
 maps=[data] if f.startswith("cold-") else data.values()
 for mapping in maps:
  for n,h in mapping.items():
   if n.startswith("generated-artifacts/") and "/p212-u2-continuous-" not in n:
    assert filehash(n)==h;sdk.add(n)
for n in sorted(sdk):put("build-inputs/"+n,Path(n).read_bytes())
directive="attached_assets/Pasted-OWNER-DIRECTIVE-CONTINUOUS-IMPLEMENTATION-Continue-buil_1795965900525.txt"
put("authority/"+Path(directive).name,Path(directive).read_bytes())
put("authority/owner-authority-skill.md",Path(".agents/skills/owner-authority/SKILL.md").read_bytes())
put("authority/u2-native-skill.md",Path(".agents/skills/p212-u2-sqlite-native/SKILL.md").read_bytes())
put("authority/successor.md",Path("docs/authority/RAHAL_P2_12_OWNER_AUTHORITY_SUCCESSOR_v1.0.md").read_bytes())
for n in ["BLOCKER_MATRIX.json","TECHNICAL_REPORT.md","REUSE_CONTINUITY.json"]:
 if (prior/n).is_file():put("accepted-prior-context/"+n,(prior/n).read_bytes())
files="\n".join("- `"+n+"`" for n in changed)
matrix="\n\n".join("### "+r["id"]+"\n`"+r["source"]+":"+str(r["line"])+"`\n\n"+
 "Current: "+r["current"]+"\n\nRemaining: "+r["remaining"]+"\n\nMissing input/work: "+r["preciseMissingInput"] for r in rows)
report=f"""# RAHAL P2.12 continuous implementation — source and scoped evidence

## Exact state — not campaign completion

U1=CLOSED; U2=OPEN; U3/U4=INACTIVE. Application admission=CLOSED; native
materialization=REFUSED; capacity=NOT_RESERVED; accounting.complete=false.
This is **actual source progress, not completion of the requested full campaign**.
Original MAIN/SQLite association, positive Owner opening, full Backup authority,
all-holder coverage, complete resource evidence and physical Guard Catalog
integration remain LOCAL unfinished work as well as external/runtime gates.
They are not all attributed to missing provider configuration. No UNIT CLOSED
or full mandatory integrated acceptance is claimed or attempted.

## Baseline and preservation

Entry/final HEAD `{ENTRY}`; parent `{PARENT}`; cumulative source base `{BASE}`.
Branch `{bi['branch']}`, committed tree `{bi['head_tree']}`.
Index SHA-256 `{bi['index_sha256']}`.
Live entry was a legitimate descendant with all {len(before)} eligible source
entries exactly matching the Owner-accepted prior delivery; no archive restored.
Current eligible entries {len(after)}; exactly {len(changed)} changed paths:
{len(modified)} modified, {len(added)} added, six production and eight focused
test files. Every other eligible source byte/mode, local refs/graph, index bytes,
index entries/flags and empty staged diff preserved. Historical accepted ZIP
still 6,176,788 bytes, SHA-256
`35dd409303c4e26f3f94b605c56a86cf7e2e4d0190ad0ceaf46384128612026f`.

No stage/commit/push/branch/worktree/merge, hosted CI, publication, API/workflow
restart, configuration/runtime-pin change, migration, live provider/R2/database
access or production actor launch. Existing workflow processes were untouched.
Only fresh owned development SQLite fixture databases were opened and cleaned.
Health V9/V2, Task8, protected application/API/mobile/SQL/Guard definitions and
approval records, accepted layouts and all original receipts unchanged.
Ignored agent methodology memory records Owner acceptance and stricter
non-provisioning cold-caller custody; it is not an application change.

## Connected implementation

1. **Actual cold CLI:** complete RECOVER-phase current-actor root request is
   derived through existing R40/R39 issuance before backend or source journal IO.
   It requires the named static payload and source policy, not a fabricated
   finite whole-engine maximum. Existing old ledger stays raw retained inventory;
   no copying, PID/epoch rewriting or old descriptor resurrection. Old charged
   categories must fit recovery overlap after subtracting current static payload.
2. **Provider cold installation:** same accepted private supplier/store/state
   machine; cleanup-only mode supplied before native installation; fresh
   provisioning rejected. Exact original reserve or RELEASE uncertainty is
   looked up, never submitted as a replacement operation. The release branch
   correction was identified during source integration review and then checked
   through the composed actual caller/backend fixture.
3. **Metadata retirement:** callback reentry guarded; postcallback custody/state
   revalidated. Both independent FD integers are consumed once even if the
   first close fails/EINTR. Error remains uncertain and `closed=false`, preserving
   parent hold and preventing lifecycleController's closed shortcut.
4. **Source identity:** all eleven metadata scalars and all 65 digest bytes are
   compared; compiler tail padding is not identity. Exact metadata/backing
   requirements are NOT relaxed; this is not positive SQLite association.
5. **Existing Backup body:** now calls finite 32-page stepping on the SAME
   initialized backup handle. Real source/destination interruption checked
   around each batch. Stable page count/strict remaining progress required;
   BUSY/LOCKED/errors propagated immediately without retries/restart. Checked
   original MAIN+WAL size and SQLite minimum page size bound liveness only, not
   resource admission. Exactly-once finish and owned-destination retirement
   preserved. Scalar profile readback preserves actual step errors.
6. **Examined resource sites:** current Backup SHA rebound to the SAME three
   reviewed allocations; original 104 preserved. No inventory closure, budget
   promotion or new approved native authority invented.

## Current-input checks and exact scope

| Check | Result | Scope |
|---|---|---|
| Guardian production executable, `-Wall -Wextra -Werror -z defs` | compiled | never launched |
| Reader production shared image, same strict flags | compiled | exact dependency hashes unchanged since retained build |
| Current-actor recovery budget | 19 assertions | finite fixture, no production policy/actor |
| Composed actual cold caller + real A432 files | 51 assertions | external native supplier/crypto/vendor/metadata adapters TEST ONLY; same release key; no resubmit |
| Provider journal real-file IO | 453 assertions | preallocation/OFD/content/recovery/faults; actual fixture child exit73; no live provider |
| Source custody | 39 + 25 assertions | native semantic identity/custody and retainer predicates, not global release |
| Backup native lifecycle | 84 assertions | INERT SQLite API; retained exact current dependency inputs, not rerun |
| Backup wiring and semantic review | 7 tests | exact current native source SHA; no admission |
| Real file-backed copy/finish | 24 assertions | actual same development SQLite engine, read-only source, multiple batches, interruption AFTER first real batch, fresh fixture retry |
| File-backed relationship/transaction checks | included in 24 | generic parent/child FK failure, rollback, valid fresh transaction, reopen/integrity/foreign_key_check; NOT actual Guard Catalog |
| File-backed cleanup | included in 24 | all own DB handles closed, WAL/SHM checkpoint removal, owned fixture directory removed |
| Strict TypeScript | 0 diagnostics | six U2 roots,34 project sources,TS5.9.3,no emit |
| Current populated model | produced |12 matrices,1197 discovered,107 reviewed,10 categories,six maxima unknown |
| `git diff --check` | passed | no index writes |

The development SQLite reported **3.53.3 (3053003)**. Frozen production remains
3.54.0/Node26.13.0. The disposable test entry ONLY invokes production copy/finish
helpers; it does NOT call production Reader initialization, install a Guardian,
provide `r426_native_binding426`, or mint source/destination custody. Public API
boundary interruption adapter delegates actual copying to the one host engine,
then calls actual sqlite3_interrupt; only four supported API prefix fields are
used, never a full newer-SDK table copy. This is not production/frozen runtime
qualification or operational physical catalog acceptance.

## Failures preserved and classified

All original raw stdout/stderr and nonzero exits are included, with their
corrections in `failed-attempts.json`. Initial finite recovery fixture lacked
mandatory headroom; initial close adapter lacked errno.h; Backup binding hash
was stale. Composed C fixture initially double-included a historical unguarded
SHA implementation, then correctly encountered cold fresh-custody rejection.
Corrections changed fixture setup/namespacing or exact source binding, never
relaxed production policy, identity, signature, runtime or admission checks.
The `-6` fixture abort and original exit73 crash evidence are preserved.
Early retained-build notes guessed per-command .receipt.json names; authoritative
`REUSE_CONTINUITY.json` resolves real named records in `receipts.json` and their
hashed raw stdout/stderr. No missing receipt is represented as successful.

## Remaining construction and authority matrix

{matrix}

## Package contents

Actual complete relevant Raw Evidence tree, every P2.12 script and every
cumulative changed source/input: **{len(names)} files**, not report links.
This is not a ZIP of all generated project assets or all {len(after)} baseline
entries; the complete eligible-project manifests are included for preservation.
Current 14-file full unified diff and cumulative {len(cp)}-file full unified diff,
immutable before-images, explicit absence records, source/input hashes, raw
command receipts/logs, actual compiled scoped artifacts,12 current populated
matrices, updated exact-line blocker/integration matrix, tool/runtime identities
and historical receipt continuity are included. Both diffs independently
reconstructed in memory and matched every current byte. No Git apply used.

### Changed paths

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
zpath=OUT/"RAHAL_P2.12_U2_CONTINUOUS_SOURCE_AND_CHANGE_PACKAGE.zip"
with zipfile.ZipFile(zpath,"x",compression=zipfile.ZIP_DEFLATED,compresslevel=6) as z:
 for n in sorted([*contents,"CONTENTS_SHA256.json"]):z.write(OUT/n,n)
with zipfile.ZipFile(zpath) as z:
 assert z.testzip() is None
 for n,v in contents.items():assert digest(z.read(n))==v["sha256"],n
receipt={"file":str(zpath),"bytes":zpath.stat().st_size,"sha256":filehash(zpath),
 "sourceFiles":len(names),"changedFiles":len(changed),"productionFiles":6,"testFiles":8,
 "cumulativeChangedFiles":len(cp),"archiveMembers":len(contents)+1,"completeDiffsByteReconstructed":True,
 "closure":"U2_OPEN_U3_U4_INACTIVE","fullCampaignComplete":False}
save("ZIP_RECEIPT.json",receipt)
print(json.dumps(receipt,indent=2))
