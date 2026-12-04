/* Type analysis only: program source files are parsed, never imported/run. */
import ts from 'typescript';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
const root=process.cwd(),out=path.join(root,'generated-artifacts/p212-u2-l1-resume-20261129');
const names=['boundedObservation.node.ts','catalogAllocationProof.node.ts',
 'catalogAllocationProof.node.test.ts','catalogBinary.node.ts',
 'resourceCatalogProofA34.node.ts','resourceProofA33.node.ts']
 .map(n=>'artifacts/rahal/lib/rawEvidence/persistence/'+n);
// Match the maintained native source-check context in build-check-a34.mjs:
// ES2022 / ESNext / Bundler and the owning workspace's Node declarations.
const options={target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext,
 moduleResolution:ts.ModuleResolutionKind.Bundler,lib:['lib.es2022.d.ts'],noEmit:true,strict:true,
 skipLibCheck:true,esModuleInterop:true,allowImportingTsExtensions:true,types:['node'],
 typeRoots:[path.join(root,'artifacts/rahal/node_modules/@types')]};
function check(before){
 const host=ts.createCompilerHost(options),read=host.getSourceFile.bind(host);
 host.getSourceFile=(filename,languageVersion,onError,newFile)=>{
  const relative=path.relative(root,path.resolve(filename));
  if(before&&names.includes(relative)){
   return ts.createSourceFile(filename,fs.readFileSync(path.join(out,'before-images',relative),'utf8'),languageVersion,true);
  }
  return read(filename,languageVersion,onError,newFile);
 };
 const program=ts.createProgram(names.map(n=>path.join(root,n)),options,host);
 const diagnostics=ts.getPreEmitDiagnostics(program);
 const records=diagnostics.map(d=>({
  path:d.file?path.relative(root,d.file.fileName):null,
  line:d.file&&d.start!==undefined?d.file.getLineAndCharacterOfPosition(d.start).line+1:null,
  code:d.code,message:ts.flattenDiagnosticMessageText(d.messageText,'\n'),
 }));
 fs.writeFileSync(path.join(out,before?'types-before.log':'types-current.log'),
  ts.formatDiagnosticsWithColorAndContext(diagnostics,{getCanonicalFileName:x=>x,getCurrentDirectory:()=>root,getNewLine:()=>'\n'}));
 return records;
}
const before=check(true),after=check(false),key=d=>JSON.stringify([d.path,d.code,d.message]);
const previous=new Set(before.map(key)),newDiagnostics=after.filter(d=>!previous.has(key(d)));
const hash=f=>crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const report={kind:'COMPILE_ONLY_NO_APPLICATION_IMPORT_OR_EMIT',compiler:ts.version,
 compilerSha256:hash(path.join(root,'node_modules/typescript/lib/typescript.js')),
 toolingNode:process.version,toolingExecutable:fs.realpathSync(process.execPath),
 toolingExecutableSha256:hash(process.execPath),options,names,before,after,newDiagnostics,
 nodeDeclarations:{path:fs.realpathSync(path.join(root,'artifacts/rahal/node_modules/@types/node')),
  packageSha256:hash(path.join(root,'artifacts/rahal/node_modules/@types/node/package.json')),
  indexSha256:hash(path.join(root,'artifacts/rahal/node_modules/@types/node/index.d.ts'))},
 sourceBindings:Object.fromEntries(names.map(n=>[n,hash(path.join(root,n))])),
 qualificationExecuted:false};
fs.writeFileSync(path.join(out,'compile-only.json'),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({beforeDiagnostics:before.length,currentDiagnostics:after.length,newDiagnostics:newDiagnostics.length,qualificationExecuted:false}));
process.exitCode=newDiagnostics.length?1:0;
