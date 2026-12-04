import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {resourceProof34} from '../../../artifacts/rahal/lib/rawEvidence/persistence/resourceProofA34.node.ts';
import * as payload from '../../../artifacts/rahal/lib/rawEvidence/persistence/resourceCatalogProofA34.node.ts';
import {runtimeAllocationProof,RUNTIME_ALLOCATION_BINDINGS} from '../../../artifacts/rahal/lib/rawEvidence/persistence/runtimeAllocationProof.node.ts';
import {catalogAllocationProof,CATALOG_ALLOCATION_BINDINGS} from '../../../artifacts/rahal/lib/rawEvidence/persistence/catalogAllocationProof.node.ts';
const p='artifacts/rahal/lib/rawEvidence/persistence/';
const read=bindings=>Object.fromEntries(Object.keys(bindings).map(n=>[n,fs.readFileSync(p+n,'utf8')]));
const runtime=runtimeAllocationProof(read(RUNTIME_ALLOCATION_BINDINGS));
const catalog=catalogAllocationProof(read(CATALOG_ALLOCATION_BINDINGS));
const allPayload=read({...payload.CATALOG_PAYLOAD_SOURCES34,...payload.PROCESS_PAYLOAD_SOURCES34,
 ...payload.READINESS_PAYLOAD_SOURCES34,...payload.COMPARATOR_PAYLOAD_SOURCES34,...payload.CURRENT_NATIVE_PAYLOAD_SOURCES34});
const proof=resourceProof34(allPayload,read(CATALOG_ALLOCATION_BINDINGS),read(RUNTIME_ALLOCATION_BINDINGS));
assert.equal(runtime.sites.length,130);
// Fingerprint of the already accepted 130 IDs, not a replacement inventory.
assert.equal(createHash('sha256').update(JSON.stringify(runtime.sites.map(s=>s.site))).digest('hex'),
 '1830d9df6279bd5f45876cd4c6327e5b9bf3a57c26661b6a7784e1e6d65bc5cf');
assert.equal(proof.memory.terms.length,28);
assert.equal(runtime.inventoryComplete,false);
fs.writeFileSync(path.join(process.env.RAHAL_P212_EVIDENCE_DIR,'source-model.json'),
 JSON.stringify({runtime,catalog,proof,qualification:false,U2:'OPEN'},null,2),{flag:'wx'});
console.log(JSON.stringify({sites:runtime.sites.length,terms:proof.memory.terms.length,
 inventoryComplete:false,physicalAccountingComplete:false}));
