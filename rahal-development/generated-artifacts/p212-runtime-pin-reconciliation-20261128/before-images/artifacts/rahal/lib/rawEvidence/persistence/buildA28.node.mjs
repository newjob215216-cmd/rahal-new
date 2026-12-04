/* Build only. No Owner/SQLite execution or behavioral qualification. */
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync,mkdirSync,statSync,existsSync,cpSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {dirname,join,resolve} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {rowWorkerSource28} from './workerTransformA28.node.mjs';
const p=dirname(fileURLToPath(import.meta.url)),out=join(p,'native-artifacts/a28/build'),run=join(p,'native-artifacts/a28/run');
mkdirSync(out,{recursive:true,mode:0o700});
const sha=path=>createHash('sha256').update(readFileSync(path)).digest('hex');
if(existsSync(join(out,'manifest.json'))){
  const prior=sha(join(out,'manifest.json')),saved=join(p,'native-artifacts/a28/revisions',prior);
  if(!existsSync(saved))cpSync(out,saved,{recursive:true,errorOnExist:true});
}
const artifact=path=>({path,sha256:sha(path),bytes:statSync(path).size});
const sqlite=join(p,'native-artifacts/a24/runtime/node-v26.13.0/deps/sqlite');
const commands=[],flags=['-std=c11','-O2','-Wall','-Wextra','-Werror'];
const cc=args=>{commands.push(['cc',...args]);execFileSync('cc',args,{stdio:'inherit'});};
cc([...flags,join(p,'runtimeTraceA28.node.c'),'-o',join(out,'runtime-trace')]);
for(const [source,name]of [['catalogReaderA28.node.c','catalog-reader.so'],['catalogCombinedA28.node.c','catalog-combined.so'],['authorityA28.node.c','authority.so']])
  cc([...flags,'-fPIC','-shared','-I',sqlite,join(p,source),'-o',join(out,name)]);
const generated=rowWorkerSource28(p);
writeFileSync(join(out,'generated-worker.ts'),generated);
const {build}=await import(pathToFileURL(resolve('node_modules/.pnpm/esbuild@0.27.3/node_modules/esbuild/lib/main.js')).href);
const built=await build({stdin:{contents:generated,resolveDir:p,sourcefile:'inspectionProcessA28.generated.ts',loader:'ts'},
  bundle:true,platform:'node',format:'cjs',target:'node26',metafile:true,outfile:join(out,'worker.cjs'),logLevel:'info'});
writeFileSync(join(out,'worker-metafile.json'),JSON.stringify(built.metafile,null,2)+'\n');
// Fresh A27 manifest/products in the A28 directory only; old products untouched.
execFileSync(process.execPath,[join(p,'inspectionBuildA27.node.mjs')],{
  env:{...process.env,RAHAL_A27_OUT:run},stdio:'inherit'});
const m=JSON.parse(readFileSync(join(run,'build/manifest.json'),'utf8'));
if(m.artifacts.runtime.sha256!=='adde40d1b7dfa57c8bc83cbc319758c3ec6ebba21363bb2fa752ea6b267ad1b0'
 ||m.artifacts.atomic.sha256!=='ee6c3b4cc4ad39b797c561df097360dd4e45b6dfb78fe252910710b810e62139')
 throw new Error('A28_APPROVED_RUNTIME_OR_SUPPORT_IDENTITY');
m.artifacts.bundle=artifact(join(out,'worker.cjs'));
m.artifacts.extension=artifact(join(out,'catalog-combined.so'));
for(const name of ['catalogReaderA28.node.c','catalogCombinedA28.node.c','catalogCapture.node.c',
  'catalogCapture.node.h','catalogLimitsA38.node.h','inspectionSha256A24.node.h',
  'guardianVfsA405.node.h','vfsAuthorityA408.node.h','sqliteEngineIdentityA407.node.h']){
  const path=join(p,name);m.inputs[path]={sha256:sha(path),bytes:statSync(path).size};
}
for(const [name]of Object.entries(built.metafile.inputs)){
  if(name==='<stdin>'||name==='inspectionProcessA28.generated.ts')continue;
  const path=resolve(name);if(existsSync(path))m.inputs[path]={sha256:sha(path),bytes:statSync(path).size};
}
m.a28={rowWorkerIntegrated:true,copier:'UNCHANGED_RETAINED_A24',observer:'OPT_IN_RAHaL_A28_TRACER',
  nativeAuthorityActivated:false,runtimeClosureComplete:false,behavioralQualification:'DEFERRED'};
writeFileSync(join(run,'build/manifest.json'),JSON.stringify(m,null,2)+'\n');
const artifacts={tracer:artifact(join(out,'runtime-trace')),reader:artifact(join(out,'catalog-reader.so')),
  combined:artifact(join(out,'catalog-combined.so')),authority:artifact(join(out,'authority.so')),
  worker:artifact(join(out,'worker.cjs'))};
writeFileSync(join(out,'manifest.json'),JSON.stringify({artifacts,commands,runManifest:artifact(join(run,'build/manifest.json')),
  exactNode:m.artifacts.runtime,exactSupport:m.artifacts.atomic,generatedSource:artifact(join(out,'generated-worker.ts')),
  SOURCE_COMPLETE:false,BUILD_VERIFIED:true,TEST_VERIFIED:false,UNIT_CLOSED:false,
  gates:{applicationAdmission:'CLOSED',nativeMaterialization:'REFUSED',capacityStatus:'NOT_RESERVED',accountingComplete:false}},
  null,2)+'\n');
console.log(JSON.stringify({build:out,nativeCommands:commands.length,workerBytes:artifacts.worker.bytes,
  retainedCopier:m.a27.retainedCopier,qualification:'DEFERRED'}));
