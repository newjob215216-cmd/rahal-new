/* Changed-path semantic TypeScript check. Reads compiler/source only.
 * Does not link/evaluate an application module, open SQLite or start actors. */
import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
import {pathToFileURL} from 'node:url';
const root=process.cwd(),out=path.resolve(process.argv[2]);
if(path.dirname(out)!==path.join(root,'generated-artifacts/p212-a421'))
  throw Error('A421_ISOLATED_TYPE_OUTPUT');
const ts=createRequire(path.join(root,'package.json'))('typescript');
const prefix='artifacts/rahal/lib/rawEvidence/persistence/';
const virtual=path.join(root,prefix,'workerA421.generated.ts');
const live=fs.readFileSync(path.join(out,'a30-worker-current.ts'),'utf8');
const beforeRoot=path.join(out,'entry-layout',prefix);
const {integratedWorkerSource29}=await import(pathToFileURL(
  path.join(beforeRoot,'workerTransformA29.node.mjs')).href);
// Construct historical text for comparison, never execute that worker.
const before=integratedWorkerSource29(beforeRoot,'a30');
const options={strict:true,noEmit:true,skipLibCheck:true,
  target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext,
  moduleResolution:ts.ModuleResolutionKind.Bundler,allowImportingTsExtensions:true,
  types:['node'],typeRoots:[path.join(root,'node_modules/@types')]};
function check(baseline){
  const host=ts.createCompilerHost(options),read=host.readFile.bind(host),
    exists=host.fileExists.bind(host);
  host.fileExists=file=>path.resolve(file)===virtual||exists(file);
  host.readFile=file=>{
    if(path.resolve(file)===virtual)return baseline?before:live;
    if(baseline){
      const relative=path.relative(root,file);
      if(relative.startsWith(prefix)){
        const saved=path.join(out,'entry-layout',relative);
        if(fs.existsSync(saved))return fs.readFileSync(saved,'utf8');
      }
    }
    return read(file);
  };
  return ts.getPreEmitDiagnostics(ts.createProgram([
    path.join(root,prefix,'catalogAcquireA28.node.ts'),virtual],options,host)).map(d=>({
      file:d.file?path.relative(root,d.file.fileName):null,code:d.code,
      line:d.file&&d.start!==undefined?d.file.getLineAndCharacterOfPosition(d.start).line+1:null,
      message:ts.flattenDiagnosticMessageText(d.messageText,'\n'),
    }));
}
const baseline=check(true),current=check(false);
const key=d=>JSON.stringify([d.file,d.code,d.message]);
const counts=new Map();
for(const d of baseline)counts.set(key(d),(counts.get(key(d))??0)+1);
const introduced=current.filter(d=>{
  const k=key(d),n=counts.get(k)??0;
  if(n){counts.set(k,n-1);return false;}
  return true;
});
const result={scope:'CHANGED_ROW_ACQUISITION_AND_ACTUAL_GENERATED_WORKER',
  compiler:ts.version,baseline,current,introduced,applicationExecuted:false,
  fullAPITypecheck:false};
fs.writeFileSync(path.join(out,'changed-typescript-semantic.json'),JSON.stringify(result,null,2)+'\n');
console.log(JSON.stringify(result));
process.exitCode=introduced.length?1:0;
