/** Exact sampled mapping inventory. Unknowns refuse; no RSS-as-charge arithmetic. */
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { openSync,closeSync,constants,readSync,fstatSync,realpathSync,writeFileSync,existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { dirname,join } from 'node:path';
import { fileURLToPath } from 'node:url';
const p=dirname(fileURLToPath(import.meta.url)),out=join(p,'native-artifacts/a25');
function text(path:string,max=16777216){
  const fd=openSync(path,constants.O_RDONLY|constants.O_NOFOLLOW),b=Buffer.alloc(max+1);let used=0;
  try{for(;;){assert.ok(used<b.length);const n=readSync(fd,b,used,b.length-used,null);if(!n)break;used+=n;}assert.ok(used<=max);return b.subarray(0,used).toString();}
  finally{closeSync(fd);}
}
function hash(path:string){
  const fd=openSync(path,constants.O_RDONLY),h=createHash('sha256'),b=Buffer.alloc(65536);
  try{for(let at=0;;){const n=readSync(fd,b,0,b.length,at);if(!n)break;h.update(b.subarray(0,n));at+=n;}return h.digest('hex');}finally{closeSync(fd);}
}
const device=(v:number)=>{const d=BigInt(v);return `${(((d>>8n)&4095n)|((d>>32n)&0xfffff000n)).toString(16)}:${((d&255n)|((d>>12n)&0xffffff00n)).toString(16)}`;};
const mapDevice=(v:string)=>v.split(':').map(x=>BigInt('0x'+x).toString(16)).join(':');
const liveCache=new Map<string,any>();
/** Capture while the tested processes' filesystem view is still live.
 * Never equate a pathname stat with a different VMA backing device. */
export function captureA25LiveFiles(mapTexts:string[]){
  const observed=new Map<string,any>();
  for(const maps of mapTexts)for(const line of maps.split('\n').filter(Boolean)){
    const a=line.trim().split(/\s+/),path=a.slice(5).join(' ');
    if(!path.startsWith('/')||path.startsWith('/memfd:')||path.endsWith(' (deleted)'))continue;
    const key=`${mapDevice(a[3])}:${a[4]}`;
    if(observed.has(key))continue;
    const fd=openSync(path,constants.O_RDONLY|constants.O_NOFOLLOW),s=fstatSync(fd),canonical=realpathSync(path);closeSync(fd);
    const actual=`${device(s.dev)}:${s.ino}`;
    const cached=liveCache.get(key);
    const value=cached?.mtimeMs===s.mtimeMs&&cached?.ctimeMs===s.ctimeMs&&cached?.bytes===s.size?cached:{
      canonical,path,device:s.dev,inode:s.ino,bytes:s.size,rounded:Math.ceil(s.size/4096)*4096,
      sha256:hash(path),mtimeMs:s.mtimeMs,ctimeMs:s.ctimeMs,uid:s.uid,mode:s.mode.toString(8),
      firstCharge:'Unknown external charge; conservatively bound full rounded file extent',
      class:'LIVE_OBSERVED_PATH_NOT_AUTOMATICALLY_THE_MAPPED_BACKING',
    };
    liveCache.set(key,value);observed.set(key,{...value,mappedIdentity:key,pathIdentity:actual,
      sameIdentityAsMapping:actual===key,
      identityStatus:actual===key?'EXACT_DEVICE_INODE_MATCH':'REFUSED_MAPPING_PATH_DEVICE_MISMATCH'});
  }
  return [...observed.values()];
}
export function buildA25Inventory(){
  const retained=JSON.parse(text(join(p,'native-artifacts/a24/build/manifest.json')));
  const probeManifest=JSON.parse(text(join(out,'mapping-build/manifest.json')));
  const declared=new Map<string,any>();
  for(const a of [...Object.values(retained.artifacts),...retained.resolvedDependencyFiles,
    ...Object.values(probeManifest.artifacts)]as any[]){
    assert.equal(hash(a.path),a.sha256);declared.set(realpathSync(a.path),a);
  }
  const metadata=new Map<string,any>(),mappings:any[]=[],observations:any[]=[];
  const scope=(where:string)=>where.split('.json')[0]+'.json';
  function walk(v:any,where:string){
    if(!v||typeof v!=='object')return;
    if(Number.isSafeInteger(v.device)&&Number.isSafeInteger(v.inode)&&Number.isSafeInteger(v.bytes)&&typeof v.sha256==='string'){
      const key=`${scope(where)}:${device(v.device)}:${v.inode}`;
      const prior=metadata.get(key);if(prior){assert.equal(prior.bytes,v.bytes);assert.equal(prior.sha256,v.sha256);}
      else metadata.set(key,{...v,key,observations:[where]});
    }
    for(const [key,item]of Object.entries(v)){
      if(key==='maps'&&typeof item==='string'){
        for(const line of item.split('\n').filter(Boolean)){
          const a=line.trim().split(/\s+/),path=a.slice(5).join(' ');
          mappings.push({observation:where,scope:scope(where),range:a[0],permissions:a[1],offset:a[2],device:mapDevice(a[3]),inode:a[4],path});
        }observations.push({where,mappingBytes:Buffer.byteLength(item)});
      }else if(item&&typeof item==='object')walk(item,where+'.'+key);
    }
  }
  for(const file of ['sharing.json','aggregate.json','enospc.json','mapping-probe.json','source-primitives.json'])walk(JSON.parse(text(join(out,file))),file);
  const paths=new Set<string>([...declared.keys(),join(p,'native-artifacts/a23/inspectionAddressSpace.node'),join(out,'charge-experiment')]);
  const unavailablePaths:any[]=[];
  for(const m of mappings)if(m.path.startsWith('/')&&!m.path.startsWith('/memfd:')&&!m.path.endsWith(' (deleted)')
    &&!metadata.has(`${m.scope}:${m.device}:${m.inode}`)){
    if(existsSync(m.path))paths.add(m.path);else unavailablePaths.push(m);
  }
  const files=[...paths].map(path=>{
    const canonical=realpathSync(path),fd=openSync(canonical,constants.O_RDONLY|constants.O_NOFOLLOW),s=fstatSync(fd),magic=Buffer.alloc(4);
    readSync(fd,magic,0,4,0);closeSync(fd);
    const elf=magic.equals(Buffer.from([127,69,76,70]));let notes='',dependencies='',noteWarnings='',dependencyError='';
    if(elf){
      try{notes=execFileSync('readelf',['-n',canonical],{encoding:'utf8',maxBuffer:131072,stdio:['ignore','pipe','pipe']});}
      catch(e){noteWarnings=String((e as any).stderr??e);}
      try{dependencies=execFileSync('ldd',[canonical],{encoding:'utf8',maxBuffer:131072,stdio:['ignore','pipe','pipe']});}
      catch(e){dependencyError=String((e as any).stderr??e);}
    }
    const digest=hash(canonical),known=declared.get(canonical);
    if(known)assert.equal(digest,known.sha256);
    return {path,canonical,key:`${device(s.dev)}:${s.ino}`,device:device(s.dev),inode:s.ino,bytes:s.size,rounded:Math.ceil(s.size/4096)*4096,
      sha256:digest,elf,elfBuildId:/Build ID: ([0-9a-f]+)/.exec(notes)?.[1]??null,noteWarnings,dependencies,dependencyError,
      declaredInRetainedOrProbeManifest:Boolean(known),uid:s.uid,mode:s.mode.toString(8),
      writableByCurrentUid:(s.uid===process.geteuid!()&&(s.mode&0o200)!==0)||(s.mode&2)!==0,
      class:canonical.startsWith('/nix/')||canonical.startsWith('/usr/')?'EXTERNAL_SYSTEM_FILE':'RETAINED_OR_NEW_PRIVATE_ARTIFACT',
      firstCharge:'Not assumed. Complete rounded file extent used as conservative external bound.',
      mappings:mappings.filter(m=>`${m.device}:${m.inode}`===`${device(s.dev)}:${s.ino}`)};
  });
  const unknown=mappings.filter(m=>BigInt(m.inode)>0n&&!metadata.has(`${m.scope}:${m.device}:${m.inode}`));
  const undeclaredExecutedFiles=files.filter(f=>f.mappings.length&&f.elf&&!f.declaredInRetainedOrProbeManifest
    &&!f.canonical.endsWith('/inspectionAddressSpace.node')&&!f.canonical.endsWith('/charge-experiment'));
  const missingDependencyBindings:any[]=[];
  for(const f of files)for(const m of f.dependencies.matchAll(/(?:=>\s+|^\s*)(\/\S+)\s+\(/gm)){
    const canonical=realpathSync(m[1]);if(!declared.has(canonical))missingDependencyBindings.push({file:f.path,dependency:canonical});
  }
  const immutable=[...metadata.values()].map(v=>({...v,mappings:mappings.filter(m=>`${m.scope}:${m.device}:${m.inode}`===v.key),
    interpretation:'Observed immutable descriptor metadata; artifact identity/first-charge claims remain scoped to its named test receipt'}));
  const external=new Map(files.filter(f=>f.mappings.length).map(f=>[f.key,f.rounded]));
  for(const v of immutable)if(!v.key.startsWith('0:0:'))external.set(v.key,v.rounded??Math.ceil(v.bytes/4096)*4096);
  const result={
    files,immutableOrControlledDescriptorRecords:immutable,observations,unknownMappings:unknown,unavailablePaths,undeclaredExecutedFiles,missingDependencyBindings,
    conservativeAllObservedFileExtentUnion:[...external.values()].reduce((n,v)=>n+v,0),
    completePerRunResourceUpperBound:null,
    unionIsNotSimultaneousMemoryUsage:true,deduplication:'device:inode; never add file and shmem or overlapping process RSS',
    knownFileCoverageComplete:unknown.length===0&&undeclaredExecutedFiles.length===0&&missingDependencyBindings.length===0,
    fullSharedMemoryProof:'REFUSED',
    limitations:['Samples do not prove every transient loader mapping','Unsealed same-user-writable support/lease images are identified, not silently called immutable',
      'Existing Node source owner/native guardian still lack integrated dedicated per-run simultaneous limits',
      'ELF private writable relocation/data mappings are private/COW allocation classes, not extra shared file charges',
      'Conservative union includes mutually exclusive experiments; do not add charged memfd extents to themselves in a per-run ledger'],
    gates:{R4:'REFUSED',U2:'OPEN',applicationAdmission:'CLOSED'},
  };
  writeFileSync(join(out,'runtime-inventory.json'),JSON.stringify(result)+'\n');
  return {files:files.length,immutableRecords:immutable.length,unknownMappings:unknown.length,undeclaredExecutedFiles:undeclaredExecutedFiles.length,
    missingDependencyBindings:missingDependencyBindings.length,knownFileCoverageComplete:result.knownFileCoverageComplete,
    conservativeAllObservedFileExtentUnion:result.conservativeAllObservedFileExtentUnion};
}
if(process.argv[1]===fileURLToPath(import.meta.url))console.log(JSON.stringify(buildA25Inventory()));
