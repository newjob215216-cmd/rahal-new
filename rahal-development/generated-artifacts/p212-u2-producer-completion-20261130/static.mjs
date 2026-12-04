import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {runtimeAllocationProof,RUNTIME_ALLOCATION_BINDINGS} from '../../artifacts/rahal/lib/rawEvidence/persistence/runtimeAllocationProof.node.ts';
import {CATALOG_ALLOCATION_BINDINGS} from '../../artifacts/rahal/lib/rawEvidence/persistence/catalogAllocationProof.node.ts';
import {resourceProof34} from '../../artifacts/rahal/lib/rawEvidence/persistence/resourceProofA34.node.ts';
const p='artifacts/rahal/lib/rawEvidence/persistence/',out=path.dirname(new URL(import.meta.url).pathname);
const load=b=>Object.fromEntries(Object.keys(b).map(n=>[n,fs.readFileSync(p+n,'utf8')]));
const runtime=load(RUNTIME_ALLOCATION_BINDINGS),catalog=load(CATALOG_ALLOCATION_BINDINGS);
const proof=resourceProof34(undefined,catalog,runtime),model=runtimeAllocationProof(runtime);
const old=JSON.parse(fs.readFileSync('generated-artifacts/p212-u2-local-construction-20261129/RESOURCE_MATRIX.json','utf8'));
assert.deepEqual(model.sites.map(s=>s.site),old.sites.map(s=>s.site));
assert.equal(model.sites.length,130);
fs.writeFileSync(out+'/current-resource-and-catalog'+(process.argv[2]??'')+'.json',JSON.stringify({model,proof},null,2),{flag:'wx'});
console.log(JSON.stringify({semanticSites:130,identitiesPreserved:true,inputs:Object.keys(runtime).length,
 memoryTerms:proof.memory.terms.length,catalogInputs:Object.keys(catalog).length,
 accountingComplete:false,qualification:false}));
