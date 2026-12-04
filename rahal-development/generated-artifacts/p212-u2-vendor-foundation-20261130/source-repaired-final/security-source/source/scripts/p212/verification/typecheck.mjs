// Same strict maintained persistence roots; emits actual compiler input hashes.
import ts from 'typescript';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
const p='artifacts/rahal/lib/rawEvidence/persistence/';
const roots=['runtimeReceiptA29.node.ts','runtimeAllocationProof.node.ts','resourceProofA34.node.ts',
 'privateConnectionA29.node.ts','rootSettlementRecovery.node.ts'].map(x=>p+x);
roots.push('scripts/p212/root-settlement.test.ts');
const options={target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext,moduleResolution:ts.ModuleResolutionKind.Bundler,
 lib:['lib.es2022.d.ts'],strict:true,noEmit:true,skipLibCheck:true,esModuleInterop:true,allowImportingTsExtensions:true,
 types:['node'],typeRoots:[path.resolve('artifacts/rahal/node_modules/@types')]};
const program=ts.createProgram(roots,options),dependencyOnly=process.argv.includes('--dependencies');
const diagnostics=dependencyOnly?[]:ts.getPreEmitDiagnostics(program);
const hash=n=>crypto.createHash('sha256').update(fs.readFileSync(n)).digest('hex');
fs.writeFileSync(path.join(process.env.RAHAL_P212_EVIDENCE_DIR,dependencyOnly?'typescript-dependencies.json':'typescript-inputs.json'),JSON.stringify({
 compiler:ts.version,compilerSHA256:hash('node_modules/typescript/lib/typescript.js'),
 runtime:process.version,runtimeSHA256:hash(process.execPath),roots,options,
 files:Object.fromEntries(program.getSourceFiles().map(s=>[s.fileName,hash(s.fileName)])),
 diagnostics:diagnostics.map(d=>({code:d.code,file:d.file?.fileName,message:ts.flattenDiagnosticMessageText(d.messageText,'\n')})),
 qualification:false},null,2),{flag:'wx'});
console.log(ts.formatDiagnosticsWithColorAndContext(diagnostics,{getCanonicalFileName:s=>s,getCurrentDirectory:()=>process.cwd(),getNewLine:()=>'\n'}));
process.exitCode=diagnostics.length?1:0;
