"""Scoped source/command evidence; no Git writes or application launches."""
import datetime,hashlib,json,os,subprocess,sys,zipfile
from pathlib import Path
OUT=Path(__file__).resolve().parent;ROOT=OUT.parents[1]
PREFIX="artifacts/rahal/lib/rawEvidence/persistence/"
CHANGED=[PREFIX+"storeOwnership.node.ts",PREFIX+"integratedInspectionLifecycle.node.test.ts"]
def sha(b):return hashlib.sha256(b).hexdigest()
def write(n,v):
 p=OUT/n;p.parent.mkdir(parents=True,exist_ok=True)
 with p.open("x",encoding="utf8") as f:json.dump(v,f,indent=2)
def git(*a):
 p=subprocess.run(["git","--no-optional-locks","-c","core.fsmonitor=false","-c","core.untrackedCache=false","-c","diff.autoRefreshIndex=false",*a],cwd=ROOT,capture_output=True)
 if p.returncode:raise RuntimeError((a,p.returncode))
 return p.stdout
def state():
 return {"branch":git("symbolic-ref","--short","HEAD").decode().strip(),
 "head":git("rev-parse","HEAD").decode().strip(),"parent":git("rev-parse","HEAD^").decode().strip(),
 "tree":git("rev-parse","HEAD^{tree}").decode().strip(),"indexSha256":sha((ROOT/".git/index").read_bytes()),
 "refs":git("for-each-ref","--format=%(refname) %(objectname) %(symref)").decode(),
 "staged":git("diff","--cached","--binary").decode(),"flagsSha256":sha(git("ls-files","-v"))}
def scope():
 return {str(p.relative_to(ROOT)):sha(p.read_bytes()) for p in (ROOT/PREFIX).iterdir()
 if p.is_file() and p.suffix in (".ts",".mjs",".h",".c",".py")}
def begin():
 write("before.json",{"timeUTC":datetime.datetime.now(datetime.timezone.utc).isoformat(),"git":state(),
 "status":git("status","--porcelain=v1").decode(),"worktreeDiff":git("diff","--binary").decode()})
 ref=ROOT/"generated-artifacts/p212-u2-guard-authority-recovery-20261127/preserved-source-before.json"
 before={p:sha((ROOT/p).read_bytes()) for p in json.loads(ref.read_text())}
 assert before==json.loads(ref.read_text());write("before-source.json",before)
 old={}
 for name in ("p212-u2-guard-owner-review-20261127","p212-u2-guard-authority-recovery-20261127","p212-u2-settlement-draft-comparison-20261127"):
  for p in (ROOT/"generated-artifacts"/name).rglob("*"):
   if p.is_file():old[str(p.relative_to(ROOT))]=sha(p.read_bytes())
 write("prior-evidence.json",old)
 for name in CHANGED:
  p=OUT/"before-images"/name;p.parent.mkdir(parents=True,exist_ok=True)
  with p.open("xb") as f:f.write((ROOT/name).read_bytes())
 write("skills.json",{n:{"sha256":sha((ROOT/".agents/skills"/n/"SKILL.md").read_bytes()),
 "mirrorMatches":(ROOT/".agents/skills"/n/"SKILL.md").read_bytes()==(ROOT/".github/skills"/n/"SKILL.md").read_bytes()}
 for n in ("owner-authority","baseline-and-git-integrity","gate-slicer","independent-verification","ci-test-orchestration","test-failure-triage","p212-u2-sqlite-native","rahal-dev-loop")})
 print(json.dumps({"git":state(),"sources":len(before),"priorEvidenceFiles":len(old)}))
def run():
 name=sys.argv[2];cmd=sys.argv[3:];inputs=scope()
 p=subprocess.run(cmd,cwd=ROOT,capture_output=True,env={k:os.environ[k] for k in ("PATH","HOME","LANG") if k in os.environ})
 for suffix,data in (("stdout",p.stdout),("stderr",p.stderr)):
  with (OUT/(name+"."+suffix)).open("xb") as f:f.write(data)
 write(name+".json",{"command":cmd,"exitCode":p.returncode,"sourceHashes":inputs,
 "stdoutSha256":sha(p.stdout),"stderrSha256":sha(p.stderr)})
 print(p.stdout.decode(errors="replace")[-3500:]);print(p.stderr.decode(errors="replace")[-2500:]);print("EXIT",p.returncode)
 sys.exit(p.returncode)
def finish():
 b=json.loads((OUT/"before.json").read_text());assert b["git"]==state()
 old=json.loads((OUT/"before-source.json").read_text())
 after={p:sha((ROOT/p).read_bytes()) for p in old}
 assert sorted(p for p in old if old[p]!=after[p])==sorted(CHANGED)
 ev=json.loads((OUT/"prior-evidence.json").read_text());assert all(sha((ROOT/p).read_bytes())==h for p,h in ev.items())
 write("preservation.json",{"ending":state(),"status":git("status","--porcelain=v1").decode(),
 "unchangedBaselineSourceFiles":len(old)-len(CHANGED),"unchangedHistoricalArtifacts":len(ev),
 "changed":{p:{"before":old[p],"after":after[p]} for p in CHANGED},
 "nativeSourcesUnchanged":True,"allChangesUnstaged":True})
 with (OUT/"complete.diff").open("xb") as f:f.write(git("diff","--binary"))
 for name in CHANGED:
  p=OUT/"source"/name;p.parent.mkdir(parents=True,exist_ok=True)
  with p.open("xb") as f:f.write((ROOT/name).read_bytes())
 write("after-source.json",after)
 print(json.dumps(json.loads((OUT/"preservation.json").read_text()),indent=2))
def pack():
 # Include the current persistence sources and non-vendor TypeScript inputs
 # for independent review, not just hashes or the two changed files.
 known=json.loads((OUT/"after-source.json").read_text())
 checked=json.loads((OUT/"scoped-types.stdout").read_text())["checkedInputs"]
 names=set(scope())|{n for n in checked if n in known and "node_modules" not in Path(n).parts}
 inventory={}
 for n in sorted(names):
  data=(ROOT/n).read_bytes();assert sha(data)==known[n]
  p=OUT/"source"/n;p.parent.mkdir(parents=True,exist_ok=True)
  if p.exists():assert p.read_bytes()==data
  else:
   with p.open("xb") as f:f.write(data)
  inventory[n]=sha(data)
 write("source-inventory.json",inventory)
 inputs={}
 for n in ("attached_assets/Pasted-Continue-the-RAHAL-P2-12-U2-campaign-The-read-only-sett_1795817308903.txt",
           "generated-artifacts/p212-u2-scratch-preparation-cleanup-20261126/mock-only-loader.mjs",
           "scripts/rahal_source_manifest.py"):
  data=(ROOT/n).read_bytes();p=OUT/"reproduction-inputs"/n;p.parent.mkdir(parents=True,exist_ok=True)
  with p.open("xb") as f:f.write(data)
  inputs[n]=sha(data)
 write("reproduction-inputs.json",inputs)
 items=sorted(p for p in OUT.rglob("*") if p.is_file())
 hashes={str(p.relative_to(OUT)):sha(p.read_bytes()) for p in items};write("SHA256SUMS.json",hashes);items.append(OUT/"SHA256SUMS.json")
 target=OUT/"RAHAL_P2.12_U2_R4_STAGING_ACQUISITION_SOURCE_AND_EVIDENCE.zip"
 with zipfile.ZipFile(target,"x",zipfile.ZIP_DEFLATED) as z:
  for p in items:z.write(p,str(p.relative_to(OUT)))
 with zipfile.ZipFile(target) as z:
  assert z.testzip() is None and all(sha(z.read(n))==h for n,h in hashes.items())
 d={"file":str(target.relative_to(ROOT)),"bytes":target.stat().st_size,"sha256":sha(target.read_bytes()),"entries":len(items)}
 write("delivery.json",d);print(json.dumps(d,indent=2))
if __name__=="__main__":{"begin":begin,"run":run,"finish":finish,"pack":pack}[sys.argv[1]]()
