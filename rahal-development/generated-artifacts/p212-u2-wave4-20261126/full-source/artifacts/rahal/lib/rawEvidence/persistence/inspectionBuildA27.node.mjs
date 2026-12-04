/* Host build only, never native qualification. Retained products untouched. */
import {readFileSync,writeFileSync,statSync,mkdirSync,existsSync,cpSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {join,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {inventory402,bindingHeader402} from '../../../../../scripts/p212/allocation-inventory-a402.mjs';
const p=dirname(fileURLToPath(import.meta.url)),out=join(process.env.RAHAL_A27_OUT??join(p,'native-artifacts/a27'),'build');mkdirSync(out,{recursive:true,mode:0o700});
const hash=path=>createHash('sha256').update(readFileSync(path)).digest('hex');
if(existsSync(join(out,'manifest.json'))){
  const prior=hash(join(out,'manifest.json'));
  const saved=join(dirname(out),'revisions',prior);
  if(!existsSync(saved))cpSync(out,saved,{recursive:true,errorOnExist:true});
}
const item=path=>({path,bytes:statSync(path).size,sha256:hash(path)});
const flags=['-std=c11','-O2','-Wall','-Wextra','-Werror'],commands=[];
const inventory=inventory402(),bindingPath=join(out,'source-bindings-a402.h');
writeFileSync(bindingPath,bindingHeader402(inventory));
writeFileSync(join(out,'allocation-inventory-a402.json'),JSON.stringify(inventory,null,2)+'\n');
const boundFlags=[...flags,`-DRAHAL_SOURCE_BINDING_HEADER="${bindingPath}"`];
const cc=args=>{commands.push(['cc',...args]);execFileSync('cc',args,{stdio:'inherit'});};
/* The pinned official Node uses its approved loader/libc. Nix GCC's newer
 * GNU2 TLS ABI is not provided there; use the traditional x86-64 GNU TLS
 * dialect rather than replacing Node, libc or the approved support library. */
cc([...flags,'-mtls-dialect=gnu','-fPIC','-shared','-I',join(p,'native-artifacts/a24/runtime/node-v26.13.0-linux-x64/include/node'),join(p,'inspectionLeaseA27.node.c'),'-ldl','-o',join(out,'lease.node')]);
cc([...boundFlags,join(p,'inspectionGuardianA27.node.c'),'-o',join(out,'broker')]);
/* A405: the production native actor must link the device implementation;
 * a compiled-but-unresolved addon is not a successful runtime build. */
cc([...boundFlags,'-mtls-dialect=gnu','-fPIC','-shared','-pthread','-I',
  join(p,'native-artifacts/a24/runtime/node-v26.13.0-linux-x64/include/node'),
  join(p,'runtimeActorA40.node.c'),join(p,'cowUffdDeviceA405.node.c'),
  '-o',join(out,'runtime-actor.node')]);
const old=JSON.parse(readFileSync(join(p,'native-artifacts/a26/build/manifest.json'),'utf8'));
const manifest={...old,artifacts:{...old.artifacts,lease:item(join(out,'lease.node'))},inputs:{...old.inputs}};
for(const name of ['inspectionLeaseA27.node.c','inspectionBrokerA27.node.h','inspectionPathA408.node.h','inspectionGuardianA27.node.c','scratchRegistryA30.node.h','inspectionActualA27.node.ts','inspectionBuildA27.node.mjs',
  'runtimeActorA40.node.c','cowObserverA40.node.h','cowUffdDeviceA405.node.h','cowUffdDeviceA405.node.c',
  'cowUffdUserModeA407.node.h','localStorageA40.node.h','storageSitesA403.node.h',
  'bootstrapJournalA403.node.h']){
  const path=join(p,name);manifest.inputs[path]={sha256:hash(path),bytes:statSync(path).size};
}
manifest.a27={broker:item(join(out,'broker')),ownerSupport:old.a26.owner,commands,retainedLease:old.artifacts.lease,
  runtimeActor:item(join(out,'runtime-actor.node')),
  retainedCopier:old.inputs[join(p,'storeOwnership.node.ts')],retainedBundle:old.artifacts.bundle,
  sourceBindings:item(bindingPath),allocationInventory:item(join(out,'allocation-inventory-a402.json')),
  inventoryComplete:inventory.inventoryComplete,sourceSHA256:inventory.sourceSHA256};
writeFileSync(join(out,'manifest.json'),JSON.stringify(manifest,null,2)+'\n');
console.log(JSON.stringify({build:out,commands:commands.length,retainedBundle:manifest.artifacts.bundle.sha256}));
