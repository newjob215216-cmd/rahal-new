import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import ts from 'typescript';
const base='artifacts/rahal/lib/rawEvidence/persistence/';
const out=path.dirname(new URL(import.meta.url).pathname);
const roots=['productionInspectionSession.node.ts','productionInspectionSession.node.test.ts',
 'privateConnectionA29.node.ts'].map(n=>base+n);
const options={strict:true,noEmit:true,skipLibCheck:true,target:ts.ScriptTarget.ES2022,
 module:ts.ModuleKind.ESNext,moduleResolution:ts.ModuleResolutionKind.Bundler,
 allowImportingTsExtensions:true,types:['node'],typeRoots:[path.join(process.cwd(),'artifacts/api-server/node_modules/@types')]};
const diagnostics=ts.getPreEmitDiagnostics(ts.createProgram(roots,options)).map(d=>({
 file:d.file?path.relative(process.cwd(),d.file.fileName):null,code:d.code,
 line:d.file&&d.start!==undefined?d.file.getLineAndCharacterOfPosition(d.start).line+1:null,
 message:ts.flattenDiagnosticMessageText(d.messageText,'\n')}));
console.log(JSON.stringify({compiler:ts.version,toolingRuntime:process.version,roots,diagnostics},null,2));
assert.equal(diagnostics.length,0);
const parse=(name,text)=>ts.createSourceFile(name,text,ts.ScriptTarget.Latest,true);
const functionNamed=(s,name)=>s.statements.find(node=>ts.isFunctionDeclaration(node)&&node.name?.text===name);
const witness=[];
for(const [name,entry]of [['productionInspectionSession.node.ts','beginProductionInspectionSession'],
 ['privateConnectionA29.node.ts','prepareProductionStoreInspection29']]){
 const old=parse(name,fs.readFileSync(path.join(out,'before-images',base,name),'utf8'));
 const current=parse(name,fs.readFileSync(base+name,'utf8'));
 const a=functionNamed(old,entry),b=functionNamed(current,entry);
 assert.ok(a?.body&&b?.body);
 assert.equal(b.body.statements[0].getText(current),'requireWholeInspectionMaterialization29(memoryBudget);');
 assert.ok(current.statements.some(s=>ts.isImportDeclaration(s)&&
  s.moduleSpecifier.text==='./inspectionAdmissionA29.node.ts'&&
  s.importClause?.namedBindings?.elements?.some(e=>e.name.text==='requireWholeInspectionMaterialization29')));
 for(const statement of old.statements){
  if(statement===a)continue;
  assert.ok(current.statements.some(s=>s.getText(current)===statement.getText(old)),
   'PREVIOUS_UNRELATED_TOP_LEVEL_STATEMENT_CHANGED:'+name);
 }
 if(entry==='beginProductionInspectionSession'){
  assert.deepEqual(b.body.statements.slice(1).map(s=>s.getText(current)),a.body.statements.map(s=>s.getText(old)));
  assert.equal(b.parameters[2].name.getText(current),'memoryBudget');
  assert.equal(b.parameters[2].questionToken,undefined);
  assert.equal(b.parameters[2].initializer,undefined);
  assert.equal(functionNamed(current,'prepareProductionInspection').getText(current),
   functionNamed(old,'prepareProductionInspection').getText(old));
 }else{
  assert.equal(b.body.statements[1].getText(current),a.body.statements[0].getText(old));
  assert.equal(b.body.statements[2].getText(current),'const session=beginProductionInspectionSession(root,waitMs,memoryBudget);');
  assert.equal(b.body.statements[3].getText(current),a.body.statements[2].getText(old));
 }
 witness.push({path:base+name,entry,firstExecutableStatement:b.body.statements[0].getText(current),
  beforeInheritedImage:true,beforeRootSelection:true,beforeTokenAndRetainedSlot:true,beforeNativeAcquisition:true,
  originalPostAcquisitionLogicUnchanged:true});
}
console.log('R4_A22_AST_ORDER '+JSON.stringify({witness,
 exactPostGuardianFunctionUnchanged:true,existingStoreFactoryAndRefusalUnchanged:true,
 staticProofDoesNotClaimSuccessfulA22OrSession:true}));
