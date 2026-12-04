/** Compiler API parses only; never imports the producers or emits JS. */
import ts from 'typescript';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
const root=process.cwd(),out=path.join(root,'generated-artifacts/p212-u2-l1-runtime-20261129');
const oldNames=['mappingEvidenceA33.node.ts','runtimeClosureA28.node.ts',
 'runtimeReceiptA29.node.ts','resourceProofA34.node.ts'].map(n=>'artifacts/rahal/lib/rawEvidence/persistence/'+n);
const added=['artifacts/rahal/lib/rawEvidence/persistence/runtimeAllocationProof.node.ts'];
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
 const names=before?oldNames:[...oldNames,...added];
 const program=ts.createProgram(names.map(n=>path.join(root,n)),options,host);
 const diagnostics=ts.getPreEmitDiagnostics(program);
 const result=diagnostics.map(d=>({path:d.file?path.relative(root,d.file.fileName):null,
  line:d.file&&d.start!==undefined?d.file.getLineAndCharacterOfPosition(d.start).line+1:null,
  code:d.code,message:ts.flattenDiagnosticMessageText(d.messageText,'\n')}));
 fs.writeFileSync(path.join(out,before?'types-before.log':'types-current.log'),
  ts.formatDiagnosticsWithColorAndContext(diagnostics,{getCanonicalFileName:x=>x,getCurrentDirectory:()=>root,getNewLine:()=>'\n'}),{flag:'wx'});
 return result;
}
const hash=f=>crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const before=check(true),after=check(false);
const report={kind:'SCOPED_COMPILE_ONLY_NO_EMIT_OR_PRODUCER_IMPORT',compiler:ts.version,options,
 toolingNode:process.version,executable:fs.realpathSync(process.execPath),executableSHA256:hash(process.execPath),
 compilerSHA256:hash('node_modules/typescript/lib/typescript.js'),
 nodeDeclarations:fs.realpathSync('artifacts/rahal/node_modules/@types/node'),
 baselineRoots:oldNames,currentRoots:[...oldNames,...added],
 sourceBindings:Object.fromEntries([...oldNames,...added].map(n=>[n,hash(n)])),before,after};
fs.writeFileSync(path.join(out,'compile-only.json'),JSON.stringify(report,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify({beforeDiagnostics:before.length,currentDiagnostics:after.length}));
process.exitCode=before.length||after.length?1:0;
