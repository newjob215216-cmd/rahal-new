import {readFileSync} from 'node:fs';
import {resourceProof34,CATALOG_PAYLOAD_SOURCES34} from '../../artifacts/rahal/lib/rawEvidence/persistence/resourceProofA34.node.ts';
import {PROCESS_PAYLOAD_SOURCES34,READINESS_PAYLOAD_SOURCES34} from '../../artifacts/rahal/lib/rawEvidence/persistence/resourceCatalogProofA34.node.ts';
import {requireA22MemoryAdmission} from '../../artifacts/rahal/lib/rawEvidence/persistence/inspectionMemory.node.ts';
const sources=Object.fromEntries(Object.keys({...CATALOG_PAYLOAD_SOURCES34,...PROCESS_PAYLOAD_SOURCES34,...READINESS_PAYLOAD_SOURCES34}).map(file=>
  [file,readFileSync(new URL('../../artifacts/rahal/lib/rawEvidence/persistence/'+file,import.meta.url),'utf8')]));
const proof=resourceProof34(sources);
let refusal;
try{requireA22MemoryAdmission(Number.MAX_SAFE_INTEGER);throw Error('UNEXPECTED_ADMISSION');}
catch(error){if(!String(error).includes('MAXIMUM_LIVE_UNPROVED'))throw error;refusal=String(error);}
console.log(JSON.stringify({catalogReaderPayload:proof.catalogReaderPayload,wholeEngineMaximum:proof.memory.maximumBytes,
  accountingComplete:proof.accountingComplete,A22Refusal:refusal},null,2));
