'use strict';
const assert=require('node:assert/strict');
const path=require('node:path');
const Module=require('node:module');
const root=path.dirname(__dirname);
const allowed=new Set(['contracts39/isolation-check.cjs','contracts39/semantic-input.cjs','rows/core.cjs','proof-boundary.cjs']
  .map(p=>path.join(root,p)));
const builtins=new Set(['node:assert/strict','node:crypto']);
const original=Module._load;
let count=0;
function check(name,run){run();count++;console.log('PASS',name);}
try{
  // Reject before resolution/loading, including built-in network modules.
  Module._load=function(request,parent,isMain){
    if(!builtins.has(request)){
      assert(!Module.isBuiltin(request),'FORBIDDEN_BUILTIN');
      const resolved=Module._resolveFilename(request,parent,isMain);
      assert(allowed.has(resolved),'FORBIDDEN_MODULE');
    }
    return original.apply(this,arguments);
  };
  const model=require('./semantic-input.cjs');
  check('allowed fixture executes under restricted loader',()=>assert.equal(model.canonicalBody({b:2,a:1}),'{"a":1,"b":2}'));
  for(const name of ['node:http','node:https','node:net','node:tls','node:dns','node:child_process','node:fs']){
    check(`blocked builtin ${name}`,()=>assert.throws(()=>require(name),/FORBIDDEN_BUILTIN/));
  }
  for(const p of ['artifacts/api-server/src/routes/sync.ts','lib/db/src/index.ts']){
    check(`blocked production ${p}`,()=>assert.throws(()=>require(path.resolve(p)),/FORBIDDEN_MODULE/));
  }
  for(const name of ['pg','@clerk/express']){
    check(`blocked dependency ${name}`,()=>assert.throws(()=>require(name),error=>
      error.code==='MODULE_NOT_FOUND'||/FORBIDDEN_MODULE/.test(error.message)));
  }
  check('actual loaded module graph has no production/native modules',()=>{
    for(const p of Object.keys(require.cache))assert(allowed.has(p),`UNEXPECTED_MODULE:${p}`);
  });
}finally{Module._load=original;}
console.log(`COMPLETE: ${count} module-isolation controls; no network/DB/authentication loading`);
