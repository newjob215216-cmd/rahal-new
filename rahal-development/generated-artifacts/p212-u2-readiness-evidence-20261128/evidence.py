"""Append-only local source receipts; no Git writes or actor execution."""
import importlib.util,json,sys,zipfile,difflib
from pathlib import Path
from datetime import datetime,timezone
ROOT=Path.cwd();OUT=Path(__file__).resolve().parent
OLD=ROOT/"generated-artifacts/p212-u2-process-payload-20261127"
spec=importlib.util.spec_from_file_location("prior",OLD/"evidence.py")
prior=importlib.util.module_from_spec(spec);spec.loader.exec_module(prior)
base=prior.base;base.OUT=OUT
P=prior.P
PATHS=[P+n for n in ("inspectionProcessA24.node.ts","resourceCatalogProofA34.node.ts",
 "resourceCatalogProofA34.node.test.ts","readinessEvidenceA24.node.ts")]
NEW=PATHS[-1];PROTECTED=P+"resourceProofA34.node.ts"
base.PATHS=PATHS
base.INPUTS=[*prior.base.INPUTS,NEW]
sha=base.sha;write=base.write;git=base.git;hashes=base.hashes
def begin():
 old=json.loads((OLD/"sealed-after-source.json").read_text());assert hashes(old)==old
 assert not git("status","--porcelain=v1") and not base.state()["staged"]
 write("before.json",{"observedAtUTC":datetime.now(timezone.utc).isoformat(),"workspace":str(ROOT),
  "git":base.state(),"sourceHashes":hashes(PATHS[:-1]),"newPathAbsent":not (ROOT/NEW).exists(),
  "boundInputs":hashes([n for n in base.INPUTS if n!=NEW]),
  "parentIncrement":git("show","--format=fuller","--stat","HEAD").decode()})
 write("before-source.json",old)
 write("accepted-model.json",json.loads((OLD/"sealed-model.stdout").read_text())["catalogReaderPayload"])
 for n in [*PATHS[:-1],PROTECTED]:
  p=OUT/"before-images"/n;p.parent.mkdir(parents=True,exist_ok=True)
  with p.open("xb") as f:f.write((ROOT/n).read_bytes())
 skills={}
 for n in ("owner-authority","baseline-and-git-integrity","gate-slicer","independent-verification",
  "ci-test-orchestration","test-failure-triage","p212-u2-sqlite-native","rahal-dev-loop"):
  a=(ROOT/".agents/skills"/n/"SKILL.md").read_bytes()
  assert a==(ROOT/".github/skills"/n/"SKILL.md").read_bytes()
  skills[n]={"sha256":sha(a),"mirrorByteEqual":True}
 write("skills.json",skills)
 previous=json.loads((OLD/"historical-evidence.json").read_text())
 previous.update({str(p.relative_to(ROOT)):sha(p.read_bytes()) for p in OLD.rglob("*") if p.is_file()})
 write("historical-evidence.json",previous)
 print(json.dumps(json.loads((OUT/"before.json").read_text()),indent=2))
def finish():
 b=json.loads((OUT/"before.json").read_text());assert base.state()==b["git"]
 old=json.loads((OUT/"before-source.json").read_text());now=hashes(old)
 assert sorted(n for n in old if old[n]!=now[n])==sorted(PATHS[:-1])
 now[NEW]=sha((ROOT/NEW).read_bytes())
 assert git("diff","--name-only").decode().splitlines()==sorted(PATHS[:-1])
 assert git("ls-files","--others","--exclude-standard").decode().splitlines()==[NEW]
 for n,h in b["boundInputs"].items():
  if n!=P+"inspectionProcessA24.node.ts":assert now[n]==h
 assert now[PROTECTED]==old[PROTECTED]
 historical=json.loads((OUT/"historical-evidence.json").read_text());assert hashes(historical)==historical
 reader=json.loads((OUT/"model.stdout").read_text())["catalogReaderPayload"]
 readiness=reader["processWorker"].pop("readinessEvidence")
 assert reader==json.loads((OUT/"accepted-model.json").read_text())
 write("accepted-model-preservation.json",{"deepEqualExceptAdditiveReadinessProof":True,
  "acceptedSHA256":sha(json.dumps(reader,separators=(",",":"),ensure_ascii=False).encode())})
 write("readiness-model.json",readiness);write("after-source.json",now)
 write("preservation.json",{"observedAtUTC":datetime.now(timezone.utc).isoformat(),"git":base.state(),
  "status":git("status","--porcelain=v1").decode(),"unchangedBaselineFiles":len(old)-3,
  "historicalFilesUnchanged":len(historical),"acceptedModelsDeepEqual":True,
  "hashes":{n:{"before":old.get(n),"after":now[n]} for n in [*PATHS,PROTECTED]}})
 patch=git("diff","--binary").decode()
 patch+="diff --git a/"+NEW+" b/"+NEW+"\nnew file mode 100644\n"
 patch+="".join(difflib.unified_diff([], (ROOT/NEW).read_text().splitlines(keepends=True),
  fromfile="/dev/null",tofile="b/"+NEW))
 with (OUT/"complete.diff").open("x") as f:f.write(patch)
 print((OUT/"preservation.json").read_text())
def pack():
 known=json.loads((OUT/"after-source.json").read_text())
 names={n for n in known if str(Path(n).parent)==P.rstrip("/") and Path(n).suffix in (".ts",".mjs",".c",".h")}
 names.update(n for n in json.loads((OUT/"final-types.stdout").read_text())["inputs"] if n in known)
 for n in sorted(names):
  data=(ROOT/n).read_bytes();assert sha(data)==known[n]
  p=OUT/"source"/n;p.parent.mkdir(parents=True,exist_ok=True)
  with p.open("xb") as f:f.write(data)
 write("source-inventory.json",{n:known[n] for n in sorted(names)})
 for n in ("attached_assets/Pasted-Continue-the-RAHAL-P2-12-U2-engineering-campaign-The-A2_1795825026049.txt",
  "scripts/rahal_source_manifest.py","generated-artifacts/p212-u2-catalog-payload-20261127/typecheck.mjs",
  "generated-artifacts/p212-u2-supervisor-payload-20261127/no-actors.mjs",
  "generated-artifacts/p212-u2-scratch-preparation-cleanup-20261126/mock-only-loader.mjs"):
  p=OUT/"reproduction-inputs"/n;p.parent.mkdir(parents=True,exist_ok=True)
  with p.open("xb") as f:f.write((ROOT/n).read_bytes())
 files=sorted(p for p in OUT.rglob("*") if p.is_file())
 write("SHA256SUMS.json",{str(p.relative_to(OUT)):sha(p.read_bytes()) for p in files})
 files.append(OUT/"SHA256SUMS.json")
 zp=OUT/"RAHAL_P2.12_U2_READINESS_EVIDENCE_SOURCE_AND_CHANGE_PACKAGE.zip"
 with zipfile.ZipFile(zp,"x",zipfile.ZIP_DEFLATED) as z:
  for p in files:z.write(p,str(p.relative_to(OUT)))
 with zipfile.ZipFile(zp) as z:
  assert z.testzip() is None
  assert all(sha(z.read(n))==h for n,h in json.loads(z.read("SHA256SUMS.json")).items())
 d={"file":str(zp.relative_to(ROOT)),"bytes":zp.stat().st_size,"sha256":sha(zp.read_bytes())}
 write("delivery.json",d);print(json.dumps(d))
if __name__=="__main__":{"begin":begin,"run":base.run,"finish":finish,"pack":pack}[sys.argv[1]]()
