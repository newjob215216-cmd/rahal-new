"""CURRENT input facts only. Preserve every retained row; append native
adapter dependencies. Never approve a site, allocator or physical maximum."""
from pathlib import Path
import re,hashlib,json
out=Path(__file__).resolve().parent
old=Path("generated-artifacts/p212-u2-continuous-20261129/source-catalog-final.h")
rows=[];changes=[]
def update(m):
 ident,path,prior=m.groups()
 actual=hashlib.sha256(Path(path).read_bytes()).hexdigest()
 rows.append({"id":ident,"path":path,"sha256":actual})
 if actual!=prior:changes.append({"id":ident,"path":path,"priorSHA256":prior,"sha256":actual})
 return '{"'+ident+'","'+path+'","'+actual+'"}'
text=re.sub(r'\{"([^"]+)","([^"]+)","([a-f0-9]{64})"\}',update,old.read_text())
base=Path("artifacts/rahal/lib/rawEvidence/persistence")
for ident,file in re.findall(r'TERM40\("([^"]+)","([^"]+)"',(base/"sourcePolicyA40.node.h").read_text()):
 if any(r["id"]==ident for r in rows):continue
 path=base/file;rows.append({"id":ident,"path":str(path),"sha256":hashlib.sha256(path.read_bytes()).hexdigest()})
assert len(rows)==43
text=re.sub(r'(r402_source_bindings\[\]=\{).*?(\n\};)',
 lambda m:m[1]+"\n"+",\n".join('{"'+r["id"]+'","'+r["path"]+'","'+r["sha256"]+'"}' for r in rows)+m[2],
 text,flags=re.S)
aggregate=hashlib.sha256(json.dumps(rows,sort_keys=True,separators=(",",":")).encode()).hexdigest()
text=re.sub(r'(#define R402_BUILD_SOURCE_SHA ")[a-f0-9]{64}"',lambda m:m[1]+aggregate+'"',text)
assert "#define R402_LOCAL_INVENTORY_REVIEWED 0" in text
(out/"current-source-catalog.h").write_text("/* CURRENT HASH FACTS, NOT APPROVAL OR QUALIFICATION. */\n"+text)
(out/"current-binding-receipt.json").write_text(json.dumps({
 "retainedHeader":str(old),"retainedSHA256":hashlib.sha256(old.read_bytes()).hexdigest(),
 "rows":rows,"changedRows":changes,"aggregateSHA256":aggregate,"inventoryReviewed":False,
 "allocationApproved":False,"qualification":False},indent=2))
print(json.dumps({"currentRows":len(rows),"retainedRows":40,"aggregateSHA256":aggregate,"inventoryReviewed":False}))
