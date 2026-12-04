"""Resume packaging, preserving its failure and every passing source check."""
from pathlib import Path
import hashlib,json,zipfile
OUT=Path(__file__).resolve().parent
source=(OUT/"package.py").read_text()
prefix=source[:source.index("inventory=")]
exec(compile(prefix,str(OUT/"package.py"),"exec"),globals())
inventory=read(OUT/"CHANGED_FILES.json")
previous8=[r["path"]for r in read(PRIOR/"CHANGED_FILES.json")]
previous13=[r["path"]for r in read(PRIOR/"PREVIOUS_THIRTEEN_PATHS.json")]
assert len(set(previous8+previous13))==21
save("PACKAGING_FAILURE.json",{"classification":"Evidence Failure","disposition":"CONFIRMED",
 "command":"python3 -B generated-artifacts/p212-u2-r4-early-a22-20261128/package.py","exitCode":1,
 "observedException":"FileNotFoundError",
 "observedPath":"before-images/scripts/p212/catalog-data-only.mjs",
 "cause":"Baseline snapshot hashes all source, but before-image helper copies only persistence and authority documents",
 "repair":"Materialize missing unchanged script originals ONLY from verified historical package members matching captured entry hashes",
 "productionOrTestChanges":False,"checksRerun":False,"partialOutputsPreserved":True,
 "rawStderrCapture":"Observed in shell-tool response; not separately redirected to a workspace file"})
put("packaging-attempt1-generator.py",source.encode())
archive=PRIOR/"RAHAL_P2.12_U2_R4_TRUSTED_SESSION_SOURCE_AND_EVIDENCE.zip"
assert sha(archive.read_bytes())=="14bba48283cbaa9003ae9ff1f07d5fa75d82ccafbcb48f996d245f86288be216"
materialized=[]
with zipfile.ZipFile(archive)as z:
 sums=json.loads(z.read("SHA256SUMS.json"))
 for n in previous8+previous13:
  path=OUT/"before-images"/n
  if path.exists():continue
  assert before["files"][n]==after["files"][n],"Never backfill a changed before-image from current source"
  member="full-u2-source/"+n;raw=z.read(member)
  assert sha(raw)==sums[member]==before["files"][n]["sha256"]
  put("before-images/"+n,raw)
  materialized.append({"path":n,"sourceArchiveSHA256":sha(archive.read_bytes()),"member":member,
   "entrySHA256":before["files"][n]["sha256"],"archiveMemberSHA256":sha(raw),
   "currentFileCopied":False})
save("BEFORE_IMAGE_MATERIALIZATION.json",materialized)
tail=source[source.index("rows=[]"):]
tail=tail.replace("All original 21 before-images are preserved.",
 "All original 21 before-images are preserved. Missing unchanged script originals were materialized from verified historical ZIP members matching the captured entry hashes; BEFORE_IMAGE_MATERIALIZATION.json records exact paths and provenance. Packaging initially failed on the absent script before-image (Evidence Failure / CONFIRMED); the partial outputs and generator are preserved. No source or passing check was changed or repeated.")
exec(compile(tail,str(OUT/"package.py"),"exec"),globals())
