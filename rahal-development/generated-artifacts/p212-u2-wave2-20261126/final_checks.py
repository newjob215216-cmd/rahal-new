from evidence_wave2 import R,O,run,js,sha
import re
import json
P=R/"artifacts/rahal/lib/rawEvidence/persistence"
code="""import fs from 'node:fs';
import {inventory402,bindingHeader402} from './scripts/p212/allocation-inventory-a402.mjs';
const r=inventory402(),o='generated-artifacts/p212-u2-wave2-20261126/';
fs.writeFileSync(o+'final-allocation-inventory.json',JSON.stringify(r,null,2)+'\\n',{flag:'wx'});
fs.writeFileSync(o+'final-source-bindings.h',bindingHeader402(r)
 .replace('r402_source_bindings[]=','r402_source_bindings[] __attribute__((unused))=')
 .replace('r403_all_sources[]=','r403_all_sources[] __attribute__((unused))='),{flag:'wx'});
console.log(JSON.stringify({sourceSHA256:r.sourceSHA256,sites:r.sites.length,terms:r.bindings.length,
 reviewed:r.sites.filter(s=>s.reviewed).length,errors:r.errors}));
"""
run("final-source-binding",["node","--input-type=module","-e",code])
flags=["cc","-std=c11","-O2","-Wall","-Wextra","-Werror","-mtls-dialect=gnu",
 "-I",str(R/"generated-artifacts/p212-a34/sqlite-sdk"),
 "-I",str(R/"generated-artifacts/p212-a33/runtime-recovery-public-verifier/headers/node-v26.13.0/include/node"),
 '-DRAHAL_SOURCE_BINDING_HEADER="'+str(O/"final-source-bindings.h")+'"']
def closure(file,seen=None):
 seen=set() if seen is None else seen
 if file in seen:return seen
 seen.add(file)
 for name in re.findall(r'^\s*#include "([^"]+)"',file.read_text(),re.M):
  child=file.parent/name
  if child.is_file():closure(child,seen)
 return seen
changed={"resourceAdmissionA39.node.h","resourceEnvelopeA40.node.h","localMetadataA422.node.h",
 "metadataLifecycleWave2.node.h","guardianSharedA420.node.h","inspectionGuardianA27.node.c"}
builds=[]
for source in sorted(P.glob("*.c")):
 if ".test." in source.name:continue
 inputs=closure(source)
 if not changed.intersection(p.name for p in inputs):continue
 # Compile production translation units only. Link Guardian for parity with
 # its retained build, but NEVER run it or load any compiled native image.
 target=O/("final-"+source.stem+(".elf" if source.name=="inspectionGuardianA27.node.c" else ".o"))
 extra=["-o",str(target),"-ldl"] if target.suffix==".elf" else ["-fPIC","-c","-o",str(target)]
 run("final-native-"+source.stem,flags+[str(source)]+extra)
 builds.append({"source":source.name,"output":target.name,"sha256":sha(target.read_bytes()),
   "executed":False,"inputs":{str(p.relative_to(R)):sha(p.read_bytes()) for p in sorted(inputs)}})
js("final-native-builds.json",builds)
run("final-model-build",flags+[str(P/"metadataLifecycleWave2.node.test.c"),"-o",str(O/"final-model"),"-ldl"])
run("final-model-tests",[str(O/"final-model")])
run("final-wiring-tests",["node","--experimental-strip-types","--test",str(P/"metadataWiringWave2.node.test.ts")])
run("changed-types",["node",str(O/"typecheck.mjs")])
sizes={}
for label,folder in (("before",O/"before-images"/P.relative_to(R)),("after",P)):
 projection=O/("layout-"+label+".c")
 projection.write_text('#define main unused_layout_main\n#include "inspectionGuardianA27.node.c"\n#undef main\n'
  'char layout_base[sizeof(R403NamespaceImage)];\nchar layout_hash[offsetof(R403NamespaceImage,sha)+1];\n'
  'char layout_object[sizeof(R40LocalObject)];\nchar layout_refs[sizeof(R418ReferenceImage)];\n'
  'char layout_legacy[sizeof(R420LegacyReferenceImage)];\nchar layout_metadata[sizeof(R422MetadataPool)];\n'
  'char layout_ledger[sizeof(R39Ledger)];\n')
 target=O/("layout-"+label+".o")
 run("layout-compile-"+label,flags+["-Wno-unused-function","-I",str(folder),"-c",str(projection),"-o",str(target)])
 run("layout-symbols-"+label,["nm","-S",str(target)])
 symbols=(O/("layout-symbols-"+label+".stdout")).read_text()
 sizes[label]={m[2]:int(m[1],16) for m in re.finditer(
  r"^[0-9a-f]+ ([0-9a-f]+) [A-Za-z] (layout_\w+)$",symbols,re.M)}
assert len(sizes["before"])==7
assert all(sizes["before"][k]==sizes["after"][k] for k in sizes["before"] if k!="layout_metadata"),sizes
js("layout-comparison.json",sizes)
run("final-diff-check",["git","--no-optional-locks","-c","core.fsmonitor=false","-c",
 "core.untrackedCache=false","-c","diff.autoRefreshIndex=false","diff","--check"])
run("compiler-identity",["cc","--version"])
print(json.dumps({"native_roots":len(builds),"layouts":sizes},indent=2))
