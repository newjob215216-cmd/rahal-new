import ts from 'typescript';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
const out=path.dirname(new URL(import.meta.url).pathname),P='artifacts/rahal/lib/rawEvidence/persistence/';
const roots=['privateConnectionA29.node.ts','productionInspectionSession.node.ts',
 'runtimeAllocationProof.node.ts','resourceProofA34.node.ts'].map(n=>P+n);
const options={target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext,
 moduleResolution:ts.ModuleResolutionKind.Bundler,lib:['lib.es2022.d.ts'],strict:true,
 noEmit:true,skipLibCheck:true,esModuleInterop:true,allowImportingTsExtensions:true,
 types:['node'],typeRoots:[path.resolve('artifacts/rahal/node_modules/@types')]};
const program=ts.createProgram(roots,options),diagnostics=ts.getPreEmitDiagnostics(program);
const tag=process.argv[2]??'';
const hash=n=>crypto.createHash('sha256').update(fs.readFileSync(n)).digest('hex');
fs.writeFileSync(out+'/typescript'+tag+'.json',JSON.stringify({compiler:ts.version,node:process.version,
 compilerSHA256:hash('node_modules/typescript/lib/typescript.js'),nodeSHA256:hash(process.execPath),
 roots,options,files:Object.fromEntries(program.getSourceFiles().filter(s=>!s.fileName.includes('node_modules')).map(s=>[s.fileName,hash(s.fileName)])),
 diagnostics:diagnostics.map(d=>({code:d.code,file:d.file?.fileName,message:ts.flattenDiagnosticMessageText(d.messageText,'\n')}))},null,2),{flag:'wx'});
console.log(ts.formatDiagnosticsWithColorAndContext(diagnostics,{getCanonicalFileName:s=>s,getCurrentDirectory:()=>process.cwd(),getNewLine:()=>'\n'}));
console.log(JSON.stringify({roots:roots.length,diagnostics:diagnostics.length}));
process.exitCode=diagnostics.length?1:0;
