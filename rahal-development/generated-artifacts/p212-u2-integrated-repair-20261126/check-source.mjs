import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
const root=process.cwd(),out=path.dirname(fileURLToPath(import.meta.url));
const ts=createRequire(path.join(root,'package.json'))('typescript');
const p='artifacts/rahal/lib/rawEvidence/persistence/';
const current=['storeOwnership.node.ts','guardianAnchorA413.node.ts','privateConnectionA29.node.ts',
  'inspectionAsyncCleanup.node.ts','inspectionFailure.node.ts','integratedInspectionLifecycle.node.test.ts'];
const options={strict:true,noEmit:true,skipLibCheck:true,allowJs:true,
  target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext,moduleResolution:ts.ModuleResolutionKind.Bundler,
  allowImportingTsExtensions:true,types:['node'],typeRoots:[path.join(root,'artifacts/api-server/node_modules/@types')]};
function diagnostics(before){
  const host=ts.createCompilerHost(options),read=host.readFile.bind(host);
  if(before)host.readFile=file=>{
    const rel=path.relative(root,file),saved=path.join(out,'before-images',rel);
    return fs.existsSync(saved)?fs.readFileSync(saved,'utf8'):read(file);
  };
  return ts.getPreEmitDiagnostics(ts.createProgram(
    (before?current.slice(0,3):current).map(f=>path.join(root,p+f)),options,host)).map(d=>({
      file:d.file?path.relative(root,d.file.fileName):null,code:d.code,
      line:d.file&&d.start!==undefined?d.file.getLineAndCharacterOfPosition(d.start).line+1:null,
      message:ts.flattenDiagnosticMessageText(d.messageText,'\n')}));
}
const result={compiler:ts.version,tool:{path:process.execPath,version:process.version},options,
  roots:current,before:diagnostics(true),after:diagnostics(false)};
fs.writeFileSync(path.join(out,process.argv[2]??'scoped-types.json'),JSON.stringify(result,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify(result,null,2));
if(result.before.length||result.after.length)process.exitCode=1;
