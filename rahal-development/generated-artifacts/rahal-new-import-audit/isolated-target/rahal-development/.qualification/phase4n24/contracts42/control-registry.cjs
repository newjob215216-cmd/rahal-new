'use strict';
const h=require('../contracts40/harness.cjs'),cases=require('../contracts40/cases.cjs');
function freeze(v){if(v&&typeof v==='object'){Object.values(v).forEach(freeze);Object.freeze(v);}return v;}
function registry(){
 const tests={};
 for(const id of ['01','02','03','04','05','06','07']){
  const f=cases.find(c=>c.id===(id==='07'?'06':id)+'-insert');
  for(const branch of ['INSERT','UPDATE','DELETE','NO-OP'])for(const dimension of ['valid','child','Y','publication','receipt']){
   tests[`${id}/branch/${branch}/${dimension}`]=api=>{
    const fixture=cases.find(c=>c.id.startsWith((id==='07'?'06':id)+'-')&&c.branch===branch);
    const i=h.input(fixture),a=h.manifest(fixture);
    if(dimension==='valid')api.accept(freeze(i),freeze(a),{dataClass:'EXPECTED',nativeProofVerified:false,outcome:branch});
    else {a[dimension]=null;api.reject(freeze(i),freeze(a));}
   };
  }
  for(const dimension of ['child','Y','publication','receipt'])for(const variant of ['valid','wrong','missing','foreign-operation']){
   tests[`${id}/separation/${dimension}/${variant}`]=api=>{
    const i=h.input(f),a=h.manifest(f);
    if(variant==='valid'){api.accept(freeze(i),freeze(a),{dataClass:'EXPECTED',nativeProofVerified:false,outcome:'INSERT'});return;}
    if(variant==='missing')a[dimension]=null;
    else if(variant==='foreign-operation'){
     if(dimension==='child')a.child.after.id='another-operation-row';
     if(dimension==='Y')a.Y.after.entityId='another-operation-row';
     if(dimension==='publication')a.publication.entityId='another-operation-row';
     if(dimension==='receipt')a.receipt.operationId='another-operation';
    }else a[dimension].unlistedField='wrong';
    api.reject(freeze(i),freeze(a));
   };
  }
  for(const target of ['input','payload','claim','authority']){
   tests[`${id}/independence/${target}`]=api=>{
    const i=h.input(f),a=freeze(h.manifest(f)),before=JSON.stringify(a);
    if(target==='input')i.body.entityId='mutated';
    if(target==='payload')i.body.data.nested={new:{value:'mutated'}};
    if(target==='authority')i.body.verified=true;
    if(target==='claim'){
     if(i.claimSelected)i.claimSelected.ownerId='mutated';
     else {const fake=structuredClone(a);fake.claim={status:'CONSUMED'};api.reject(i,fake);}
    }
    api.invariant(JSON.stringify(a),before);
    api.immutable(()=>{a.child.after.id='forbidden mutation';});
    if(a.claim)api.immutable(()=>{a.claim.after.status='forbidden mutation';});
    if(target==='claim'&&!i.claimSelected)api.accept(freeze(i),a,{dataClass:'EXPECTED',nativeProofVerified:false,outcome:'INSERT'});
    else api.reject(freeze(i),a);
   };
  }
  for(const field of ['owner','epoch','identity','verification'])for(const scenario of ['trusted','lower','equal','conflict','missing','override','malformed-trusted','malformed-lower','owner','epoch','identity']){
   tests[`${id}/authority/${field}/${scenario}`]=api=>{
    const i=h.input(f),a=h.manifest(f);
    const key={owner:'ownerId',epoch:'clearEpoch',identity:'motorcycleId',verification:'verification'}[field];
    const lower={owner:'owner',epoch:4,identity:'bike',verification:'owner_recorded'}[field];
    let code=null,rejectOnly=false;
    if(['lower','equal'].includes(scenario))i.body.data[key]=lower;
    if(['conflict','override'].includes(scenario))i.body.data[key]='foreign';
    if(scenario==='malformed-lower')i.body.data[key]={malformed:true};
    if(field==='verification'&&['conflict','override','malformed-lower'].includes(scenario))code=['02','06','07'].includes(id)?'EVIDENCE_AUTHORITY_FORBIDDEN':'ODOMETER_AUTHORITY_FORBIDDEN';
    if(scenario==='missing'){i.bike=null;code='NOT_FOUND';}
    if(scenario==='malformed-trusted'){i.ownerId={malformed:true};rejectOnly=true;}
    if(scenario==='owner'){i.bike.ownerId='foreign';code='NOT_FOUND';}
    if(scenario==='epoch'){i.body.clearEpoch=99;code='CLEAR_EPOCH_CONFLICT';}
    if(scenario==='identity'){i.body.motorcycleId='foreign';code='NOT_FOUND';}
    if(rejectOnly){api.reject(i,a);return;}
    if(code){api.accept(i,h.rollback(f,code),{dataClass:'EXPECTED',nativeProofVerified:false,outcome:'ROLLBACK',code});api.reject(i,a);return;}
    a.receipt.requestHash=h.independentHash(i.body);a.receiptClaim.requestHash=h.independentHash(i.body);
    api.accept(i,a,{dataClass:'EXPECTED',nativeProofVerified:false,outcome:'INSERT'});
   };
  }
 }
 return tests;
}
module.exports={registry};
