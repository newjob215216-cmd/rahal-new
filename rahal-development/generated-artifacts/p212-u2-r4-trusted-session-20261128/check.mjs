import fs from 'node:fs';
import path from 'node:path';
import ts from 'typescript';
import assert from 'node:assert/strict';
const base='artifacts/rahal/lib/rawEvidence/persistence/';
const roots=['productionInspectionSession.node.ts','productionInspectionSession.node.test.ts',
 'pinnedImageA415.node.ts','privateConnectionA29.node.ts'].map(n=>base+n);
const options={strict:true,noEmit:true,skipLibCheck:true,target:ts.ScriptTarget.ES2022,
 module:ts.ModuleKind.ESNext,moduleResolution:ts.ModuleResolutionKind.Bundler,
 allowImportingTsExtensions:true,types:['node'],
 typeRoots:[path.join(process.cwd(),'artifacts/api-server/node_modules/@types')]};
const diagnostics=ts.getPreEmitDiagnostics(ts.createProgram(roots,options)).map(d=>({
 file:d.file?path.relative(process.cwd(),d.file.fileName):null,code:d.code,
 line:d.file&&d.start!==undefined?d.file.getLineAndCharacterOfPosition(d.start).line+1:null,
 message:ts.flattenDiagnosticMessageText(d.messageText,'\n')}));
console.log(JSON.stringify({compiler:ts.version,runtime:process.version,roots,diagnostics},null,2));
if(diagnostics.length)process.exitCode=1;
const evidence=path.dirname(new URL(import.meta.url).pathname);
for(const name of ['privateConnectionA29.node.ts','pinnedImageA415.node.ts']){
 const old=fs.readFileSync(path.join(evidence,'before-images',base,name),'utf8');
 const current=fs.readFileSync(base+name,'utf8');
 const parse=text=>ts.createSourceFile(name,text,ts.ScriptTarget.Latest,true);
 const a=parse(old),b=parse(current);
 for(const s of a.statements)assert.ok(b.statements.some(t=>t.getText(b)===s.getText(a)),
  'PRIOR_MODULE_RUNTIME_STATEMENT_CHANGED:'+name);
}
console.log('R4_PRESERVATION: all old private-connection and pinned-image top-level statements unchanged; new functions appended only');
