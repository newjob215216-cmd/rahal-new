// Established strict/noEmit persistence compiler context; no SQLite import.
import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
const root=process.cwd(),ts=createRequire(path.join(root,'package.json'))('typescript');
const prefix='artifacts/rahal/lib/rawEvidence/persistence/';
const roots=['storeOwnership.node.ts','integratedInspectionLifecycle.node.test.ts'].map(n=>prefix+n);
const options={strict:true,noEmit:true,skipLibCheck:true,target:ts.ScriptTarget.ES2022,
  module:ts.ModuleKind.ESNext,moduleResolution:ts.ModuleResolutionKind.Bundler,
  allowImportingTsExtensions:true,types:['node'],
  typeRoots:[path.join(root,'artifacts/api-server/node_modules/@types')]};
function check(baseline){
  const host=ts.createCompilerHost(options),read=host.readFile.bind(host);
  if(baseline)host.readFile=p=>{
    const local=path.relative(root,p);
    return roots.includes(local)?fs.readFileSync(new URL('before-images/'+local,import.meta.url),'utf8'):read(p);
  };
  const program=ts.createProgram(roots,options,host);
  const diagnostics=ts.getPreEmitDiagnostics(program).map(d=>({
    file:d.file?path.relative(root,d.file.fileName):null,code:d.code,
    line:d.file&&d.start!==undefined?d.file.getLineAndCharacterOfPosition(d.start).line+1:null,
    sourceLine:d.file&&d.start!==undefined?d.file.text.split(/\r?\n/)[d.file.getLineAndCharacterOfPosition(d.start).line].trim():null,
    message:ts.flattenDiagnosticMessageText(d.messageText,'\n')}));
  return {diagnostics,files:program.getSourceFiles().map(s=>s.fileName)};
}
const before=check(true),after=check(false);
const key=d=>JSON.stringify([d.file,d.code,d.sourceLine,d.message]);
const remaining=new Map();
for(const d of before.diagnostics)remaining.set(key(d),(remaining.get(key(d))??0)+1);
const introduced=after.diagnostics.filter(d=>{
  const count=remaining.get(key(d))??0;if(!count)return true;
  remaining.set(key(d),count-1);return false;
});
const sha=p=>createHash('sha256').update(fs.readFileSync(p)).digest('hex');
console.log(JSON.stringify({compiler:ts.version,compilerPath:createRequire(path.join(root,'package.json')).resolve('typescript'),
  runtime:{path:process.execPath,version:process.version,sha256:sha(process.execPath)},
  roots,options,baselineDiagnostics:before.diagnostics,currentDiagnostics:after.diagnostics,introducedDiagnostics:introduced,
  checkedInputs:Object.fromEntries(after.files.map(p=>[path.relative(root,p),sha(p)])),
  scope:'SCOPED_STATIC_CHECK_NOT_FULL_API_OR_NATIVE_QUALIFICATION'},null,2));
process.exitCode=introduced.length?1:0;
