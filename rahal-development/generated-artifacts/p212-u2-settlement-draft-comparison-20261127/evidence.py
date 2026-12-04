"""Record documentary comparison only; no application imports or execution."""
import datetime,hashlib,json,subprocess,sys,zipfile
from pathlib import Path
OUT=Path(__file__).resolve().parent;ROOT=OUT.parents[1]
PRIOR=ROOT/"generated-artifacts/p212-u2-guard-authority-recovery-20261127"
def digest(b):return hashlib.sha256(b).hexdigest()
def write(n,x):
 with (OUT/n).open("x",encoding="utf8") as f:json.dump(x,f,ensure_ascii=False,indent=2)
def git(*a):
 cmd=["git","--no-optional-locks","-c","core.fsmonitor=false","-c","core.untrackedCache=false","-c","diff.autoRefreshIndex=false",*a]
 p=subprocess.run(cmd,cwd=ROOT,capture_output=True)
 if p.returncode:raise RuntimeError((cmd,p.returncode,p.stderr.decode()))
 return p.stdout
def state():
 return {"head":git("rev-parse","HEAD").decode().strip(),"parent":git("rev-parse","HEAD^").decode().strip(),
 "tree":git("rev-parse","HEAD^{tree}").decode().strip(),"branch":git("symbolic-ref","--short","HEAD").decode().strip(),
 "indexSha256":digest((ROOT/".git/index").read_bytes()),"refs":git("for-each-ref","--format=%(refname) %(objectname) %(symref)").decode(),
 "staged":git("diff","--cached","--binary").decode(),"unstaged":git("diff","--binary").decode(),"status":git("status","--porcelain=v1").decode()}
def sourcehashes():
 paths=json.loads((PRIOR/"preserved-source-before.json").read_text())
 return {p:digest((ROOT/p).read_bytes()) for p in paths}
paths=[
 ("D0","attached_assets/Pasted-STATUS-OWNER-REVIEW-DRAFT-OPERATIONAL-STATUS-NOT-APPROV_1795815992452.txt","Current draft; NOT APPROVED; date unspecified"),
 ("D1","generated-artifacts/p212-u2-guard-authority-recovery-20261127/recovered-inputs/RAHAL_Owner_Decision_Register.pdf","Owner direction register, 9 November 2026; §6 and §12"),
 ("D1T","generated-artifacts/p212-u2-guard-authority-recovery-20261127/recovered-inputs/RAHAL_Owner_Decision_Register.txt","Previously verified byte-identical PDF text extraction; §6 and §12"),
 ("D2","docs/p212-mutation-guard-design.md","Design deliverable; approval not inferred; §§3,5,6,7,9–11"),
 ("D3","attached_assets/Pasted--RAHAL-P2-12-U2-Owner-Decision-Record-Terminal-Settleme_1795725614957.txt","Version 1.0; PROPOSED — AWAITING OWNER REVIEW; date unspecified"),
 ("D4","generated-artifacts/p212-u2-guard-authority-recovery-20261127/recovered-inputs/A40.18_OWNER_DECISION_PACKET.md","Retained handoff; D-B03, D-ORACLE and D-D9A/Sequence/Close"),
 ("D5","generated-artifacts/p212-u2-guard-authority-recovery-20261127/recovered-inputs/P2.12_LOCKSTEP_v1.0.txt","Retained verified text; §4 / U2 R3–R5; not a new acceptance result"),
 ("D6","attached_assets/Pasted-Continue-the-RAHAL-P2-12-U2-campaign-The-Guard-Owner-Re_1795813841049.txt","Prior recovery authority and prohibitions; original A10/A20/A21 still not supplied")]
def begin():
 s=state();write("before.json",{"capturedAtUTC":datetime.datetime.now(datetime.timezone.utc).isoformat(),"git":s})
 h=sourcehashes();assert h==json.loads((PRIOR/"preserved-source-before.json").read_text());write("source-before.json",h)
 old={}
 for d in (PRIOR,ROOT/"generated-artifacts/p212-u2-guard-owner-review-20261127"):
  for p in d.rglob("*"):
   if p.is_file():old[str(p.relative_to(ROOT))]=digest(p.read_bytes())
 write("prior-evidence-before.json",old)
 inputs=[];(OUT/"inputs").mkdir()
 for id,p,role in paths:
  b=(ROOT/p).read_bytes();name=id+Path(p).suffix
  with (OUT/"inputs"/name).open("xb") as f:f.write(b)
  inputs.append({"id":id,"path":p,"copy":"inputs/"+name,"sha256":digest(b),"bytes":len(b),"role":role})
 write("inputs.json",inputs)
 print(json.dumps({"head":s["head"],"sources":len(h),"priorArtifacts":len(old),"inputs":len(inputs)}))
def finish():
 b=json.loads((OUT/"before.json").read_text())["git"];end=state();assert b==end
 assert sourcehashes()==json.loads((OUT/"source-before.json").read_text())
 old=json.loads((OUT/"prior-evidence-before.json").read_text())
 assert all(digest((ROOT/p).read_bytes())==h for p,h in old.items())
 inputs=json.loads((OUT/"inputs.json").read_text())
 assert all(digest((ROOT/x["path"]).read_bytes())==x["sha256"] for x in inputs)
 write("preservation.json",{"capturedAtUTC":datetime.datetime.now(datetime.timezone.utc).isoformat(),
 "gitUnchanged":True,"ending":end,"unchangedSourceFiles":len(sourcehashes()),"unchangedPriorArtifacts":len(old),
 "originalComparisonInputsUnchanged":True,"testsRun":False,"approvalRecordsCreated":False,
 "sourceChanges":[],"qualificationPerformed":False})
 items=sorted(p for p in OUT.rglob("*") if p.is_file())
 sums={str(p.relative_to(OUT)):digest(p.read_bytes()) for p in items};write("SHA256SUMS.json",sums)
 items.append(OUT/"SHA256SUMS.json")
 dest=OUT/"RAHAL_P2.12_INVOCATION_SETTLEMENT_DRAFT_READ_ONLY_COMPARISON.zip"
 with zipfile.ZipFile(dest,"x",zipfile.ZIP_DEFLATED) as z:
  for p in items:z.write(p,str(p.relative_to(OUT)))
 with zipfile.ZipFile(dest) as z:
  assert z.testzip() is None
  assert all(digest(z.read(n))==h for n,h in sums.items())
 d={"file":str(dest.relative_to(ROOT)),"bytes":dest.stat().st_size,"sha256":digest(dest.read_bytes()),"entries":len(items)}
 write("delivery.json",d);print(json.dumps(d,indent=2))
if __name__=="__main__":{"begin":begin,"finish":finish}[sys.argv[1]]()
