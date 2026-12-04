const assert=require('node:assert/strict');
const {validateGarage:v}=require('./garage.cjs');
const i={callback:'motorcycle-create',branch:'CREATE',now:'2026-10-07T12:00:00.000Z',includedEntitlement:{existing:false},
  classification:{callback:'motorcycle-create',ownerId:'A',purchasedSlots:0,now:'2026-10-07T12:00:00.000Z',
    bikes:[{id:'bike-A',ownerId:'A',createdAt:'2026-01-01T00:00:00.000Z',garageAccessType:null,updatedAt:'2026-01-01T00:00:00.000Z'}]}};
const a={classification:{callback:'motorcycle-create',ownerId:'A',writes:[{id:'bike-A',before:null,after:'OWNED',updatedAt:'2026-10-07T12:00:00.000Z'}],
  after:[{id:'bike-A',ownerId:'A',createdAt:'2026-01-01T00:00:00.000Z',garageAccessType:'OWNED',updatedAt:'2026-10-07T12:00:00.000Z'}]},
  includedEntitlement:{id:'billing-entitlement:A:included_garage',userId:'A',kind:'included_garage',sourceType:'SYSTEM',sourceId:'A',quantity:1,status:'ACTIVE',validUntil:null,updatedAt:'2026-10-07T12:00:00.000Z'}};
let n=0;function check(name,f){f();n++;console.log('PASS',name);}
check('literal indirect classification and entitlement',()=>assert.deepEqual(v(i,a),{dataClass:'EXPECTED',nativeProofVerified:false}));
for(const [name,edit] of [['missing-update',b=>b.classification.writes=[]],['wrong-classification',b=>b.classification.writes[0].after='SUBSCRIPTION_ONLY'],
  ['fabricated-update',b=>b.classification.writes.push({id:'other',before:null,after:'OWNED',updatedAt:'2026-10-07T12:00:00.000Z'})],
  ['missing-entitlement',b=>b.includedEntitlement=null],['wrong-entitlement-owner',b=>b.includedEntitlement.userId='B']])
  check(name,()=>{const b=structuredClone(a);edit(b);assert.throws(()=>v(i,b));});
for(const callback of ['raw-ride','sync-clear'])check(`${callback}/forbid-classification`,()=>assert.throws(()=>v({callback,branch:'FRESH',classification:null,includedEntitlement:null,now:i.now},a)));
check('existing entitlement no insert',()=>assert.deepEqual(v({...i,includedEntitlement:{existing:true}},{classification:a.classification,includedEntitlement:null}),{dataClass:'EXPECTED',nativeProofVerified:false}));
check('historical replay no garage authority gate',()=>assert.deepEqual(v({callback:'motorcycle-create',branch:'REPLAY',classification:null,includedEntitlement:null,now:i.now},{classification:null,includedEntitlement:null}),{dataClass:'EXPECTED',nativeProofVerified:false}));
console.log(`COMPLETE: ${n} garage branch checks; expected writes, not access authorization evidence`);
