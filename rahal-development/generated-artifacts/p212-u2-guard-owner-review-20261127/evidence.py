"""Local Owner-packet evidence; preserves Git and all previous evidence."""
import sys,json,hashlib,subprocess,os,shutil,resource,zipfile
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2];OUT=Path(__file__).resolve().parent
OLD=ROOT/"generated-artifacts/p212-u2-row-reader-code-equivalence-20261127"
GIT=["git","--no-optional-locks","-c","core.fsmonitor=false","-c","core.untrackedCache=false","-c","diff.autoRefreshIndex=false"]
NEW=["scripts/p212/guard-owner-review.ts","scripts/p212/export-guard-owner-review.ts","scripts/p212/guard-owner-review.node.test.ts"]
ROW=["artifacts/rahal/lib/rawEvidence/persistence/"+n for n in ("catalogReaderA28.node.c","rowReaderCleanup.node.test.c")]
def sha(b):return hashlib.sha256(b).hexdigest()
def git(*a):return subprocess.check_output(GIT+list(a),cwd=ROOT)
def write(n,b):
 p=OUT/n;p.parent.mkdir(parents=True,exist_ok=True)
 if not isinstance(b,bytes):b=(json.dumps(b,indent=2)+"\n").encode()
 with p.open("xb") as f:f.write(b)
def identity():
 return dict(branch=git("branch","--show-current").decode().strip(),head=git("rev-parse","HEAD").decode().strip(),
 parent=git("rev-parse","HEAD^").decode().strip(),tree=git("rev-parse","HEAD^{tree}").decode().strip(),
 indexSHA256=sha((ROOT/git("rev-parse","--git-path","index").decode().strip()).read_bytes()),
 refsSHA256=sha(git("for-each-ref","--format=%(refname) %(objectname) %(upstream)")),
 stagedSHA256=sha(git("diff","--cached","--binary")),flagsSHA256=sha(git("ls-files","-v","-z")),
 status=git("status","--porcelain=v1","--untracked-files=all").decode())
if sys.argv[1]=="baseline":
 b=json.loads((OLD/"after-source.json").read_text())
 assert all(sha((ROOT/p).read_bytes())==v for p,v in b.items())
 i=identity();assert i["head"]=="f4524efe8f8f915af6b2d61e82954efb0ca9295e" and not i["status"]
 assert i["parent"]=="fdbd0aa29347743799cd35a64f2d7a1436de7869"
 write("baseline.json",i);write("before-source.json",b)
 write("entry-commit.diff",git("show","--format=fuller","--binary","HEAD"))
 write("entry-refs.txt",git("for-each-ref","--format=%(refname) %(objectname) %(upstream)"))
 write("entry-index.txt",git("ls-files","--stage","-z"))
 write("protected-row-reader.json",{p:sha((ROOT/p).read_bytes()) for p in ROW})
 print(json.dumps(i,indent=2))
elif sys.argv[1]=="run":
 label,cmd=sys.argv[2],sys.argv[3:];assert not (OUT/(label+".json")).exists()
 inputs={p:sha((ROOT/p).read_bytes()) for p in NEW if (ROOT/p).is_file()}
 env=dict(PATH=os.environ["PATH"],HOME=str(ROOT),LANG="C",LC_ALL="C")
 r=subprocess.run(cmd,cwd=ROOT,env=env,capture_output=True,timeout=180,
  preexec_fn=lambda:resource.setrlimit(resource.RLIMIT_CORE,(0,0)))
 write(label+".stdout",r.stdout);write(label+".stderr",r.stderr)
 exe=Path(shutil.which(cmd[0])).resolve()
 write(label+".json",dict(command=cmd,exitCode=r.returncode,inputs=inputs,identity=identity(),
 executable=str(exe),executableSHA256=sha(exe.read_bytes()),stdoutSHA256=sha(r.stdout),stderrSHA256=sha(r.stderr)))
 print(r.stdout.decode(errors="replace"),r.stderr.decode(errors="replace"));print("EXIT",r.returncode);sys.exit(r.returncode)
elif sys.argv[1]=="finish":
 b=json.loads((OUT/"before-source.json").read_text());start=json.loads((OUT/"baseline.json").read_text());end=identity()
 assert all(end[k]==start[k] for k in start if k!="status")
 assert all(sha((ROOT/p).read_bytes())==v for p,v in b.items())
 assert git("diff","--binary")==b""
 assert set(git("ls-files","--others","--exclude-standard").decode().splitlines())==set(NEW)
 write("ending.json",end);write("preservation.json",dict(unchangedBaselineFiles=len(b),rowReaderUnchanged=True,gitIdentityUnchanged=True))
 write("changed-files.json",{p:dict(before=None,after=sha((ROOT/p).read_bytes())) for p in NEW})
 diff=b""
 for p in NEW:
  write("source/"+p,(ROOT/p).read_bytes())
  r=subprocess.run(GIT+["diff","--no-index","--","/dev/null",p],cwd=ROOT,capture_output=True)
  assert r.returncode==1;diff+=r.stdout
 write("complete.diff",diff)
 write("after-source.json",b|{p:sha((ROOT/p).read_bytes()) for p in NEW})
 print(json.dumps(end,indent=2))
elif sys.argv[1]=="pack":
 files=sorted(p for p in OUT.rglob("*") if p.is_file() and p.suffix!=".zip" and p.name not in ("SHA256SUMS","delivery.json"))
 write("SHA256SUMS","".join(sha(p.read_bytes())+"  "+str(p.relative_to(OUT))+"\n" for p in files).encode())
 files.append(OUT/"SHA256SUMS")
 p=OUT/"RAHAL_P2.12_U2_GUARD_OWNER_REVIEW_SOURCE_AND_EVIDENCE.zip"
 with zipfile.ZipFile(p,"x",zipfile.ZIP_DEFLATED) as z:
  for f in files:z.write(f,str(f.relative_to(OUT)))
 with zipfile.ZipFile(p) as z:
  assert z.testzip() is None
  assert all(z.read(str(f.relative_to(OUT)))==f.read_bytes() for f in files)
 r=dict(file=str(p.relative_to(ROOT)),bytes=p.stat().st_size,sha256=sha(p.read_bytes()),entries=len(files))
 write("delivery.json",r);print(json.dumps(r,indent=2))
