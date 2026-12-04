// Static source validation only, not inventory regeneration or allocation approval.
import fs from 'node:fs';
import {RUNTIME_ALLOCATION_BINDINGS,runtimeAllocationProof} from '../../artifacts/rahal/lib/rawEvidence/persistence/runtimeAllocationProof.node.ts';
const p='artifacts/rahal/lib/rawEvidence/persistence/';
const sources=Object.fromEntries(Object.keys(RUNTIME_ALLOCATION_BINDINGS).map(n=>[n,fs.readFileSync(p+n,'utf8')]));
const result=runtimeAllocationProof(sources);
if(result.accountingComplete||result.inventoryComplete||result.maximumEngineBytes!==null)throw Error('UNSUPPORTED_APPROVAL');
console.log(JSON.stringify({sourceBindings:result.bindings.length,validatedSemanticConnections:result.sites.length,
 accountingComplete:result.accountingComplete,inventoryRegenerated:false,scope:'Existing current source connections only'}));
