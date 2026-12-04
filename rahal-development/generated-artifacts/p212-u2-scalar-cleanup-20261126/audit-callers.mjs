// Source-only AST inventory, executed before editing the production helper.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
const root=process.cwd(),out=path.dirname(fileURLToPath(import.meta.url));
const ts=createRequire(path.join(root,'package.json'))('typescript');
const file='artifacts/rahal/lib/rawEvidence/persistence/storeOwnership.node.ts';
const source=fs.readFileSync(path.join(root,file),'utf8');
const parsed=ts.createSourceFile(file,source,ts.ScriptTarget.Latest,true);
const calls={scalar:[],verifyRuntime:[]},otherReferences=[];
function context(node){
  const names=[];
  for(let n=node.parent;n;n=n.parent){
    if(ts.isFunctionLike(n))names.push(n.name?.getText(parsed)??'<anonymous arrow>');
  }
  return names.reverse().join('::');
}
function walk(node){
  if(ts.isIdentifier(node)&&Object.hasOwn(calls,node.text)){
    const parent=node.parent;
    if(ts.isCallExpression(parent)&&parent.expression===node){
      calls[node.text].push({line:parsed.getLineAndCharacterOfPosition(node.getStart(parsed)).line+1,
        caller:context(node),sqlExpression:node.text==='scalar'?parent.arguments[1].getText(parsed):'delegates to scalar runtime identity SQL',
        connection:parent.arguments[0].getText(parsed),callText:parent.getText(parsed)});
    }else if(!((ts.isVariableDeclaration(parent)||ts.isFunctionDeclaration(parent))&&parent.name===node)){
      otherReferences.push({identifier:node.text,text:parent.getText(parsed)});
    }
  }
  ts.forEachChild(node,walk);
}
walk(parsed);
assert.equal(calls.scalar.length,10);
assert.equal(calls.verifyRuntime.length,5);
assert.deepEqual(otherReferences,[]);
const result={source:file,beforeSha256:createHash('sha256').update(source).digest('hex'),
  directScalarCallSites:calls.scalar,verifyRuntimeCallSites:calls.verifyRuntime,
  otherReferences,scope:'All lexical references to these unexported non-aliased helpers in the maintained module',
  runtimeTransactionState:'Not observed; explicit source transaction placement documented separately'};
fs.writeFileSync(path.join(out,'caller-audit-before.json'),JSON.stringify(result,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify(result,null,2));
