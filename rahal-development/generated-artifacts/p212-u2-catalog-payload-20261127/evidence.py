"""Fresh source-bound evidence only. No Git writes or application execution."""
import hashlib,json,os,subprocess,sys,zipfile
from pathlib import Path
OUT=Path(__file__).resolve().parent;ROOT=OUT.parents[1]
P="artifacts/rahal/lib/rawEvidence/persistence/"
PATHS=[P+"resourceProofA34.node.ts",P+"resourceCatalogProofA34.node.ts",P+"resourceCatalogProofA34.node.test.ts"]
INPUTS=[P+n for n in ("catalogReaderA28.node.c","catalogAcquireA28.node.ts","boundedObservation.node.ts",
 "inspectionLimitsA33.node.ts","sourcePolicyA40.node.h","workerTransformA29.node.mjs",
 "inspectionSupervisorA24.node.ts","boundedComparator.node.ts")]
def sha(b):return hashlib.sha256(b).hexdigest()
def write(n,v):
 p=OUT/n;p.parent.mkdir(parents=True,exist_ok=True)
 with p.open("x") as f:json.dump(v,f,indent=2)
def git(*a):
 p=subprocess.run(["git","--no-optional-locks","-c","core.fsmonitor=false","-c","core.untrackedCache=false","-c","diff.autoRefreshIndex=false",*a],cwd=ROOT,capture_output=True,check=True)
 return p.stdout
def state():
 return {"branch":git("branch","--show-current").decode().strip(),"head":git("rev-parse","HEAD").decode().strip(),
 "parent":git("rev-parse","HEAD^").decode().strip(),"tree":git("rev-parse","HEAD^{tree}").decode().strip(),
 "index":sha((ROOT/".git/index").read_bytes()),"staged":git("diff","--cached","--binary").decode(),
 "flags":sha(git("ls-files","-v")),"refs":git("for-each-ref","--format=%(refname) %(objectname) %(symref)").decode()}
def hashes(names):return {n:sha((ROOT/n).read_bytes()) for n in names if (ROOT/n).is_file()}
def begin():
 old=json.loads((ROOT/"generated-artifacts/p212-u2-r4-staging-acquisition-20261127/after-source.json").read_text())
 assert hashes(old)==old
 write("before-source.json",old);write("before.json",{"git":state(),"status":git("status","--porcelain=v1").decode(),
 "workingDiff":git("diff","--binary").decode(),"boundInputs":hashes(INPUTS)})
 for n in PATHS:
  if (ROOT/n).exists():
   p=OUT/"before-images"/n;p.parent.mkdir(parents=True,exist_ok=True);p.write_bytes((ROOT/n).read_bytes())
 oldevidence={str(p.relative_to(ROOT)):sha(p.read_bytes()) for name in ("p212-u2-r4-staging-acquisition-20261127",
 "p212-u2-guard-owner-review-20261127","p212-u2-guard-authority-recovery-20261127","p212-u2-settlement-draft-comparison-20261127")
 for p in (ROOT/"generated-artifacts"/name).rglob("*") if p.is_file()}
 write("historical-evidence.json",oldevidence)
 write("skills.json",{n:{"sha256":sha((ROOT/".agents/skills"/n/"SKILL.md").read_bytes()),
 "mirror":(ROOT/".agents/skills"/n/"SKILL.md").read_bytes()==(ROOT/".github/skills"/n/"SKILL.md").read_bytes()}
 for n in ("owner-authority","baseline-and-git-integrity","gate-slicer","independent-verification","ci-test-orchestration",
 "test-failure-triage","p212-u2-sqlite-native","rahal-dev-loop")})
 print(json.dumps({"git":state(),"hashes":hashes(INPUTS)},indent=2))
def run():
 name=sys.argv[2];cmd=sys.argv[3:];bindings=hashes(INPUTS+PATHS)
 git_context=cmd[0]=="git" or "scripts/rahal_source_manifest.py" in cmd
 env=None if git_context else {k:os.environ[k] for k in ("PATH","HOME","LANG") if k in os.environ}
 p=subprocess.run(cmd,cwd=ROOT,capture_output=True,env=env)
 for suffix,data in (("stdout",p.stdout),("stderr",p.stderr)):
  with (OUT/(name+"."+suffix)).open("xb") as f:f.write(data)
 write(name+".json",{"command":cmd,"exitCode":p.returncode,"sourceHashes":bindings,
 "gitContext":"ORDINARY_INHERITED" if git_context else "NO_GIT_TOOLING_ALLOWLIST",
 "stdoutSha256":sha(p.stdout),"stderrSha256":sha(p.stderr)})
 print(p.stdout.decode(errors="replace")[-1700:]);print(p.stderr.decode(errors="replace")[-1700:]);print("EXIT",p.returncode)
 sys.exit(p.returncode)
def finish():
 b=json.loads((OUT/"before.json").read_text());assert state()==b["git"]
 old=json.loads((OUT/"before-source.json").read_text());now=hashes(old)
 assert [n for n in old if old[n]!=now[n]]==[PATHS[0]]
 assert hashes(INPUTS)==b["boundInputs"]
 previous=json.loads((OUT/"historical-evidence.json").read_text());assert hashes(previous)==previous
 assert git("diff","--name-only").decode().splitlines()==[PATHS[0]]
 untracked=git("ls-files","--others","--exclude-standard").decode().splitlines()
 assert sorted(untracked)==sorted(PATHS[1:])
 write("preservation.json",{"git":state(),"status":git("status","--porcelain=v1").decode(),
 "unchangedBaselineFiles":len(old)-1,"historicalFilesUnchanged":len(previous),
 "hashes":{n:{"before":old.get(n),"after":sha((ROOT/n).read_bytes())} for n in PATHS},
 "protectedR4":hashes([P+"storeOwnership.node.ts",P+"integratedInspectionLifecycle.node.test.ts"])})
 write("after-source.json",{**now,**hashes(PATHS)})
 with (OUT/"complete.diff").open("xb") as f:
  f.write(git("diff","--binary"))
  for n in PATHS[1:]:
   r=subprocess.run(["git","--no-pager","diff","--no-index","--","/dev/null",n],cwd=ROOT,capture_output=True)
   assert r.returncode==1;f.write(r.stdout)
 for n in PATHS+INPUTS:
  p=OUT/"source"/n;p.parent.mkdir(parents=True,exist_ok=True);p.write_bytes((ROOT/n).read_bytes())
 print(json.dumps(json.loads((OUT/"preservation.json").read_text()),indent=2))
def pack():
 known=json.loads((OUT/"after-source.json").read_text())
 checked=json.loads((OUT/"scoped-types.stdout").read_text())["inputs"]
 names={n for n in known if str(Path(n).parent)==P.rstrip("/") and Path(n).suffix in (".ts",".mjs",".py",".c",".h")}
 names.update(n for n in checked if n in known and "node_modules" not in Path(n).parts)
 inventory={}
 for n in sorted(names):
  data=(ROOT/n).read_bytes();assert sha(data)==known[n]
  p=OUT/"source"/n;p.parent.mkdir(parents=True,exist_ok=True)
  if p.exists():assert p.read_bytes()==data
  else:
   with p.open("xb") as f:f.write(data)
  inventory[n]=sha(data)
 write("source-inventory.json",inventory)
 for n in ("attached_assets/Pasted-Continue-the-RAHAL-P2-12-U2-engineering-campaign-The-bo_1795818871939.txt",
           "generated-artifacts/p212-u2-scratch-preparation-cleanup-20261126/mock-only-loader.mjs",
           "scripts/rahal_source_manifest.py"):
  p=OUT/"reproduction-inputs"/n;p.parent.mkdir(parents=True,exist_ok=True)
  with p.open("xb") as f:f.write((ROOT/n).read_bytes())
 items=sorted(p for p in OUT.rglob("*") if p.is_file());write("SHA256SUMS.json",{str(p.relative_to(OUT)):sha(p.read_bytes()) for p in items})
 items.append(OUT/"SHA256SUMS.json");zpath=OUT/"RAHAL_P2.12_U2_CATALOG_PAYLOAD_SOURCE_AND_EVIDENCE.zip"
 with zipfile.ZipFile(zpath,"x",zipfile.ZIP_DEFLATED) as z:
  for p in items:z.write(p,str(p.relative_to(OUT)))
 with zipfile.ZipFile(zpath) as z:
  assert z.testzip() is None
  assert all(sha(z.read(n))==h for n,h in json.loads(z.read("SHA256SUMS.json")).items())
 d={"file":str(zpath.relative_to(ROOT)),"bytes":zpath.stat().st_size,"sha256":sha(zpath.read_bytes())};write("delivery.json",d);print(json.dumps(d))
if __name__=="__main__":{"begin":begin,"run":run,"finish":finish,"pack":pack}[sys.argv[1]]()
