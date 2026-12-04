const assert=require('node:assert/strict');
const {validateClear:v}=require('./clear.cjs');
const input={callback:'sync-clear',operationId:'clear-A',ownerId:'A',ownershipEpoch:'epoch-A',requestHash:'a'.repeat(64),clearEpoch:4,
  now:'2026-10-07T12:00:00.000Z',sqlNow:'2026-10-07T11:59:59.000Z',publicationTimes:{'bike-A':'2026-10-07T12:00:00.001Z'},
  bikes:[{id:'bike-A',ownerId:'A',garageAccessType:'OWNED',revision:2,deletedAt:null,purgeAt:null,updatedAt:'2026-10-06T12:00:00.000Z'}],
  entities:[{ownerId:'A',entityType:'motorcycle',entityId:'bike-A',revision:7,clearEpoch:1,deletedAt:null,payload:{id:'bike-A',nickname:'old'},updatedAt:'2026-10-06T12:00:00.000Z'}],
  privacy:{passport:[],sale:[],transfer:[],evidence:[]}};
const bikeBefore={id:'bike-A',ownerId:'A',garageAccessType:'OWNED',revision:2,deletedAt:null,purgeAt:null,updatedAt:'2026-10-06T12:00:00.000Z'};
const domainAfter={id:'bike-A',ownerId:'A',garageAccessType:'OWNED',revision:3,deletedAt:'2026-10-07T12:00:00.000Z',purgeAt:'2026-11-06T12:00:00.000Z',updatedAt:'2026-10-07T12:00:00.000Z'};
const publicationPayload={id:'bike-A',ownerId:'A',garageAccessType:'OWNED',revision:3,deletedAt:'2026-10-07T12:00:00.000Z',purgeAt:'2026-11-06T12:00:00.000Z',updatedAt:'2026-10-06T12:00:00.000Z'};
const firstY={ownerId:'A',entityType:'motorcycle',entityId:'bike-A',revision:3,clearEpoch:5,deletedAt:'2026-10-07T12:00:00.000Z',payload:publicationPayload,updatedAt:'2026-10-07T12:00:00.001Z'};
const expected={dataClass:'EXPECTED',observed:false,callback:'sync-clear',operationId:'clear-A',ownerId:'A',ownershipEpoch:'epoch-A',
  motorcycles:[{before:bikeBefore,after:domainAfter}],privacy:{passport:[],sale:[],transfer:[],evidence:[]},
  syncEntities:[
    {before:{ownerId:'A',entityType:'motorcycle',entityId:'bike-A',revision:7,clearEpoch:1,deletedAt:null,payload:{id:'bike-A',nickname:'old'},updatedAt:'2026-10-06T12:00:00.000Z'},after:firstY},
    {before:firstY,after:{ownerId:'A',entityType:'motorcycle',entityId:'bike-A',revision:8,clearEpoch:5,deletedAt:'2026-10-07T12:00:00.000Z',payload:publicationPayload,updatedAt:'2026-10-07T12:00:00.000Z'}}],
  syncChanges:[
    {ownerId:'A',entityType:'motorcycle',entityId:'bike-A',operation:'delete',revision:3,payload:publicationPayload},
    {ownerId:'A',entityType:'motorcycle',entityId:'bike-A',operation:'delete',revision:8,payload:{id:'bike-A',nickname:'old'}}],
  receipt:{ownerId:'A',operationId:'clear-A',requestHash:'a'.repeat(64),response:{operationId:'clear-A',deleted:2,clearEpoch:5}},
  ownerState:{before:{ownerId:'A',clearEpoch:4},after:{ownerId:'A',clearEpoch:5,updatedAt:'2026-10-07T12:00:00.000Z'}}};
let n=0;function check(name,f){f();n++;console.log('PASS',name);}
check('literal overlapping snapshots and separate clocks',()=>assert.deepEqual(v(input,expected),{dataClass:'EXPECTED',nativeProofVerified:false}));
for(const [name,edit] of [
  ['missing-bike',a=>a.motorcycles=[]],['missing-overlap-write',a=>a.syncEntities.pop()],
  ['missing-overlap-publication',a=>a.syncChanges.pop()],['wrong-overlap-payload',a=>a.syncChanges[1].payload={id:'bike-A'}],
  ['incorrect-dedup-count',a=>a.receipt.response.deleted=1],['wrong-epoch',a=>a.ownerState.after.clearEpoch=4],
  ['fabricated-cascade',a=>a.childDeletes=[{id:'ride-A'}]],['wrong-callback',a=>a.callback='sync-mutate'],
  ['wrong-operation',a=>a.operationId='clear-B'],['wrong-owner',a=>a.ownerId='B'],
  ['missing-receipt',a=>a.receipt=null],['duplicate-publication',a=>a.syncChanges.push(a.syncChanges[0])],
])check(name,()=>{const a=JSON.parse(JSON.stringify(expected));edit(a);assert.throws(()=>v(input,a));});
console.log(`COMPLETE: ${n} clear physical-manifest checks; selected motorcycle/privacy/Y/receipt projection`);
