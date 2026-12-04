"""Complete deterministic A39 source checkpoint; never claims unit closure."""
import csv
import difflib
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
BASE=ROOT/"generated-artifacts/p212-a39"
name=sys.argv[1] if len(sys.argv)==2 else ""
assert re.fullmatch(r"round-[a-z0-9-]+",name)
ROUND=BASE/name;OUT=BASE/"final";OUT.mkdir(exist_ok=False)
ENV={"PATH":os.environ["PATH"],"HOME":"/tmp","GIT_OPTIONAL_LOCKS":"0"}
sha=lambda p:hashlib.sha256(pathlib.Path(p).read_bytes()).hexdigest()
git=lambda *a:subprocess.check_output(["git",*a],env=ENV,text=True)
def save(name,value):
    (OUT/name).write_text(json.dumps(value,indent=2)+"\n")
def table(name,rows):
    assert rows
    keys=list(dict.fromkeys(k for r in rows for k in r))
    with (OUT/name).open("w") as f:
        w=csv.DictWriter(f,keys);w.writeheader()
        w.writerows({k:json.dumps(v) if isinstance(v,(dict,list)) else "UNKNOWN" if v is None else v
            for k,v in r.items()} for r in rows)
source=json.loads(subprocess.check_output(["node","--input-type=module","-e",
    "import{sourceIdentity}from'./scripts/p212/source-identity.mjs';console.log(JSON.stringify(sourceIdentity()))"],env=ENV,text=True))
baseline=json.loads((BASE/"baseline/receipt.json").read_text())
receipt=json.loads((ROUND/"receipt.json").read_text())
assert receipt["sourceStable"]
tested=receipt["source"]
bindingDelta=[p for p in sorted(set(tested["files"])|set(source["files"]))
    if tested["files"].get(p)!=source["files"].get(p)]
assert all(p=="scripts/p212/package-a39.py" for p in bindingDelta),"UNTESTED_PRODUCTION_CHANGE"
assert all(pathlib.Path(p).is_file() and sha(p)==h
    for r in receipt["commands"] for p,h in r["inputs"].items()),"TESTED_INPUT_CHANGED"
assert git("rev-parse","HEAD")==baseline["git"]["head"]
assert git("branch","--show-current")==baseline["git"]["branch"]
assert git("diff","--cached","--name-status")==baseline["git"]["staged"]
git("diff","--check")
save("source-manifest.json",source)
save("build-receipt.json",receipt)
save("tested-source-binding.json",{"currentSourceSHA256":source["sha256"],"testedSourceSHA256":tested["sha256"],
    "postVerificationDelta":bindingDelta,"allTestedInputsStillExact":True,
    "productionAndRegressionSourceUnchanged":True,"mandatoryAcceptance":"NOT_RUN_SOURCE_INCOMPLETE"})
preserved={}
for cat in ["protected","health","historical"]:
    rows=json.loads((BASE/"baseline"/(cat+"-preservation.json")).read_text())
    assert all(sha(r["path"])==r["expected"] for r in rows)
    save(cat+"-preservation.json",rows);preserved[cat]=len(rows)
retained=json.loads((BASE/"baseline/retained-payloads.json").read_text())
assert all(sha(r["path"])==r["sha256"] and pathlib.Path(r["path"]).stat().st_size==r["bytes"] for r in retained)
save("retained-payloads-preservation.json",retained)
head=baseline["git"]["head"].strip()
tracked=git("diff","--name-only",head).splitlines()
untracked=git("ls-files","--others","--exclude-standard").splitlines()
paths=sorted(set(tracked+untracked))
assert paths and all(p.startswith(("artifacts/rahal/lib/rawEvidence/persistence/","scripts/p212/")) for p in paths)
changed=[{"path":p,"bytes":pathlib.Path(p).stat().st_size,"sha256":sha(p),
    "status":"A" if p in untracked else "M"} for p in paths]
save("changed-files.json",changed)
diff=git("diff","--binary",head)
for path in untracked:
    diff+="".join(difflib.unified_diff([],pathlib.Path(path).read_text().splitlines(True),
        fromfile="/dev/null",tofile="b/"+path))
(OUT/"full-unified.diff").write_text(diff)
(OUT/"git-name-status.txt").write_text("\n".join(r["status"]+"\t"+r["path"] for r in changed)+"\n")
(OUT/"git-stat.txt").write_text(git("diff","--stat",head)+"\nNEW FILES (complete content in unified diff):\n"+
    "\n".join(p for p in untracked)+"\n")
(OUT/"incremental-from-a38.diff").write_text(diff)
(OUT/"cumulative-from-a38-parent.diff").write_text(git("diff","--binary","a7928c5808299898fe308ddf5925ef358bef295c",head)+diff)
prior=json.loads((ROOT/"generated-artifacts/p212-a38/final/matrices.json").read_text())
native=json.loads((ROUND/"resources-check.stdout").read_text()) if (ROUND/"resources-check.stdout").exists() else {}
new=[
    {"actor":"Guardian","source":"resourceAdmissionA39.node.h","obligation":"aggregate ledger fixed arena",
     "payloadBytes":native.get("ledgerBytes"),"maximumInstances":None,"overheadBytes":None,
     "acquire":"native pre-scratch batch","release":"confirmed native destruction; quarantined charge cannot release"},
    {"actor":"Guardian","source":"scratchReservationA39.node.h","obligation":"current and pending resource journals",
     "payloadBytes":native.get("journalBytes"),"maximumInstances":2,"overheadBytes":None,
     "acquire":"before write; current production policy UNKNOWN refuses before materialization","release":"provider release still UNKNOWN"},
    {"actor":"Tracer","source":"runtimeTransportA39.node.h","obligation":"128 peer pairs and 256 transfer slots",
     "payloadBytes":None,"maximumInstances":None,"overheadBytes":None,
     "acquire":"static native arenas, not a global allocator cap","release":"all tracked actors reaped, alias/VM proof still required"},
    {"actor":"Tracer","source":"runtimeTransportA39.node.h","obligation":"msghdr/frame/control/hash stack",
     "payloadBytes":None,"maximumInstances":256,"overheadBytes":None,
     "acquire":"scope entry; nesting capped by TASKS","release":"scope return; stack mapping/allocator overhead UNKNOWN"},
    {"actor":"Runtime evidence collector","source":"causalTransportA39.node.ts","obligation":"maps/rights/receipt object graphs",
     "payloadBytes":None,"maximumInstances":100000,"overheadBytes":None,
     "acquire":"bounded record count only; JS whole-engine admission remains REFUSED","release":"GC is not confirmed physical release"},
    {"actor":"Tracer","source":"runtimeTraceA28.node.c","obligation":"maps and smaps snapshots",
     "payloadBytes":1048576,"maximumInstances":None,"overheadBytes":None,
     "acquire":"per-image 1MiB, aggregate artifacts <=256MiB; no provider reservation","release":"retained qualification evidence, not presumed released"}]
phases=["BOOTSTRAP","PREFLIGHT","SOURCE_PIN","RESERVE","COPY","READ","VERIFY","CLEANUP","RECOVERY","TERMINATE"]
additional=[{**row,"phase":phase,"sourceSHA256":source["sha256"],"status":"OPEN",
    "overlap":"conservative coexistence; no new phase-exclusivity proof"} for row in new for phase in phases]
r3prior=prior.get("r3",[])
if isinstance(r3prior,dict):r3prior=r3prior.get("rows",r3prior.get("obligations",[]))
save("r3-retained-matrix.json",prior["r3"])
table("r3-retained-overlap-matrix.csv",prior["r3"])
table("r3-a39-additional-obligations.csv",additional)
save("r3-additional-obligations.json",additional)
r5=prior["r5"]
save("r5-retained-matrix.json",r5)
terms=["MAIN","WAL","SHM","SQLite temp","Worker files","Scratch filesystem","Registry","Cleanup journal","Recovery metadata","Other obligations"]
r5rows=[{"term":term,"nativeCategory":i,"enforcement":"Guardian native atomic category/aggregate counters before scratch",
    "physicalOperation":"pinned-FD KEEP_SIZE fallocate and block/mount readback" if i<3 else "not fully bound",
    "visibleFilesystemReservation":"new extent regression only" if i==0 else "NOT_QUALIFIED",
    "outerProviderCapacity":None,"metadataAndCOWMaximum":None,"releaseReceipt":None,"status":"NOT_RESERVED",
    "sourceSHA256":source["sha256"]} for i,term in enumerate(terms)]
table("r5-all-ten-terms.csv",r5rows)
catalog=prior["catalog"]
save("catalog-retained-physical-evidence.json",catalog)
table("catalog-object-matrix.csv",[{"kind":kind,"name":obj["name"],"definition":obj,
    "physicalComparison":"retained A38 exact definitions; not a new integrated acceptance",
    "historicalSourceSHA256":baseline["source"]["sha256"],"currentSourceSHA256":source["sha256"]}
    for kind in ["tables","explicitIndexes","autoindexes"] for obj in catalog["expected"][kind]])
table("catalog-foreign-key-matrix.csv",[{"ordinal":i,"definition":fk,
    "timingAuthority":"exact retained CREATE TABLE definition; PRAGMA alone is insufficient",
    "commitScenario":"NOT_QUALIFIED","currentSourceSHA256":source["sha256"]}
    for i,fk in enumerate(catalog["expected"]["foreignKeys"])])
lifeHistorical=json.loads((ROOT/"generated-artifacts/p212-a38/final/actor-lifecycle-and-faults.json").read_text())
save("retained-actor-lifecycle-and-faults.json",lifeHistorical)
nativecheck=next((r for r in receipt["commands"] if r["label"]=="new-receipt-catalog-check"),None)
newCatalog=json.loads(pathlib.Path(nativecheck["stdout"]["path"]).read_text()) if nativecheck and nativecheck["exitCode"]==0 else None
save("catalog-a39-regression.json",{"newBehavior":newCatalog,"retainedEvidence":"catalog-retained-physical-evidence.json",
    "all39FKCommitScenarios":"NOT_QUALIFIED","actualSafeScratchOwnerPath":"REFUSED_UNKNOWN_CAPACITY",
    "noCatalogDDLChanged":True,"U3Enforced":False})
life=[{"actor":actor,"sourceSHA256":source["sha256"],"causalCoverage":"PARTIAL_NATIVE_IMPLEMENTATION",
    "integrationAcceptance":"NOT_RUN_SOURCE_INCOMPLETE","exitReleaseProof":"OPEN","status":"OPEN"}
    for actor in ["Owner","Guardian","Worker","Tracer","Broker","SQLite","helper"]]
table("actor-lifecycle.csv",life)
save("copy-paths.json",prior["copy"])
save("executed-and-retained-commands.json",receipt["commands"])
table("executed-and-retained-commands.csv",[{"label":r["label"],"exit":r["exitCode"],"asExpected":r["asExpected"],
    "sourceSHA256":r["sourceSHA256"],"retainedUnchangedInputs":r.get("reusedExactInputsFrom"),
    "command":r["command"]} for r in receipt["commands"]])
gates={"U1":"CLOSED","U2":"OPEN","U3":"NOT_ACTIVATED","U4":"NOT_ACTIVATED","P2.12":"OPEN",
    "applicationAdmission":"CLOSED","nativeMaterialization":"REFUSED","capacityStatus":"NOT_RESERVED","accounting.complete":False}
save("gates.json",gates)
blockers=[
    "Whole-engine R3 verified finite policy and pre-allocation coverage do not exist; production pre-scratch request correctly refuses.",
    "R5 metadata/COW/provider maxima and physical provider reserve/release remain UNKNOWN; 10 categories are native-ledger modeled, not fully physically reserved.",
    "Initial inherited OFD aliases/upstream edges, interpreter/loader identities, full VMA/COW and every actor are not proven.",
    "Controlled SCM_RIGHTS subset is implemented; unknown endpoints/concurrent endpoint operations refuse, not full transport closure.",
    "All-actor real lifecycle/fault/signal/death/recovery/FD/VMA cleanup and all39 FK COMMIT cases remain unqualified.",
    "Final U2 mandatory acceptance is deferred because production source/coverage is incomplete; U3/U4 have not started."]
save("remaining-blockers.json",blockers)
report=f"""# A39.1 U2 source checkpoint — NOT directive completion

Baseline HEAD `{head}`; branch `{baseline['git']['branch'].strip()}`.
The A38 archive and descendant source were independently reconciled with no discrepancy.

Current source SHA-256: `{source['sha256']}` ({len(source['files'])} files).
Changed source/tool files: {len(changed)}. All changes are confined to persistence and P2.12 tooling.
Protected preservation: {json.dumps(preserved)}. Retained generated payloads: {len(retained)}.

## Implemented in actual source
- Controlled SOCK_SEQPACKET sender/receiver payload and FD-generation edges, sender-exit wait, bounded native arenas, explicit unsupported-route refusal.
- Mapping pins refuse unknown descriptor origins; nonleader pins use captured causal shared table, not mandatory kcmp; smaps and madvise/msync observations retained.
- Single native Guardian aggregate reservation ledger: all-or-nothing memory/storage category batches, overflow/headroom/instance checks, irreversible quarantine, private destruction.
- Fixed checksummed reservation journal and read-only recovery inventory; torn/retained journals prevent lease release.
- Owner requests native reservation before scratch creation. Missing whole-engine proof is refused; no invented capacity is used.
- Pinned-FD filesystem range allocation/readback wired to the actual allocation-intent path; outer provider claim remains UNKNOWN.
- Catalog expectation is recursively frozen; native reader rechecks limit profile during the cursor.

## Verification
Focused changed-source commands as expected: **{receipt['focusedCommandsAsExpected']}**.
See raw build receipt and per-command stdout/stderr. Retained-input commands were not rerun.
These focused checks are not mandatory unit acceptance and do not prove all-actor/whole-engine coverage.
Tested source identity: `{tested['sha256']}`. Subsequent source delta: `{bindingDelta}`.
Every tested production/regression/header input remains byte-identical; only this packaging tool changed afterward.

## Remaining blockers
"""+'\n'.join('- '+s for s in blockers)+f"""

## Gates
`{json.dumps(gates)}`

No Git history/ref state, protected source, historical evidence, configuration, workflow, package installation,
security policy, live database, migration or deployment was changed. No API restart or production startup.
This is a complete source/evidence package for this checkpoint, not UNIT CLOSED or full A39 fulfillment.
"""
(OUT/"report.md").write_text(report)
payloads={}
def add(name,path):
    path=pathlib.Path(path);assert path.is_file() and not path.is_symlink()
    assert name not in payloads;payloads[name]=path.read_bytes()
for p in source["files"]:add("source/"+p,p)
for r in changed:add("changed-source/"+r["path"],r["path"])
for p in sorted(BASE.rglob("*")):
    if p.is_file() and OUT not in p.parents:add("evidence/"+str(p.relative_to(BASE)),p)
for p in sorted(OUT.iterdir()):add("checkpoint/"+p.name,p)
for p in ROOT.joinpath("attached_assets").glob("*A39.1*"):
    if p.is_file():add("owner-directive/"+p.name,p)
old=ROOT/"generated-artifacts/p212-a38/final/A38-complete-source-and-evidence.zip"
assert sha(old)=="a856f64ada8a7e8eafcea7c7dde188ce292fb655d79e5dd54a28c6ae691cf350"
add("historical/A38-complete-source-and-evidence.zip",old)
rows=[{"path":p,"bytes":len(d),"sha256":hashlib.sha256(d).hexdigest()} for p,d in sorted(payloads.items())]
payloads["content-manifest.json"]=(json.dumps(rows,indent=2)+"\n").encode()
def construct():
    out=io.BytesIO()
    with zipfile.ZipFile(out,"w",compression=zipfile.ZIP_DEFLATED,compresslevel=9) as z:
        for name,data in sorted(payloads.items()):
            i=zipfile.ZipInfo(name,date_time=(2020,1,1,0,0,0));i.compress_type=zipfile.ZIP_DEFLATED
            i.create_system=3;i.external_attr=0o100644<<16;z.writestr(i,data)
    return out.getvalue()
first=construct();assert first==construct()
archive=OUT/"A39-complete-source-and-evidence.zip";archive.write_bytes(first)
with zipfile.ZipFile(archive) as z:
    assert z.testzip() is None and len(z.namelist())==len(payloads)
    for p,d in payloads.items():assert z.read(p)==d
save("archive-content-manifest.json",rows+[{"path":"content-manifest.json","bytes":len(payloads["content-manifest.json"]),
    "sha256":hashlib.sha256(payloads["content-manifest.json"]).hexdigest()}])
save("archive-verification.json",{"path":str(archive.relative_to(ROOT)),"sha256":sha(archive),"bytes":archive.stat().st_size,
    "payloads":len(payloads),"twoDeterministicBuildsIdentical":True,"allPayloadsVerified":True,"gates":gates})
print((OUT/"archive-verification.json").read_text())
