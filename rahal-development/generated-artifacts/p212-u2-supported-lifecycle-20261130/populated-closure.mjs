import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {resourceProof34} from '../../artifacts/rahal/lib/rawEvidence/persistence/resourceProofA34.node.ts';
import * as payload from '../../artifacts/rahal/lib/rawEvidence/persistence/resourceCatalogProofA34.node.ts';
import {CATALOG_ALLOCATION_BINDINGS} from '../../artifacts/rahal/lib/rawEvidence/persistence/catalogAllocationProof.node.ts';
import {runtimeAllocationProof,RUNTIME_ALLOCATION_BINDINGS} from '../../artifacts/rahal/lib/rawEvidence/persistence/runtimeAllocationProof.node.ts';
const p='artifacts/rahal/lib/rawEvidence/persistence/',out=path.dirname(new URL(import.meta.url).pathname);
const load=b=>Object.fromEntries(Object.keys(b).map(f=>[f,fs.readFileSync(p+f,'utf8')]));
const catalog=load(CATALOG_ALLOCATION_BINDINGS),runtime=load(RUNTIME_ALLOCATION_BINDINGS),
 completePayload=load({...payload.CATALOG_PAYLOAD_SOURCES34,...payload.PROCESS_PAYLOAD_SOURCES34,
  ...payload.READINESS_PAYLOAD_SOURCES34,...payload.COMPARATOR_PAYLOAD_SOURCES34,...payload.CURRENT_NATIVE_PAYLOAD_SOURCES34});
// A binding regression must refuse an absent or stale dependency, NOT silently
// select a historical/default model for a current connected Reader.
for(const [file,change] of [['nativeResourceBoundary.node.h',undefined],['catalogReaderA28.node.c','stale']]){
 const bad={...completePayload};if(change===undefined)delete bad[file];else bad[file]+=change;
 assert.throws(()=>payload.currentNativePayloadBinding34(bad),/A34_CATALOG_(SOURCE_INPUT|STALE_SOURCE_HASH)/);
}
const proof=resourceProof34(completePayload,catalog,runtime);
const model=runtimeAllocationProof(runtime);
const prior=JSON.parse(fs.readFileSync('generated-artifacts/p212-u2-producer-completion-20261130/RESOURCE_MATRIX.json'));
assert.deepEqual(model.sites.map(s=>s.site),prior.sites.map(s=>s.site));
assert.equal(proof.memory.terms.length,28);
fs.writeFileSync(out+'/current-resource-and-catalog-closure.json',JSON.stringify({
 model,proof,populatedSourceGroups:{payload:Object.keys(completePayload),catalog:Object.keys(catalog),runtime:Object.keys(runtime)},
 currentNativeBinding:payload.currentNativePayloadBinding34(completePayload),bindingNegativeRegressions:2,
 semanticIdentitiesPreserved:true,accountingComplete:false,qualification:false},null,2),{flag:'wx'});
console.log(JSON.stringify({sites:model.sites.length,terms:proof.memory.terms.length,
 payloadInputs:Object.keys(completePayload).length,currentNativeDependencies:12,bindingRegressions:2,qualification:false}));
