/* Trusted fixture preload for the NEW loader component, not application
 * admission. Fixture path/addon identities are checked by run-a40.py. */
import {readFileSync,openSync,constants,symlinkSync,statSync,realpathSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {pathToFileURL} from 'node:url';
import {installModuleBoundary40} from '../../artifacts/rahal/lib/rawEvidence/persistence/moduleBoundaryA40.node.mjs';
const root=process.env.RAHAL_A40_FIXTURE;
if(!root?.startsWith('/tmp/rahal-p212-a40-'))throw Error('A40_FIXTURE_ROOT');
const hash=b=>createHash('sha256').update(b).digest('hex');
const support='/nix/store/55byk2fn6548ni8ibgd2dyzpmk4z180w-gcc-12.2.0-lib/lib/libatomic.so.1';
const resolved=realpathSync(support),identity=statSync(support,{bigint:true});
const supportHash=hash(readFileSync(support)),mapped=readFileSync('/proc/self/maps','utf8').split('\n')
  .filter(row=>row.includes('/libatomic.so.'));
if(supportHash!=='39ee6c3b4cc4ad39b797c561df097360dd4e45b6dfb78fe252910710b810e621'||
  !mapped.some(row=>row.endsWith(' '+resolved)))throw Error('A40_LOADED_SUPPORT_PIN');
console.log(JSON.stringify({event:'a40-loaded-support',requested:support,resolved,sha256:supportHash,
  statDev:String(identity.dev),statInode:String(identity.ino),maps:mapped,exactKernelBackingIdentity:'UNKNOWN_NOT_WAIVED'}));
const addonPath=process.env.RAHAL_A40_ACTOR;
if(hash(readFileSync(addonPath))!==process.env.RAHAL_A40_ACTOR_SHA256)throw Error('A40_FIXTURE_ADDON_PIN');
const native=createRequire(import.meta.url)(addonPath);
const rootFd=openSync(root,constants.O_RDONLY|constants.O_DIRECTORY|constants.O_NOFOLLOW);
const entries=['entry.mjs','value.mjs'].map(relative=>({
  relative,format:'module',sha256:hash(readFileSync(root+'/'+relative))}));
let rejected=0;
symlinkSync('value.mjs',root+'/alias.mjs');
for(const [path,sha]of [['alias.mjs',entries[1].sha256],['../value.mjs',entries[1].sha256],['value.mjs','0'.repeat(64)]])
  try{native.readPinnedSource40(rootFd,path,sha);}catch{rejected++;}
if(rejected!==3)throw Error('A40_NATIVE_SOURCE_REFUSAL');
if(process.env.RAHAL_A40_SKIP_COW==='1'){
  console.log(JSON.stringify({event:'a40-cow-not-reprobed',reason:'initial A40 observation retained; not a new capability claim'}));
}else{
  const cow=native.prepareCowObserver40();
  console.log(JSON.stringify({event:'a40-node-self-mm-prepare',...cow,
    transferredToSupervisor:false,mappingCoverage:false,anonymousForkCOW:'UNKNOWN'}));
}
console.log(JSON.stringify({event:'a40-native-source-negative-cases',rejected}));
installModuleBoundary40({root,rootFd,entries,builtins:[],native,preloadURL:pathToFileURL(new URL(import.meta.url).pathname).href,
  emit:row=>console.log(JSON.stringify(row))});
