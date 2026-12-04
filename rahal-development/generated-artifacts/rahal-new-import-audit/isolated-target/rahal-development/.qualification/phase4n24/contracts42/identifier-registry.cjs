'use strict';
const h=require('../contracts40/harness.cjs'),cases=require('../contracts40/cases.cjs');
function registry(){
 const tests={};
 for(const id of ['01','02','03','04','05','06'])for(const field of ['id','motorcycleId'])for(const type of ['canonical','missing','null','undefined','empty','string','number','boolean','object','array','malformed','extra']){
  tests[`${id}/request/${field}/${type}`]=api=>{
   const f=cases.find(c=>c.id===id+'-insert'),i=h.input(f),a=h.manifest(f),key=field==='id'?'entityId':field;
   const values={null:null,undefined:undefined,empty:'',string:'wrong-identity',number:17,boolean:true,object:{id:'wrong'},array:['wrong'],malformed:'\0'};
   if(type==='missing')delete i.body[key];
   else if(type==='extra')i.body.unlistedIdentityAlias='wrong';
   else if(type!=='canonical')i.body[key]=values[type];
   if(type==='canonical')api.accept(i,a,{dataClass:'EXPECTED',nativeProofVerified:false,outcome:'INSERT'});
   else if(type==='extra'){
    a.receipt.requestHash=h.independentHash(i.body);a.receiptClaim.requestHash=h.independentHash(i.body);
    api.accept(i,a,{dataClass:'EXPECTED',nativeProofVerified:false,outcome:'INSERT'});
   }else api.reject(i,a);
  };
 }
 for(const id of ['01','02','03','04','05','06','07'])for(const field of ['id','motorcycleId'])for(const type of ['canonical','empty','whitespace','number','boolean','object','array','boxed','coercible','inherited']){
  tests[`${id}/identifier/${field}/${type}`]=api=>{
   const f=cases.find(c=>c.id===(id==='07'?'06':id)+'-insert'),i=h.input(f),a=h.manifest(f),key=field==='id'?'entityId':field;
   if(type==='canonical'){api.accept(i,a,{dataClass:'EXPECTED',nativeProofVerified:false,outcome:'INSERT'});return;}
   const values={empty:'',whitespace:' '+i.body[key]+' ',number:17,boolean:true,object:{id:i.body[key]},array:[i.body[key]],boxed:new String(i.body[key]),coercible:{toString:()=>i.body[key]}};
   if(type==='inherited'){const inherited=i.body[key];delete i.body[key];Object.setPrototypeOf(i.body,{[key]:inherited});}
   else i.body[key]=values[type];
   // Canonical evidence cannot represent another identity or a non-JSON
   // identifier. No invented trim/coercion rule grants equivalence.
   api.reject(i,a);
  };
 }
 return tests;
}
module.exports={registry};
