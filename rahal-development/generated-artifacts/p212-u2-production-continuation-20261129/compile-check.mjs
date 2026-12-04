/** Scoped compiler only; no emitted/executed application code. */
import ts from 'typescript';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
const out=path.dirname(new URL(import.meta.url).pathname),root=process.cwd();
const P='artifacts/rahal/lib/rawEvidence/persistence/';
const roots=['runtimeReceiptIO.node.ts','runtimeReceiptCustody.node.ts','runtimeReceiptA29.node.ts',
 'runtimeObserverBudget.node.ts','runtimeAllocationProof.node.ts','resourceProofA34.node.ts',
 'runtimeClosureA28.node.ts','mappingEvidenceA33.node.ts','causalTransportA39.node.ts','runtimeEvidenceA40.node.ts',
 'privateConnectionA29.node.ts','guardianAnchorA413.node.ts'].map(n=>P+n);
const options={target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext,moduleResolution:ts.ModuleResolutionKind.Bundler,
 lib:['lib.es2022.d.ts'],strict:true,noEmit:true,skipLibCheck:true,esModuleInterop:true,allowImportingTsExtensions:true,
 types:['node'],typeRoots:[path.join(root,'artifacts/rahal/node_modules/@types')]};
const program=ts.createProgram(roots,options),diagnostics=ts.getPreEmitDiagnostics(program);
const sha=p=>crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
console.log(ts.formatDiagnosticsWithColorAndContext(diagnostics,{
 getCanonicalFileName:x=>x,getCurrentDirectory:()=>root,getNewLine:()=>'\n'}));
fs.writeFileSync(path.join(out,'compile-only'+(process.argv[2]??'')+'.json'),JSON.stringify({
 kind:'SCOPED_NO_EMIT',compiler:ts.version,options,roots,toolingNode:process.version,
 executable:process.execPath,executableSHA256:sha(process.execPath),
 compilerSHA256:sha('node_modules/typescript/lib/typescript.js'),
 sourceBindings:Object.fromEntries([...program.getSourceFiles()].map(f=>f.fileName).filter(n=>!n.includes('node_modules')).map(n=>[n,sha(n)])),
 diagnostics:diagnostics.map(d=>({file:d.file?.fileName,code:d.code,
 message:ts.flattenDiagnosticMessageText(d.messageText,'\n')})),
},null,2)+'\n',{flag:'wx'});
process.exitCode=diagnostics.length?1:0;
