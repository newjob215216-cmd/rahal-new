// Compiler/source transformation only. Never import application/Worker code.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { integratedWorkerSource29 } from '../../artifacts/rahal/lib/rawEvidence/persistence/workerTransformA29.node.mjs';

const root=process.cwd(),out=path.dirname(fileURLToPath(import.meta.url));
const receiptSuffix='package-context';
const require=createRequire(path.join(root,'package.json')),ts=require('typescript');
const prefix='artifacts/rahal/lib/rawEvidence/persistence/';
const changed=['inspectionCleanup.node.ts','inspectionCleanup.node.test.ts',
  'catalogAcquireA28.node.ts','inspectionProcessA24.node.ts','workerTransformA29.node.mjs'];
const options={strict:true,noEmit:true,skipLibCheck:true,target:ts.ScriptTarget.ES2022,
  module:ts.ModuleKind.ESNext,moduleResolution:ts.ModuleResolutionKind.Bundler,allowJs:true,
  allowImportingTsExtensions:true,types:['node'],
  typeRoots:[path.join(root,'artifacts/api-server/node_modules/@types')]};
const virtual=path.join(root,prefix,'u2-inspection-cleanup.generated.ts');
// No image hash is supplied: the generated source retains the missing-image
// refusal. This is not a build artifact, launch configuration or trust receipt.
const generated=integratedWorkerSource29(path.join(root,prefix),'a30');
fs.writeFileSync(path.join(out,`current-worker.${receiptSuffix}.generated.ts.txt`),generated);
const summarize=diags=>diags.map(d=>({file:d.file?path.relative(root,d.file.fileName):null,
  line:d.file&&d.start!==undefined?d.file.getLineAndCharacterOfPosition(d.start).line+1:null,
  code:d.code,message:ts.flattenDiagnosticMessageText(d.messageText,'\n')}));
function check(before) {
  const host=ts.createCompilerHost(options),read=host.readFile.bind(host),exists=host.fileExists.bind(host);
  host.fileExists=f=>!before&&path.resolve(f)===virtual||exists(f);
  host.readFile=f=>{
    if(!before&&path.resolve(f)===virtual)return generated;
    const saved=path.join(out,'before-images',path.relative(root,f));
    return before&&fs.existsSync(saved)?fs.readFileSync(saved,'utf8'):read(f);
  };
  const files=changed.filter(p=>!before||fs.existsSync(path.join(out,'before-images',prefix,p)))
    .map(p=>path.join(root,prefix,p));
  if(!before)files.push(virtual);
  return summarize(ts.getPreEmitDiagnostics(ts.createProgram(files,options,host)));
}
const before=check(true),current=check(false);
const result={compiler:ts.version,typeRoots:options.typeRoots,toolingRuntime:{path:process.execPath,version:process.version},
  roots:changed.map(p=>prefix+p),generatedWorkerTypechecked:true,generatedWorkerExecuted:false,
  before,current,nativeQualification:false,sqliteOpened:false};
fs.writeFileSync(path.join(out,`typescript-check.${receiptSuffix}.json`),JSON.stringify(result,null,2)+'\n');
console.log(JSON.stringify({compiler:ts.version,before:before.length,current:current.length,
  diagnostics:current,typeRoots:options.typeRoots},null,2));
if(current.length)process.exitCode=1;
