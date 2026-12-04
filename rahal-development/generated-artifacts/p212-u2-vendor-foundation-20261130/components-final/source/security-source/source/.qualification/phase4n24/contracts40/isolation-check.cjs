'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),Module=require('node:module');
const root=path.dirname(__dirname);
const allowed=new Set(['contracts40/isolation-check.cjs','contracts40/child-manifest.cjs','contracts40/child-rows.cjs','contracts40/authority-input.cjs',
 'contracts39/semantic-input.cjs','contracts36/garage-classification.cjs','rows/core.cjs','proof-boundary.cjs'].map(p=>path.join(root,p)));
const builtins=new Set(['node:assert/strict','node:crypto']);
const original=Module._load;let checks=0;
try{
 Module._load=function(request,parent,isMain){
  if(!builtins.has(request)){
   assert(!Module.isBuiltin(request),'FORBIDDEN_BUILTIN');
   assert(allowed.has(Module._resolveFilename(request,parent,isMain)),'FORBIDDEN_MODULE');
  }
  return original.apply(this,arguments);
 };
 const {validateChildManifest}=require('./child-manifest.cjs');
 assert.equal(typeof validateChildManifest,'function');checks++;
 for(const name of ['node:http','node:https','node:net','node:tls','node:dns','node:child_process','node:fs']){
  assert.throws(()=>require(name),/FORBIDDEN_BUILTIN/);checks++;
 }
 for(const file of ['artifacts/api-server/src/routes/sync.ts','lib/db/src/index.ts']){
  assert.throws(()=>require(path.resolve(file)),/FORBIDDEN_MODULE/);checks++;
 }
 for(const name of ['pg','@clerk/express']){
  assert.throws(()=>require(name),e=>e.code==='MODULE_NOT_FOUND'||/FORBIDDEN_MODULE/.test(e.message));checks++;
 }
 assert.deepEqual(Object.keys(require.cache).sort(),[...allowed].sort());checks++;
}finally{Module._load=original;}
console.log(`COMPLETE: ${checks} isolation assertions; production/native/network/authentication modules not loaded`);
