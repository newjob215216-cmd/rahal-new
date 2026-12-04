"""Package evidence only. Never execute candidate sources."""
from pathlib import Path
import hashlib,json,zipfile
OUT=Path(__file__).resolve().parent
def sha(b):return hashlib.sha256(b).hexdigest()
def read(n):return json.loads((OUT/n).read_text())
inventory=read("changed-file-inventory.json")
refs={r["path"]for r in read("70-reference-classification.json")}
refs|={r["path"]for r in read("support-reference-classification-complete.json")}
assert len(inventory)==27
for r in inventory:
 assert sha((OUT/"source"/r["path"]).read_bytes())==r["after_sha256"]
 if r["before_sha256"]is not None:
  assert sha((OUT/"before-images"/r["path"]).read_bytes())==r["before_sha256"]
members={}
for p in sorted(OUT.rglob("*")):
 if not p.is_file()or p.suffix==".zip"or"__pycache__"in p.parts:continue
 name=str(p.relative_to(OUT))
 if name in{"package-receipt.json","package-members.sha256","package.stdout","package.stderr"}:continue
 if name.startswith("before-images/")and name.removeprefix("before-images/")not in refs:continue
 if p.name.startswith("after-")or p.name in{"after.stdout","after.stderr","finish.stdout","finish.stderr"}:
  name="intermediate-attempt1/"+name
 assert name not in members,name
 members[name]=p.read_bytes()
members["package-members.sha256"]="".join(sha(data)+"  "+name+"\n"for name,data in sorted(members.items())).encode()
archive=OUT/"RAHAL_U2_RUNTIME_PIN_RECONCILIATION_SOURCE_AND_CHANGE_PACKAGE.zip"
with zipfile.ZipFile(archive,"x",compression=zipfile.ZIP_DEFLATED,compresslevel=9)as z:
 for name,data in sorted(members.items()):z.writestr(name,data)
with zipfile.ZipFile(archive)as z:
 assert z.testzip()is None
 assert set(z.namelist())==set(members)
 for name,data in members.items():assert z.read(name)==data,name
 assert len([n for n in z.namelist()if n.startswith("source/")])==27
receipt=dict(filePath=str(archive.relative_to(Path.cwd())),bytes=archive.stat().st_size,
 sha256=sha(archive.read_bytes()),members=len(members),changedSourceFiles=27,
 originalFilesWithLiteralChanges=24,newFiles=3,zipCRCAndEveryMemberVerified=True,
 sourceOnly=True,qualificationExecuted=False,published=False)
with(OUT/"package-receipt.json").open("x")as f:json.dump(receipt,f,indent=2);f.write("\n")
print(json.dumps(receipt,indent=2))
