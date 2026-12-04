"""Read-only local evidence indexing; writes only this fresh report directory."""
import hashlib, io, json, os, re, subprocess, sys, zipfile
from pathlib import Path
OUT=Path(__file__).resolve().parent
ROOT=OUT.parents[1]
OLD=ROOT/"generated-artifacts/p212-u2-guard-owner-review-20261127"
def sha(b): return hashlib.sha256(b).hexdigest()
def write(n,v):
 with (OUT/n).open("x",encoding="utf8") as f: json.dump(v,f,ensure_ascii=False,indent=2)
def git(*args):
 p=subprocess.run(["git","--no-optional-locks","-c","core.fsmonitor=false","-c","core.untrackedCache=false","-c","diff.autoRefreshIndex=false",*args],cwd=ROOT,capture_output=True)
 if p.returncode: raise RuntimeError((args,p.returncode,p.stderr.decode()))
 return p.stdout
def identity():
 return {"head":git("rev-parse","HEAD").decode().strip(),"parent":git("rev-parse","HEAD^").decode().strip(),
 "tree":git("rev-parse","HEAD^{tree}").decode().strip(),"branch":git("symbolic-ref","--short","HEAD").decode().strip(),
 "indexSha256":sha((ROOT/".git/index").read_bytes()),"refs":git("for-each-ref","--format=%(refname) %(objectname) %(symref)").decode(),
 "staged":git("diff","--cached","--binary").decode(),"workingDiff":git("diff","--binary").decode(),
 "status":git("status","--porcelain=v1").decode(),"flagsSha256":sha(git("ls-files","-v"))}
TEXT={".md",".txt",".ts",".tsx",".mjs",".cjs",".js",".json",".py",".yaml",".yml",".stdout",".stderr",".log",".sql"}
SKIP={"node_modules",".git",".cache",".pnpm","dist",".expo",".next",".turbo","__pycache__"}
packet=json.loads((OLD/"owner-review-final/owner-review.json").read_text())
names=sorted(set(r["definition"]["name"] for r in packet["records"]))
digests=sorted(set(r["definitionHash"] for r in packet["records"])|set(r["definitionHash"] for r in packet["historicalEditions"]))
pattern=re.compile(r"\b(?:A10|A20|A21)\b|permits_delete_guard|v2_permits_delete_guard|Owner.Decision.Register|G1.G10|"
 r"\b(?:EXACT_OWNER_APPROVAL|Guard Oracle|GUARD_DRAFTS)\b|"+"|".join(re.escape(n) for n in names+digests),re.I)
inventory=[]; texts={}; archives=[]; gaps=[]
def text(b,ref):
 h=sha(b)
 if h in texts:
  texts[h]["aliases"].append(ref);return
 s=b.decode("utf8",errors="replace")
 if "\0" in s[:4096]: return
 matches=list(pattern.finditer(s))
 if not matches:return
 lines=s.splitlines()
 hits=[{"line":i,"text":line[:2500]} for i,line in enumerate(lines,1) if pattern.search(line)]
 texts[h]={"sha256":h,"bytes":len(b),"aliases":[ref],"names":[n for n in names if re.search(r"(?<![A-Za-z0-9_])"+re.escape(n)+r"(?![A-Za-z0-9_])",s)],
 "definitionHashMatches":[h for h in digests if h in s],
 "references":sorted(set(m.group(0) for m in matches)),"hits":hits}
def archive(b,ref,depth=0):
 rec={"path":ref,"sha256":sha(b),"bytes":len(b),"entries":[]};archives.append(rec)
 try:
  with zipfile.ZipFile(io.BytesIO(b)) as z:
   for i in z.infolist():
    if i.is_dir():continue
    e={"path":i.filename,"bytes":i.file_size,"crc32":f"{i.CRC:08x}"};rec["entries"].append(e)
    suffix=Path(i.filename).suffix.lower()
    if i.flag_bits&1:
     gaps.append({"path":ref+"!"+i.filename,"reason":"encrypted entry"});continue
    if i.file_size>60000000:
     gaps.append({"path":ref+"!"+i.filename,"reason":"entry exceeds 60MB bound","bytes":i.file_size});continue
    if suffix in TEXT or suffix==".zip":
     data=z.read(i);e["sha256"]=sha(data)
     if suffix==".zip":
      if depth<3:archive(data,ref+"!"+i.filename,depth+1)
      else:gaps.append({"path":ref+"!"+i.filename,"reason":"nesting exceeds three"})
     else:text(data,ref+"!"+i.filename)
 except (zipfile.BadZipFile,RuntimeError,NotImplementedError) as ex:
  gaps.append({"path":ref,"reason":str(ex)})
def baseline():
 b=identity();write("baseline.json",b)
 prior=json.loads((OLD/"after-source.json").read_text())
 actual={p:sha((ROOT/p).read_bytes()) for p in prior}
 assert actual==prior,"prior source drift"
 write("preserved-source-before.json",actual)
 artifacts={str(p.relative_to(ROOT)):sha(p.read_bytes()) for p in OLD.rglob("*") if p.is_file()}
 write("preserved-review-artifacts-before.json",artifacts)
 write("skills.json",{s.name:{"sha256":sha((s/"SKILL.md").read_bytes()),"mirrorMatches":(s/"SKILL.md").read_bytes()==(ROOT/".github/skills"/s.name/"SKILL.md").read_bytes()} for s in (ROOT/".agents/skills").iterdir() if (s/"SKILL.md").is_file()})
 print(json.dumps({"identity":b,"preservedSources":len(actual),"preservedArtifacts":len(artifacts)},indent=2))
def scan():
 for d,ds,fs in os.walk(ROOT):
  ds[:]=sorted(s for s in ds if s not in SKIP and (Path(d)/s)!=OUT and not (Path(d)/s).is_symlink())
  for n in sorted(fs):
   p=Path(d)/n
   if p.is_symlink() or n.startswith(".env") or re.search(r"(^|[._-])(secrets?|credentials?)([._-]|$)",n,re.I):continue
   suffix=p.suffix.lower()
   if suffix not in TEXT and suffix!=".zip":continue
   rel=str(p.relative_to(ROOT));size=p.stat().st_size
   if size>60000000:
    gaps.append({"path":rel,"bytes":size,"reason":"direct text/archive exceeds 60MB bound"});continue
   data=p.read_bytes();h=sha(data)
   inventory.append({"path":rel,"bytes":size,"sha256":h,"kind":"zip" if suffix==".zip" else "text"})
   if suffix==".zip":archive(data,rel)
   else:text(data,rel)
 write("searched-files.json",inventory);write("archive-inventory.json",archives)
 write("matching-evidence.json",list(texts.values()));write("search-limitations.json",gaps)
 print(json.dumps({"files":len(inventory),"archives":len(archives),"uniqueMatchingInputs":len(texts),"gaps":gaps,
 "priorityDocuments":[{"sha256":v["sha256"],"aliases":v["aliases"][:4],"hits":len(v["hits"])} for v in texts.values()
 if any(re.search(r"(^|[/!_ -])(A10|A20|A21)([/!_. -]|$)|Owner.Decision.Register|AUTHORITATIVE_LOADER_CONTRACT",p,re.I) for p in v["aliases"])]},indent=2))
def finish():
 before=json.loads((OUT/"baseline.json").read_text());after=identity();assert before==after
 sources=json.loads((OUT/"preserved-source-before.json").read_text())
 prior=json.loads((OUT/"preserved-review-artifacts-before.json").read_text())
 assert all(sha((ROOT/p).read_bytes())==h for p,h in sources.items())
 assert all(sha((ROOT/p).read_bytes())==h for p,h in prior.items())
 write("preservation.json",{"gitIdentityUnchanged":True,"unchangedSourceFiles":len(sources),"unchangedPriorReviewArtifacts":len(prior),"ending":after})
if __name__=="__main__": {"baseline":baseline,"scan":scan,"finish":finish}[sys.argv[1]]()
