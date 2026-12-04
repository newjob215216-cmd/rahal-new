"""Refresh hash FACTS in retained development rows. No inventory or approval generation."""
from pathlib import Path
import re,hashlib,json
out=Path(__file__).resolve().parent
old=Path("generated-artifacts/p212-u2-continuous-20261129/source-catalog-final.h")
rows=[];changes=[]
def update(m):
 ident,path,prior=m.groups();p=Path(path)
 if not p.is_file():raise RuntimeError("Missing retained binding input: "+path)
 actual=hashlib.sha256(p.read_bytes()).hexdigest()
 rows.append({"id":ident,"path":path,"sha256":actual})
 if actual!=prior:changes.append({"id":ident,"path":path,"priorSHA256":prior,"sha256":actual})
 return '{"'+ident+'","'+path+'","'+actual+'"}'
text=re.sub(r'\{"([^"]+)","([^"]+)","([a-f0-9]{64})"\}',update,old.read_text())
assert rows and '#define R402_LOCAL_INVENTORY_REVIEWED 0' in text
canonical=json.dumps(rows,sort_keys=True,separators=(",",":")).encode()
aggregate=hashlib.sha256(canonical).hexdigest()
text=re.sub(r'(#define R402_BUILD_SOURCE_SHA ")[a-f0-9]{64}"',lambda m:m[1]+aggregate+'"',text)
text="/* CURRENT DEVELOPMENT HASH FACTS ONLY. Existing row identities retained.\n * Aggregate: SHA-256 of canonical rows JSON. NOT approval or qualification. */\n"+text
with (out/"current-source-catalog.h").open("x") as f:f.write(text)
with (out/"current-binding-receipt.json").open("x") as f:
 json.dump({"retainedHeader":str(old),"retainedSHA256":hashlib.sha256(old.read_bytes()).hexdigest(),
  "rows":rows,"changedRows":changes,"aggregateSHA256":aggregate,
  "inventoryReviewed":False,"allocationApproved":False,"qualification":False},f,indent=2)
print(json.dumps({"rows":len(rows),"changedRows":len(changes),"aggregateSHA256":aggregate,"inventoryReviewed":False}))
