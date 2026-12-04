// Same compiler context as Wave4 changed-types, scoped to this task only.
import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
const root=process.cwd(),ts=createRequire(path.join(root,'package.json'))('typescript');
const options={strict:true,noEmit:true,skipLibCheck:true,target:ts.ScriptTarget.ES2022,
  module:ts.ModuleKind.ESNext,moduleResolution:ts.ModuleResolutionKind.Bundler,
  allowImportingTsExtensions:true,types:['node'],
  typeRoots:[path.join(root,'artifacts/api-server/node_modules/@types')]};
const roots=['catalogAcquireA28.node.ts','rowReaderCleanup.node.test.ts']
  .map(n=>'artifacts/rahal/lib/rawEvidence/persistence/'+n);
function check(baseline){
  const host=ts.createCompilerHost(options),read=host.readFile.bind(host);
  if(baseline)host.readFile=p=>path.resolve(p)===path.resolve(roots[0])?
    fs.readFileSync(new URL('before/'+roots[0],import.meta.url),'utf8'):read(p);
  return ts.getPreEmitDiagnostics(ts.createProgram(roots,options,host)).map(d=>({
    file:d.file?path.relative(root,d.file.fileName):null,code:d.code,
    line:d.file&&d.start!==undefined?d.file.getLineAndCharacterOfPosition(d.start).line+1:null,
    message:ts.flattenDiagnosticMessageText(d.messageText,'\n')}));
}
const diagnostics=check(false),baselineDiagnostics=check(true);
console.log(JSON.stringify({compiler:ts.version,tool:process.execPath,version:process.version,
  roots,options,diagnostics,baselineDiagnostics},null,2));
if(diagnostics.length)process.exitCode=1;
