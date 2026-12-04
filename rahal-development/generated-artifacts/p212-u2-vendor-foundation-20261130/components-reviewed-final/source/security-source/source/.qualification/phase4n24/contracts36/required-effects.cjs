// Source-discriminated logical suffix inventory. This validates required roles,
// not rows, authorization, producer authority, physical ordering or native facts.
const c=require('../rows/core.cjs');
function validateRequiredEffects(i,a){
  c.exact(i,['callback','branch','receiptPresent','positiveMileage','profileInsert','initialService','profileChanges','attachment',
    'selectedBikes','selectedEntities','privacyRows','sessionDiscard','deletionEventExists']);
  for(const k of ['receiptPresent','positiveMileage','profileInsert','initialService','attachment','sessionDiscard','deletionEventExists'])
    c.assert(typeof i[k]==='boolean','BRANCH_BOOLEAN');
  for(const k of ['profileChanges','selectedBikes','selectedEntities'])c.integer(i[k]);
  c.exact(i.privacyRows,['passport','sale','transfer','evidence']);
  for(const n of Object.values(i.privacyRows))c.integer(n);
  const roles=[];
  const add=(role,n=1)=>{for(let k=0;k<n;k++)roles.push(role);};
  const y=n=>{add('PUBLICATION_EFFECT:sync_entities',n);add('PUBLICATION_EFFECT:sync_changes',n);};
  c.assert(['sync-mutate','sync-clear','raw-ride','motorcycle-create','legacy-ride-create'].includes(i.callback),'CALLBACK');
  if(i.branch==='REPLAY'){
    c.assert(i.receiptPresent,'REPLAY_RECEIPT');add('RECEIPT_EFFECT:replay');
  }else{
    if(['sync-mutate','sync-clear','raw-ride'].includes(i.callback))c.assert(i.receiptPresent,'MANDATORY_RECEIPT');
    switch(i.callback){
      case 'motorcycle-create':
        c.assert(['INSERT','DUPLICATE'].includes(i.branch),'CREATE_BRANCH');
        if(i.branch==='INSERT'){
          add('DOMAIN_EFFECT:motorcycles');add('DOMAIN_EFFECT:identity_reservation');
          add('DOMAIN_EFFECT:ownership');add('DOMAIN_EFFECT:initial_mileage');
          if(i.initialService)add('DOMAIN_EFFECT:maintenance_record');
          y(1);
        }
        if(i.profileInsert)add('DOMAIN_EFFECT:knowledge_profile');
        break;
      case 'legacy-ride-create':
        c.assert(['INSERT','DUPLICATE'].includes(i.branch),'LEGACY_BRANCH');
        if(i.branch==='INSERT'){add('DOMAIN_EFFECT:ride');if(i.positiveMileage)add('DOMAIN_EFFECT:mileage');y(2);}
        break;
      case 'sync-mutate':
        c.assert(['CHILD_WRITE','CHILD_DUPLICATE','PROFILE_UPDATE'].includes(i.branch),'SYNC_BRANCH_NOT_REPRESENTED');
        if(i.branch==='PROFILE_UPDATE'){add('DOMAIN_EFFECT:motorcycle_profile');add('DOMAIN_EFFECT:profile_audit',i.profileChanges);y(1);}
        else if(i.branch==='CHILD_WRITE'){
          if(i.attachment)add('DOMAIN_EFFECT:upload_claim');
          add('DOMAIN_EFFECT:child');
          if(i.positiveMileage){add('DOMAIN_EFFECT:mileage');y(1);}
          y(1);
        }
        break;
      case 'sync-clear':
        c.assert.equal(i.branch,'FRESH','CLEAR_BRANCH');
        add('DOMAIN_EFFECT:clear_epoch');add('DOMAIN_EFFECT:motorcycle_tombstone',i.selectedBikes);
        for(const [kind,n] of Object.entries(i.privacyRows))add(`DOMAIN_EFFECT:privacy_${kind}`,n);
        y(i.selectedBikes+i.selectedEntities);
        break;
      case 'raw-ride':
        c.assert(['SESSION','SAVE','DELETE_SAVED','DELETE_DUPLICATE','RESTORE_SAVED','NO_ROW_DELETE','NO_ROW_DUPLICATE'].includes(i.branch),'RAW_BRANCH_NOT_REPRESENTED');
        if(i.branch==='SESSION')add('DOMAIN_EFFECT:session');
        if(i.branch==='SAVE'){add('DOMAIN_EFFECT:session');add('DOMAIN_EFFECT:ride');if(i.positiveMileage)add('DOMAIN_EFFECT:mileage');}
        if(i.branch==='DELETE_SAVED'){add('DOMAIN_EFFECT:ride_trash');if(!i.deletionEventExists)add('DOMAIN_EFFECT:deletion_event_insert');y(1);}
        if(i.branch==='RESTORE_SAVED'){add('DOMAIN_EFFECT:ride_restore');if(i.deletionEventExists)add('DOMAIN_EFFECT:deletion_event_delete');y(1);}
        if(i.branch==='NO_ROW_DELETE')y(1);
        if(i.sessionDiscard){add('DOMAIN_EFFECT:session');add('DOMAIN_EFFECT:discard_audit');}
        break;
    }
    if(i.receiptPresent)add('RECEIPT_EFFECT:write');
  }
  c.assert(roles.length>0,'EMPTY_REQUIRED_SET');
  c.assert(Array.isArray(a));for(const role of a)c.text(role);
  c.assert.deepEqual([...a].sort(),roles.sort(),'REQUIRED_EFFECT_SET');
  return {status:'EXPECTED_REQUIRED_ROLES_VALID',nativeProofVerified:false};
}
module.exports={validateRequiredEffects};
