"""Lossless metadata deduplication to satisfy the actual Library size limit."""
import json,zipfile,hashlib
from pathlib import Path
root=Path(__file__).resolve().parent
source=root/"complete-delivery-final/RAHAL_P2.12_U2_ENGINEERING_INTEGRATION_SOURCE_AND_CHANGE_PACKAGE.zip"
out=root/"complete-delivery-upload";out.mkdir(exist_ok=False)
target=out/source.name;members={};refs={};seen={}
with zipfile.ZipFile(source) as original,zipfile.ZipFile(target,"x",zipfile.ZIP_DEFLATED,compresslevel=9) as z:
 old=json.loads(original.read("MEMBER_SHA256.json"))
 for name in original.namelist():
  if name=="MEMBER_SHA256.json":continue
  meta=old[name];key=(meta["bytes"],meta["sha256"])
  # Preserve every complete/changed source and before-image at its direct path;
  # also preserve ALL command stdout/stderr/dependency/stack reports directly.
  duplicate=name.startswith("raw-evidence/") and key in seen and not name.endswith((".stdout",".stderr",".d",".su"))
  if duplicate:
   refs[name]={"identicalMember":seen[key],**meta};continue
  data=original.read(name);assert hashlib.sha256(data).hexdigest()==meta["sha256"]
  z.writestr(name,data);members[name]=meta;seen.setdefault(key,name)
 extra={
 "RAW_EVIDENCE_CONTENT_REFERENCES.json":json.dumps(refs,indent=2).encode(),
 "ATTACHMENT_LIMIT_AND_REPACK.json":json.dumps({
  "firstAttachmentAttempt":{"status":"TOO_LARGE","bytes":106263539,"limit":104857600,
   "sha256":"13f71fc2893d1b4e7d8bd3d70e1772e50c3805001bd560b01208368d08e5734b"},
  "repack":"Lossless deduplication of identical raw metadata/source copies; all source, before-images, diffs and raw command stdout/stderr remain directly present.",
  "recoverOriginalMember":"For each RAW_EVIDENCE_CONTENT_REFERENCES key, copy the named identicalMember bytes; verify its recorded bytes/SHA256.",
  "removedUniqueContent":False},indent=2).encode()}
 for name,data in extra.items():
  z.writestr(name,data);members[name]={"bytes":len(data),"sha256":hashlib.sha256(data).hexdigest()}
 z.writestr("MEMBER_SHA256.json",json.dumps(members,indent=2,sort_keys=True))
with zipfile.ZipFile(target) as z:
 assert z.testzip() is None
 for name,meta in members.items():
  data=z.read(name);assert len(data)==meta["bytes"] and hashlib.sha256(data).hexdigest()==meta["sha256"]
 for name,meta in refs.items():
  data=z.read(meta["identicalMember"]);assert len(data)==meta["bytes"] and hashlib.sha256(data).hexdigest()==meta["sha256"]
assert target.stat().st_size<=104857600
facts={"file":str(target),"bytes":target.stat().st_size,"sha256":hashlib.sha256(target.read_bytes()).hexdigest(),
 "uniqueMembers":len(members)+1,"identicalMetadataReferences":len(refs),"allOriginalBytesRecoverable":True,
 "completeSourceFiles":4884,"changedSourceFiles":25,"beforeImages":15,"newFiles":10}
with (out/"DELIVERY.json").open("x") as f:json.dump(facts,f,indent=2)
print(json.dumps(facts,indent=2))
