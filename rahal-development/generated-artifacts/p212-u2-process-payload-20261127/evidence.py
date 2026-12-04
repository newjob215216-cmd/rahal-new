"""Fresh scoped source receipts. Never writes Git state or launches actors."""
import importlib.util,json,sys,zipfile
from pathlib import Path
from datetime import datetime,timezone
OUT=Path(__file__).resolve().parent;ROOT=OUT.parents[1]
OLD=ROOT/"generated-artifacts/p212-u2-supervisor-payload-20261127"
CAT=ROOT/"generated-artifacts/p212-u2-catalog-payload-20261127"
spec=importlib.util.spec_from_file_location("catalog_receipts",CAT/"evidence.py")
base=importlib.util.module_from_spec(spec);spec.loader.exec_module(base);base.OUT=OUT
P="artifacts/rahal/lib/rawEvidence/persistence/"
PATHS=[P+"resourceCatalogProofA34.node.ts",P+"resourceCatalogProofA34.node.test.ts"]
PROTECTED=P+"resourceProofA34.node.ts"
model=json.loads((OLD/"payload-model.stdout").read_text())["catalogReaderPayload"]
base.PATHS=[PROTECTED,*PATHS]
base.INPUTS=[P+b["file"] for b in model["bindings"]]+[P+"inspectionEnvelopeA24.node.ts",P+"inspectionProbesA24.node.ts"]
sha=base.sha;write=base.write;git=base.git;hashes=base.hashes
def begin():
 old=json.loads((OLD/"after-source.json").read_text());assert hashes(old)==old
 s=base.state();assert not s["staged"] and not git("status","--porcelain=v1")
 write("before.json",{"observedAtUTC":datetime.now(timezone.utc).isoformat(),"workspace":str(ROOT),
 "git":s,"status":"","sourceHashes":hashes(base.PATHS),"boundInputs":hashes(base.INPUTS),
 "parentIncrement":git("show","--format=fuller","--stat","HEAD").decode()})
 write("before-source.json",old);write("accepted-model.json",model)
 write("accepted-model-digest.json",{"sha256":sha(json.dumps(model,separators=(",",":"),ensure_ascii=False).encode())})
 for n in base.PATHS:
  p=OUT/"before-images"/n;p.parent.mkdir(parents=True,exist_ok=True)
  with p.open("xb") as f:f.write((ROOT/n).read_bytes())
 skills={}
 for n in ("owner-authority","baseline-and-git-integrity","gate-slicer","independent-verification",
 "ci-test-orchestration","test-failure-triage","p212-u2-sqlite-native","rahal-dev-loop"):
  a=(ROOT/".agents/skills"/n/"SKILL.md").read_bytes();b=(ROOT/".github/skills"/n/"SKILL.md").read_bytes()
  assert a==b;skills[n]={"sha256":sha(a),"mirrorByteEqual":True}
 write("skills.json",skills)
 previous=json.loads((OLD/"historical-evidence.json").read_text())
 previous.update({str(p.relative_to(ROOT)):sha(p.read_bytes()) for p in OLD.rglob("*") if p.is_file()})
 write("historical-evidence.json",previous)
 print(json.dumps({"git":s,"acceptedDigest":json.loads((OUT/"accepted-model-digest.json").read_text()),
 "inputs":hashes(base.INPUTS)},indent=2))
def finish():
 b=json.loads((OUT/"before.json").read_text());assert base.state()==b["git"]
 old=json.loads((OUT/"before-source.json").read_text());now=hashes(old)
 assert sorted(n for n in old if old[n]!=now[n])==sorted(PATHS)
 assert hashes(base.INPUTS)==b["boundInputs"] and now[PROTECTED]==old[PROTECTED]
 assert git("diff","--name-only").decode().splitlines()==sorted(PATHS)
 assert not git("ls-files","--others","--exclude-standard")
 previous=json.loads((OUT/"historical-evidence.json").read_text());assert hashes(previous)==previous
 reader=json.loads((OUT/"sealed-model.stdout").read_text())["catalogReaderPayload"]
 process=reader.pop("processWorker");assert process is not None and reader==model
 write("sealed-accepted-model-preservation.json",{"deepEqual":True,"sha256":sha(json.dumps(reader,separators=(",",":"),ensure_ascii=False).encode())})
 write("sealed-process-model.json",process);write("sealed-after-source.json",now)
 write("sealed-preservation.json",{"observedAtUTC":datetime.now(timezone.utc).isoformat(),"git":base.state(),
 "status":git("status","--porcelain=v1").decode(),"unchangedBaselineFiles":len(old)-2,
 "historicalFilesUnchanged":len(previous),"acceptedReaderAndSupervisorDeepEqual":True,
 "boundInputsUnchanged":True,"hashes":{n:{"before":old[n],"after":now[n]} for n in base.PATHS}})
 with (OUT/"sealed-complete.diff").open("xb") as f:f.write(git("diff","--binary"))
 print(json.dumps(json.loads((OUT/"sealed-preservation.json").read_text()),indent=2))
def pack():
 known=json.loads((OUT/"sealed-after-source.json").read_text());inventory={}
 names={n for n in known if str(Path(n).parent)==P.rstrip("/") and Path(n).suffix in (".ts",".mjs",".c",".h")}
 names.update(n for n in json.loads((OUT/"sealed-types.stdout").read_text())["inputs"] if n in known and "node_modules" not in Path(n).parts)
 for n in sorted(names):
  data=(ROOT/n).read_bytes();assert sha(data)==known[n]
  p=OUT/"source"/n;p.parent.mkdir(parents=True,exist_ok=True)
  with p.open("xb") as f:f.write(data)
  inventory[n]=sha(data)
 write("source-inventory.json",inventory)
 for n in ("attached_assets/Pasted-Continue-the-RAHAL-P2-12-U2-resource-accounting-campaig_1795822760422.txt",
 "scripts/rahal_source_manifest.py","generated-artifacts/p212-u2-scratch-preparation-cleanup-20261126/mock-only-loader.mjs",
 "generated-artifacts/p212-u2-supervisor-payload-20261127/no-actors.mjs",
 "generated-artifacts/p212-u2-catalog-payload-20261127/evidence.py",
 "generated-artifacts/p212-u2-catalog-payload-20261127/typecheck.mjs"):
  p=OUT/"reproduction-inputs"/n;p.parent.mkdir(parents=True,exist_ok=True)
  with p.open("xb") as f:f.write((ROOT/n).read_bytes())
 # Preserve pre-seal snapshots verbatim, but never expose a stale complete.diff
 # or source manifest as the ZIP's conventional current delivery entry.
 aliases={"complete.diff":"sealed-complete.diff","preservation.json":"sealed-preservation.json",
  "after-source.json":"sealed-after-source.json","process-model.json":"sealed-process-model.json",
  "accepted-model-preservation.json":"sealed-accepted-model-preservation.json",
  "workspace-source-manifest.json":"sealed-source-manifest.json","static-summary.json":"sealed-static-summary.json"}
 entries={}
 for p in sorted(OUT.rglob("*")):
  if p.is_file():
   n=str(p.relative_to(OUT));entries[("intermediate/"+n) if n in aliases else n]=p
 for n,current in aliases.items():entries[n]=OUT/current
 write("SHA256SUMS.json",{n:sha(p.read_bytes()) for n,p in sorted(entries.items())})
 entries["SHA256SUMS.json"]=OUT/"SHA256SUMS.json"
 zp=OUT/"RAHAL_P2.12_U2_PROCESS_WORKER_SOURCE_AND_EVIDENCE.zip"
 with zipfile.ZipFile(zp,"x",zipfile.ZIP_DEFLATED) as z:
  for n,p in sorted(entries.items()):z.write(p,n)
 with zipfile.ZipFile(zp) as z:
  assert z.testzip() is None
  assert all(sha(z.read(n))==h for n,h in json.loads(z.read("SHA256SUMS.json")).items())
 d={"file":str(zp.relative_to(ROOT)),"bytes":zp.stat().st_size,"sha256":sha(zp.read_bytes())}
 write("delivery.json",d);print(json.dumps(d))
if __name__=="__main__":{"begin":begin,"run":base.run,"finish":finish,"pack":pack}[sys.argv[1]]()
