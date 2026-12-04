import fs from 'node:fs';
import path from 'node:path';
import {runtimeAllocationProof,RUNTIME_ALLOCATION_BINDINGS} from '../../artifacts/rahal/lib/rawEvidence/persistence/runtimeAllocationProof.node.ts';
import {catalogAllocationProof,CATALOG_ALLOCATION_BINDINGS} from '../../artifacts/rahal/lib/rawEvidence/persistence/catalogAllocationProof.node.ts';
const out=path.dirname(new URL(import.meta.url).pathname),base='artifacts/rahal/lib/rawEvidence/persistence/';
const source=bindings=>Object.fromEntries(Object.keys(bindings).map(f=>[f,fs.readFileSync(base+f,'utf8')]));
const runtime=runtimeAllocationProof(source(RUNTIME_ALLOCATION_BINDINGS));
const catalog=catalogAllocationProof(source(CATALOG_ALLOCATION_BINDINGS));
fs.writeFileSync(out+'/current-semantic-proof.json',JSON.stringify({runtime,catalog},null,2),{flag:'wx'});
console.log(JSON.stringify({runtimeKeys:Object.keys(runtime),catalogKeys:Object.keys(catalog),
 runtimeSourceInputs:Object.keys(RUNTIME_ALLOCATION_BINDINGS).length,
 catalogSourceInputs:Object.keys(CATALOG_ALLOCATION_BINDINGS).length}));
