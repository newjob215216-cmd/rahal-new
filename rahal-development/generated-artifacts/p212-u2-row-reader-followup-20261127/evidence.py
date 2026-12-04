"""Bounded follow-up evidence; exclusive writes, no Git mutations."""
import sys, os, json, hashlib, subprocess, shutil, resource, datetime, zipfile
from pathlib import Path
ROOT = Path(__file__).resolve().parents[2]
OUT = Path(__file__).resolve().parent
OLD = ROOT / "generated-artifacts/p212-u2-row-reader-cleanup-20261127"
PREFIX = "artifacts/rahal/lib/rawEvidence/persistence/"
FILES = [PREFIX+n for n in ("catalogAcquireA28.node.ts","catalogReaderA28.node.c",
                           "rowReaderCleanup.node.test.ts","rowReaderCleanup.node.test.c")]
GIT = ["git","--no-optional-locks","-c","core.fsmonitor=false","-c","core.untrackedCache=false","-c","diff.autoRefreshIndex=false"]
def sha(b): return hashlib.sha256(b).hexdigest()
def git(*args): return subprocess.check_output(GIT+list(args),cwd=ROOT)
def write(n,b):
    p=OUT/n
    p.parent.mkdir(parents=True,exist_ok=True)
    if not isinstance(b,bytes): b=(json.dumps(b,indent=2)+"\n").encode()
    with p.open("xb") as f: f.write(b)
def identity():
    return dict(head=git("rev-parse","HEAD").decode().strip(),
      parent=git("rev-parse","HEAD^").decode().strip(),
      tree=git("rev-parse","HEAD^{tree}").decode().strip(),
      branch=git("branch","--show-current").decode().strip(),
      indexSHA256=sha((ROOT/git("rev-parse","--git-path","index").decode().strip()).read_bytes()),
      stagedSHA256=sha(git("diff","--cached","--binary")),
      refsSHA256=sha(git("for-each-ref","--format=%(refname) %(objectname) %(upstream)")),
      flagsSHA256=sha(git("ls-files","-v","-z")),
      status=git("status","--porcelain=v1","--untracked-files=all").decode())
if sys.argv[1]=="baseline":
    i=identity()
    assert i["head"]=="2eaba46f2f4fa3f1623f4d558dc0b8041a41d207" and not i["status"]
    assert i["branch"]=="chore/dev-workspace-auth-hardening"
    archive=OLD/"RAHAL_P2.12_U2_ROW_READER_CLEANUP_SOURCE_AND_CHANGE_PACKAGE.zip"
    assert sha(archive.read_bytes())=="79612963d68d134708e596156fc94fdad7e90b864f13fde384d2e5f911230076"
    before=json.loads((OLD/"after-source.json").read_text())
    assert len(before)==4757
    assert all(sha((ROOT/p).read_bytes())==v for p,v in before.items())
    with zipfile.ZipFile(archive) as z:
        for p in FILES:
            assert (ROOT/p).read_bytes()==z.read("source/"+p)
            write("before/"+p,(ROOT/p).read_bytes())
    for s in ("owner-authority","baseline-and-git-integrity","gate-slicer","independent-verification",
              "ci-test-orchestration","test-failure-triage","p212-u2-sqlite-native","rahal-dev-loop"):
        assert (ROOT/f".agents/skills/{s}/SKILL.md").read_bytes()==(ROOT/f".github/skills/{s}/SKILL.md").read_bytes()
    write("baseline.json",i);write("before-source.json",before)
    write("entry-commit.diff",git("show","--format=fuller","--binary","HEAD"))
    write("entry-refs.txt",git("for-each-ref","--format=%(refname) %(objectname) %(upstream)"))
    write("entry-index.txt",git("ls-files","--stage","-z"))
    write("sqlite-finalize-contract.txt",("\n".join((ROOT/"generated-artifacts/p212-a34/sqlite-sdk/sqlite3.h").read_text().splitlines()[5640:5666])+"\n").encode())
    print(json.dumps(i,indent=2))
elif sys.argv[1]=="run":
    label,cmd=sys.argv[2],sys.argv[3:]
    assert not (OUT/(label+".json")).exists()
    inputs={p:sha((ROOT/p).read_bytes()) for p in FILES}
    env={k:v for k,v in os.environ.items() if k in ("PATH",)}
    env.update(HOME=str(ROOT),LANG="C",LC_ALL="C")
    r=subprocess.run(cmd,cwd=ROOT,env=env,capture_output=True,timeout=180,
                     preexec_fn=lambda:resource.setrlimit(resource.RLIMIT_CORE,(0,0)))
    write(label+".stdout",r.stdout);write(label+".stderr",r.stderr)
    exe=Path(shutil.which(cmd[0])).resolve()
    write(label+".json",dict(command=cmd,exitCode=r.returncode,inputs=inputs,identity=identity(),
       executable=str(exe),executableSHA256=sha(exe.read_bytes()),
       stdoutSHA256=sha(r.stdout),stderrSHA256=sha(r.stderr),
       scope="TOOLING_OR_CONTROLLED_API_NOT_SQLITE_RUNTIME_QUALIFICATION"))
    print(r.stdout.decode(errors="replace"),r.stderr.decode(errors="replace"))
    print("EXIT",r.returncode);sys.exit(r.returncode)
elif sys.argv[1]=="finish":
    start=json.loads((OUT/"baseline.json").read_text());end=identity()
    assert all(start[k]==end[k] for k in start if k!="status")
    before=json.loads((OUT/"before-source.json").read_text())
    changed=[p for p,v in before.items() if sha((ROOT/p).read_bytes())!=v]
    assert set(changed)=={FILES[1],FILES[3]},changed
    assert git("ls-files","--others","--exclude-standard")==b""
    assert set(git("diff","--name-only").decode().splitlines())==set(changed)
    write("ending.json",end)
    write("changed-files.json",{p:dict(before=before[p],after=sha((ROOT/p).read_bytes())) for p in FILES})
    write("complete.diff",git("diff","--binary","--no-ext-diff","--no-textconv"))
    for p in FILES:write("source/"+p,(ROOT/p).read_bytes())
    write("preservation.json",dict(unchangedBaselineFiles=len(before)-len(changed),
      totalBaselineFiles=len(before),changed=changed,indexRefsHeadUnchanged=True))
    print(json.dumps(end,indent=2))
elif sys.argv[1]=="pack":
    files=sorted(p for p in OUT.rglob("*") if p.is_file() and p.suffix!=".zip" and p.name not in ("delivery.json","SHA256SUMS"))
    write("SHA256SUMS","".join(sha(p.read_bytes())+"  "+str(p.relative_to(OUT))+"\n" for p in files).encode())
    files.append(OUT/"SHA256SUMS")
    zpath=OUT/"RAHAL_P2.12_U2_ROW_READER_FOLLOWUP_SOURCE_AND_CHANGE_PACKAGE.zip"
    with zipfile.ZipFile(zpath,"x",zipfile.ZIP_DEFLATED) as z:
        for p in files:z.write(p,str(p.relative_to(OUT)))
    with zipfile.ZipFile(zpath) as z:
        assert z.testzip() is None
        for p in files:assert z.read(str(p.relative_to(OUT)))==p.read_bytes()
    receipt=dict(file=str(zpath.relative_to(ROOT)),bytes=zpath.stat().st_size,sha256=sha(zpath.read_bytes()),entries=len(files))
    write("delivery.json",receipt);print(json.dumps(receipt,indent=2))
