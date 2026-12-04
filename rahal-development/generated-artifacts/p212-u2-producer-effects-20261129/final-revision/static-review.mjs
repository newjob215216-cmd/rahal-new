import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {runtimeAllocationProof,RUNTIME_ALLOCATION_BINDINGS} from '../../../artifacts/rahal/lib/rawEvidence/persistence/runtimeAllocationProof.node.ts';
const out=path.dirname(new URL(import.meta.url).pathname),base='artifacts/rahal/lib/rawEvidence/persistence/';
const sources=Object.fromEntries(Object.keys(RUNTIME_ALLOCATION_BINDINGS).map(f=>[f,fs.readFileSync(base+f,'utf8')]));
const proof=runtimeAllocationProof(sources);
fs.writeFileSync(out+'/runtime-semantic-review.json',JSON.stringify(proof,null,2),{flag:'wx'});
const files=['catalogReaderA28.node.c','guardianRegistrationA413.node.h','sqliteEngineIdentityA407.node.h','privateConnectionA29.node.ts'];
const references=Object.fromEntries(files.map(f=>[base+f,{
 sha256:crypto.createHash('sha256').update(fs.readFileSync(base+f)).digest('hex'),
 matchingLines:fs.readFileSync(base+f,'utf8').split('\n').flatMap((line,i)=>
 /sqlite3_catalogreader28_init|sqlite3_vfs_find|sqlite3_config|DatabaseSync|loadExtension|:memory:/.test(line)?[{line:i+1,text:line}]:[])
}]));
const sdk='generated-artifacts/p212-a34/sqlite-sdk/sqlite3ext.h',text=fs.readFileSync(sdk,'utf8');
const api=text.slice(text.indexOf('struct sqlite3_api_routines'),text.indexOf('/*',text.indexOf('struct sqlite3_api_routines')+32));
references[sdk]={sha256:crypto.createHash('sha256').update(text).digest('hex'),
 globalAllocatorConfigEntry:/\([^()\n]*\*\s*config\)\s*\(/.test(text),connectionConfigEntry:/\([^()\n]*\*\s*db_config\)\s*\(/.test(text)};
fs.writeFileSync(out+'/same-engine-hook-source-evidence.json',JSON.stringify({
 scope:'STATIC DEVELOPMENT SDK AND CURRENT ENTRYPOINTS ONLY; NOT QUALIFICATION',
 references,conclusion:'Current extension registration receives an already open sqlite3 connection. The extension API exposes db_config, not process-global sqlite3_config. No shutdown, vendor patch, second engine, runtime pin change, or invented Owner allocator grant was attempted.'
},null,2),{flag:'wx'});
console.log(JSON.stringify({semanticBindings:Object.keys(sources).length,proofKeys:Object.keys(proof),sourceHookEvidence:references[sdk]}));
