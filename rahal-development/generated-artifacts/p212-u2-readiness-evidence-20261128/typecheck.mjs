// Identical compiler/options/package ambient context; add the changed Process
// entry as a static root. Source/declarations are read, never executed.
import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
const root=process.cwd(),ts=createRequire(path.join(root,'package.json'))('typescript');
const prefix='artifacts/rahal/lib/rawEvidence/persistence/';
const roots=['resourceProofA34.node.ts','resourceCatalogProofA34.node.ts','resourceCatalogProofA34.node.test.ts',
  'resourceProofA33.node.test.ts','inspectionProcessA24.node.ts'].map(n=>prefix+n);
const options={strict:true,noEmit:true,skipLibCheck:true,target:ts.ScriptTarget.ES2022,
  module:ts.ModuleKind.ESNext,moduleResolution:ts.ModuleResolutionKind.Bundler,
  allowImportingTsExtensions:true,types:['node'],
  typeRoots:[path.join(root,'artifacts/api-server/node_modules/@types')]};
const program=ts.createProgram(roots,options);
const diagnostics=ts.getPreEmitDiagnostics(program).map(d=>({
  file:d.file?path.relative(root,d.file.fileName):null,code:d.code,
  line:d.file&&d.start!==undefined?d.file.getLineAndCharacterOfPosition(d.start).line+1:null,
  message:ts.flattenDiagnosticMessageText(d.messageText,'\n')}));
const sha=p=>createHash('sha256').update(fs.readFileSync(p)).digest('hex');
console.log(JSON.stringify({runtime:{path:process.execPath,version:process.version,sha256:sha(process.execPath)},
  compiler:ts.version,roots,options,diagnostics,
  inputs:Object.fromEntries(program.getSourceFiles().map(s=>[path.relative(root,s.fileName),sha(s.fileName)]))},null,2));
process.exitCode=diagnostics.length?1:0;
