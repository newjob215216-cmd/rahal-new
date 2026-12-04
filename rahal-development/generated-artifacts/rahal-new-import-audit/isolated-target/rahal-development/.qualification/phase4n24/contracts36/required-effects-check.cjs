const assert=require('node:assert/strict');
const {validateRequiredEffects:v}=require('./required-effects.cjs');
const input={callback:'raw-ride',branch:'SAVE',receiptPresent:true,positiveMileage:true,profileInsert:false,initialService:false,profileChanges:0,
  attachment:false,selectedBikes:0,selectedEntities:0,privacyRows:{passport:0,sale:0,transfer:0,evidence:0},sessionDiscard:false,deletionEventExists:false};
const fixtures=[
  ['raw-ride','SAVE',['DOMAIN_EFFECT:session','DOMAIN_EFFECT:ride','DOMAIN_EFFECT:mileage','RECEIPT_EFFECT:write']],
  ['raw-ride','DELETE_SAVED',['DOMAIN_EFFECT:ride_trash','DOMAIN_EFFECT:deletion_event_insert','PUBLICATION_EFFECT:sync_entities','PUBLICATION_EFFECT:sync_changes','RECEIPT_EFFECT:write']],
  ['raw-ride','RESTORE_SAVED',['DOMAIN_EFFECT:ride_restore','PUBLICATION_EFFECT:sync_entities','PUBLICATION_EFFECT:sync_changes','RECEIPT_EFFECT:write']],
  ['motorcycle-create','INSERT',['DOMAIN_EFFECT:motorcycles','DOMAIN_EFFECT:identity_reservation','DOMAIN_EFFECT:ownership','DOMAIN_EFFECT:initial_mileage','PUBLICATION_EFFECT:sync_entities','PUBLICATION_EFFECT:sync_changes','RECEIPT_EFFECT:write']],
  ['legacy-ride-create','INSERT',['DOMAIN_EFFECT:ride','DOMAIN_EFFECT:mileage','PUBLICATION_EFFECT:sync_entities','PUBLICATION_EFFECT:sync_changes','PUBLICATION_EFFECT:sync_entities','PUBLICATION_EFFECT:sync_changes','RECEIPT_EFFECT:write']],
  ['sync-mutate','CHILD_WRITE',['DOMAIN_EFFECT:child','DOMAIN_EFFECT:mileage','PUBLICATION_EFFECT:sync_entities','PUBLICATION_EFFECT:sync_changes','PUBLICATION_EFFECT:sync_entities','PUBLICATION_EFFECT:sync_changes','RECEIPT_EFFECT:write']],
  ['sync-clear','FRESH',['DOMAIN_EFFECT:clear_epoch','RECEIPT_EFFECT:write']],
];
let n=0;function check(name,f){f();n++;console.log('PASS',name);}
for(const [callback,branch,roles] of fixtures){
  const i={...input,callback,branch};
  check(`${callback}/${branch}`,()=>assert.deepEqual(v(i,roles),{status:'EXPECTED_REQUIRED_ROLES_VALID',nativeProofVerified:false}));
  check(`${callback}/${branch}/empty`,()=>assert.throws(()=>v(i,[])));
  check(`${callback}/${branch}/missing`,()=>assert.throws(()=>v(i,roles.slice(1))));
  check(`${callback}/${branch}/duplicate`,()=>assert.throws(()=>v(i,[...roles,roles[0]])));
  check(`${callback}/${branch}/history`,()=>assert.throws(()=>v(i,[...roles,'DOMAIN_EFFECT:history'])));
  check(`${callback}/${branch}/Health`,()=>assert.throws(()=>v(i,[...roles,'DOMAIN_EFFECT:Health'])));
}
check('SAVE does not imply Y',()=>assert.throws(()=>v(input,['DOMAIN_EFFECT:session','DOMAIN_EFFECT:ride','DOMAIN_EFFECT:mileage','RECEIPT_EFFECT:write','PUBLICATION_EFFECT:sync_entities'])));
console.log(`COMPLETE: ${n} required-role checks; role facts are not independently proven branch facts`);
