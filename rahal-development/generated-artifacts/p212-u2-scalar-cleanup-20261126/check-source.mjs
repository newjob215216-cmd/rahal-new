// Static analysis only; do not import or execute the maintained module.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
const root=process.cwd(),out=path.dirname(fileURLToPath(import.meta.url));
const ts=createRequire(path.join(root,'package.json'))('typescript');
const prefix='artifacts/rahal/lib/rawEvidence/persistence/';
const file=prefix+'storeOwnership.node.ts';
const original=fs.readFileSync(path.join(out,'before-images',file),'utf8');
const live=fs.readFileSync(path.join(root,file),'utf8');
const oldLine='  try { return s.get(); } finally { s.close(); }';
const newLine='  return withInspectionCleanup(() => s.get(), () => s.close());';
assert.equal(original.split(oldLine).length,2);
assert.equal(live,original.replace(oldLine,newLine),'Only the scalar statement cleanup line may change');
function parsed(source){return ts.createSourceFile(file,source,ts.ScriptTarget.Latest,true);}
function bindings(source){
  const tree=parsed(source);
  const candidates=tree.statements.filter(ts.isVariableStatement).filter(n=>n.declarationList.declarations.some(
    d=>ts.isIdentifier(d.name)&&d.name.text==='scalar'));
  assert.equal(candidates.length,1);
  const result={scalar:candidates[0].getText(tree)};
  for(const name of ['verifyRuntime','catalogChild','openSharedReader']){
    const nodes=tree.statements.filter(ts.isFunctionDeclaration).filter(n=>n.name?.text===name);
    assert.equal(nodes.length,1);
    result[name]=nodes[0].getText(tree);
  }
  return result;
}
const beforeBodies=bindings(original),afterBodies=bindings(live);
for(const name of ['verifyRuntime','catalogChild','openSharedReader'])assert.equal(afterBodies[name],beforeBodies[name]);
const inventory=JSON.parse(fs.readFileSync(path.join(out,'caller-audit-before.json'),'utf8'));
assert.equal(inventory.beforeSha256,createHash('sha256').update(original).digest('hex'));
const calls={scalar:[],verifyRuntime:[]},tree=parsed(live);
function walk(n){
  if(ts.isCallExpression(n)&&ts.isIdentifier(n.expression)&&Object.hasOwn(calls,n.expression.text)){
    calls[n.expression.text].push({line:tree.getLineAndCharacterOfPosition(n.getStart(tree)).line+1,callText:n.getText(tree)});
  }
  ts.forEachChild(n,walk);
}
walk(tree);
assert.deepEqual(calls.scalar,inventory.directScalarCallSites.map(({line,callText})=>({line,callText})));
assert.deepEqual(calls.verifyRuntime,inventory.verifyRuntimeCallSites.map(({line,callText})=>({line,callText})));
const options={strict:true,noEmit:true,skipLibCheck:true,allowJs:true,
  target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext,moduleResolution:ts.ModuleResolutionKind.Bundler,
  allowImportingTsExtensions:true,types:['node'],typeRoots:[path.join(root,'artifacts/api-server/node_modules/@types')]};
function check(before){
  const host=ts.createCompilerHost(options),read=host.readFile.bind(host);
  host.readFile=f=>before&&path.resolve(f)===path.join(root,file)?original:read(f);
  const roots=[path.join(root,file)];
  if(!before)roots.push(path.join(root,prefix+'scalarCleanup.node.test.ts'));
  return ts.getPreEmitDiagnostics(ts.createProgram(roots,options,host)).map(d=>({
    path:d.file?path.relative(root,d.file.fileName):null,
    line:d.file&&d.start!==undefined?d.file.getLineAndCharacterOfPosition(d.start).line+1:null,
    code:d.code,message:ts.flattenDiagnosticMessageText(d.messageText,'\n')}));
}
const result={compiler:ts.version,toolingRuntime:{path:process.execPath,version:process.version},options,
  before:check(true),after:check(false),sourceBoundary:'Exactly one scalar cleanup line; all other module bytes unchanged',
  declarationHashes:Object.fromEntries(Object.entries(afterBodies).map(([name,text])=>[name,createHash('sha256').update(text).digest('hex')])),
  directScalarSitesUnchanged:10,verifyRuntimeSitesUnchanged:5,
  callerDeclarationsUnchanged:true,outerCleanupUnchanged:true,sqlAndOptionsUnchanged:true,
  publicExportsAdded:false,maintainedModuleImported:false,sqliteLoaded:false,nativeQualification:false};
fs.writeFileSync(path.join(out,'scoped-types-and-boundary.json'),JSON.stringify(result,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify(result,null,2));
if(result.before.length||result.after.length)process.exitCode=1;
