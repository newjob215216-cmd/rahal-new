"""Fresh Wave4 infrastructure receipts, preserving prior packages and Git."""
import sys,json
from pathlib import Path
LAST=Path("/home/runner/workspace/generated-artifacts/p212-u2-wave4-continuation-20261126")
sys.path.insert(0,str(LAST))
import evidence_continuation as previous
O=Path(__file__).resolve().parent
previous.prior.old.previous.prior.O=O
R,G,sha,save,js,git,run,identity=(previous.R,previous.G,previous.sha,previous.save,
 previous.js,previous.git,previous.run,previous.identity)
def capture(phase):
 js(phase+"-identity.json",identity())
 for label,args in [
  ("working.diff",["diff","--binary","--no-ext-diff","--no-textconv"]),
  ("staged.diff",["diff","--cached","--binary","--no-ext-diff","--no-textconv"]),
  ("refs.txt",["show-ref"]),("index-entries.bin",["ls-files","--stage","-z"]),
  ("index-flags.txt",["ls-files","-v"]),("untracked.bin",["ls-files","--others","--exclude-standard","-z"]),
  ("graph.txt",["log","--all","--reflog","--format=%H %P"])]:
  save(phase+"-"+label,git(*args))
 files=previous.prior.old.previous.prior.manifest(phase)
 if phase=="before":
  old=json.loads((LAST/"after-source.json").read_text())
  delta=sorted(p for p in set(old)|set(files) if old.get(p)!=files.get(p))
  js("continuation-reconciliation.json",{"source_differences":delta,
   "reference":json.loads((LAST/"PACKAGE_RECEIPT.json").read_text()),"live":identity(),
   "workspace":"Owner-designated Main, not inferred from branch","remote":"Local refs only; no network"})
  assert not delta,delta
  for p in files:
   if p.startswith("artifacts/rahal/lib/rawEvidence/persistence/"):
    save("before-images/"+p,(R/p).read_bytes())
  for name in ("preserved-eleven.json","skill-mirrors.json"):
   save(name,(LAST/name).read_bytes())
  packages=json.loads((LAST/"historical-packages.json").read_text())
  receipt=json.loads((LAST/"PACKAGE_RECEIPT.json").read_text())
  packages[receipt["path"]]=receipt["sha256"]
  assert all(sha((R/p).read_bytes())==h for p,h in packages.items())
  js("historical-packages.json",packages)
  auth=json.loads((LAST/"authority-bindings.json").read_text())
  path="attached_assets/Pasted-Continue-the-already-Owner-approved-Wave-4-source-work-_1795722322516.txt"
  auth[path]=sha((R/path).read_bytes());js("authority-bindings.json",auth)
 print(json.dumps({"phase":phase,"identity":identity(),"source_files":len(files)},indent=2))
if __name__=="__main__":capture(sys.argv[1])
