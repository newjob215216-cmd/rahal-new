import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {runtimeAllocationProof,RUNTIME_ALLOCATION_BINDINGS} from '../../artifacts/rahal/lib/rawEvidence/persistence/runtimeAllocationProof.node.ts';
import {catalogAllocationProof,CATALOG_ALLOCATION_BINDINGS} from '../../artifacts/rahal/lib/rawEvidence/persistence/catalogAllocationProof.node.ts';
const out=path.join(path.dirname(new URL(import.meta.url).pathname),process.argv[2]??'static-1'),base='artifacts/rahal/lib/rawEvidence/persistence/';
fs.mkdirSync(out,{recursive:true});
const sha=p=>crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const sources=Object.fromEntries(Object.keys(RUNTIME_ALLOCATION_BINDINGS).map(f=>[f,fs.readFileSync(base+f,'utf8')]));
const proof=runtimeAllocationProof(sources);
fs.writeFileSync(out+'/runtime-semantic-review.json',JSON.stringify(proof,null,2),{flag:'wx'});
const catalog=catalogAllocationProof(Object.fromEntries(Object.keys(CATALOG_ALLOCATION_BINDINGS).map(f=>[f,fs.readFileSync(base+f,'utf8')])));
fs.writeFileSync(out+'/catalog-semantic-review.json',JSON.stringify(catalog,null,2),{flag:'wx'});
const references=Object.fromEntries(['inspectionActualA27.node.ts','privateConnectionA29.node.ts',
 'guardianAnchorA413.node.ts','connectionHostA29.node.c','guardianRegistrationA413.node.h',
 'catalogReaderA28.node.c','sqliteEngineIdentityA407.node.h','ownedReadStatement.node.ts'].map(f=>[base+f,{
 sha256:sha(base+f),matchingLines:fs.readFileSync(base+f,'utf8').split('\n').flatMap((line,i)=>
 /loadNativeHost29|node:sqlite|new Database|prepareGuardian|registerGuardian|loadExtension|sqlite3_catalogreader28_init|sqlite3_config|prepare_statement438|step_statement438|finalize_statement28|executeOwnedRead29/.test(line)?[{line:i+1,text:line}]:[])
}]));
const sdk='generated-artifacts/p212-a34/sqlite-sdk/sqlite3ext.h',text=fs.readFileSync(sdk,'utf8');
const start=text.indexOf('struct sqlite3_api_routines'),end=text.indexOf('\n};',start);
const members=[...text.slice(start,end).matchAll(/\([^()\n]*\*\s*(\w+)\)\s*\(/g)].map(m=>m[1]);
if(!members.includes('db_config')||members.includes('config'))throw Error('SDK_MEMBER_EVIDENCE');
fs.writeFileSync(out+'/same-engine-startup-source-evidence.json',JSON.stringify({
 scope:'CURRENT PROJECT STARTUP AND DEVELOPMENT SDK; NOT FROZEN-RUNTIME LOAD QUALIFICATION',
 references,sdk:{path:sdk,sha256:sha(sdk),members},
 sequence:[
  'Actual inspection entry statically imports private connection (which imports node:sqlite), then calls loadNativeHost29.',
  'Pinned host N-API initializer installs object-identity methods, not a SQLite engine allocator.',
  'prepareGuardianRegistration413 -> registerGuardianAnchor413 opens registration-only :memory: DatabaseSync.',
  'Actual pinned SQLite extension is loaded INTO that already-open anchor and receives sqlite3_api_routines.',
  'Actual read-only Owner opener remains refused behind whole-engine/original-role and production-core gates.'
 ],
 boundary:'The host initializer is earlier than the registration anchor; this is not proof that the builtin engine was uninitialized. No supported pre-initialization same-engine API handoff is present in this actual source chain or public N-API SDK. No dynamic-symbol engine identity or shutdown/reinitialize workaround is introduced.',
 implemented:'All owned Reader preflight/inventory/cursor prepare/step/finalize and actual private Owner read adapter now retain their existing native statement context through cleanup. They do not intercept SQLite implicit allocations.',
 missing:'Exact frozen-runtime supported pre-initialization API/same-engine trust binding and approved finite whole-engine actor/envelope/allocator profile; actual native grant supplier remains refused.',
 globalAllocatorConfigEntry:false,connectionConfigEntry:true,noSecondEngine:true,noRuntimePinChange:true,
 noShutdown:true,capacity:'NOT_RESERVED',qualification:false
},null,2),{flag:'wx'});
console.log(JSON.stringify({semanticBindings:Object.keys(sources).length,sites:proof.sites.length,globalAllocatorConfigEntry:false}));
