"""Source-only receipts. Ordinary inherited Git context; no Git writes."""
import hashlib,importlib.util,json,os,subprocess,sys,zipfile
from pathlib import Path
OUT=Path(__file__).resolve().parent;ROOT=OUT.parents[1]
OLD=ROOT/"generated-artifacts/p212-u2-catalog-payload-20261127"
P="artifacts/rahal/lib/rawEvidence/persistence/"
spec=importlib.util.spec_from_file_location("prior_evidence",OLD/"evidence.py")
base=importlib.util.module_from_spec(spec);spec.loader.exec_module(base)
base.OUT=OUT
PATHS=[P+"resourceCatalogProofA34.node.ts",P+"resourceCatalogProofA34.node.test.ts"]
PROTECTED=P+"resourceProofA34.node.ts"
base.PATHS=[PROTECTED,*PATHS]
model=json.loads((OLD/"payload-model.stdout").read_text())["catalogReaderPayload"]
base.INPUTS=[P+b["file"] for b in model["bindings"]]
sha=base.sha;write=base.write;git=base.git;hashes=base.hashes
def begin():
 old=json.loads((OLD/"after-source.json").read_text())
 assert hashes(old)==old
 state=base.state();assert not state["staged"] and not git("status","--porcelain=v1")
 write("before-source.json",old)
 write("before.json",{"git":state,"status":"","boundInputs":hashes(base.INPUTS),
   "approval":"Owner approved additive extensions; accepted Reader model unchanged and exact before-images retained",
   "sourceHashes":hashes(base.PATHS)})
 write("accepted-reader-model.json",model)
 write("accepted-reader-model-sha256.json",{"sha256":sha(json.dumps(model,separators=(",",":"),ensure_ascii=False).encode())})
 for n in base.PATHS:
  p=OUT/"before-images"/n;p.parent.mkdir(parents=True,exist_ok=True)
  with p.open("xb") as f:f.write((ROOT/n).read_bytes())
 names=("owner-authority","baseline-and-git-integrity","gate-slicer","independent-verification","ci-test-orchestration",
 "test-failure-triage","p212-u2-sqlite-native","rahal-dev-loop")
 skills={}
 for n in names:
  a=(ROOT/".agents/skills"/n/"SKILL.md").read_bytes();b=(ROOT/".github/skills"/n/"SKILL.md").read_bytes()
  assert a==b;skills[n]={"sha256":sha(a),"mirrorByteEqual":True}
 write("skills.json",skills)
 previous=json.loads((OLD/"historical-evidence.json").read_text())
 previous.update({str(p.relative_to(ROOT)):sha(p.read_bytes()) for p in OLD.rglob("*") if p.is_file()})
 write("historical-evidence.json",previous)
 print(json.dumps({"git":state,"acceptedReaderDigest":json.loads((OUT/"accepted-reader-model-sha256.json").read_text()),
 "sourceHashes":hashes(base.PATHS)},indent=2))
def finish():
 b=json.loads((OUT/"before.json").read_text());assert base.state()==b["git"]
 old=json.loads((OUT/"before-source.json").read_text());now=hashes(old)
 assert sorted(n for n in old if old[n]!=now[n])==sorted(PATHS)
 assert hashes(base.INPUTS)==b["boundInputs"]
 assert now[PROTECTED]==old[PROTECTED]
 assert git("diff","--name-only").decode().splitlines()==sorted(PATHS)
 assert not git("ls-files","--others","--exclude-standard")
 previous=json.loads((OUT/"historical-evidence.json").read_text());assert hashes(previous)==previous
 export=json.loads((OUT/"payload-model.stdout").read_text())
 reader=export["catalogReaderPayload"];supervisor=reader.pop("supervisorBuffers")
 assert reader==model
 write("reader-model-preservation.json",{"deepEqual":True,"sha256":sha(json.dumps(reader,separators=(",",":"),ensure_ascii=False).encode())})
 write("supervisor-model.json",supervisor)
 write("after-source.json",now)
 write("preservation.json",{"git":base.state(),"status":git("status","--porcelain=v1").decode(),
 "unchangedBaselineFiles":len(old)-len(PATHS),"historicalFilesUnchanged":len(previous),
 "hashes":{n:{"before":old[n],"after":now[n]} for n in base.PATHS},
 "readerModelDeepEqual":True,"boundInputsUnchanged":True})
 with (OUT/"complete.diff").open("xb") as f:f.write(git("diff","--binary"))
 print(json.dumps(json.loads((OUT/"preservation.json").read_text()),indent=2))
def pack():
 known=json.loads((OUT/"after-source.json").read_text());inventory={}
 names={n for n in known if str(Path(n).parent)==P.rstrip("/") and Path(n).suffix in (".ts",".mjs",".c",".h")}
 names.update(n for n in json.loads((OUT/"scoped-types.stdout").read_text())["inputs"] if n in known and "node_modules" not in Path(n).parts)
 for n in sorted(names):
  data=(ROOT/n).read_bytes();assert sha(data)==known[n]
  p=OUT/"source"/n;p.parent.mkdir(parents=True,exist_ok=True)
  with p.open("xb") as f:f.write(data)
  inventory[n]=sha(data)
 write("source-inventory.json",inventory)
 for n in ["attached_assets/Pasted-Continue-the-RAHAL-P2-12-U2-source-bound-resource-accou_1795821425221.txt",
  "scripts/rahal_source_manifest.py","generated-artifacts/p212-u2-scratch-preparation-cleanup-20261126/mock-only-loader.mjs",
  "generated-artifacts/p212-u2-catalog-payload-20261127/evidence.py",
  "generated-artifacts/p212-u2-catalog-payload-20261127/typecheck.mjs",
  "generated-artifacts/p212-u2-catalog-payload-20261127/model.mjs",
  "generated-artifacts/p212-u2-catalog-payload-20261127/after-source.json",
  "generated-artifacts/p212-u2-catalog-payload-20261127/historical-evidence.json",
  "generated-artifacts/p212-u2-catalog-payload-20261127/payload-model.stdout"]:
  p=OUT/"reproduction-inputs"/n;p.parent.mkdir(parents=True,exist_ok=True)
  with p.open("xb") as f:f.write((ROOT/n).read_bytes())
 items=sorted(p for p in OUT.rglob("*") if p.is_file())
 write("SHA256SUMS.json",{str(p.relative_to(OUT)):sha(p.read_bytes()) for p in items});items.append(OUT/"SHA256SUMS.json")
 zpath=OUT/"RAHAL_P2.12_U2_SUPERVISOR_PAYLOAD_SOURCE_AND_EVIDENCE.zip"
 with zipfile.ZipFile(zpath,"x",zipfile.ZIP_DEFLATED) as z:
  for p in items:z.write(p,str(p.relative_to(OUT)))
 with zipfile.ZipFile(zpath) as z:
  assert z.testzip() is None
  assert all(sha(z.read(n))==h for n,h in json.loads(z.read("SHA256SUMS.json")).items())
 d={"file":str(zpath.relative_to(ROOT)),"bytes":zpath.stat().st_size,"sha256":sha(zpath.read_bytes())}
 write("delivery.json",d);print(json.dumps(d))
if __name__=="__main__":{"begin":begin,"run":base.run,"finish":finish,"pack":pack}[sys.argv[1]]()
