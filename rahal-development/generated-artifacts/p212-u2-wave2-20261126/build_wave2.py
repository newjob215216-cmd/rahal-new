from evidence_wave2 import R,O,run,js,sha
import json
import re

P=R/"artifacts/rahal/lib/rawEvidence/persistence"
code="""import fs from 'node:fs';
import {inventory402,bindingHeader402} from './scripts/p212/allocation-inventory-a402.mjs';
const r=inventory402(),o='generated-artifacts/p212-u2-wave2-20261126/';
fs.writeFileSync(o+'current-allocation-inventory.json',JSON.stringify(r,null,2)+'\\n',{flag:'wx'});
fs.writeFileSync(o+'source-bindings.h',bindingHeader402(r)
 .replace('r402_source_bindings[]=','r402_source_bindings[] __attribute__((unused))=')
 .replace('r403_all_sources[]=','r403_all_sources[] __attribute__((unused))='),{flag:'wx'});
console.log(JSON.stringify({sourceSHA256:r.sourceSHA256,sites:r.sites.length,terms:r.bindings.length,
 reviewed:r.sites.filter(s=>s.reviewed).length,errors:r.errors}));
"""
run("current-source-binding",["node","--input-type=module","-e",code])
flags=["cc","-std=c11","-O2","-Wall","-Wextra","-Werror","-mtls-dialect=gnu",
 "-I",str(R/"generated-artifacts/p212-a34/sqlite-sdk"),
 "-I",str(R/"generated-artifacts/p212-a33/runtime-recovery-public-verifier/headers/node-v26.13.0/include/node"),
 '-DRAHAL_SOURCE_BINDING_HEADER="'+str(O/"source-bindings.h")+'"']
if __name__=="__main__":
 run("guardian-current-build",flags+[str(P/"inspectionGuardianA27.node.c"),"-o",str(O/"guardian-current.elf"),"-ldl"])
 run("metadata-model-build",flags+[str(P/"metadataLifecycleWave2.node.test.c"),"-o",str(O/"metadata-model"),"-ldl"])
 run("metadata-model-tests",[str(O/"metadata-model")])
 run("metadata-static-wiring-tests",["node","--experimental-strip-types","--test",str(P/"metadataWiringWave2.node.test.ts")])
