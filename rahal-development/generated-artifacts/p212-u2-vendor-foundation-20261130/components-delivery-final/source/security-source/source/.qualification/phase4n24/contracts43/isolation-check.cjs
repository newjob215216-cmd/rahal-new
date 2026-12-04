'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),seen=new Set();
let checks=0;
function check(fn){fn();checks++;}
function resolve(name,parent){
 if(name.startsWith('node:')){assert(['node:assert/strict','node:crypto'].includes(name),'BUILTIN');return null;}
 assert(name.startsWith('.'),'PACKAGE');
 const file=path.resolve(path.dirname(parent),name);
 assert(file.startsWith(root+'/')&&file.endsWith('.cjs'),'BOUNDARY');return file;
}
function scan(file){
 if(seen.has(file))return;seen.add(file);const text=fs.readFileSync(file,'utf8');
 assert(!/\b(?:eval|import)\s*\(|Module\._load|require\((?!['"])/.test(text),'DYNAMIC');
 for(const m of text.matchAll(/require\(['"]([^'"]+)['"]\)/g)){const child=resolve(m[1],file);if(child)scan(child);}
}
check(()=>scan(path.join(__dirname,'registry.cjs')));check(()=>scan(path.join(__dirname,'gate.cjs')));
require('./registry.cjs').registry();require('./gate.cjs').gate({});
check(()=>assert.deepEqual(Object.keys(require.cache).filter(p=>p!==__filename).sort(),[...seen].sort()));
for(const name of ['node:http','node:https','node:net','node:tls','node:child_process','pg','@clerk/express','../../../../artifacts/api-server/src/routes/sync.ts'])
 check(()=>assert.throws(()=>resolve(name,__filename)));
console.log(`COMPLETE: ${checks} isolation checks; ${checks} assertions; no instrumentation`);
