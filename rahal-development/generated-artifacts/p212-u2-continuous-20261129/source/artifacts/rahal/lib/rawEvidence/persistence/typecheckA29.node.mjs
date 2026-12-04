/* Static check, including the actual modified Repository and Store. Compares
 * unchanged baseline diagnostics instead of editing protected legacy code. */
import {createRequire} from 'node:module';
import {readFileSync,writeFileSync,readdirSync,existsSync} from 'node:fs';
import {join,dirname,resolve,basename} from 'node:path';
import {fileURLToPath} from 'node:url';
import {integratedWorkerSource29} from './workerTransformA29.node.mjs';
export function typecheckPersistence29(version='a29'){
if(!['a29','a30'].includes(version))throw new Error('PERSISTENCE_TYPECHECK_DESTINATION');
const p=dirname(fileURLToPath(import.meta.url)),project=resolve(p,'../../..');
const ts=createRequire(join(project,'package.json'))('typescript'),out=join(p,`native-artifacts/${version}`);
const baselineFolder=version==='a30'?'baseline':'source-preserved';
// Exact source declarations, not execution of an old or new SQLite engine.
function retainedDeclarations(text){
  const source=ts.createSourceFile('sqlite.node.ts',text,ts.ScriptTarget.Latest,true,ts.ScriptKind.TS);
  return source.statements.filter(s=>!ts.isImportDeclaration(s)&&
    !(ts.isClassDeclaration(s)&&s.name?.text==='SqliteStore')).map(s=>s.getText(source));
}
const oldSchema=retainedDeclarations(readFileSync(join(out,baselineFolder,'sqlite.node.ts'),'utf8'));
const newSchema=retainedDeclarations(readFileSync(join(p,'sqlite.node.ts'),'utf8'));
const retainedDeclarationsIdentical=JSON.stringify(oldSchema)===JSON.stringify(newSchema);
if(!retainedDeclarationsIdentical)throw new Error('A29_RETAINED_SCHEMA_OR_GATE_CHANGED');
writeFileSync(join(out,'schema-integrity.json'),JSON.stringify({retainedDeclarationsIdentical,declarations:oldSchema.length,
  scope:'All non-import top-level declarations except SqliteStore class, including schema, indexes, FK timing and opening refusal'},null,2)+'\n');
const opts={strict:true,noEmit:true,skipLibCheck:true,target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext,
  moduleResolution:ts.ModuleResolutionKind.Bundler,allowImportingTsExtensions:true,types:['node'],
  typeRoots:[join(project,'node_modules/@types'),resolve('node_modules/@types')]};
const roots=readdirSync(p).filter(n=>n.endsWith('A29.node.ts')||n==='qualificationA29.node.test.ts'||
  version==='a30'&&/A30\.node(?:\.test)?\.ts$/.test(n))
  .map(n=>join(p,n));
roots.push(join(p,'repository.ts'),join(p,'sqlite.node.ts'),join(p,'inspectionActualA27.node.ts'),join(p,'inspectionProcessA24.node.ts'));
function check(baseline){
  const host=ts.createCompilerHost(opts),read=host.readFile.bind(host),old=join(out,baselineFolder);
  host.readFile=path=>{
    if(baseline&&dirname(resolve(path))===p&&existsSync(join(old,basename(path))))return read(join(old,basename(path)));
    if(!baseline&&resolve(path)===join(p,'inspectionProcessA24.node.ts'))return integratedWorkerSource29(p);
    return read(path);
  };
  const files=baseline?[join(p,'repository.ts'),join(p,'sqlite.node.ts')]:roots;
  return ts.getPreEmitDiagnostics(ts.createProgram(files,opts,host));
}
const key=d=>{
  const line=d.file&&d.start!==undefined?d.file.text.split(/\r?\n/)[d.file.getLineAndCharacterOfPosition(d.start).line].trim():'';
  return [d.file?.fileName,d.code,line,ts.flattenDiagnosticMessageText(d.messageText,'\n')].join('|');
};
const before=check(true),known=new Set(before.map(key)),after=check(false);
const introduced=after.filter(d=>!known.has(key(d)));
const format=ds=>ts.formatDiagnosticsWithColorAndContext(ds,{getCurrentDirectory:()=>process.cwd(),getCanonicalFileName:x=>x,getNewLine:()=>'\n'});
if(introduced.length)process.stderr.write(format(introduced));
const result={compiler:ts.version,packageLocal:true,strict:true,noEmit:true,entries:roots.length,
  baselineDiagnostics:before.map(d=>({code:d.code,file:d.file?.fileName,message:ts.flattenDiagnosticMessageText(d.messageText,'\n')})),
  currentDiagnostics:after.length,introducedDiagnostics:introduced.length,generatedWorkerChecked:true,testsExecuted:0};
writeFileSync(join(out,'typecheck.json'),JSON.stringify(result,null,2)+'\n');
console.log(JSON.stringify({compiler:ts.version,entries:roots.length,baseline:before.length,current:after.length,introduced:introduced.length}));
process.exitCode=introduced.length?1:0;
}
if(resolve(process.argv[1]??'')===fileURLToPath(import.meta.url))typecheckPersistence29();
