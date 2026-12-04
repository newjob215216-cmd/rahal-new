import ts from 'typescript';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
const root=process.cwd(),out=path.dirname(new URL(import.meta.url).pathname);
const P='artifacts/rahal/lib/rawEvidence/persistence/';
const roots=['resourceProofA34.node.ts','catalogAllocationProof.node.ts','runtimeAllocationProof.node.ts',
 'productionInspectionSession.node.ts','privateConnectionA29.node.ts','runtimeObserverBudget.node.ts'].map(n=>P+n);
const options={target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext,
 moduleResolution:ts.ModuleResolutionKind.Bundler,lib:['lib.es2022.d.ts'],strict:true,
 noEmit:true,skipLibCheck:true,esModuleInterop:true,allowImportingTsExtensions:true,
 types:['node'],typeRoots:[path.join(root,'artifacts/rahal/node_modules/@types')]};
const p=ts.createProgram(roots,options),d=ts.getPreEmitDiagnostics(p);
const hash=n=>crypto.createHash('sha256').update(fs.readFileSync(n)).digest('hex');
fs.writeFileSync(out+'/compile.json',JSON.stringify({compiler:ts.version,
 compilerSHA256:hash('node_modules/typescript/lib/typescript.js'),toolingNode:process.version,
 executable:process.execPath,executableSHA256:hash(process.execPath),roots,options,
 sources:Object.fromEntries(p.getSourceFiles().filter(s=>!s.fileName.includes('node_modules')).map(s=>[s.fileName,hash(s.fileName)])),
 diagnostics:d.map(x=>({code:x.code,file:x.file?.fileName,message:ts.flattenDiagnosticMessageText(x.messageText,'\n')}))
},null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify({compiler:ts.version,roots:roots.length,projectSources:p.getSourceFiles().filter(s=>!s.fileName.includes('node_modules')).length,diagnostics:d.length}));
process.exitCode=d.length?1:0;
