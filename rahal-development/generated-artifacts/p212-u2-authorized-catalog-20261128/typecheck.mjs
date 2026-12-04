import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
const root=process.cwd(), ts=createRequire(path.join(root,'package.json'))('typescript');
const names=['catalogColumnAttributes.node.ts','catalogColumnAttributes.node.test.ts',
  'catalogColumnParity.node.test.ts',
  'catalogStage.node.test.ts','boundedComparator.node.ts','sqlite.node.ts',
  'guardDecisionRegister.node.test.ts','physicalCatalogFile.node.test.ts'];
const roots=names.map(n=>'artifacts/rahal/lib/rawEvidence/persistence/'+n);
roots.push('docs/authority/guardDecisionRegister.node.ts');
const options={strict:true,noEmit:true,skipLibCheck:true,target:ts.ScriptTarget.ES2022,
  module:ts.ModuleKind.ESNext,moduleResolution:ts.ModuleResolutionKind.Bundler,
  allowImportingTsExtensions:true,types:['node'],
  typeRoots:[path.join(root,'artifacts/api-server/node_modules/@types')]};
const diagnostics=ts.getPreEmitDiagnostics(ts.createProgram(roots,options)).map(d=>({
  file:d.file?path.relative(root,d.file.fileName):null,code:d.code,
  line:d.file&&d.start!==undefined?d.file.getLineAndCharacterOfPosition(d.start).line+1:null,
  message:ts.flattenDiagnosticMessageText(d.messageText,'\n')}));
console.log(JSON.stringify({compiler:ts.version,tool:process.execPath,version:process.version,
  roots,options,diagnostics},null,2));
if(diagnostics.length)process.exitCode=1;
