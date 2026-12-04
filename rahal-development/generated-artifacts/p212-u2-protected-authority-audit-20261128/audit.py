"""Read-only Git/source inspection; writes only fresh ignored audit evidence."""
import importlib.util,json,sys,zipfile,hashlib,re
from pathlib import Path
from datetime import datetime,timezone
ROOT=Path.cwd();OUT=Path(__file__).resolve().parent
spec=importlib.util.spec_from_file_location("prior",ROOT/"generated-artifacts/p212-u2-r4-ci-20261128/evidence.py")
prior=importlib.util.module_from_spec(spec);spec.loader.exec_module(prior)
base=prior.base;git=base.git;sha=base.sha
REMOTE="1b6bf883b7704220dec1e290ad1ed99d0e70a72d"
TIP="3f0161fe49dc011e92eda4d37b83626dc312f458"
LIVE="36cd603c75dbfaad1b19e5d3d118af932c2d43db"
P="artifacts/rahal/lib/rawEvidence/persistence/"
def write(n,x):
    p=OUT/n;p.parent.mkdir(parents=True,exist_ok=True)
    with p.open("x") as f:json.dump(x,f,indent=2,ensure_ascii=False);f.write("\n")
def raw(n,data):
    p=OUT/n;p.parent.mkdir(parents=True,exist_ok=True)
    with p.open("xb") as f:f.write(data)
def begin():
    state=base.state()
    assert state["head"]==LIVE and state["parent"]==TIP and not state["staged"]
    assert not git("status","--porcelain=v1")
    old=json.loads((prior.OUT/"after-source.json").read_text())
    assert prior.hashes(old)==old
    archive=json.loads((prior.OUT/"delivery.json").read_text())
    with zipfile.ZipFile(ROOT/archive["file"]) as z:
        assert sha((ROOT/archive["file"]).read_bytes())=="908f45720f75e25409b2c7f3562e91fcf96308a7a2fbe707c018eb31aec6add4"
        assert z.testzip() is None
        assert all(sha(z.read(n))==h for n,h in json.loads(z.read("SHA256SUMS.json")).items())
    assert git("diff",TIP,LIVE)==(prior.OUT/"complete.diff").read_bytes()
    write("before.json",{"observedAtUTC":datetime.now(timezone.utc).isoformat(),"workspace":str(ROOT),
      "git":state,"status":git("status","--porcelain=v1").decode(),"sourceHashes":old,
      "reportedHistoricalHEAD":TIP,"historicalRemoteDevelopment":REMOTE,
      "deliveredPackage":archive,"separateR4CommittedDescendantPatchExact":True})
    raw("separate-r4.diff",git("diff",TIP,LIVE))
    raw("live-descendant.txt",git("show","--format=fuller","--stat",LIVE))
    skills={}
    for p in (ROOT/".agents/skills").glob("*/SKILL.md"):
        m=ROOT/".github/skills"/p.parent.name/"SKILL.md"
        assert p.read_bytes()==m.read_bytes()
        skills[p.parent.name]={"canonical":str(p.relative_to(ROOT)),"mirror":str(m.relative_to(ROOT)),
                               "sha256":sha(p.read_bytes()),"byteEqual":True}
    assert len(skills)==8;write("skills.json",skills)
    commits=git("rev-list","--reverse",REMOTE+".."+TIP).decode().splitlines()
    assert len(commits)==20
    inventory=[];hunks=[];changed=set()
    for c in commits:
        parent=git("rev-parse",c+"^").decode().strip()
        files=git("diff","--name-only",parent,c).decode().splitlines()
        info={"sha":c,"parent":parent,"subject":git("show","-s","--format=%s",c).decode().strip(),"files":[]}
        raw("commits/"+c+".diff",git("diff","--binary","--full-index",parent,c))
        for n in files:
            changed.add(n)
            exists=git("ls-tree",parent,"--",n).strip()
            before=git("show",parent+":"+n) if exists else b""
            after=git("show",c+":"+n)
            if exists:raw("versions/"+c+"/parent/"+n,before)
            raw("versions/"+c+"/commit/"+n,after)
            diff=git("diff","--unified=4",parent,c,"--",n).decode()
            chunks=re.split(r"(?m)^(?=@@ )",diff)
            ids=[]
            for k,chunk in enumerate(chunks[1:],1):
                match=re.match(r"@@ -(\d+)(?:,(\d+))? \+(\d+)(?:,(\d+))? @@([^\n]*)",chunk)
                assert match
                ident=c[:12]+":"+Path(n).name+":"+str(k);ids.append(ident)
                hunks.append({"id":ident,"commit":c,"parent":parent,"path":n,"parentStart":int(match[1]),
                  "parentCount":int(match[2] or 1),"newStart":int(match[3]),"newCount":int(match[4] or 1),
                  "context":match[5].strip(),"diff":chunk,
                  "parentFileSHA256":sha(before) if exists else None,"newFileSHA256":sha(after)})
            info["files"].append({"path":n,"added":not bool(exists),"beforeSHA256":sha(before) if exists else None,
                                 "afterSHA256":sha(after),"hunks":ids,"numstat":git("diff","--numstat",parent,c,"--",n).decode()})
        inventory.append(info)
    assert len(changed)==51
    write("commit-inventory.json",inventory);write("hunks.json",hunks)
    write("path-inventory.json",sorted(changed))
    raw("outgoing-20.diff",git("diff","--binary","--full-index",REMOTE,TIP))
    # Inspection view: every production hunk against its immediate parent.
    raw("production-hunks.txt",("\n".join(
       f"\n===== {h['id']} {h['path']} =====\n{h['diff']}" for h in hunks
       if ".test." not in h["path"])).encode())
    raw("test-hunks.txt",("\n".join(
       f"\n===== {h['id']} {h['path']} =====\n{h['diff']}" for h in hunks
       if ".test." in h["path"])).encode())
    historical=json.loads((prior.OUT/"historical-evidence.json").read_text())
    historical.update({str(p.relative_to(ROOT)):sha(p.read_bytes()) for p in prior.OUT.rglob("*") if p.is_file()})
    write("historical-hashes.json",historical)
    print(json.dumps({"git":state,"commits":len(inventory),"paths":len(changed),"hunks":len(hunks),
      "productionHunks":sum(".test." not in h["path"] for h in hunks),"package":archive},indent=2))
if __name__=="__main__":{"begin":begin}[sys.argv[1]]()
