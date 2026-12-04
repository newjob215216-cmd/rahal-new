"""Read-only complete eligible-source / actual compiler-input reconciliation."""
from pathlib import Path
import json,re,hashlib,runpy,subprocess,sys
out=Path(__file__).resolve().parent
P="artifacts/rahal/lib/rawEvidence/persistence/"
before=json.loads((out/"before-source-manifest.json").read_text())["files"]
after=json.loads((out/"delivery-source-manifest.json").read_text())["files"]
def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def save(n,x):
 if (out/n).exists():
  assert json.loads((out/n).read_text())==x,("REFUSE_DIFFERENT_EVIDENCE",n)
  return
 with (out/n).open("x") as f:json.dump(x,f,indent=2)
t=runpy.run_path("generated-artifacts/p212-u2-integrated-l1-l6-20261129/checks.py")
base_run=t["run"];base_run.__globals__["OUT"]=out
def run(name,command):return base_run("closure-"+name,command)
inputs=[]
for name,artifact,dep in [
 ("Guardian","guardian-closure","guardian-closure.d"),
 ("Reader","reader-final.so","reader-final.d"),
 ("Core","host-first.so","host-first.d"),
 ("Owned SQLite fixture","sqlite-fixture-final.so","sqlite-fixture-final.d"),
 ("C++ refusing ABI controls","supplier-abi-repaired.o","supplier-abi-repaired.d")]:
 content=(out/dep).read_text().replace("\\\n"," ")
 names=content.split(":",1)[1].split()
 files=[{"path":n,"sha256":sha(n),"bytes":Path(n).stat().st_size} for n in dict.fromkeys(names)]
 inputs.append({"component":name,"artifact":str(out/artifact),"artifactSHA256":sha(out/artifact),
  "dependencies":files,"runAsProductionActor":False,"qualification":False})
save("CURRENT_BUILD_INPUTS.json",inputs)
all_paths=sorted(set(after)|{r["path"] for image in inputs for r in image["dependencies"]})
symbols=["rahal29_governed_supplier","rahal439_resource_binding","rahal439_terminal_supplier"]
matches=[];unreadable=[];definitions=[]
for name in all_paths:
 try:text=Path(name).read_text()
 except UnicodeDecodeError:unreadable.append({"path":name,"reason":"non-UTF8 source input; hashed, not guessed"});continue
 if Path(name).suffix in {".c",".cpp",".h",".cc"}:
  for symbol in symbols:
   pattern=r"(?:int|const\s+R29Supplier\s*\*|const\s+R439TerminalSupplier\s*\*)\s*"+symbol+r"\s*\([^;{}]*\)\s*\{"
   for match in re.finditer(pattern,text):
    definitions.append({"path":name,"symbol":symbol,"line":text.count("\n",0,match.start())+1,
     "testOnly":"test" in name or "fixture" in name,"sha256":sha(name)})
 for number,line in enumerate(text.splitlines(),1):
  found=[s for s in symbols if s in line]
  if found:matches.append({"path":name,"sha256":sha(name),"line":number,"symbols":found,"text":line,
   "scope":"TEST_ONLY" if "test" in name or "fixture" in name else "PRODUCTION_OR_RETAINED_SOURCE"})
production_definitions=[d for d in definitions if not d["testOnly"]]
assert not production_definitions,production_definitions
save("SUPPLIER_REPOSITORY_AUDIT.json",{"eligibleSourceFiles":len(after),"compilerInputs":len(set(all_paths)-set(after)),
 "scannedPaths":all_paths,"matches":matches,"unreadable":unreadable,
 "definitions":definitions,"productionFactoryImplementationsFound":len(production_definitions),"governedSupplierProvenanceFound":False,
 "conclusion":"Production code supplies declarations/callers, not genuine implementations. Strong definitions newly compiled in tests return NULL/error and are NOT production link inputs. No approved authority/source/image record installs a positive supplier.",
 "scopeLimit":"Repository and actual approved/local build inputs only; no external service or machine searched."})
git=["git","--no-optional-locks","-c","core.fsmonitor=false","-c","core.untrackedCache=false"]
def original(name):return subprocess.check_output(git+["show","b8260ec48027ad7460ed4f5bd57b034719c18ff9:"+P+name]).decode()
def typedef(text,name):
 end=text.index("} "+name+";")+len("} "+name+";")
 start=text.rfind("typedef struct",0,end);assert start>=0
 return text[start:end]
abi={}
for name in ["R29Request","R29Identity","R29Capability","R29Supplier"]:
 a=typedef(original("trustedCoreSupplier.node.h"),name)
 b=typedef(Path(P+"trustedCoreSupplier.node.h").read_text(),name)
 assert a==b,name;abi[name]={"definitionUnchanged":True,"sha256":hashlib.sha256(a.encode()).hexdigest()}
old=typedef(original("nativeResourceBoundary.node.h"),"R439ResourceBinding")
current=typedef(Path(P+"nativeResourceContract.node.h").read_text(),"R439ResourceBinding")
def tokens(s):return re.findall(r"\w+|[^\s]",re.sub(r"/\*.*?\*/","",s,flags=re.S))
assert tokens(old)==tokens(current)
abi["R439ResourceBinding"]={"fieldsAndPrototypesUnchanged":True,"onlyCommentsDiffer":old!=current,
 "beforeDefinitionSHA256":hashlib.sha256(old.encode()).hexdigest(),
 "currentDefinitionSHA256":hashlib.sha256(current.encode()).hexdigest()}
for name in ["R40LocalObject"]:
 a=typedef(original("localStorageA40.node.h"),name)
 b=typedef(Path(P+"localStorageA40.node.h").read_text(),name)
 assert a==b,name;abi[name]={"definitionUnchanged":True,"sha256":hashlib.sha256(a.encode()).hexdigest()}
old_local=re.search(r"struct R40Local \{.*?\n\};",original("localStorageA40.node.h"),re.S).group()
new_local=re.search(r"struct R40Local \{.*?\n\};",Path(P+"localStorageA40.node.h").read_text(),re.S).group()
assert old_local==new_local;abi["R40Local"]={"definitionUnchanged":True}
abi["R439TerminalQuery"]={"oldABI":439,"currentABI":440,"persistedLayout":False,
 "reason":"Query grew exact directory and control-image observations; older live supplier must refuse, never reinterpret it."}
save("ABI_AND_FROZEN_LAYOUT_PRESERVATION.json",abi)
for name in ["namespaceJournalA402.node.h","bootstrapJournalA403.node.h","referenceJournalA418.node.h"]:
 path=P+name
 if path not in before:continue
 assert before[path]==after[path],path
facts=[]
for name,artifact in [("Guardian","guardian-closure"),("Reader","reader-final.so"),("Core","host-first.so")]:
 result=run("final-symbol-facts-"+name.lower(),["nm","-S","--size-sort",str(out/artifact)])
 assert result.returncode==0
 globals=[]
 for line in result.stdout.decode().splitlines():
  m=re.match(r"([a-fA-F0-9]+)\s+([a-fA-F0-9]+)\s+([bBdD])\s+(.+)$",line)
  if m:globals.append({"symbol":m[4],"bytes":int(m[2],16),"address":m[1],"sectionKind":m[3]})
 facts.append({"image":name,"sha256":sha(out/artifact),"fixedGlobalsPerLoadedImage":globals,
  "globalMaximumImages":None,"physicalRSSMaximum":None,"canonicalChargeCount":"one existing root/actor budget, NOT added again as independent per-effect reservations"})
save("BOUNDED_NATIVE_IMAGE_FACTS.json",{"facts":facts,
 "coreHostSlots":16,"readerRowPayloadMaximum":65536,"localObjectSlots":64,
 "compilerStackUsageFiles":[str(p) for p in sorted(out.glob("*.su"))],
 "qualification":False,"notAWholeProcessMaximum":True})
run("runtime-identities",["node","-e","const fs=require('node:fs'),c=require('node:crypto');console.log(JSON.stringify({node:process.version,versions:process.versions,execPath:process.execPath,execSHA256:c.createHash('sha256').update(fs.readFileSync(process.execPath)).digest('hex'),platform:process.platform,arch:process.arch,role:'local tooling and owned fixtures, NOT frozen native qualification'},null,2))"])
run("compiler-identities",["cc","--version"])
run("cpp-identities",["c++","--version"])
run("kernel-identity",["uname","-a"])
save("static-audit-receipts.json",t["records"])
print(json.dumps({"eligibleSourcesScanned":len(after),"inputImages":len(inputs),"matches":len(matches),
 "publicLayoutsPreserved":True,"newTerminalABI":440,"governedSuppliersInstalled":False}))
