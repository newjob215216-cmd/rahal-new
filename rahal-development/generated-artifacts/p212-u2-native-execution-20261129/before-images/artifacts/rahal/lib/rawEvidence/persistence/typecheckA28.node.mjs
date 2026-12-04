/* Static compiler only: never imports/evaluates the production TS modules. */
import {createRequire} from 'node:module';
import {readFileSync,writeFileSync,readdirSync} from 'node:fs';
import {dirname,join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {rowWorkerSource28} from './workerTransformA28.node.mjs';
const p=dirname(fileURLToPath(import.meta.url)),project=resolve(p,'../../..');
const ts=createRequire(join(project,'package.json'))('typescript');
const options={strict:true,noEmit:true,skipLibCheck:true,target:ts.ScriptTarget.ES2022,
  module:ts.ModuleKind.ESNext,moduleResolution:ts.ModuleResolutionKind.Bundler,
  allowImportingTsExtensions:true,types:['node'],typeRoots:[join(project,'node_modules/@types'),resolve('node_modules/@types')]};
const files=readdirSync(p).filter(n=>n.endsWith('A28.node.ts')||n==='qualificationA28.node.test.ts')
  .map(n=>join(p,n));
const original=join(p,'inspectionProcessA24.node.ts');
files.push(original,join(p,'inspectionActualA27.node.ts'));
const host=ts.createCompilerHost(options),read=host.readFile.bind(host),generated=rowWorkerSource28(p);
host.readFile=path=>resolve(path)===original?generated:read(path);
const program=ts.createProgram(files,options,host);
const diagnostics=ts.getPreEmitDiagnostics(program);
const format=ts.formatDiagnosticsWithColorAndContext(diagnostics,{
  getCurrentDirectory:()=>process.cwd(),getCanonicalFileName:x=>x,getNewLine:()=>'\n',
});
writeFileSync(join(p,'native-artifacts/a28/typecheck-result.json'),JSON.stringify({
  compiler:ts.version,packageLocal:true,strict:true,noEmit:true,sourceFiles:files,diagnostics:diagnostics.length,
  generatedWorkerValidated:true,TEST_VERIFIED:false},null,2)+'\n');
if(format)process.stderr.write(format);else console.log(`A28 strict TypeScript ${ts.version}: ${files.length} entries, zero diagnostics`);
process.exitCode=diagnostics.length?1:0;
