import path from 'node:path';
import {createRequire} from 'node:module';
const root=process.cwd(),ts=createRequire(path.join(root,'package.json'))('typescript');
const options={strict:true,noEmit:true,skipLibCheck:true,target:ts.ScriptTarget.ES2022,
 module:ts.ModuleKind.ESNext,moduleResolution:ts.ModuleResolutionKind.Bundler,
 allowImportingTsExtensions:true,types:['node'],typeRoots:[path.join(root,'artifacts/api-server/node_modules/@types')]};
const roots=['scripts/p212/guard-owner-review.ts','scripts/p212/export-guard-owner-review.ts','scripts/p212/guard-owner-review.node.test.ts'];
const baseline=['guardCatalog.node.ts','guardSpecification.node.ts','guardResponsibilities.node.ts']
 .map(n=>'artifacts/rahal/lib/rawEvidence/persistence/'+n);
function check(files){return ts.getPreEmitDiagnostics(ts.createProgram(files,options)).map(d=>({
 file:d.file?path.relative(root,d.file.fileName):null,code:d.code,
 line:d.file&&d.start!==undefined?d.file.getLineAndCharacterOfPosition(d.start).line+1:null,
 message:ts.flattenDiagnosticMessageText(d.messageText,'\n')}));}
const baselineDiagnostics=check(baseline),diagnostics=check(roots);
const fresh=diagnostics.filter(d=>!baselineDiagnostics.some(b=>JSON.stringify(b)===JSON.stringify(d)));
console.log(JSON.stringify({compiler:ts.version,node:process.version,roots,baseline,options,diagnostics,baselineDiagnostics,newDiagnostics:fresh},null,2));
if(fresh.length)process.exitCode=1;
