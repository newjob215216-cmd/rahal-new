import ts from 'typescript';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
const out=path.dirname(new URL(import.meta.url).pathname),p='artifacts/rahal/lib/rawEvidence/persistence/';
const roots=['runtimeClosureA28.node.ts','runtimeAllocationProof.node.ts','resourceProofA34.node.ts'].map(x=>p+x)
 .concat(['scripts/p212/resource-holder-transitions.node.test.ts','scripts/p212/storage-catalog-recovery.node.test.ts']);
const options={target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext,
 moduleResolution:ts.ModuleResolutionKind.Bundler,lib:['lib.es2022.d.ts'],strict:true,noEmit:true,
 skipLibCheck:true,esModuleInterop:true,allowImportingTsExtensions:true,types:['node'],
 typeRoots:[path.resolve('artifacts/rahal/node_modules/@types')]};
const program=ts.createProgram(roots,options),diagnostics=ts.getPreEmitDiagnostics(program);
const hash=n=>crypto.createHash('sha256').update(fs.readFileSync(n)).digest('hex');
fs.writeFileSync(out+'/typescript'+(process.argv[2]??'')+'.json',JSON.stringify({
 compiler:ts.version,compilerSHA256:hash('node_modules/typescript/lib/typescript.js'),
 node:process.version,nodeSHA256:hash(process.execPath),roots,options,
 files:Object.fromEntries(program.getSourceFiles().filter(s=>!s.fileName.includes('node_modules')).map(s=>[s.fileName,hash(s.fileName)])),
 diagnostics:diagnostics.map(d=>({code:d.code,file:d.file?.fileName,message:ts.flattenDiagnosticMessageText(d.messageText,'\n')}))
},null,2),{flag:'wx'});
console.log(ts.formatDiagnosticsWithColorAndContext(diagnostics,{getCanonicalFileName:s=>s,getCurrentDirectory:()=>process.cwd(),getNewLine:()=>'\n'}));
console.log(JSON.stringify({diagnostics:diagnostics.length}));process.exitCode=diagnostics.length?1:0;
