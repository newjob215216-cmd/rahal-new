from pathlib import Path
import json,hashlib,re,shutil,subprocess
out=Path(__file__).resolve().parent
sha=lambda p:hashlib.sha256(Path(p).read_bytes()).hexdigest()
deps={}
for name in ("guardian","reader","lease","producers"):
 text=(out/(name+"-final.d")).read_text().partition(":")[2].replace("\\\n"," ")
 paths=text.split()
 deps[name]={p:{"sha256":sha(p),"bytes":Path(p).stat().st_size} for p in paths}
with (out/"native-current-inputs.json").open("x") as f:json.dump(deps,f,indent=2)
sdk=Path("generated-artifacts/p212-a34/sqlite-sdk/sqlite3ext.h");text=sdk.read_text()
body=text[text.index("struct sqlite3_api_routines"):];body=body[:body.index("\n};")+3]
members=re.findall(r'\([^()\n]*\*\s*(\w+)\)\s*\(',body)
assert "db_config" in members and "config" not in members
with (out/"same-engine-hook-source-evidence-corrected.json").open("x") as f:
 json.dump({"supersedes":"Only the db_config boolean in historical-initial-sdk-evidence.json; current pipeline already corrected",
  "reason":"Original literal matcher missed SQLITE_CDECL. Current parser and full actual declaration agree; original evidence preserved",
  "sdk":str(sdk),"sha256":sha(sdk),"apiMembers":members,
  "connectionConfigEntry":True,"globalAllocatorConfigEntry":False,
  "actualDeclarations":[{"line":i+1,"text":s} for i,s in enumerate(text.splitlines()) if "*db_config)" in s],
  "sourceReferences":"same-engine-hook-source-evidence.json",
  "scope":"Static declarations in retained development SDK, not actual frozen-runtime qualification",
  "unchangedConclusion":"Extension registration on an already open connection is too late for process-global allocator installation; no safe pre-initialization hook or source-bound Owner allocator grant established here."
 },f,indent=2)
tool=Path(shutil.which("cc")).resolve()
with (out/"compiler-identity.json").open("x") as f:
 json.dump({"compiler":str(tool),"sha256":sha(tool),
  "version":subprocess.check_output(["cc","--version"],text=True),
  "architecture":subprocess.check_output(["uname","-m"],text=True).strip(),
  "actualNativeGuardianOrOwnerEntryLaunches":0,"sqliteOpensThisWave":0,
  "runtimeNote":"JS development Node identity is in typescript-stable.json; frozen Node SDK headers are compilation inputs, not proof of a frozen-runtime load"
 },f,indent=2)
print(json.dumps({"nativeTargets":len(deps),"db_configDeclarationVerified":True,"globalAllocatorConfigEntry":False}))
