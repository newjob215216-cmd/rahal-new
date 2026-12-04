import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
import {compileFunction,createContext} from 'node:vm';
import {join,dirname} from 'node:path';
import {EventEmitter} from 'node:events';
import {withInspectionCleanup} from './inspectionCleanup.node.ts';
import {withInspectionAsyncCleanup} from './inspectionAsyncCleanup.node.ts';
import {inspectionFailureEnvelope,inspectionFailureSummary,inspectionWorkerFailure} from './inspectionFailure.node.ts';

// Actual maintained declarations, not hand-copied implementations. SQLite,
// native loaders, child processes and filesystems below are injected mocks.
const ts:typeof import('typescript')=createRequire(new URL('../../../../../package.json',import.meta.url))('typescript');
const bindings:Record<string,string>={};
function extract(file:string,names:string[]){
  const source=readFileSync(new URL('./'+file,import.meta.url),'utf8');
  const tree=ts.createSourceFile(file,source,ts.ScriptTarget.Latest,true);
  return names.map(name=>{
    const matches=tree.statements.filter(n=>ts.isFunctionDeclaration(n)?n.name?.text===name:
      ts.isVariableStatement(n)&&n.declarationList.declarations.some(d=>ts.isIdentifier(d.name)&&d.name.text===name));
    assert.equal(matches.length,1,name);
    const text=matches[0].getText(tree);
    bindings[file+'::'+name]=createHash('sha256').update(text).digest('hex');
    return text;
  }).join('\n');
}
const storeSource=readFileSync(new URL('./storeOwnership.node.ts',import.meta.url),'utf8');
const inspectorText=extract('storeOwnership.node.ts',['inspectV2OwnershipFixture']);
const stagingText=extract('storeOwnership.node.ts',['withOwnedStaging']);
const copyText=extract('storeOwnership.node.ts',['captureBytes']);
const supervisorText=extract('storeOwnership.node.ts',['supervisedCatalog']);
const anchorText=extract('guardianAnchorA413.node.ts',['state','installed','retained','registerGuardianAnchor413']);
const ownerText=extract('privateConnectionA29.node.ts',['openStoreConnection29']);
function bind<T>(text:string,name:string,dependencies:Record<string,unknown>):T{
  const result=ts.transpileModule(text,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext},
    reportDiagnostics:true});
  assert.equal(result.diagnostics?.length??0,0);
  const code=result.outputText.replace(/^export /gm,'');
  assert.doesNotMatch(code,/\bimport\b|\brequire\s*\(/);
  return compileFunction(code+'\nreturn '+name+';',Object.keys(dependencies),
    {parsingContext:createContext({Error,AggregateError,Buffer})})(...Object.values(dependencies)) as T;
}
const insist=(value:unknown,message:string)=>{if(!value)throw new Error(message);};
async function rejection(use:()=>unknown|Promise<unknown>){
  let failed=false,reason:unknown;
  try{await use();}catch(error){failed=true;reason=error;}
  assert.equal(failed,true,'operation must fail, including false-valued reasons');return reason;
}
function pair(value:unknown,first:unknown,second:unknown){
  assert.ok(value instanceof AggregateError);
  assert.equal(value.errors.length,2);assert.equal(value.errors[0],first);assert.equal(value.errors[1],second);
}
for(const value of [undefined,null,false,0,'']){
  test('async cleanup preserves false-valued rejection '+String(value),async()=>{
    const secondary=new Error('close'),events:string[]=[];
    const error=await rejection(()=>withInspectionAsyncCleanup(
      ()=>{events.push('use');return Promise.reject(value);},
      ()=>{events.push('cleanup');throw secondary;}));
    pair(error,value,secondary);assert.deepEqual(events,['use','cleanup']);
  });
}
test('async cleanup waits for use and cleanup without closing pending backup',async()=>{
  const events:string[]=[];let complete!:(n:number)=>void,clean!:(v:void)=>void;
  const pending=withInspectionAsyncCleanup(()=>new Promise<number>(r=>{complete=r;}),
    ()=>{events.push('close');return new Promise<void>(r=>{clean=r;});});
  assert.deepEqual(events,[]);complete(7);await Promise.resolve();
  assert.deepEqual(events,['close']);let done=false;void pending.then(()=>{done=true;});
  await Promise.resolve();assert.equal(done,false);clean();assert.equal(await pending,7);
});
test('async cleanup preserves cleanup-only and primary-only errors',async()=>{
  const p=new Error('backup'),s=new Error('close');let count=0;
  assert.equal(await rejection(()=>withInspectionAsyncCleanup(()=>{throw p;},()=>{count++;})),p);
  assert.equal(await rejection(()=>withInspectionAsyncCleanup(()=>9,()=>{throw s;})),s);
  assert.equal(count,1);
});

function inspector(faults:Record<string,unknown>={}){
  const events:string[]=[],state={inspecting:false};
  let deleted=false;
  const step=(name:string)=>{events.push(name);if(Object.hasOwn(faults,name))throw faults[name];};
  const lease={verify:()=>step('verify'),release:()=>step('release'),
    scratch:{create:()=>{step('scratch-create');return '/mock/stage';},
      clean:()=>{step('scratch-clean');deleted=true;}}};
  const owned=bind<(closed:()=>boolean,use:(p:string)=>Promise<unknown>,done?:()=>void,n?:unknown)=>Promise<unknown>>(
    stagingText,'withOwnedStaging',{insist,join,storeName:'catalog.sqlite',
      lstatSync:()=>{
        if(deleted)throw Object.assign(new Error('absent'),{code:'ENOENT'});
        step('staging-identity');
        return {mode:0o700n,dev:1n,ino:2n,isDirectory:()=>true};
      }});
  const source={main:{bytes:16n},wal:null,shm:null};
  const inspect=bind<(b:unknown,p:unknown,l:unknown)=>Promise<unknown>>(inspectorText,'inspectV2OwnershipFixture',{
    fixtureState:()=>state,insist,validatePolicy:()=>step('policy'),performance:{now:()=>1},
    acquire:()=>{step('acquire');return lease;},join,dirname,storeName:'catalog.sqlite',
    readSourceIdentity:()=>source,inspectionResourceRequirements:()=>step('resource-check'),
    captureBytes:()=>{step('capture');return 'same-hash';},verifyV2InspectionFileContinuity:()=>step('continuity'),
    withOwnedStaging:owned,withInspectionAsyncCleanup,guardianSqliteUri413:(p:string,m:string)=>m+':'+p,
    noExtensions:{},Database:class {
      constructor(path:string){assert.equal(path,'rw:/mock/stage/catalog.sqlite');step('db-open');}
      exec(sql:string){step(sql);}
      close(){step('db-close');}
    },
    scalar:(_db:unknown,sql:string)=>{
      step(sql);return sql.includes('mmap')?{mmap_size:0}:sql.includes('page_size')?{page_size:4}:{page_count:4};
    },
    verifyRuntime:()=>step('runtime'),
    backup:async(_db:unknown,path:string,options:{progress():void})=>{
      assert.equal(path,'rwc:/mock/stage/inspection.sqlite');options.progress();step('backup');
      await Promise.resolve();step('backup-finished');return 4;
    },
    verifyV2ScratchPageEnvelope:()=>{step('envelope');return {};},
    supervisedCatalog:async()=>{step('catalog');return {};},
  });
  return {events,state,run:()=>inspect({root:'/mock/source'},{
    inspectionLeaseBudgetMs:100,inspectionLockWaitMs:1,inspectionCopyChunkBytes:4,
    inspectionScratchAllowanceBytes:4,maxInspectionScratchBytes:128,inspectionBudgetMs:10,
  },{})};
}
test('real async Inspector waits for backup, closes DB, cleans Scratch and releases last',async()=>{
  const h=inspector();const result=await h.run() as {preserved:boolean;scratchCleaned:boolean};
  assert.equal(result.preserved,true);assert.equal(result.scratchCleaned,true);assert.equal(h.state.inspecting,false);
  assert.ok(h.events.indexOf('backup-finished')<h.events.indexOf('db-close'));
  assert.ok(h.events.indexOf('db-close')<h.events.indexOf('envelope'));
  assert.ok(h.events.indexOf('scratch-clean')<h.events.indexOf('release'));
});
for(const primary of [new Error('initial Scratch stat'),undefined,null,false,0,'']){
  test('Inspector routes failed initial Scratch stat through registered cleanup '+String(primary),async()=>{
    const h=inspector({'staging-identity':primary});
    assert.equal(await rejection(h.run),primary);
    assert.equal(h.events.filter(e=>e==='scratch-clean').length,1);
    assert.equal(h.events.filter(e=>e==='release').length,1);
    assert.ok(h.events.indexOf('scratch-clean')<h.events.indexOf('release'));
    assert.equal(h.events.includes('db-open'),false);
    assert.equal(h.events.includes('backup'),false);
    assert.equal(h.events.includes('catalog'),false);
    assert.equal(h.state.inspecting,false);
  });
}
test('Inspector retains lease when initial Scratch stat and registered cleanup both fail',async()=>{
  const primary=new Error('initial Scratch stat'),secondary=new Error('A30_SOURCE_NOT_INTACT');
  const h=inspector({'staging-identity':primary,'scratch-clean':secondary});
  pair(await rejection(h.run),primary,secondary);
  assert.equal(h.events.filter(e=>e==='scratch-clean').length,1);
  assert.equal(h.events.includes('release'),false);
  assert.equal(h.events.includes('db-open'),false);
  assert.equal(h.state.inspecting,true);
});
function stagingAcquisition(fault:'initial-stat'|'changed-directory'|'non-directory'|'none',options:{
  closed?:boolean; cleanupFailure?:unknown; remains?:boolean;
}={}){
  const primary=new Error('initial Scratch stat'),events:string[]=[];
  let deleted=false,reads=0,used=0,cleaned=0;
  const owned=bind<(closed:()=>boolean,use:(p:string)=>Promise<unknown>,done:()=>void,
    native:{create():string;clean():void})=>Promise<unknown>>(
    stagingText,'withOwnedStaging',{insist,join,storeName:'catalog.sqlite',lstatSync:()=>{
      events.push('stat');
      if(deleted)throw Object.assign(new Error('absent'),{code:'ENOENT'});
      if(++reads===1&&fault==='initial-stat')throw primary;
      return {mode:0o700n,dev:1n,ino:fault==='changed-directory'&&reads!==1?3n:2n,
        isDirectory:()=>fault!=='non-directory'};
    }});
  return {primary,events,get used(){return used;},get cleaned(){return cleaned;},
    run:()=>owned(()=>{events.push('closed');return options.closed!==false;},
      async()=>{used++;return 7;},()=>{events.push('cleaned');cleaned++;},{
        create:()=>{events.push('create');return '/mock/stage';},
        clean:()=>{
          events.push('native-clean');
          if(Object.hasOwn(options,'cleanupFailure'))throw options.cleanupFailure;
          deleted=!options.remains;
        },
      })};
}
test('staging acquisition verifies deletion before signaling cleanup after initial stat failure',async()=>{
  const h=stagingAcquisition('initial-stat');
  assert.equal(await rejection(h.run),h.primary);
  assert.equal(h.used,0);assert.equal(h.cleaned,1);
  assert.deepEqual(h.events,['create','stat','closed','native-clean','stat','cleaned']);
});
test('staging acquisition refuses cleanup when handles are not proven closed',async()=>{
  const h=stagingAcquisition('initial-stat',{closed:false});
  const error=await rejection(h.run);assert.ok(error instanceof AggregateError);
  assert.equal(error.errors[0],h.primary);assert.match(String(error.errors[1]),/V2_STAGING_CLOSE_UNCERTAIN/);
  assert.equal(h.used,0);assert.equal(h.cleaned,0);
  assert.equal(h.events.includes('native-clean'),false);
});
for(const secondary of [undefined,null,false,0,'',new Error('A30_PRE_UNLINK_IDENTITY')]){
  test('staging acquisition preserves every Guardian cleanup refusal '+String(secondary),async()=>{
    const h=stagingAcquisition('initial-stat',{cleanupFailure:secondary});
    pair(await rejection(h.run),h.primary,secondary);
    assert.equal(h.used,0);assert.equal(h.cleaned,0);
    assert.equal(h.events.filter(e=>e==='native-clean').length,1);
    assert.equal(h.events.filter(e=>e==='stat').length,1);
  });
}
test('staging acquisition never treats a cleanup callback return as verified deletion',async()=>{
  const h=stagingAcquisition('initial-stat',{remains:true});
  const error=await rejection(h.run);assert.ok(error instanceof AggregateError);
  assert.equal(error.errors[0],h.primary);assert.match(String(error.errors[1]),/V2_STAGING_CLEANUP_INCOMPLETE/);
  assert.equal(h.used,0);assert.equal(h.cleaned,0);
});
test('staging acquisition preserves the normal-path directory identity refusal',async()=>{
  const h=stagingAcquisition('changed-directory');
  assert.match(String(await rejection(h.run)),/V2_STAGING_DIRECTORY_CHANGED/);
  assert.equal(h.used,1);assert.equal(h.cleaned,0);
  assert.equal(h.events.includes('native-clean'),false);
});
test('staging acquisition refuses a mode-0700 non-directory before copying',async()=>{
  const h=stagingAcquisition('non-directory');
  const error=await rejection(h.run);
  assert.ok(error instanceof AggregateError);
  assert.equal(error.message,'V2_STAGING_CLEANUP_FAILED');
  assert.match(String(error.errors[0]),/V2_STAGING_NOT_DIRECTORY/);
  assert.match(String(error.errors[1]),/V2_STAGING_DIRECTORY_CHANGED/);
  assert.equal(h.used,0);assert.equal(h.cleaned,0);
  assert.deepEqual(h.events,['create','stat','closed','stat']);
  assert.equal(h.events.includes('native-clean'),false);
});
test('staging acquisition preserves handle uncertainty after refusing a non-directory',async()=>{
  const h=stagingAcquisition('non-directory',{closed:false});
  const error=await rejection(h.run);
  assert.ok(error instanceof AggregateError);
  assert.match(String(error.errors[0]),/V2_STAGING_NOT_DIRECTORY/);
  assert.match(String(error.errors[1]),/V2_STAGING_CLOSE_UNCERTAIN/);
  assert.equal(h.used,0);assert.equal(h.cleaned,0);
  assert.deepEqual(h.events,['create','stat','closed']);
});
test('staging acquisition still uses and deletes a valid private directory once',async()=>{
  const h=stagingAcquisition('none');
  assert.equal(await h.run(),7);
  assert.equal(h.used,1);assert.equal(h.cleaned,1);
  assert.deepEqual(h.events,['create','stat','closed','stat','native-clean','stat','cleaned']);
});
for(const fault of ['PRAGMA trusted_schema=OFF','runtime','PRAGMA page_count','backup','backup-finished']){
  test('real Inspector closes once and cleans Scratch after '+fault,async()=>{
    const primary=new Error(fault),h=inspector({[fault]:primary});
    assert.equal(await rejection(h.run),primary);
    assert.equal(h.events.filter(e=>e==='db-close').length,1);
    assert.equal(h.events.filter(e=>e==='scratch-clean').length,1);
    assert.equal(h.events.filter(e=>e==='release').length,1);
  });
}
for(const primary of [new Error('backup'),undefined,false]){
  test('real Inspector retains uncertainty and full failure chain after failed DB close '+String(primary),async()=>{
    const close=new Error('close'),h=inspector({backup:primary,'db-close':close});
    const error=await rejection(h.run);assert.ok(error instanceof AggregateError);
    pair(error.errors[0],primary,close);
    assert.match(String(error.errors[1]),/V2_STAGING_CLOSE_UNCERTAIN/);
    assert.equal(h.events.includes('scratch-clean'),false);
    assert.equal(h.events.includes('release'),false);assert.equal(h.state.inspecting,true);
  });
}
test('Scratch cleanup failure cannot erase backup failure or release lease',async()=>{
  const p=new Error('backup'),s=new Error('Scratch'),h=inspector({backup:p,'scratch-clean':s});
  pair(await rejection(h.run),p,s);assert.equal(h.events.includes('release'),false);
});

function anchor(faults:Record<string,unknown>={}){
  const events:string[]=[];let disable=0;
  const step=(name:string)=>{events.push(name);if(Object.hasOwn(faults,name))throw faults[name];};
  return {events,run:bind<(p:string,h:string)=>void>(anchorText,'registerGuardianAnchor413',{
    pinImage415:()=>{step('pin');return {loaderPath:'/mock/sealed'};},verifyPin415:()=>step('verify'),
    Database:class{
      constructor(path:string){assert.equal(path,':memory:');step('open');}
      loadExtension(){step('load');}
      enableLoadExtension(enabled:boolean){assert.equal(enabled,false);step('disable-'+(++disable));}
      close(){step('close');}
    },
  })};
}
test('registration-only anchor is one-shot after confirmed close',()=>{
  const h=anchor();h.run('mock','digest');h.run('mock','digest');
  assert.deepEqual(h.events,['pin','open','load','verify','disable-1','disable-2','close']);
  assert.throws(()=>h.run('other','digest'),/SINGLE_REGISTRATION/);
});
for(const value of [undefined,null,false,0,'',new Error('load')]){
  test('registration quarantines every thrown value '+String(value),async()=>{
    const h=anchor({load:value});assert.equal(await rejection(()=>h.run('mock','digest')),value);
    assert.equal(h.events.filter(e=>e==='close').length,1);
    assert.throws(()=>h.run('mock','digest'),/SINGLE_REGISTRATION/);
  });
}
test('registration preserves load, disable and close failures in order',async()=>{
  const p=new Error('load'),d=new Error('disable'),c=new Error('close');
  const h=anchor({load:p,'disable-1':d,close:c});
  const error=await rejection(()=>h.run('mock','digest'));assert.ok(error instanceof AggregateError);
  pair(error.errors[0],p,d);assert.equal(error.errors[1],c);
  assert.throws(()=>h.run('mock','digest'),/SINGLE_REGISTRATION/);
});

function owner(faults:Record<string,unknown>={}){
  const events:string[]=[];
  const step=(name:string)=>{events.push(name);if(Object.hasOwn(faults,name))throw faults[name];};
  const native={create:()=>{step('native-create');return {};},quarantine:()=>step('quarantine'),
    invalidate:()=>{step('invalidate');return true;},authorize:()=>0,
    begin:()=>1,control:()=>{},controlDone:()=>{}};
  const open=bind<(p:string)=>{begin(s:string):void;get(s:string):unknown;close():void}>(ownerText,
    'openStoreConnection29',{
      // Test seam only. The maintained guard is verified unchanged separately.
      throwBeforeOpening29:()=>step('before-open'),installedNative29:{host:native},insist,
      guardianSqliteUri413:(p:string)=>p,withInspectionCleanup,
      AmbiguousCommitError:class extends Error{constructor(){super('AMBIGUOUS_COMMIT');}},
      sqlite:{Database:class{
        limits={attach:0};
        constructor(){step('db-open');}
        setAuthorizer(){step('authorizer');}
        close(){step('db-close');}
        exec(){step('exec');}
        prepare(){step('prepare');return {get:()=>{step('get');return 5;},all:()=>[],
          close:()=>step('statement-close')};}
      }},
    });
  return {events,run:()=>open('/mock/source/catalog.sqlite')};
}
test('actual private Owner setup closes created wrapper after native create fails',async()=>{
  const p=new Error('create'),s=new Error('close'),h=owner({'native-create':p,'db-close':s});
  pair(await rejection(h.run),p,s);
  assert.deepEqual(h.events,['before-open','db-open','native-create','db-close']);
});
test('actual Owner authorizer failure attempts close and quarantine even if both fail',async()=>{
  const p=new Error('auth'),s=new Error('close'),q=new Error('quarantine');
  const h=owner({authorizer:p,'db-close':s,quarantine:q}),error=await rejection(h.run);
  assert.ok(error instanceof AggregateError);assert.equal(error.errors[0],p);pair(error.errors[1],s,q);
  assert.deepEqual(h.events.slice(-2),['db-close','quarantine']);
});
test('actual private Owner read preserves statement use and close failures',async()=>{
  const p=new Error('get'),s=new Error('close'),h=owner({get:p,'statement-close':s}),db=h.run();
  db.begin('BEGIN');pair(await rejection(()=>db.get('fixed')),p,s);
});
test('actual private Owner close retains both failures, never retries or invalidates uncertain DB',async()=>{
  const p=new Error('close'),q=new Error('quarantine'),h=owner({'db-close':p,quarantine:q}),db=h.run();
  const error=await rejection(()=>db.close());assert.ok(error instanceof Error);
  pair(error.cause,p,q);assert.equal(h.events.includes('invalidate'),false);
  const second=await rejection(()=>db.close());assert.ok(second instanceof Error);pair(second.cause,p,q);
  assert.equal(h.events.filter(e=>e==='db-close').length,1);
});
test('actual private Owner success closes DB before invalidating native reference',()=>{
  const h=owner(),db=h.run();db.close();db.close();
  assert.deepEqual(h.events.slice(-2),['db-close','invalidate']);
});

test('IPC envelope retains nested aggregate graph and false-valued causes',()=>{
  const p=new Error('primary',{cause:undefined}),s=new Error('close');
  const nested=new AggregateError([p,false],'inner'),root=new AggregateError([nested,s,p],'outer');
  const envelope=inspectionFailureEnvelope(root),remote=inspectionWorkerFailure(envelope);
  assert.equal(envelope.complete,true);assert.equal(remote.evidence,envelope);
  const n=envelope.nodes[0];assert.equal(n.kind,'error');
  if(n.kind==='error'){assert.equal(n.errors?.length,3);assert.equal(n.errors?.[2],2);}
  assert.ok(remote instanceof AggregateError,'remote failure must retain lease uncertainty');
  assert.equal(envelope.nodes.some(n=>n.kind==='value'&&n.type==='undefined'),true);
});
test('IPC shared and cyclic causes use references, not recursive reconstruction',()=>{
  const p=new Error('cycle');Object.defineProperty(p,'cause',{value:p});
  const e=inspectionFailureEnvelope(p);assert.equal(e.complete,true);assert.equal(e.nodes.length,1);
  assert.deepEqual(e.nodes[0],{kind:'error',name:'Error',message:'cycle',cause:0});
});
for(const value of [undefined,null,false,0,'',123n]){
  test('IPC records thrown primitive '+String(value),()=>{
    const e=inspectionFailureEnvelope(value);assert.equal(e.complete,true);
    assert.equal(inspectionWorkerFailure(e).evidence,e);
  });
}
test('IPC bounds, accessors and unsupported payloads remain explicit incomplete diagnostics',()=>{
  const getter=new Error('x');let called=false;
  Object.defineProperty(getter,'message',{get(){called=true;throw Error('must not run');}});
  for(const value of [getter,{},new Error('x'.repeat(16385)),new AggregateError(Array(100).fill(false),'many')]){
    const e=inspectionFailureEnvelope(value);assert.equal(e.complete,false);
    assert.match(inspectionWorkerFailure(e).message,/INCOMPLETE/);
  }
  assert.equal(called,false);
  for(const value of [null,{}, {format:'RAHAL_INSPECTION_FAILURE_1',complete:true,root:4,nodes:[]}]){
    assert.equal(inspectionWorkerFailure(value).evidence,undefined);
  }
});
test('IPC preserves built-in error names and refuses oversized BigInt before conversion',()=>{
  const e=inspectionFailureEnvelope(new TypeError('invalid'));
  assert.equal(e.complete,true);assert.deepEqual(e.nodes[0],{kind:'error',name:'TypeError',message:'invalid'});
  assert.equal(inspectionFailureSummary(e),'invalid');
  const enormous=inspectionFailureEnvelope(1n<<100000n);
  assert.equal(enormous.complete,false);
  assert.match(inspectionFailureSummary(enormous),/INCOMPLETE/);
  assert.equal(inspectionFailureSummary(inspectionFailureEnvelope(false)),'false');
});
function supervision(){
  const child=Object.assign(new EventEmitter(),{kill:()=>true}),timers:(()=>void)[]=[];
  const run=bind<(p:string,policy:unknown,limits:unknown,timeout:number)=>Promise<unknown>>(
    supervisorText,'supervisedCatalog',{insist,startWorker:()=>child,inspectionWorkerFailure,
      setTimeout:(fn:()=>void)=>{timers.push(fn);return 1;},clearTimeout:()=>{}});
  return {child,timers,run:()=>run('/mock/scratch',{}, {},10)};
}
test('actual supervisor preserves worker causal envelope and refuses text-only success claims',async()=>{
  const h=supervision(),p=h.run(),envelope=inspectionFailureEnvelope(new AggregateError([false,new Error('close')],'both'));
  h.child.emit('message',{error:'both',errorEvidence:envelope});h.child.emit('close',1);
  const error=await rejection(()=>p);assert.ok(error instanceof AggregateError);
  assert.equal((error as {evidence?:unknown}).evidence,envelope);
  const missing=supervision(),other=missing.run();
  missing.child.emit('message',{error:'not authorized'});missing.child.emit('close',1);
  assert.match(String(await rejection(()=>other)),/INCOMPLETE/);
});
test('actual supervisor joins timeout, channel failure and remote failure',async()=>{
  const h=supervision(),p=h.run(),channel=new Error('channel');
  h.timers[0]();h.child.emit('error',channel);
  h.child.emit('message',{errorEvidence:inspectionFailureEnvelope(new Error('remote close'))});
  h.child.emit('close',1);
  const error=await rejection(()=>p);assert.ok(error instanceof AggregateError);
  const local=error.errors[0];assert.ok(local instanceof AggregateError);
  assert.match(String(local.errors[0]),/TIMEOUT/);assert.equal(local.errors[1],channel);
  assert.ok(error.errors[1] instanceof AggregateError);
});
test('actual supervisor accepts only its retained refusal-preflight receipt on clean exit',async()=>{
  const h=supervision(),p=h.run(),receipt={nativeMaterialization:'REFUSED',outputLogicalBytes:5};
  h.child.emit('message',receipt);h.child.emit('close',0);assert.equal(await p,receipt);
});
test('copy declaration retains owned and borrowed descriptors without production import',()=>{
  assert.match(copyText,/withInspectionCleanup/);
  assert.match(copyText,/pinned\?\.input===undefined/);
  assert.match(copyText,/pinned\?\.output===undefined/);
  assert.match(storeSource,/!\(error instanceof AggregateError\)/);
  const loaded=Reflect.get(process,'moduleLoadList') as readonly string[];
  assert.ok(Array.isArray(loaded)&&loaded.every(v=>typeof v==='string'));
  assert.equal(loaded.some(v=>/sqlite/i.test(v)),false);
  console.log('MAINTAINED_DECLARATION_SHA256 '+JSON.stringify(bindings));
});

function copier(faults:Record<string,unknown>={},borrowed=false){
  const events:string[]=[],identity={bytes:4n,dev:1n,ino:2n,mtime:3n,ctime:4n};
  const step=(name:string)=>{events.push(name);if(Object.hasOwn(faults,name))throw faults[name];};
  const copy=bind<(s:string,i:unknown,b:Buffer,v:()=>void,d?:string,p?:unknown)=>string>(
    copyText,'captureBytes',{
      insist,fs:{O_RDONLY:0,O_NOFOLLOW:1,O_NONBLOCK:2},withInspectionCleanup,
      openSync:(p:string)=>{step('open:'+p);return p==='input'?10:11;},
      closeSync:(fd:number)=>step('close:'+fd),
      fstatSync:()=>{step('identity');return {isFile:()=>true,nlink:1n,dev:1n,ino:2n,size:4n,mtimeNs:3n,ctimeNs:4n};},
      createHash:()=>{step('hash-create');return {update:()=>step('hash-update'),digest:()=>{step('digest');return 'digest';}};},
      readSync:(_fd:number,_b:Buffer,_off:number,_len:number,pos:number)=>{step('read:'+pos);return pos===0?4:0;},
      writeSync:()=>{step('write');return 4;},
    });
  return {events,run:()=>copy('input',identity,Buffer.alloc(4),()=>step('verify'),'output',
    borrowed?{input:10,output:11}:undefined)};
}
test('actual byte copier closes output before input and never closes borrowed descriptors',()=>{
  const owned=copier();assert.equal(owned.run(),'digest');
  assert.deepEqual(owned.events.slice(-2),['close:11','close:10']);
  const borrowed=copier({},true);assert.equal(borrowed.run(),'digest');
  assert.equal(borrowed.events.some(v=>v.startsWith('close:')||v.startsWith('open:')),false);
});
test('actual byte copier retains write, output-close and input-close failures',async()=>{
  const p=new Error('write'),o=new Error('output'),i=new Error('input');
  const h=copier({write:p,'close:11':o,'close:10':i}),error=await rejection(h.run);
  assert.ok(error instanceof AggregateError);pair(error.errors[0],p,o);assert.equal(error.errors[1],i);
  assert.deepEqual(h.events.slice(-2),['close:11','close:10']);
});
test('actual byte copier protects output acquisition and hash construction failures',async()=>{
  for(const phase of ['open:output','hash-create']){
    const p=new Error(phase),h=copier({[phase]:p});
    assert.equal(await rejection(h.run),p);
    assert.equal(h.events.filter(v=>v==='close:10').length,1);
    assert.equal(h.events.filter(v=>v==='close:11').length,phase==='open:output'?0:1);
  }
});
