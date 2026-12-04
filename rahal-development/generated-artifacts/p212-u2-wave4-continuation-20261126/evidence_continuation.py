"""Fresh source-only Wave4 continuation receipts. No Git writes or network."""
import sys,json
from pathlib import Path
W4=Path("/home/runner/workspace/generated-artifacts/p212-u2-wave4-20261126")
sys.path.insert(0,str(W4))
import evidence_wave4 as prior
O=Path(__file__).resolve().parent
prior.old.previous.prior.O=O
R,G,sha,save,js,git,run,identity=(prior.R,prior.G,prior.sha,prior.save,prior.js,
 prior.git,prior.run,prior.identity)
def capture(phase):
 js(phase+"-identity.json",identity())
 for label,args in [
  ("working.diff",["diff","--binary","--no-ext-diff","--no-textconv"]),
  ("staged.diff",["diff","--cached","--binary","--no-ext-diff","--no-textconv"]),
  ("refs.txt",["show-ref"]),("index-entries.bin",["ls-files","--stage","-z"]),
  ("index-flags.txt",["ls-files","-v"]),("untracked.bin",["ls-files","--others","--exclude-standard","-z"]),
  ("graph.txt",["log","--all","--reflog","--format=%H %P"])]:
  save(phase+"-"+label,git(*args))
 files=prior.old.previous.prior.manifest(phase)
 if phase=="before":
  old=json.loads((W4/"after-source.json").read_text())
  delta=sorted(p for p in set(old)|set(files) if old.get(p)!=files.get(p))
  js("wave4-reconciliation.json",{"source_differences":delta,
   "reference":json.loads((W4/"PACKAGE_RECEIPT.json").read_text()),"live":identity(),
   "workspace":"Owner-designated Main, not inferred from branch",
   "remote":"Local refs only; network prohibited"})
  assert not delta,delta
  for p in files:
   if p.startswith("artifacts/rahal/lib/rawEvidence/persistence/"):
    save("before-images/"+p,(R/p).read_bytes())
  for name in ("preserved-eleven.json","skill-mirrors.json"):
   save(name,(W4/name).read_bytes())
  packages=json.loads((W4/"historical-packages.json").read_text())
  receipt=json.loads((W4/"PACKAGE_RECEIPT.json").read_text())
  packages[receipt["path"]]=receipt["sha256"]
  assert all(sha((R/p).read_bytes())==h for p,h in packages.items())
  js("historical-packages.json",packages)
  auth=json.loads((W4/"authority-bindings.json").read_text())
  path="attached_assets/Pasted-Continue-the-already-Owner-approved-Wave-4-implementati_1795720948285.txt"
  auth[path]=sha((R/path).read_bytes());js("authority-bindings.json",auth)
 print(json.dumps({"phase":phase,"identity":identity(),"source_files":len(files)},indent=2))
if __name__=="__main__":capture(sys.argv[1])
