/* Build only: no SQLite/Owner execution and no A28 output replacement. */
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync,mkdirSync,statSync,existsSync,cpSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {join,dirname,resolve} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {integratedWorkerSource29} from './workerTransformA29.node.mjs';
export async function buildPersistence29(version='a29'){
if(!['a29','a30'].includes(version))throw new Error('PERSISTENCE_BUILD_DESTINATION');
const p=dirname(fileURLToPath(import.meta.url)),out=join(p,`native-artifacts/${version}/build`),run=join(p,`native-artifacts/${version}/run`);
mkdirSync(out,{recursive:true,mode:0o700});
const sha=f=>createHash('sha256').update(readFileSync(f)).digest('hex'),item=path=>({path,sha256:sha(path),bytes:statSync(path).size});
if(existsSync(join(out,'manifest.json'))){
  const saved=join(p,`native-artifacts/${version}/revisions`,sha(join(out,'manifest.json')));
  if(!existsSync(saved)){cpSync(out,saved,{recursive:true});if(existsSync(join(run,'build')))cpSync(join(run,'build'),join(saved,'run-build'),{recursive:true});}
}
const headers=join(p,'native-artifacts/a24/runtime/node-v26.13.0-linux-x64/include/node');
const sqlite=join(p,'native-artifacts/a24/runtime/node-v26.13.0/deps/sqlite');
const flags=['-std=c11','-O2','-Wall','-Wextra','-Werror'],commands=[];
const cc=args=>{commands.push(['cc',...args]);execFileSync('cc',args,{stdio:'inherit'});};
cc([...flags,join(p,'runtimeTraceA28.node.c'),'-o',join(out,'runtime-trace')]);
for(const [source,name]of [['catalogReaderA28.node.c','reader.so'],['catalogCombinedA28.node.c','combined.so'],['authorityA28.node.c','authority.so']])
  cc([...flags,...(version==='a30'&&name==='combined.so'?['-DRAHAL_A30_REGISTERED_CLEANUP']:[]),'-fPIC','-shared','-I',sqlite,join(p,source),'-o',join(out,name)]);
cc([...flags,'-fPIC','-shared','-I',headers,'-I',sqlite,join(p,'connectionHostA29.node.c'),'-o',join(out,'connection-host.node')]);
// Bind the actual newly compiled extension, not a historical output or
// caller/environment digest. This does not authorize a worker launch.
const source=integratedWorkerSource29(p,version,sha(join(out,'combined.so')));writeFileSync(join(out,'worker.ts'),source);
const {build}=await import(pathToFileURL(resolve('node_modules/.pnpm/esbuild@0.27.3/node_modules/esbuild/lib/main.js')).href);
const bundled=await build({stdin:{contents:source,resolveDir:p,sourcefile:'workerA29.generated.ts',loader:'ts'},
  bundle:true,platform:'node',format:'cjs',target:'node26',outfile:join(out,'worker.cjs'),metafile:true,logLevel:'info'});
writeFileSync(join(out,'worker-metafile.json'),JSON.stringify(bundled.metafile,null,2)+'\n');
execFileSync(process.execPath,[join(p,'inspectionBuildA27.node.mjs')],{env:{...process.env,RAHAL_A27_OUT:run},stdio:'inherit'});
const m=JSON.parse(readFileSync(join(run,'build/manifest.json'),'utf8'));
if(version==='a30'){
  // Only replace auxiliary cleanup. Keep its retained execution, source ACK
  // and drain algorithm, but compile out its name-only Scratch deletion.
  const aux=join(out,'auxiliary-guardian');
  cc([...flags,'-DRAHAL_A30_REGISTERED_CLEANUP',
    `-DA26_SHIM_PATH="${m.a26.shim.path}"`,`-DA26_SHIM_SHA="${m.a26.shim.sha256}"`,
    join(p,'inspectionGuardianA26.node.c'),'-o',aux]);
  m.artifacts.guardian=item(aux);
  m.scratchCleanup='A30_EARLY_GUARDIAN_REGISTRY';
}
if(m.artifacts.runtime.sha256!=='0adde40d1b7dfa57c8bc83cbc319758c3ec6ebba21363bb2fa752ea6b267ad1b'||
 m.artifacts.atomic.sha256!=='39ee6c3b4cc4ad39b797c561df097360dd4e45b6dfb78fe252910710b810e621')throw new Error('A29_APPROVED_IDENTITIES');
m.artifacts.bundle=item(join(out,'worker.cjs'));m.artifacts.extension=item(join(out,'combined.so'));
// Bind the native catalog translation units AND their private header closure.
// JS bundler metadata cannot account for C includes. Older source receipts
// remain historical; rebuilding must not silently omit the new VFS/engine pins.
for(const name of ['catalogReaderA28.node.c','catalogCombinedA28.node.c','catalogCapture.node.c',
  'catalogCapture.node.h','catalogLimitsA38.node.h','inspectionSha256A24.node.h',
  'guardianVfsA405.node.h','vfsAuthorityA408.node.h','sqliteEngineIdentityA407.node.h',
  ...(version==='a30'?['scratchCloseA30.node.c']:[])]){
  const f=join(p,name);m.inputs[f]={sha256:sha(f),bytes:statSync(f).size};
}
// Current source provenance; unchanged baseline source claims are not recycled
// for authorized Store/Repository integrations.
for(const name of Object.keys(m.inputs))if(existsSync(name))m.inputs[name]={sha256:sha(name),bytes:statSync(name).size};
for(const name of Object.keys(bundled.metafile.inputs)){
  const f=resolve(name);if(existsSync(f))m.inputs[f]={sha256:sha(f),bytes:statSync(f).size};
}
m.a29={tracer:item(join(out,'runtime-trace')),host:item(join(out,'connection-host.node')),
  mandatoryObserver:true,rowReaderIntegrated:true,capabilityIssuer:'DISABLED',behavioralQualification:'DEFERRED'};
writeFileSync(join(run,'build/manifest.json'),JSON.stringify(m,null,2)+'\n');
const artifacts={tracer:m.a29.tracer,host:m.a29.host,worker:m.artifacts.bundle,combined:m.artifacts.extension,
  authority:item(join(out,'authority.so')),reader:item(join(out,'reader.so'))};
writeFileSync(join(out,'manifest.json'),JSON.stringify({artifacts,host:m.a29.host,commands,runManifest:item(join(run,'build/manifest.json')),
  exactNode:m.artifacts.runtime,exactSupport:m.artifacts.atomic,generatedWorker:item(join(out,'worker.ts')),
  SOURCE_COMPLETE:false,BUILD_VERIFIED:true,TEST_VERIFIED:false,UNIT_CLOSED:false,
  applicationAdmission:'CLOSED',nativeMaterialization:'REFUSED',capacityStatus:'NOT_RESERVED',accountingComplete:false},null,2)+'\n');
console.log(JSON.stringify({nativeCommands:commands.length,retainedCommands:m.a27.commands.length,workerBytes:m.artifacts.bundle.bytes,behavioralTests:0}));
}
if(resolve(process.argv[1]??'')===fileURLToPath(import.meta.url))await buildPersistence29();
