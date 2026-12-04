// Static checking only: do not import or execute the maintained module.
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
const statementStart="      try {\n        statement.setReturnArrays(true);";
const statementEnd="      } finally { statement.close(); }";
assert.equal(original.split(statementStart).length,2);
assert.equal(original.split(statementEnd).length,2);
const expected=original.replace(statementStart,"      withInspectionCleanup(() => {\n        statement.setReturnArrays(true);")
  .replace(statementEnd,"      }, () => statement.close());");
assert.equal(live,expected,'Only the smoke statement cleanup wrappers may change');
function declaration(source){
  const parsed=ts.createSourceFile(file,source,ts.ScriptTarget.Latest,true);
  const nodes=parsed.statements.filter(n=>ts.isFunctionDeclaration(n)&&n.name?.text==='catalogChild');
  assert.equal(nodes.length,1);
  return nodes[0].getText(parsed);
}
const oldTest=fs.readFileSync(path.join(root,prefix+'catalogChildCleanup.node.test.ts'),'utf8');
const newTest=fs.readFileSync(path.join(root,prefix+'catalogSmokeCleanup.node.test.ts'),'utf8');
const approvedSeam=oldTest.split("test('catalogChild cleanup:")[0];
assert.equal(newTest.split('// Assert the exact nested aggregate tree')[0],approvedSeam,
  'Reuse the exact approved extraction/mock setup; do not import the previous test suite');
const options={strict:true,noEmit:true,skipLibCheck:true,allowJs:true,
  target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext,moduleResolution:ts.ModuleResolutionKind.Bundler,
  allowImportingTsExtensions:true,types:['node'],typeRoots:[path.join(root,'artifacts/api-server/node_modules/@types')]};
function check(before){
  const host=ts.createCompilerHost(options),read=host.readFile.bind(host);
  host.readFile=f=>before&&path.resolve(f)===path.join(root,file)?original:read(f);
  const roots=[path.join(root,file)];
  if(!before)roots.push(path.join(root,prefix+'catalogSmokeCleanup.node.test.ts'));
  return ts.getPreEmitDiagnostics(ts.createProgram(roots,options,host)).map(d=>({
    path:d.file?path.relative(root,d.file.fileName):null,
    line:d.file&&d.start!==undefined?d.file.getLineAndCharacterOfPosition(d.start).line+1:null,
    code:d.code,message:ts.flattenDiagnosticMessageText(d.messageText,'\n')}));
}
const result={compiler:ts.version,toolingRuntime:{path:process.execPath,version:process.version},
  options,before:check(true),after:check(false),
  sourceBoundary:'Exactly two wrapper lines around catalogChild SELECT 1 statement use; all other module bytes unchanged',
  maintainedDeclarationSha256:createHash('sha256').update(declaration(live)).digest('hex'),
  seamPrefixSha256:createHash('sha256').update(approvedSeam).digest('hex'),approvedSeamUnchanged:true,
  outerTransactionAndConnectionChanged:false,sqlOrOptionsChanged:false,publicExportsAdded:false,
  maintainedModuleImported:false,sqliteLoaded:false,nativeQualification:false};
fs.writeFileSync(path.join(out,'scoped-types-and-boundary.json'),JSON.stringify(result,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify(result,null,2));
if(result.before.length||result.after.length)process.exitCode=1;
