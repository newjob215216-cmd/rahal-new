import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
const root=process.cwd(),ts=createRequire(path.join(root,'package.json'))('typescript');
const options={strict:true,noEmit:true,skipLibCheck:true,target:ts.ScriptTarget.ES2022,
 module:ts.ModuleKind.ESNext,moduleResolution:ts.ModuleResolutionKind.Bundler,
 allowImportingTsExtensions:true,types:['node'],
 typeRoots:[path.join(root,'artifacts/api-server/node_modules/@types')]};
const roots=['artifacts/rahal/lib/rawEvidence/persistence/metadataWiringWave2.node.test.ts'];
const program=ts.createProgram(roots,options);
const diagnostics=ts.getPreEmitDiagnostics(program).map(d=>({
 file:d.file?path.relative(root,d.file.fileName):null,code:d.code,
 line:d.file&&d.start!==undefined?d.file.getLineAndCharacterOfPosition(d.start).line+1:null,
 message:ts.flattenDiagnosticMessageText(d.messageText,'\n')}));
const result={compiler:ts.version,tool:process.execPath,version:process.version,
 roots,options,diagnostics,productionTypeScriptModified:false};
fs.writeFileSync('generated-artifacts/p212-u2-wave4-infrastructure-20261126/checks-attempt2/changed-types.json',
 JSON.stringify(result,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify(result,null,2));if(diagnostics.length)process.exitCode=1;
