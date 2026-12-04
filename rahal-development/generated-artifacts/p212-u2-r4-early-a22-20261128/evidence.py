from pathlib import Path
import hashlib,json,runpy,sys,zipfile
OUT=Path(__file__).resolve().parent
PRIOR=Path("generated-artifacts/p212-u2-r4-trusted-session-20261128")
tools=runpy.run_path("generated-artifacts/p212-u2-authorized-catalog-20261128/evidence.py")
tools["capture"].__globals__.update(OUT=OUT,DIRECTIVE=
 "attached_assets/Pasted-Continue-from-the-reviewed-R4-trusted-session-increment_1795880556221.txt")
identity,manifest=tools["capture"](sys.argv[1])
if sys.argv[1]=="before":
 sha=lambda raw:hashlib.sha256(raw).hexdigest()
 archive=PRIOR/"RAHAL_P2.12_U2_R4_TRUSTED_SESSION_SOURCE_AND_EVIDENCE.zip"
 assert sha(archive.read_bytes())=="14bba48283cbaa9003ae9ff1f07d5fa75d82ccafbcb48f996d245f86288be216"
 with zipfile.ZipFile(archive)as z:
  assert z.testzip()is None
  sums=json.loads(z.read("SHA256SUMS.json"))
  assert all(sha(z.read(n))==h for n,h in sums.items())
 previous=json.loads((PRIOR/"after-source-manifest.json").read_text())
 drift=[n for n in set(previous["files"])|set(manifest["files"])
  if previous["files"].get(n)!=manifest["files"].get(n)]
 tools["save"]("RECONCILIATION.json",{"priorPackageSHA256":sha(archive.read_bytes()),
  "verifiedMemberHashes":len(sums),"sourceDrift":drift,"liveHEAD":identity["head_commit"],
  "reportedHEAD":"e02714693d5d467424e67aff6ad4d48e49872a95",
  "sameHEAD":identity["head_commit"]=="e02714693d5d467424e67aff6ad4d48e49872a95"})
 assert not drift,"Live descendant differs: inspect and preserve, never restore"
 for n in ["CHANGED_FILES.json","PREVIOUS_THIRTEEN_PATHS.json","STATUS.json",
   "R4_ORDER_AND_REMAINING_PREREQUISITES.json","REPORT.md","DELIVERY.json","BUILD_ARTIFACTS.json"]:
  tools["put"]("previous-r4/"+n,(PRIOR/n).read_bytes())
