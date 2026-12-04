"""F01-only source evidence; never stages, commits or launches production."""
import sys,json,hashlib,subprocess,os,importlib.util,zipfile
from pathlib import Path
from datetime import datetime,timezone
ROOT=Path.cwd();OUT=Path(__file__).resolve().parent
AUDIT=ROOT/"generated-artifacts/p212-u2-protected-authority-audit-20261128"
s=importlib.util.spec_from_file_location("audited",AUDIT/"audit.py")
old=importlib.util.module_from_spec(s);s.loader.exec_module(old)
git=old.git;sha=old.sha;P=old.P
PATHS=[P+n for n in ("bootstrapJournalA403.node.h","metadataLifecycleWave2.node.test.c","metadataWiringWave2.node.test.ts")]
def write(n,data):
 p=OUT/n;p.parent.mkdir(parents=True,exist_ok=True)
 with p.open("xb") as f:f.write(data)
def save(n,data):write(n,(json.dumps(data,indent=2,ensure_ascii=False)+"\n").encode())
def hashes(names):return {n:sha((ROOT/n).read_bytes()) for n in names if (ROOT/n).is_file()}
def begin():
 b=json.loads((AUDIT/"before.json").read_text())
 state=old.base.state();current=hashes(b["sourceHashes"])
 archive=AUDIT/"RAHAL_P2.12_U2_PROTECTED_SEMANTIC_OWNER_AUTHORITY_AUDIT.zip"
 assert sha(archive.read_bytes())=="7edebfe8c0ca483aa3c619879a06bae9d6703d18588e0089f17082e665210b94"
 assert state==json.loads((AUDIT/"preservation.json").read_text())["endingGit"]
 assert current==b["sourceHashes"] and not git("status","--porcelain=v1")
 save("before.json",{"utc":datetime.now(timezone.utc).isoformat(),"git":state,
  "workspace":str(ROOT),"status":git("status","--porcelain=v1").decode(),
  "auditSHA256":sha(archive.read_bytes()),"sourceHashes":current})
 for n in PATHS:write("before-images/"+n,(ROOT/n).read_bytes())
 write("starting-staged.diff",git("diff","--cached","--binary"))
 write("starting-working.diff",git("diff","--binary"))
 write("starting-index-entries.raw",git("ls-files","--stage","-z"))
 write("starting-index-flags.raw",git("ls-files","-v"))
 write("starting-parent-graph.txt",git("log","--all","--reflog","--format=%H %P"))
 write("starting-untracked.txt",git("ls-files","--others","--exclude-standard"))
 skills={}
 left={str(p.relative_to(ROOT/".agents/skills")):p for p in (ROOT/".agents/skills").rglob("*") if p.is_file()}
 right={str(p.relative_to(ROOT/".github/skills")):p for p in (ROOT/".github/skills").rglob("*") if p.is_file()}
 assert left.keys()==right.keys() and len(left)==8
 for n,p in left.items():
  assert p.read_bytes()==right[n].read_bytes()
  skills[n]={"sha256":sha(p.read_bytes()),"byteIdentical":True}
 save("skills.json",skills)
 historical=json.loads((AUDIT/"historical-hashes.json").read_text())
 historical.update({str(p.relative_to(ROOT)):sha(p.read_bytes()) for p in AUDIT.rglob("*") if p.is_file()})
 save("historical-hashes.json",historical)
 directive="attached_assets/Pasted-Continue-from-the-audited-live-source-Audit-package-RAH_1795830811758.txt"
 write("authority/current-owner-directive.txt",(ROOT/directive).read_bytes())
 save("authority.json",{"directive":directive,"sha256":sha((ROOT/directive).read_bytes()),
  "permitted":"F01 minimal connected source correction and directly affected pure/static tests/compile-only",
  "prohibited":"Git writes, Actions, actors, production runtime, SQLite, providers, other findings, U2 closure"})
 print(json.dumps({"git":state,"sourceCount":len(current),"skills":len(skills),"baselineMatchesAudit":True},indent=2))
def run():
 name=sys.argv[2];cmd=sys.argv[3:]
 assert not (OUT/(name+".receipt.json")).exists(),"Never overwrite/retry a receipt"
 env=None if cmd[0]=="git" or "scripts/rahal_source_manifest.py" in cmd else {
  k:os.environ[k] for k in ("PATH","HOME","LANG") if k in os.environ}
 inputs=hashes(json.loads((OUT/"before.json").read_text())["sourceHashes"])
 start=datetime.now(timezone.utc).isoformat()
 result=subprocess.run(cmd,cwd=ROOT,env=env,capture_output=True,timeout=240)
 write(name+".stdout",result.stdout);write(name+".stderr",result.stderr)
 save(name+".receipt.json",{"command":cmd,"startedUTC":start,"exitCode":result.returncode,
  "sourceInputs":inputs,"git":old.base.state(),"environment":"ORDINARY_GIT" if env is None else "TOOLING_ALLOWLIST_NO_DATABASE_OR_PROVIDER_VALUES",
  "stdoutSHA256":sha(result.stdout),"stderrSHA256":sha(result.stderr)})
 print(result.stdout.decode(errors="replace")[-7000:]);print(result.stderr.decode(errors="replace")[-4000:]);print("EXIT",result.returncode)
 sys.exit(result.returncode)
if __name__=="__main__":{"begin":begin,"run":run}[sys.argv[1]]()
