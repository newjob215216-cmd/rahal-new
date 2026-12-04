// Both actual declarations, isolated with mocks. No actor, SQLite or native call.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {compileFunction,createContext} from 'node:vm';
import {createHash} from 'node:crypto';
const ts=createRequire(path.join(process.cwd(),'package.json'))('typescript');
const base='artifacts/rahal/lib/rawEvidence/persistence/storeOwnership.node.ts';
const before='generated-artifacts/p212-u2-r4-ci-20261128/before-images/'+base;
const sha=text=>createHash('sha256').update(text).digest('hex');
const results=[];
for(const file of [before,base]){
  const text=fs.readFileSync(file,'utf8');
  const ast=ts.createSourceFile(file,text,ts.ScriptTarget.Latest,true);
  const nodes=ast.statements.filter(n=>ts.isFunctionDeclaration(n)&&n.name?.text==='withOwnedStaging');
  assert.equal(nodes.length,1);
  const declaration=nodes[0].getText(ast);
  const js=ts.transpileModule(declaration,{compilerOptions:{target:ts.ScriptTarget.ES2022}}).outputText;
  const events=[];
  const owned=compileFunction(js+';return withOwnedStaging;',
    ['insist','lstatSync','join','storeName'],{parsingContext:createContext({Error,AggregateError})})(
      (v,m)=>{if(!v)throw new Error(m);},
      ()=>{events.push('stat-non-directory');return{mode:0o700n,dev:1n,ino:2n,isDirectory:()=>false};},
      path.join,'catalog.sqlite');
  let failure;
  try{await owned(()=>{events.push('closed');return true;},
    async()=>{events.push('COPY_CALLBACK');return 1;},()=>events.push('cleaned'),{
      create:()=>{events.push('create');return '/mock/registered';},
      clean:()=>events.push('NATIVE_CLEAN'),
    });}catch(error){failure=error;}
  assert.ok(failure);
  const errors=failure instanceof AggregateError?failure.errors:[failure];
  results.push({file,sourceSHA256:sha(text),declarationSHA256:sha(declaration),events,
    errors:errors.map(e=>String(e)),copyReached:events.includes('COPY_CALLBACK')});
}
assert.equal(results[0].copyReached,true,'before-image must demonstrate the pre-effect defect');
assert.equal(results[1].copyReached,false,'changed source must stop before the callback');
assert.match(results[1].errors[0],/V2_STAGING_NOT_DIRECTORY/);
assert.equal(results.some(r=>r.events.includes('NATIVE_CLEAN')),false);
console.log(JSON.stringify({role:'MOCK_SOURCE_DECLARATION_WITNESS_NOT_NATIVE_QUALIFICATION',results},null,2));
