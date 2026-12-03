'use strict';
// No Module._load patch or runtime instrumentation. Inspect the complete
// literal graph and the one fixed registry import list before loading it.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),seen=new Set(),builtins=new Set(['node:assert/strict','node:crypto']);
let assertions=0;
function check(fn){fn();assertions++;}
function resolve(request,parent){
 if(request.startsWith('node:')){assert(builtins.has(request),'FORBIDDEN_BUILTIN');return null;}
 assert(request.startsWith('.'),'FORBIDDEN_PACKAGE');
 const file=path.resolve(path.dirname(parent),request);
 assert(file.startsWith(root+path.sep),'OUTSIDE_QUALIFICATION');
 assert(file.endsWith('.cjs'),'NON_FIXTURE');
 return file;
}
function scan(file){
 if(seen.has(file))return;seen.add(file);
 const text=fs.readFileSync(file,'utf8');
 assert(!/\b(?:import|eval)\s*\(|Module\._load/.test(text),'DYNAMIC_EXECUTION');
 for(const match of text.matchAll(/require\(['"]([^'"]+)['"]\)/g)){
  const child=resolve(match[1],file);if(child)scan(child);
 }
 const dynamic=[...text.matchAll(/require\((?!['"])([^)]+)\)/g)];
 if(dynamic.length){
  assert.equal(file,path.join(__dirname,'registry.cjs'));assert.deepEqual(dynamic.map(m=>m[1]),['file']);
  const list=text.match(/for\(const file of (\[[^\]]+\])\)/)[1];
  for(const m of list.matchAll(/'([^']+)'/g))scan(resolve(m[1],file));
 }
}
check(()=>scan(path.join(__dirname,'registry.cjs')));
check(()=>scan(path.join(__dirname,'gate.cjs')));
require('./registry.cjs').registry();require('./gate.cjs').gate({});
check(()=>assert.deepEqual(Object.keys(require.cache).filter(p=>p!==__filename).sort(),[...seen].sort()));
for(const forbidden of ['node:http','node:https','node:net','node:tls','node:dns','node:child_process','pg','@clerk/express','../../../../lib/db/src/index.ts']){
 check(()=>assert.throws(()=>resolve(forbidden,path.join(__dirname,'gate.cjs'))));
}
console.log(`COMPLETE: ${assertions} isolation checks; ${assertions} assertions; static graph and actual module cache; no hooks`);
