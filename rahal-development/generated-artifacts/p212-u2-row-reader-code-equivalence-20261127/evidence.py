"""Bounded exact-code correction evidence. No Git writes; exclusive outputs."""
import sys, json, hashlib, subprocess, zipfile, importlib.util
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2]
OUT=Path(__file__).resolve().parent
OLD=ROOT/"generated-artifacts/p212-u2-row-reader-followup-20261127"
action=sys.argv[1]
args=sys.argv[:]
sys.argv=[sys.argv[0],"helpers"]
spec=importlib.util.spec_from_file_location("prior_evidence",OLD/"evidence.py")
e=importlib.util.module_from_spec(spec);spec.loader.exec_module(e)
sys.argv=args
e.OUT=OUT
sha,git,write,identity=e.sha,e.git,e.write,e.identity
FILES=e.FILES
if action=="baseline":
    i=identity()
    assert i["head"]=="fdbd0aa29347743799cd35a64f2d7a1436de7869"
    assert i["parent"]=="2eaba46f2f4fa3f1623f4d558dc0b8041a41d207"
    assert i["branch"]=="chore/dev-workspace-auth-hardening" and not i["status"]
    package=OLD/"RAHAL_P2.12_U2_ROW_READER_FOLLOWUP_SOURCE_AND_CHANGE_PACKAGE.zip"
    assert sha(package.read_bytes())=="4b0c564e9ce4f7273b4d13b8d825c9838ad864a6f13787b143c36d0a8a5a5e70"
    before=json.loads((OLD/"before-source.json").read_text())
    with zipfile.ZipFile(package) as z:
        for p in FILES:
            b=(ROOT/p).read_bytes()
            assert b==z.read("source/"+p)
            before[p]=sha(b)
            write("before/"+p,b)
    assert all(sha((ROOT/p).read_bytes())==v for p,v in before.items())
    changed=git("diff-tree","--no-commit-id","--name-only","-r","HEAD").decode().splitlines()
    assert set(changed)=={FILES[1],FILES[3]}
    write("baseline.json",i);write("before-source.json",before)
    write("entry-commit.diff",git("show","--format=fuller","--binary","HEAD"))
    write("entry-index.txt",git("ls-files","--stage","-z"))
    write("entry-refs.txt",git("for-each-ref","--format=%(refname) %(objectname) %(upstream)"))
    write("historical-baseline-difference.json",{
      "directiveHEAD":"2eaba46f2f4fa3f1623f4d558dc0b8041a41d207",
      "observedHEAD":i["head"],"sourceMatchesReviewedPackage":True,
      "difference":"One descendant commit contains exactly the previous two-file correction; clean index/worktree.",
      "handling":"Preserve actual live descendant without Git writes; latest directive does not require restoration or a stop for metadata-only advancement."})
    print(json.dumps(i,indent=2))
elif action=="run":
    # Execute the already-reviewed collector's run branch with its output
    # directory rebound here; its exact bytes are included in this package.
    code=(OLD/"evidence.py").read_text()
    code=code.replace('OUT = Path(__file__).resolve().parent','OUT = Path(__file__).resolve().parent')
    exec(compile(code,str(OUT/"evidence.py"),"exec"),dict(__name__="__main__",__file__=str(OUT/"evidence.py")))
elif action=="finish":
    start=json.loads((OUT/"baseline.json").read_text());end=identity()
    assert all(start[k]==end[k] for k in start if k!="status")
    before=json.loads((OUT/"before-source.json").read_text())
    changed=[p for p,v in before.items() if sha((ROOT/p).read_bytes())!=v]
    assert set(changed)=={FILES[1],FILES[3]}
    assert set(git("diff","--name-only").decode().splitlines())==set(changed)
    assert git("ls-files","--others","--exclude-standard")==b""
    write("ending.json",end)
    write("after-source.json",{p:sha((ROOT/p).read_bytes()) for p in before})
    write("changed-files.json",{p:dict(before=before[p],after=sha((ROOT/p).read_bytes())) for p in FILES})
    write("complete.diff",git("diff","--binary","--no-ext-diff","--no-textconv"))
    for p in FILES:write("source/"+p,(ROOT/p).read_bytes())
    write("preservation.json",dict(totalBaselineFiles=len(before),unchangedBaselineFiles=len(before)-2,
       changed=changed,indexRefsHeadUnchanged=True))
    print(json.dumps(end,indent=2))
elif action=="pack":
    files=sorted(p for p in OUT.rglob("*") if p.is_file() and p.suffix!=".zip"
      and p.name not in ("delivery.json","SHA256SUMS") and "__pycache__" not in p.parts)
    write("SHA256SUMS","".join(sha(p.read_bytes())+"  "+str(p.relative_to(OUT))+"\n" for p in files).encode())
    files.append(OUT/"SHA256SUMS")
    p=OUT/"RAHAL_P2.12_U2_EXACT_ERROR_EQUIVALENCE_SOURCE_AND_CHANGE_PACKAGE.zip"
    with zipfile.ZipFile(p,"x",zipfile.ZIP_DEFLATED) as z:
        for f in files:z.write(f,str(f.relative_to(OUT)))
    with zipfile.ZipFile(p) as z:
        assert z.testzip() is None
        for f in files:assert z.read(str(f.relative_to(OUT)))==f.read_bytes()
    r=dict(file=str(p.relative_to(ROOT)),bytes=p.stat().st_size,sha256=sha(p.read_bytes()),entries=len(files))
    write("delivery.json",r);print(json.dumps(r,indent=2))
