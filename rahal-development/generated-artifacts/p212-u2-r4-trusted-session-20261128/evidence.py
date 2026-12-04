from pathlib import Path
import hashlib,json,runpy,sys,zipfile
OUT=Path(__file__).resolve().parent
PRIOR=Path("generated-artifacts/p212-u2-r5-five-edges-20261128")
tools=runpy.run_path("generated-artifacts/p212-u2-authorized-catalog-20261128/evidence.py")
context=tools["capture"].__globals__
context["OUT"]=OUT
context["DIRECTIVE"]="attached_assets/Pasted-Continue-from-the-reviewed-R5-six-edge-delivery-Previou_1795878171078.txt"
identity,manifest=tools["capture"](sys.argv[1])
if sys.argv[1]=="before":
 archive=PRIOR/"RAHAL_P2.12_U2_R5_FIVE_DEFERRED_EDGES_SOURCE_AND_EVIDENCE.zip"
 sha=lambda data:hashlib.sha256(data).hexdigest()
 assert sha(archive.read_bytes())=="ae2c8d99a7d99699cc637f98f8070143447770ec2b68b33b8f7bc6e1010e46c2"
 with zipfile.ZipFile(archive) as z:
  assert z.testzip() is None
  sums=json.loads(z.read("SHA256SUMS.json"))
  assert all(sha(z.read(name))==digest for name,digest in sums.items())
 previous=json.loads((PRIOR/"after-source-manifest.json").read_text())
 drift=[n for n in set(previous["files"])|set(manifest["files"])
  if previous["files"].get(n)!=manifest["files"].get(n)]
 assert not drift,drift
 tools["save"]("RECONCILIATION.json",{"previousPackageSHA256":sha(archive.read_bytes()),
  "checksummedEntries":len(sums),"sourceDrift":drift,"liveHEAD":identity["head_commit"],
  "reportedHEAD":"59932024f2691a2da62d021145a3ba8d49369951",
  "reportedHEADIsParent":identity["parent"]=="59932024f2691a2da62d021145a3ba8d49369951",
  "priorTestSHA256":manifest["files"]["artifacts/rahal/lib/rawEvidence/persistence/physicalCatalogFile.node.test.ts"]["sha256"]})
 for name in ["SIX_DEFERRED_RELATIONSHIPS.json","PER_CASE_RESULTS.json","PREVIOUS_THIRTEEN_PATHS.json",
              "DELIVERY.json","PRESERVATION.json","REPORT.md","CLEANUP_AND_SQLITE_WITNESSES.json"]:
  tools["put"]("previous-r5-evidence/"+name,(PRIOR/name).read_bytes())
