/* Build only. Host Node must never run native qualification. */
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync,mkdirSync,statSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {dirname,join} from 'node:path';
import {fileURLToPath} from 'node:url';
const p=dirname(fileURLToPath(import.meta.url)),out=join(p,'native-artifacts/a26/build');
mkdirSync(out,{recursive:true,mode:0o700});
const sha=path=>createHash('sha256').update(readFileSync(path)).digest('hex');
const product=path=>({path,sha256:sha(path),bytes:statSync(path).size});
const flags=['-std=c11','-O2','-Wall','-Wextra','-Werror'],commands=[];
const cc=args=>{commands.push(['cc',...args]);execFileSync('cc',args,{stdio:'inherit'});};
const shim=join(out,'deny-pfn.so');
cc([...flags,'-fPIC','-shared',join(p,'inspectionDenyPfnA26.node.c'),'-ldl','-o',shim]);
cc([...flags,join(p,'inspectionIdentityA26.node.c'),'-o',join(out,'identity')]);
cc([...flags,join(p,'inspectionTraceA26.node.c'),'-o',join(out,'trace')]);
cc([...flags,join(p,'inspectionIsolateA26.node.c'),'-o',join(out,'isolate')]);
cc([...flags,join(p,'inspectionKernelStatA26.node.c'),'-o',join(out,'kernel-stat')]);
cc([...flags,'-fPIC','-shared','-I',join(p,'native-artifacts/a24/runtime/node-v26.13.0-linux-x64/include/node'),
  join(p,'inspectionOwnerA26.node.c'),'-o',join(out,'owner.node')]);
cc([...flags,`-DA26_SHIM_PATH=${JSON.stringify(shim)}`,`-DA26_SHIM_SHA=${JSON.stringify(sha(shim))}`,
  join(p,'inspectionGuardianA26.node.c'),'-o',join(out,'guardian')]);
const retained=JSON.parse(readFileSync(join(p,'native-artifacts/a24/build/manifest.json'),'utf8'));
const manifest={...retained,artifacts:{...retained.artifacts,guardian:product(join(out,'guardian'))}};
for(const name of ['inspectionIdentityA26.node.c','inspectionDenyPfnA26.node.c','inspectionOwnerA26.node.c',
  'inspectionGuardianA26.node.c','inspectionActualA26.node.ts','inspectionBuildA26.node.mjs','inspectionRunA26.node.py']){
  const path=join(p,name);manifest.inputs[path]={sha256:sha(path),bytes:statSync(path).size};
}
manifest.inputs[join(p,'inspectionTraceA26.node.c')]={sha256:sha(join(p,'inspectionTraceA26.node.c')),bytes:statSync(join(p,'inspectionTraceA26.node.c')).size};
for(const name of ['inspectionIsolateA26.node.c','inspectionKernelStatA26.node.c'])
  manifest.inputs[join(p,name)]={sha256:sha(join(p,name)),bytes:statSync(join(p,name)).size};
manifest.a26={commands,owner:product(join(out,'owner.node')),shim:product(shim),identity:product(join(out,'identity')),trace:product(join(out,'trace')),
  retainedA24Guardian:retained.artifacts.guardian,retainedA24Bundle:retained.artifacts.bundle,
  distinction:'A24 owner, launcher and exact process bundle; separately manifested A26 guardian wraps unchanged A24 native main'};
writeFileSync(join(out,'manifest.json'),JSON.stringify(manifest,null,2)+'\n');
console.log(JSON.stringify({build:out,commands:commands.length,retainedA24Bundle:manifest.artifacts.bundle.sha256}));
