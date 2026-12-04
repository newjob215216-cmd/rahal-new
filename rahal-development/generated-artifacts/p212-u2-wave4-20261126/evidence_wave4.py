"""Wave 4 evidence in a fresh ignored directory; never writes Git state."""
import sys,json
from pathlib import Path
W3=Path("/home/runner/workspace/generated-artifacts/p212-u2-wave3-20261126")
sys.path.insert(0,str(W3))
import evidence_wave3 as old
O=Path(__file__).resolve().parent
old.previous.prior.O=O
R,G,sha,save,js,git,run,identity=(old.R,old.G,old.sha,old.save,old.js,
 old.git,old.run,old.identity)
def capture(phase):
 js(phase+"-identity.json",identity())
 for name,args in [
  ("working.diff",["diff","--binary","--no-ext-diff","--no-textconv"]),
  ("staged.diff",["diff","--cached","--binary","--no-ext-diff","--no-textconv"]),
  ("refs.txt",["show-ref"]),("index-entries.bin",["ls-files","--stage","-z"]),
  ("index-flags.txt",["ls-files","-v"]),("untracked.bin",["ls-files","--others","--exclude-standard","-z"]),
  ("graph.txt",["log","--all","--reflog","--format=%H %P"])]:
  save(phase+"-"+name,git(*args))
 files=old.previous.prior.manifest(phase)
 if phase=="before":
  reference=json.loads((W3/"after-source.json").read_text())
  delta=[p for p in set(files)|set(reference) if files.get(p)!=reference.get(p)]
  js("wave3-reconciliation.json",{"reference":json.loads((W3/"PACKAGE_RECEIPT.json").read_text()),
   "live_identity":identity(),"source_differences":sorted(delta),
   "ui_identity":"Owner-designated Main; no independent UI flag inferred from Git",
   "remote_evidence":"Local/tracking refs only; no network or fetch requested",
   "wave3_head_is_ancestor":__import__("subprocess").run(G+["merge-base","--is-ancestor",
     "68832cb72222b4409f599c2552f7c0b871048b31","HEAD"],cwd=R).returncode==0})
  assert not delta, "Inspect legitimate descendant changes before implementation: "+repr(delta)
  for p in files:
   if p.startswith("artifacts/rahal/lib/rawEvidence/persistence/"):
    save("before-images/"+p,(R/p).read_bytes())
  for name in ("preserved-eleven.json","skill-mirrors.json"):
   save(name,(W3/name).read_bytes())
  archives=json.loads((W3/"historical-packages.json").read_text())
  for directory in (old.W2,W3):
   receipt=json.loads((directory/"PACKAGE_RECEIPT.json").read_text())
   archives[receipt["path"]]=receipt["sha256"]
  assert all(sha((R/p).read_bytes())==h for p,h in archives.items())
  js("historical-packages.json",archives)
  auth=json.loads((W3/"authority-bindings.json").read_text())
  directive="attached_assets/Pasted--RAHAL-P2-12-U2-Wave-4-Lifecycle-Controller-Producer-Tr_1795699089217.txt"
  auth[directive]=sha((R/directive).read_bytes())
  js("authority-bindings.json",auth)
  js("owner-approval.json",{"question":"Do you approve Wave 4 implementation?",
    "answer":"Approve Wave 4 implementation","authority":"Explicit current Owner response",
    "scope":"Source + pure/static/compile only; no Git writes, launches, databases, provider calls or qualification"})
  mirrors=json.loads((O/"skill-mirrors.json").read_text())
  for name,h in mirrors.items():
   assert sha((R/".agents/skills"/name/"SKILL.md").read_bytes())==h["canonical"]
   assert sha((R/".github/skills"/name/"SKILL.md").read_bytes())==h["mirror"]==h["canonical"]
 print(json.dumps({"phase":phase,"identity":identity(),"source_files":len(files)},indent=2))
if __name__=="__main__":capture(sys.argv[1])
