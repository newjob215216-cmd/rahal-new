/* Workspace Node compiler tool only; application modules are never imported. */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
const root=process.cwd(),out=path.resolve(process.argv[2]);
if(path.dirname(out)!==path.join(root,'generated-artifacts/p212-a422'))throw Error('A422_OUTPUT');
const ts=createRequire(path.join(root,'package.json'))('typescript');
const prefix='artifacts/rahal/lib/rawEvidence/persistence/';
const entry=JSON.parse(fs.readFileSync(path.join(out,'entry.json'),'utf8'));
const baseline=path.join(out,'entry-layout');
const changed=Object.keys(entry.tracked).filter(p=>p.startsWith(prefix)&&p.endsWith('.ts')&&
 createHash('sha256').update(fs.readFileSync(p)).digest('hex')!==entry.tracked[p]);
const {integratedWorkerSource29}=await import(pathToFileURL(path.join(root,prefix,'workerTransformA29.node.mjs')));
const nativeHash=createHash('sha256').update(fs.readFileSync(path.join(out,'build/catalogCombinedA28.node.so'))).digest('hex');
const virtual=path.join(root,prefix,'workerA422.generated.ts');
const live=integratedWorkerSource29(path.join(root,prefix),'a30',nativeHash);
const before=integratedWorkerSource29(path.join(baseline,prefix),'a30',nativeHash);
fs.writeFileSync(path.join(out,'a30-worker-current.ts'),live);
for(const p of changed){
 const source=fs.readFileSync(p,'utf8');
 const parsed=ts.createSourceFile(p,source,ts.ScriptTarget.Latest,true);
 if(parsed.parseDiagnostics.length)throw Error(p+': '+JSON.stringify(parsed.parseDiagnostics));
}
const js=ts.transpileModule(live,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}});
new vm.SourceTextModule(js.outputText);
const options={strict:true,noEmit:true,skipLibCheck:true,target:ts.ScriptTarget.ES2022,
 module:ts.ModuleKind.ESNext,moduleResolution:ts.ModuleResolutionKind.Bundler,
 allowImportingTsExtensions:true,types:['node'],typeRoots:[path.join(root,'node_modules/@types')]};
function check(old){
 const host=ts.createCompilerHost(options),read=host.readFile.bind(host),exists=host.fileExists.bind(host);
 host.fileExists=f=>path.resolve(f)===virtual||exists(f);
 host.readFile=f=>{
  if(path.resolve(f)===virtual)return old?before:live;
  const relative=path.relative(root,f),saved=path.join(baseline,relative);
  return old&&relative.startsWith(prefix)&&fs.existsSync(saved)?fs.readFileSync(saved,'utf8'):read(f);
 };
 return ts.getPreEmitDiagnostics(ts.createProgram([...changed.map(p=>path.join(root,p)),virtual],options,host)).map(d=>({
  file:d.file?path.relative(root,d.file.fileName):null,code:d.code,
  message:ts.flattenDiagnosticMessageText(d.messageText,'\n')}));
}
const old=check(true),current=check(false),counts=new Map();
const key=d=>JSON.stringify([d.file,d.code,d.message]);
for(const d of old)counts.set(key(d),(counts.get(key(d))??0)+1);
const introduced=current.filter(d=>{const k=key(d),n=counts.get(k)??0;if(n){counts.set(k,n-1);return false;}return true;});
const result={compiler:ts.version,changedRoots:changed,baseline:old,current,introduced,
 fullAPITypecheck:false,applicationExecuted:false,generatedWorkerExecuted:false};
fs.writeFileSync(path.join(out,'changed-typescript-semantic.json'),JSON.stringify(result,null,2)+'\n');
console.log(JSON.stringify({changedRoots:changed.length,baseline:old.length,current:current.length,introduced:introduced.length}));
if(introduced.length)process.exitCode=1;
