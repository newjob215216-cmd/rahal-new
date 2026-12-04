"""Close explicit archive limits and identify original PDF provenance read-only."""
import json, subprocess, zipfile, tarfile, hashlib
from pathlib import Path
import recover as r
archives=json.loads((r.OUT/"archive-inventory.json").read_text())
files=json.loads((r.OUT/"searched-files.json").read_text())
gaps=json.loads((r.OUT/"search-limitations.json").read_text())
known={f["sha256"] for f in files}
known.update(e["sha256"] for a in archives for e in a["entries"] if "sha256" in e)
supp=[]; matches=[]
def search(data,ref):
 h=r.sha(data)
 if h in known:return
 known.add(h)
 p=subprocess.run(["rg","--no-config","--word-regexp","-n","-i","-F","-o","-f",str(r.OUT/"search-terms.txt"),"--color","never"],input=data,capture_output=True)
 assert p.returncode in (0,1),(p.returncode,p.stderr)
 if p.returncode:
  return
 lines=data.decode("utf8",errors="replace").splitlines()
 ns=sorted({int(v.partition(":")[0]) for v in p.stdout.decode().splitlines()})
 matches.append({"path":ref,"sha256":h,"hits":[{"line":n,"text":lines[n-1][:2500]} for n in ns]})
direct=[v for v in gaps if "!" not in v["path"]]
for v in direct:
 p=r.ROOT/v["path"];data=p.read_bytes();h=r.sha(data)
 if any(a["sha256"]==h for a in supp):
  supp.append({"path":v["path"],"sha256":h,"duplicateOf":next(a["path"] for a in supp if a["sha256"]==h)})
  continue
 a={"path":v["path"],"sha256":h,"bytes":len(data),"entries":[]};supp.append(a)
 with zipfile.ZipFile(p) as z:
  for i in z.infolist():
   if i.is_dir():continue
   e={"path":i.filename,"bytes":i.file_size,"crc32":f"{i.CRC:08x}"};a["entries"].append(e)
   if Path(i.filename).suffix.lower() in r.TEXT:
    b=z.read(i);e["sha256"]=r.sha(b);search(b,v["path"]+"!"+i.filename)
   elif i.filename.endswith(".zip"):
    b=z.read(i);e["sha256"]=r.sha(b)
    assert any(o["sha256"]==e["sha256"] for o in archives),("unsearched nested zip",i.filename)
resolved=[]
for g in gaps:
 if "!" not in g["path"]:
  resolved.append({"original":g,"resolution":"Supplemental full entry index and deduplicated text search","sha256":next(a["sha256"] for a in supp if a["path"]==g["path"])})
  continue
 parent,name=g["path"].rsplit("!",1)
 a=next(a for a in archives if a["path"]==parent)
 e=next(e for e in a["entries"] if e["path"]==name)
 same=[o["path"] for o in archives if o["sha256"]==e["sha256"]]
 assert same,(g,e)
 resolved.append({"original":g,"resolution":"Byte-identical nested archive independently indexed and searched at another path","sha256":e["sha256"],"searchedCopies":same[:4]})
pdf=[]
for a in archives:
 if "!" in a["path"]:continue
 es=[e for e in a["entries"] if e["path"].endswith(".pdf")]
 if not es:continue
 with zipfile.ZipFile(r.ROOT/a["path"]) as z:
  for e in es:
   b=z.read(e["path"]);name=Path(e["path"]).name
   local=r.ROOT/"generated-artifacts/p212-readiness-audit-20261126/authority"/name
   pdf.append({"archive":a["path"],"archiveSha256":a["sha256"],"entry":e["path"],
    "sha256":r.sha(b),"bytes":len(b),"canonicalExtractSourceIdentical":local.is_file() and local.read_bytes()==b})
extracts=[]
for p in (r.ROOT/"generated-artifacts/p212-readiness-audit-20261126/authority").glob("*.pdf"):
 o=subprocess.run(["pdftotext","-layout",str(p),"-"],capture_output=True)
 existing=p.with_suffix(".txt")
 extracts.append({"pdf":str(p.relative_to(r.ROOT)),"pdfSha256":r.sha(p.read_bytes()),
 "extractionCommand":["pdftotext","-layout",str(p.relative_to(r.ROOT)),"-"],
 "textSha256":r.sha(o.stdout),"existingTextSha256":r.sha(existing.read_bytes()),
 "identical":o.stdout==existing.read_bytes(),"exit":o.returncode})
tar=r.ROOT/".rahal-transfer/rahal-probe-only-linux-x64.tar.gz"
ts={"path":str(tar.relative_to(r.ROOT)),"sha256":r.sha(tar.read_bytes()),"entries":[]}
with tarfile.open(tar,"r:gz") as t:
 for i in t:
  ts["entries"].append({"path":i.name,"bytes":i.size,"type":str(i.type)})
  if i.isfile() and Path(i.name).suffix.lower() in r.TEXT:
   b=t.extractfile(i).read();search(b,ts["path"]+"!"+i.name)
r.write("supplemental-archives.json",supp);r.write("supplemental-matches.json",matches)
r.write("resolved-search-limits.json",resolved);r.write("pdf-provenance.json",pdf)
r.write("pdf-text-verification.json",extracts);r.write("runtime-tar-inventory.json",ts)
print(json.dumps({"supplementalArchives":len(supp),"newMatchingInputs":len(matches),"closedLimits":len(resolved),
 "pdfOccurrences":len(pdf),"pdfExtractionVerification":extracts,"tarEntries":len(ts["entries"])},indent=2))
