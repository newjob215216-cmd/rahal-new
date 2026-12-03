'use strict';
const rawAssert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
let assertionAttempts=0;
const assert=(...a)=>{assertionAttempts++;rawAssert(...a);};
assert.deepEqual=(...a)=>{assertionAttempts++;rawAssert.deepEqual(...a);};
assert.throws=(...a)=>{assertionAttempts++;rawAssert.throws(...a);};
const root=path.resolve(__dirname,'..'),seen=new Set();let checks=0;
function resolve(name,parent){
 if(name.startsWith('node:')){assert(['node:assert/strict','node:crypto'].includes(name));return null;}
 assert(name.startsWith('.'));const file=path.resolve(path.dirname(parent),name);
 assert(file.startsWith(root+'/')&&file.endsWith('.cjs'));return file;
}
function scan(file){
 if(seen.has(file))return;seen.add(file);const s=fs.readFileSync(file,'utf8');
 assert(!/\b(?:eval|import)\s*\(|Module\._load|require\((?!['"])/.test(s));
 for(const m of s.matchAll(/require\(['"]([^'"]+)['"]\)/g)){const child=resolve(m[1],file);if(child)scan(child);}
}
scan(path.join(__dirname,'registry.cjs'));checks++;scan(path.join(__dirname,'gate.cjs'));checks++;
const execution=require('./gate.cjs').gate(require('./registry.cjs').registry());assert(execution.closed);
assert.deepEqual(Object.keys(require.cache).filter(p=>p!==__filename).sort(),[...seen].sort());checks++;
for(const name of ['node:http','node:https','node:net','node:child_process','pg','@clerk/express','../../../../artifacts/api-server/src/routes/sync.ts']){assert.throws(()=>resolve(name,__filename));checks++;}
console.log(`COMPLETE: ${checks} isolation checks; ${assertionAttempts} isolation assertion attempts; ${execution.assertions} nested manifest assertions; static graph and actual loaded cache; no hooks`);
