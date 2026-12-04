/** Compiler only: no producer imports, JS emit, actors or database opens. */
import ts from 'typescript';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
const root=process.cwd(),out=path.dirname(new URL(import.meta.url).pathname),suffix=process.argv[2]??'';
const prefix='artifacts/rahal/lib/rawEvidence/persistence/';
const names=['runtimeClosureA28.node.ts','runtimeReceiptA29.node.ts','runtimeReceiptIO.node.ts',
 'runtimeObserverBudget.node.ts','mappingEvidenceA33.node.ts','causalTransportA39.node.ts',
 'runtimeEvidenceA40.node.ts','runtimeAllocationProof.node.ts','resourceProofA34.node.ts'].map(n=>prefix+n);
const options={target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext,
 moduleResolution:ts.ModuleResolutionKind.Bundler,lib:['lib.es2022.d.ts'],strict:true,noEmit:true,
 skipLibCheck:true,esModuleInterop:true,allowImportingTsExtensions:true,types:['node'],
 typeRoots:[path.join(root,'artifacts/rahal/node_modules/@types')]};
function check(before){
 const host=ts.createCompilerHost(options),read=host.getSourceFile.bind(host);
 host.getSourceFile=(filename,languageVersion,onError,newFile)=>{
  const rel=path.relative(root,path.resolve(filename)),image=path.join(out,'before-images',rel);
  if(before&&fs.existsSync(image))return ts.createSourceFile(filename,fs.readFileSync(image,'utf8'),languageVersion,true);
  return read(filename,languageVersion,onError,newFile);
 };
 const selected=before?names.filter(n=>fs.existsSync(path.join(out,'before-images',n))):names;
 const program=ts.createProgram(selected.map(n=>path.join(root,n)),options,host);
 const d=ts.getPreEmitDiagnostics(program);
 fs.writeFileSync(path.join(out,(before?'types-before':'types-current')+suffix+'.log'),
  ts.formatDiagnosticsWithColorAndContext(d,{getCanonicalFileName:x=>x,getCurrentDirectory:()=>root,getNewLine:()=>'\n'}),{flag:'wx'});
 return d.map(x=>({path:x.file?path.relative(root,x.file.fileName):null,code:x.code,
  line:x.file&&x.start!==undefined?x.file.getLineAndCharacterOfPosition(x.start).line+1:null,
  message:ts.flattenDiagnosticMessageText(x.messageText,'\n')}));
}
const hash=f=>crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const before=check(true),after=check(false);
const report={kind:'SCOPED_COMPILE_ONLY_NO_EMIT_OR_PRODUCER_IMPORT',compiler:ts.version,options,
 toolingNode:process.version,executable:fs.realpathSync(process.execPath),executableSHA256:hash(process.execPath),
 compilerSHA256:hash('node_modules/typescript/lib/typescript.js'),
 nodeDeclarations:fs.realpathSync('artifacts/rahal/node_modules/@types/node'),roots:names,
 sourceBindings:Object.fromEntries(names.map(n=>[n,hash(n)])),before,after};
fs.writeFileSync(path.join(out,'compile-only'+suffix+'.json'),JSON.stringify(report,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify({beforeDiagnostics:before.length,currentDiagnostics:after.length}));
process.exitCode=before.length||after.length?1:0;
