/* Build only: the host Node is not a native qualification runtime. */
import { createHash } from 'node:crypto';
import { readFileSync,writeFileSync,mkdirSync,statSync,chmodSync,realpathSync } from 'node:fs';
import { resolve,dirname,join } from 'node:path';
import { fileURLToPath,pathToFileURL } from 'node:url';
import { execFileSync } from 'node:child_process';
const root=dirname(fileURLToPath(import.meta.url)),workspace=process.cwd();
const a=join(root,'native-artifacts/a24'),out=join(a,'build'),headers=join(a,'runtime/node-v26.13.0-linux-x64/include/node');
mkdirSync(out,{recursive:true,mode:0o700});chmodSync(out,0o700);
const hash=p=>createHash('sha256').update(readFileSync(p)).digest('hex');
const artifact=path=>({path,sha256:hash(path),bytes:statSync(path).size});
const commands=[];
const cc=(args)=>{commands.push(['cc',...args]);execFileSync('cc',args,{stdio:'inherit'});};
const flags=['-std=c11','-O2','-Wall','-Wextra','-Werror'];
cc([...flags,'-MMD','-MF',join(out,'support.d'),'-fPIC','-shared','-I',headers,join(root,'inspectionSupportA24.node.c'),'-o',join(out,'support.node')]);
cc([...flags,'-MMD','-MF',join(out,'lease.d'),'-fPIC','-shared','-DRAHAL_A24','-I',headers,join(root,'storeLease.node.c'),'-o',join(out,'lease.node')]);
cc([...flags,'-MMD','-MF',join(out,'guardian.d'),join(root,'inspectionGuardianA24.node.c'),'-o',join(out,'guardian')]);
const {build}=await import(pathToFileURL(resolve('node_modules/.pnpm/esbuild@0.27.3/node_modules/esbuild/lib/main.js')).href);
const result=await build({entryPoints:[join(root,'inspectionProcessA24.node.ts')],bundle:true,platform:'node',format:'cjs',
  target:'node26',outfile:join(out,'worker.cjs'),metafile:true,logLevel:'info'});
writeFileSync(join(out,'worker-metafile.json'),JSON.stringify(result.metafile,null,2)+'\n');
const inputs={};
const includes=['support','lease','guardian'].flatMap(n=>readFileSync(join(out,n+'.d'),'utf8').replace(/\\\n/g,'').split(':')[1].trim().split(/\s+/));
for(const file of [...Object.keys(result.metafile.inputs).map(p=>resolve(p)),
  ...includes,
  ...['inspectionSupportA24.node.c','inspectionAddressSpace.node.c','storeLease.node.c','inspectionGuardianA24.node.c','inspectionSha256A24.node.h',
    'inspectionBuildA24.node.mjs'].map(p=>join(root,p))]){
  inputs[file]={sha256:hash(file),bytes:statSync(file).size};
}
const artifacts=Object.fromEntries(Object.entries({
  runtime:join(a,'runtime/approved-node'),atomic:join(a,'runtime/libatomic.so.1'),
  bundle:join(out,'worker.cjs'),guardian:join(out,'guardian'),support:join(out,'support.node'),lease:join(out,'lease.node'),
  extension:join(root,'native-artifacts/a23/catalogCapture.so'),
}).map(([name,path])=>[name,artifact(path)]));
if(artifacts.runtime.sha256!=='0adde40d1b7dfa57c8bc83cbc319758c3ec6ebba21363bb2fa752ea6b267ad1b'||
  artifacts.atomic.sha256!=='39ee6c3b4cc4ad39b797c561df097360dd4e45b6dfb78fe252910710b810e621'||
  artifacts.extension.sha256!=='ad6acb28775cd81e7c6bff52c07d5153b7a5022ac36abccdca66303b9ec32bba')throw Error('A24_PIN_MISMATCH');
const builtins=[...new Set(Object.values(result.metafile.outputs).flatMap(v=>v.imports.filter(i=>i.external).map(i=>i.path)))];
if(builtins.some(v=>!v.startsWith('node:')))throw Error('A24_MUTABLE_RUNTIME_IMPORT');
const manifest={artifacts,inputs,builtins,commands,compiler:execFileSync('cc',['--version'],{encoding:'utf8'}),
  hostBuilder:process.version,builderIsQualificationRuntime:false,
  dependencies:Object.fromEntries(Object.entries(artifacts).filter(([n])=>['runtime','guardian','support','extension','lease','atomic'].includes(n))
    .map(([n,v])=>[n,execFileSync('ldd',[v.path],{encoding:'utf8'})])),
  sourceArchive:'runtime/node-v26.13.0.tar.xz',sourceArchiveQualification:'official SHA256 recorded in entry runtime receipt; Node/SQLite never rebuilt'};
manifest.resolvedDependencyFiles=[...new Set(Object.values(manifest.dependencies).flatMap(text=>[...text.matchAll(/(?:=>\s+|^\s*)(\/\S+)\s+\(/gm)].map(m=>realpathSync(m[1]))))]
  .map(path=>({...artifact(path),uid:statSync(path).uid,mode:statSync(path).mode.toString(8)}));
writeFileSync(join(out,'manifest.json'),JSON.stringify(manifest,null,2)+'\n',{mode:0o600});
console.log(JSON.stringify({manifest:join(out,'manifest.json'),workerBytes:artifacts.bundle.bytes,inputs:Object.keys(inputs).length,builtins}));
