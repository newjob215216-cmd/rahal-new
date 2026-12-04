"""Fresh Wave3 observations, retaining all previous evidence unchanged."""
import sys,json,os,subprocess
from pathlib import Path
W2=Path("/home/runner/workspace/generated-artifacts/p212-u2-wave2-20261126")
sys.path.insert(0,str(W2))
import evidence_wave2 as previous
previous.prior.O=Path(__file__).resolve().parent
R,O=previous.R,previous.prior.O
sha,save,js,git,run,identity=(previous.sha,previous.save,previous.js,
 previous.git,previous.run,previous.identity)
G=previous.prior.G
def capture(phase):
 js(phase+"-identity.json",identity())
 for name,args in [
  ("working.diff",["diff","--binary","--no-ext-diff","--no-textconv"]),
  ("staged.diff",["diff","--cached","--binary","--no-ext-diff","--no-textconv"]),
  ("refs.txt",["show-ref"]),("index-entries.bin",["ls-files","--stage","-z"]),
  ("index-flags.txt",["ls-files","-v"]),("untracked.bin",["ls-files","--others","--exclude-standard","-z"]),
  ("graph.txt",["log","--all","--reflog","--format=%H %P"])]:
  save(phase+"-"+name,git(*args))
 files=previous.prior.manifest(phase)
 if phase=="before":
  receipt=json.loads((W2/"PACKAGE_RECEIPT.json").read_text())
  assert receipt["sha256"]=="c2a5bc10fa64fdf697396199caac86c5ca5138d7dd7886b19351104274fe4434"
  assert sha((R/receipt["path"]).read_bytes())==receipt["sha256"]
  old=json.loads((W2/"after-source.json").read_text())
  delta=[p for p in set(files)|set(old) if files.get(p)!=old.get(p)]
  assert not delta,delta
  assert subprocess.run(G+["merge-base","--is-ancestor","b421092c88d93fac2ebdb98c8b984e854b67ac6f","HEAD"],cwd=R).returncode==0
  for p in files:
   if p.startswith("artifacts/rahal/lib/rawEvidence/persistence/"):
    save("before-images/"+p,(R/p).read_bytes())
  js("wave2-reconciliation.json",{"package":receipt,"source_differences":delta,
   "wave2_reference_is_ancestor":True,"identity":identity(),
   "workspace_designation":"Current Owner explicitly designates this workspace Main Version; branch is not used as UI evidence.",
   "UI_flag":"No independent Main/New Task UI-state API available."})
  metadata={k:os.environ.get(k) for k in ("REPL_ID","REPL_SLUG","REPL_OWNER","REPLIT_ENVIRONMENT")}
  js("workspace-identity.json",{"runtime_allowlisted_metadata":metadata,"root":str(R),
   "owner_context_project_id":"e0469e2b-4c13-4b94-ac4c-3e1f92019150",
   "UI_designation":"Owner's current directive, not inferred from Git",
   "runtime_matches_conversation_project":metadata["REPL_ID"]=="e0469e2b-4c13-4b94-ac4c-3e1f92019150"})
  assert metadata["REPL_ID"]=="e0469e2b-4c13-4b94-ac4c-3e1f92019150"
  for name in ("preserved-eleven.json","historical-packages.json","skill-mirrors.json"):
   save(name,(W2/name).read_bytes())
  authorities=json.loads((W2/"authority-bindings.json").read_text())
  authorities["attached_assets/Pasted-You-are-continuing-RAHAL-P2-12-U2-in-the-Owner-designat_1795696056736.txt"]=sha((R/"attached_assets/Pasted-You-are-continuing-RAHAL-P2-12-U2-in-the-Owner-designat_1795696056736.txt").read_bytes())
  js("authority-bindings.json",authorities)
 print(json.dumps({"phase":phase,"identity":identity(),"source_files":len(files)},indent=2))
if __name__=="__main__":capture(sys.argv[1])
