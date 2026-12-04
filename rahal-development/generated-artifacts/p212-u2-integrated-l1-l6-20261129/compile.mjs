import ts from 'typescript';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
const root=process.cwd(),out=path.dirname(new URL(import.meta.url).pathname);
const P='artifacts/rahal/lib/rawEvidence/persistence/';
const roots=['runtimeObserverBudget.node.ts','runtimeReceiptCustody.node.ts',
 'productionInspectionSession.node.ts','resourceProofA34.node.ts','runtimeAllocationProof.node.ts',
 'catalogAllocationProof.node.ts'].map(n=>P+n);
const options={target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext,
 moduleResolution:ts.ModuleResolutionKind.Bundler,lib:['lib.es2022.d.ts'],
 strict:true,noEmit:true,skipLibCheck:true,esModuleInterop:true,allowImportingTsExtensions:true,
 types:['node'],typeRoots:[path.join(root,'artifacts/rahal/node_modules/@types')]};
const program=ts.createProgram(roots,options),d=ts.getPreEmitDiagnostics(program);
const hash=p=>crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const record={kind:'SCOPED_NO_EMIT',compiler:ts.version,options,roots,
 toolingNode:process.version,executable:process.execPath,executableSHA256:hash(process.execPath),
 compilerSHA256:hash('node_modules/typescript/lib/typescript.js'),
 sources:Object.fromEntries(program.getSourceFiles().filter(f=>!f.fileName.includes('node_modules')).map(f=>[f.fileName,hash(f.fileName)])),
 diagnostics:d.map(x=>({code:x.code,file:x.file?.fileName,message:ts.flattenDiagnosticMessageText(x.messageText,'\n')}))};
fs.writeFileSync(path.join(out,'compile'+(process.argv[2]??'')+'.json'),JSON.stringify(record,null,2)+'\n',{flag:'wx'});
console.log(ts.formatDiagnosticsWithColorAndContext(d,{getCanonicalFileName:s=>s,getCurrentDirectory:()=>root,getNewLine:()=>'\n'}));
process.exitCode=d.length?1:0;
