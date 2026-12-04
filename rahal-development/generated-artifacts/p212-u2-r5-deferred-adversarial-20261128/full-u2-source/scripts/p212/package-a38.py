"""Complete deterministic A38 checkpoint package; refuses to issue closure.
All current source, changed files, diffs, raw rounds, fixtures, populated
matrices and the immutable A37 archive are included with independent hashes.
"""
import csv
import hashlib
import io
import json
import os
import pathlib
import re
import subprocess
import sys
import zipfile

ROOT=pathlib.Path(__file__).resolve().parents[2]
os.chdir(ROOT)
BASE=ROOT/"generated-artifacts/p212-a38"
name=sys.argv[1] if len(sys.argv)==2 else ""
assert re.fullmatch(r"round-[a-z0-9-]+",name)
ROUND=BASE/name
OUT=BASE/"final"
ENV={"PATH":os.environ["PATH"],"HOME":"/tmp","GIT_OPTIONAL_LOCKS":"0"}
sha=lambda p:hashlib.sha256(pathlib.Path(p).read_bytes()).hexdigest()
def git(*args):
    return subprocess.check_output(["git",*args],env=ENV,text=True)
def save(name,value):
    with (OUT/name).open("x") as f:json.dump(value,f,indent=2);f.write("\n")
def text(name,value):
    with (OUT/name).open("x") as f:f.write(value)
def table(name,rows):
    assert rows,"EMPTY_MATRIX"
    keys=list(dict.fromkeys(k for r in rows for k in r))
    with (OUT/name).open("x") as f:
        writer=csv.DictWriter(f,fieldnames=keys);writer.writeheader()
        writer.writerows({k:json.dumps(v) if isinstance(v,(list,dict)) else "UNKNOWN" if v is None else v
                         for k,v in r.items()} for r in rows)
source=json.loads(subprocess.check_output(["node","--input-type=module","-e",
    "import{sourceIdentity}from'./scripts/p212/source-identity.mjs';console.log(JSON.stringify(sourceIdentity()))"],
    env=ENV,text=True))
baseline=json.loads((BASE/"baseline/receipt.json").read_text())
receipt=json.loads((ROUND/"receipt.json").read_text())
assert receipt["source"]==source and receipt["sourceStable"] and receipt["focusedCommandsAsExpected"]
assert git("rev-parse","HEAD")==baseline["git"]["head"]
assert git("branch","--show-current")==baseline["git"]["branch"]
assert git("diff","--cached","--name-status")==baseline["git"]["staged"]
git("diff","--check")
head=baseline["git"]["head"].strip()
untracked=list(filter(None,git("ls-files","--others","--exclude-standard","-z").split("\0")))
changed=sorted(set(filter(None,git("diff",head,"--name-only","-z").split("\0")))|set(untracked))
assert changed and all(p.startswith(("artifacts/rahal/lib/rawEvidence/persistence/","scripts/p212/")) for p in changed)
preservation={}
for category in ["protected","health","historical"]:
    rows=json.loads((BASE/("baseline/"+category+"-preservation.json")).read_text())
    checks=[{**r,"observedFinalA38":sha(ROOT/r["path"])} for r in rows]
    assert all(r["observedFinalA38"]==r["expected"] for r in checks)
    preservation[category]=checks
retained=json.loads((BASE/"baseline/retained-payloads.json").read_text())
for r in retained:
    assert (ROOT/r["path"]).stat().st_size==r["bytes"] and sha(ROOT/r["path"])==r["sha256"]
prior=ROOT/"generated-artifacts/p212-a37/final"
archive=prior/"A37-complete-source-and-evidence.zip"
assert sha(archive)=="34a7c52fbff2870b370afa528f946bf355506c96b477ea2577bf5c336eec1ee5"
OUT.mkdir(exist_ok=False)
for category,rows in preservation.items():save(category+"-preservation.json",rows)
save("a37-a361-retained-preservation.json",retained)
save("source-manifest.json",source)
save("source-byte-manifest.json",[{"path":p,"sha256":h,"bytes":(ROOT/p).stat().st_size}
                                  for p,h in source["files"].items()])
save("changed-files.json",[{"path":p,"state":"NEW" if p in untracked else "MODIFIED",
    "bytes":(ROOT/p).stat().st_size,"sha256":sha(ROOT/p)} for p in changed])
crosswalk=[{"path":p,"a37":baseline["source"]["files"].get(p),"a38":source["files"].get(p),
    "result":"NEW" if p not in baseline["source"]["files"] else "DELETED" if p not in source["files"] else
    "UNCHANGED" if source["files"][p]==baseline["source"]["files"][p] else "CHANGED"}
    for p in sorted(set(source["files"])|set(baseline["source"]["files"]))]
save("source-crosswalk.json",crosswalk);table("source-crosswalk.csv",crosswalk)
def diff(base):
    value=git("diff",base,"--binary","--")
    for p in untracked:
        r=subprocess.run(["git","diff","--no-index","--binary","--","/dev/null",p],env=ENV,capture_output=True,text=True)
        assert r.returncode in (0,1);value+=r.stdout
    return value
text("a38-incremental.diff",diff(head))
text("cumulative-from-a37-parent.diff",diff("f43ebd0d60c6932ea0ff706464f51e291e93276a"))
text("git-name-status.txt",git("diff",head,"--name-status")+"".join("A\t"+p+" (untracked)\n" for p in untracked))
text("git-stat.txt",git("diff",head,"--stat")+"\nUntracked:\n"+"\n".join(untracked)+"\n")
save("git-state.json",{"branch":git("branch","--show-current").strip(),"head":head,
    "parents":git("log","-6","--format=%H %P %s"),"workingTree":git("status","--porcelain=v1"),
    "clean":not bool(git("status","--porcelain=v1")),"operations":"read-only inspection only; no commit/push"})

matrices=json.loads((ROUND/"matrices.stdout").read_text())
def bind(row):
    location=row.get("sourceLocation","")
    filename,symbol=(location.split("#",1)+[""])[:2]
    path=ROOT/filename if filename.startswith("artifacts/") else ROOT/"artifacts/rahal/lib/rawEvidence/persistence"/filename
    if not filename or not path.is_file():return {**row,"sourceBinding":None,"locationStatus":"UNRESOLVED"}
    lines=path.read_text().splitlines();term=symbol.split("/")[0]
    matches=[i+1 for i,l in enumerate(lines) if term and term in l]
    return {**row,"sourceBinding":{"path":str(path.relative_to(ROOT)),"sha256":sha(path),
        "symbol":symbol,"matchingLines":matches,"exactFunctionRangeProved":False},
        "locationStatus":"SOURCE_HASH_BOUND_RANGE_OPEN","maximumTests":"NOT_RUN_GLOBAL_BOUND_UNKNOWN"}
matrices["r3"]=[bind(r) for r in matrices["r3"]]
save("matrices.json",matrices)
for name,key in [("r3-resource-overlap.csv","r3"),("r4-inventory-NOT-CLOSURE-GRAPH.csv","r4"),
                 ("r5-physical-obligations.csv","r5"),("copy-paths.csv","copy")]:table(name,matrices[key])
save("r3-additional-obligations.json",matrices["a37AdditionalAllocationObligations"]+matrices["a38AdditionalAllocationObligations"])
save("r3-peak-formula.json",matrices["wholeEngineFormula"])
save("catalog.json",matrices["catalog"]);save("guard-phase.json",matrices["guard"])
table("catalog.csv",[{"kind":k,"inventory":v,"actualRetainedOwnerPath":"NOT_QUALIFIED"}
                     for k,v in matrices["catalog"]["expected"].items()])
actor=json.loads((prior/"actor-lifecycle-and-faults.json").read_text())
for row in actor:
    row["a38SourceIdentity"]=source["sha256"]
    row["a38Scope"]="Actual integrated acceptance remains NOT_RUN; focused transport/copy helpers are not replacements"
save("actor-lifecycle-and-faults.json",actor);table("actor-lifecycle-and-faults.csv",actor)
executed=[{"test":r["label"],"command":r["command"],"exitCode":r["exitCode"],
    "expectedExitCodes":r["expectedExitCodes"],"commandAsExpected":r["asExpected"],
    "rawStdout":r["stdout"],"rawStderr":r["stderr"],"sourceIdentity":source["sha256"],
    "kernelCapabilityUnavailableIsNotPass":r["label"]=="owned-child-capabilities" and r["exitCode"]==77}
    for r in receipt["records"] if "command" in r]
save("executed-commands.json",executed);table("executed-commands.csv",executed)
requirements=json.loads((prior/"requirements-to-evidence.json").read_text())
updates={
 "U2.1":("PARTIAL","18 physical catalog/backup/native/auxiliary cases; retained Owner and all 39 FK COMMIT routes still unqualified"),
 "U2.3":("OPEN","11 exact-connection limit readbacks/drift cases, 4 type/giant-value cases; no complete retained MAIN/WAL/SHM path"),
 "U2.4":("OPEN","6 actual copy-progress close cases and 10 real-process SCM_RIGHTS transport cases; not all-actor acceptance"),
 "U2.5":("OPEN","kcmp ENOSYS; map_files open EPERM; SCM_RIGHTS broker hardening is not full causal transfer/mapping/runtime closure"),
 "U2.6":("OPEN","11 preventive SQLite connection caps installed/read back before scratch ATTACH; 184 rows plus added obligations still have unknown global maxima/overhead"),
 "U2.7":("OPEN","All 10 R5 terms retain unknown physical/quota/COW bounds; outer remote storage reservation/release NOT_PROVEN"),
 "U2.9":("OPEN","Complete mandatory integrated suite NOT_RUN: source incomplete and mandatory proofs unresolved"),
 "U2.10":("CHECKPOINT_BOUND_ONLY","Final affected-source check receipts and archive binding only, not unit closure"),
 "U2.11":("VERIFIED_FOR_CHECKPOINT","Complete baseline protected, Health, historical and A37/A361 retained inventories rehashed")
}
for row in requirements:
    key=row["requirement"]
    if key in updates:row["result"],row["remaining"]=updates[key]
    row.update(sourceIdentity=source["sha256"],receipt=str((ROUND/"receipt.json").relative_to(ROOT)),
        receiptSHA256=sha(ROUND/"receipt.json"),command=None,exitCode=None,stdout=None,stderr=None,
        runtime=receipt["runtime"],scope="A38 checkpoint only; see executed-commands for fresh actual results")
for key in ["U3.1 Guard catalog","U3.2 Same-connection native authority","U3.3 Loaders/G1-G10",
            "U4.1 Concurrency","U4.2 Transaction/replay","U4.3 MAIN/WAL/SHM",
            "U4.4 Failures/death","U4.5 Crash semantics","U4.6 Final acceptance"]:
    requirements.append({"requirement":key,"result":"NOT_ACTIVATED","remaining":"Predecessor U2 remains OPEN",
                         "sourceIdentity":source["sha256"],"evidence":None})
save("requirements-to-evidence.json",requirements);table("requirements-to-evidence.csv",requirements)
environment=json.loads((BASE/"environment/a38-vm-decision.json").read_text())
environment["nixEvaluationActualResult"]={
 "exitCode":next(r["exitCode"] for r in json.loads((BASE/"commands/preflight.json").read_text()) if r["label"]=="nix-ephemeral-readonly"),
 "detail":"Nix attempted automatic internal store-schema migration, then failed creating /mnt/cacache/nix/store with Permission denied; no retry or package install",
 "storeMutationSuccess":"NOT_ESTABLISHED; do not equate command intent with non-mutating behavior",
 "raw":"generated-artifacts/p212-a38/raw/nix-ephemeral-readonly.stderr"}
environment["privateBuildPrerequisites"]="meson, pkg-config and ninja not available in inspected PATH; no build or dependency installation attempted"
save("environment-decision.json",environment)
physical=json.loads((ROUND/"physical-catalog.stdout").read_text())
profile=json.loads((ROUND/"reader-profile.stdout").read_text())
report={
 "label":"A38.1 U2 implementation checkpoint — directive NOT COMPLETE","source":source["sha256"],
 "sourceEntries":len(source["files"]),"branch":git("branch","--show-current").strip(),"head":head,
 "changedFiles":changed,"U1":"CLOSED","U2":"OPEN","U3":"NOT_ACTIVATED","U4":"NOT_ACTIVATED","P2.12":"OPEN",
 "SOURCE COMPLETE":False,"BUILD VERIFIED":"affected sources only","TEST VERIFIED":False,"UNIT CLOSED":False,
 "applicationAdmission":"CLOSED","nativeMaterialization":"REFUSED","capacityStatus":"NOT_RESERVED","accounting.complete":False,
 "runtimeClosureComplete":False,"mappingClassification":"UNPROVEN","R3":"OPEN","R5":"OPEN",
 "outerRemoteStorageReservationProven":False,"outerRemoteStorageReleaseProven":False,
 "focusedCases":{"registry":18,"ambiguousClose":1,"unlink":5,"copyProgressClose":6,"brokerRights":10,
     "readerBoundaries":5,"readerProfileAndTypes":profile["passed"],"catalogBackupNativeAuxiliary":physical["passed"],
     "progressAndEmitter":"auxiliary checks; see raw output"},
 "preservation":{k:len(v) for k,v in preservation.items()},"a37A361RetainedFiles":len(retained),
 "environment":environment,"guestStarted":False,"fullAcceptance":"NOT_RUN_SOURCE_INCOMPLETE",
 "attempts":"initial build/test harness failures and selected recovery runs retained; only final round binds final source",
 "warnings":"Node MODULE_TYPELESS_PACKAGE_JSON and ELF note warnings retained; strict affected C builds clean",
 "research":"Bounded metadata samples and pinned license/source reverification retained; no upstream framework/code adopted; not comprehensive security clearance",
 "requirements":requirements,
 "prohibitedActions":"No Git writes, project configuration changes, workflow/API restarts, application migrations, deployment, live DB/credentials, policy changes or privilege escalation. Nix internal store-schema attempt disclosed separately."
}
save("report.json",report)
text("report.md","# A38.1 U2 checkpoint — NOT directive completion\n\n"
 f"Branch `{report['branch']}`; preserved HEAD `{head}`.\n\n"
 f"Source identity `{source['sha256']}` ({len(source['files'])} entries). {len(changed)} changed/new files.\n\n"
 "**U1 CLOSED; U2 OPEN; U3/U4 NOT_ACTIVATED; P2.12 OPEN.** Source incomplete; affected build verified only; "
 "full TEST VERIFIED=false; UNIT CLOSED=false. Admission CLOSED, native materialization REFUSED, capacity NOT_RESERVED, accounting incomplete.\n\n"
 "## Source changes\n\nNative SQLite catalog profile now installs and reads back 11 limits before Reader allocation/private scratch ATTACH; "
 "begin refuses profile drift without silently restoring a modified limit. No global hard-heap or whole-engine admission is claimed. "
 "Actual Guardian copy-progress now persists transferred-descriptor close uncertainty and refuses acknowledgement/release. "
 "Broker receives SCM_RIGHTS with close-on-exec, accounts for padding and closes visible received rights on malformed/truncated messages, "
 "including zero-byte payloads. A cleanup close error remains EIO, never a confirmed release. These are not full tracer lineage.\n\n"
 "## Executed checks\n\n"+json.dumps(report["focusedCases"],indent=2)+"\n\n"
 "Strict C builds and scoped storage TypeScript, Python parse and git diff --check passed on the final source. "
 "Capability exit 77 is retained as unavailable evidence, not test PASS. Historical failed attempts remain unchanged. "
 "See executed-commands.csv and raw stdout/stderr for every command and return code.\n\n"
 "## Mandatory remaining conditions\n\n"+"\n".join("- **"+r["requirement"]+" "+r["result"]+"**: "+r["remaining"] for r in requirements)+"\n\n"
 "## Environment and proof boundaries\n\nNo /dev/kvm; no QEMU system binary in inspected PATH/store. "
 "Nix eval attempted its own store-schema migration and failed with Permission denied; no retries/installs. "
 "Meson/pkg-config/ninja prerequisites unavailable. Pinned QEMU/Nix closure not realized; TCG boot NOT_TESTED. "
 "No guest image allocated; safe authoritative outer quota/COW budget unknown. This is not a platform-wide impossibility assertion. "
 "kcmp remains ENOSYS and map_files backing open EPERM. Causal all-actor descriptor, VMA, private COW and loaded interpreter closure remain incomplete. "
 "Guest-only capacity would not prove Replit remote reservation or reclamation.\n\n"
 "R3 retains unknown base/overhead/instance/overlap quantities and an unknown peak. All 10 R5 physical terms remain unproved. "
 "No finite preventive whole-engine budget or reservation was fabricated. The mandatory integrated acceptance suite is NOT_RUN because source is incomplete; "
 "focused successes cannot close U2. Consequently U3/U4 were not started.\n\n"
 "## Security/reference review\n\nOfficial Node 26.13.1 security/SQLite 3.54.1 delta retained separately; qualification stays 26.13.0/3.54.0. "
 "Production upgrade requires a separate Owner decision and affected requalification. Six pinned upstream projects contributed reference material only. "
 "Release/issue/PR/advisory samples are bounded and not a security clearance; no upstream framework executed/imported.\n\n"
 "## Preservation\n\n"+json.dumps(report["preservation"])+f"; {len(retained)} retained A37/A361 files rehashed. "
 "Complete historical A37 archive included unchanged. "+report["prohibitedActions"]+"\n\n"
 "## Changed files\n\n"+"\n".join("- `"+p+"`" for p in changed)+"\n")

payload={}
def add(name,path):
    data=pathlib.Path(path).read_bytes()
    assert name not in payload or payload[name]==data
    payload[name]=data
for p in set(source["files"])|set(changed):add(p,ROOT/p)
for p in sorted(BASE.rglob("*")):
    if p.is_file():add(str(p.relative_to(ROOT)),p)
add(str(archive.relative_to(ROOT)),archive)
for p in sorted((ROOT/"attached_assets").glob("*A38*")):
    if p.is_file():add(str(p.relative_to(ROOT)),p)
fixtures=[]
for f in sorted(BASE.glob("round-*/*-fixture.json")):
    info=json.loads(f.read_text());directory=pathlib.Path(info["path"]);st=directory.lstat()
    assert re.fullmatch(r"/tmp/rahal-p212-a38-[a-zA-Z0-9_-]+",str(directory))
    assert directory.resolve()==directory and st.st_mode&0o777==0o700
    assert st.st_dev==info["dev"] and st.st_ino==info["ino"]
    for p in sorted(directory.iterdir()):
        s=p.lstat()
        assert p.is_file() and not p.is_symlink() and s.st_nlink==1 and s.st_uid==os.getuid()
        assert s.st_size<=8388608 and re.fullmatch(r"[a-z0-9-]+\.(sqlite|json|jsonl)",p.name)
        key="fixtures/"+f.parent.name+"/"+directory.name+"/"+p.name
        add(key,p);fixtures.append({"path":str(p),"archivePath":key,"bytes":s.st_size,"sha256":sha(p),"retained":True})
save("fixture-content-manifest.json",fixtures)
add(str((OUT/"fixture-content-manifest.json").relative_to(ROOT)),OUT/"fixture-content-manifest.json")
manifest=[{"path":p,"bytes":len(data),"sha256":hashlib.sha256(data).hexdigest()} for p,data in sorted(payload.items())]
# Embedded manifest excludes itself; every actual payload is also verified by
# the external sidecar, which includes the embedded manifest's bytes/hash.
payload["A38-embedded-content-manifest.json"]=(json.dumps(manifest,indent=2)+"\n").encode()
def construct():
    stream=io.BytesIO()
    with zipfile.ZipFile(stream,"w",compression=zipfile.ZIP_DEFLATED,compresslevel=9) as z:
        for name,data in sorted(payload.items()):
            assert not pathlib.PurePosixPath(name).is_absolute() and ".." not in pathlib.PurePosixPath(name).parts
            entry=zipfile.ZipInfo(name,date_time=(2026,1,1,0,0,0));entry.create_system=3
            entry.external_attr=0o100644<<16;entry.compress_type=zipfile.ZIP_DEFLATED
            z.writestr(entry,data,compress_type=zipfile.ZIP_DEFLATED,compresslevel=9)
    return stream.getvalue()
first,second=construct(),construct();assert first==second
target=OUT/"A38-complete-source-and-evidence.zip"
with target.open("xb") as f:f.write(first)
sidecar=[{"path":p,"bytes":len(data),"sha256":hashlib.sha256(data).hexdigest()} for p,data in sorted(payload.items())]
save("archive-content-manifest.json",sidecar)
with zipfile.ZipFile(target) as z:
    assert z.testzip() is None and len(z.namelist())==len(sidecar)
    for row in sidecar:
        data=z.read(row["path"]);assert len(data)==row["bytes"] and hashlib.sha256(data).hexdigest()==row["sha256"]
    for p,digest in source["files"].items():assert hashlib.sha256(z.read(p)).hexdigest()==digest
save("archive-verification.json",{"sha256":sha(target),"bytes":len(first),"entries":len(sidecar),
    "twoIndependentConstructionsIdentical":True,"everyPayloadHashVerified":True,
    "sourceEntriesVerified":len(source["files"]),"sourceIdentity":source["sha256"],
    "embeddedManifestExcludesItself":True,"externalSidecarIncludesEmbeddedManifest":True})
text(target.name+".sha256",sha(target)+"  "+target.name+"\n")
print(json.dumps({"archive":str(target.relative_to(ROOT)),"sha256":sha(target),
    "entries":len(sidecar),"changedFiles":len(changed),"sourceIdentity":source["sha256"]}))
