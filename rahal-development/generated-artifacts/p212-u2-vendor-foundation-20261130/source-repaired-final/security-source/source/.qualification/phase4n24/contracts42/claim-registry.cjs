'use strict';
const h=require('../contracts40/harness.cjs'),cases=require('../contracts40/cases.cjs');
const fields=['id','ownerId','motorcycleId','objectPath','mimeType','declaredName','declaredSize','status','actualSize','detectedMimeType','checksum','providerGeneration','expiresAt','completedAt','consumedAt','createdAt'];
const nullable=['declaredName','declaredSize','actualSize','detectedMimeType','checksum','providerGeneration','completedAt','consumedAt'];
const optionalText=['declaredName','detectedMimeType','providerGeneration'];
const variants=['canonical','missing','null','undefined','empty','string','number','boolean','object','array','malformed','extra'];
function registry(){
 const tests={},f=cases.find(c=>c.id==='06-insert');
 for(const field of fields)for(const variant of variants)tests[`07/request/${field}/${variant}`]=api=>{
  const i=h.input(f),a=h.manifest(f);
  const values={null:null,undefined:undefined,empty:'',string:'not-the-recorded-value',number:17,boolean:true,object:{unrelated:true},array:['unrelated'],malformed:'\0'};
  if(variant==='missing')delete i.claimSelected[field];
  else if(variant==='extra')i.claimSelected.extra='unlisted';
  else if(variant!=='canonical')i.claimSelected[field]=values[variant];
  const valid=variant==='canonical'||(variant==='null'&&nullable.includes(field))||
   (['empty','string'].includes(variant)&&optionalText.includes(field))||
   (variant==='number'&&['declaredSize','actualSize'].includes(field))||
   (variant==='string'&&['id','ownerId','motorcycleId','objectPath','mimeType'].includes(field))||
   (variant==='empty'&&['ownerId','motorcycleId','objectPath','mimeType'].includes(field));
  if(!valid){api.reject(i,a);return;}
  if(['ownerId','motorcycleId','objectPath'].includes(field)&&['empty','string'].includes(variant)||field==='mimeType'&&variant==='empty'){
   api.accept(i,h.rollback(f,'INVALID_SYNC_ENTITY'),{dataClass:'EXPECTED',nativeProofVerified:false,outcome:'ROLLBACK',code:'INVALID_SYNC_ENTITY'});api.reject(i,a);return;
  }
  if(field==='id'&&variant==='string'){api.reject(i,a);return;}
  api.accept(i,a,{dataClass:'EXPECTED',nativeProofVerified:false,outcome:'INSERT'});
 };
 for(const field of ['declaredSize','actualSize'])for(const variant of ['integer','fractional','zero','negative','minimum','maximum','numeric-string','nan','infinity'])tests[`07/numeric/${field}/${variant}`]=api=>{
  const i=h.input(f),a=h.manifest(f);
  const values={integer:17,fractional:1.5,zero:0,negative:-1,minimum:1,maximum:Number(9223372036854775807n),'numeric-string':'17',nan:NaN,infinity:Infinity};
  i.claimSelected[field]=values[variant];
  if(['integer','minimum','maximum'].includes(variant))api.accept(i,a,{dataClass:'EXPECTED',nativeProofVerified:false,outcome:'INSERT'});
  else api.reject(i,a);
 };
 return tests;
}
module.exports={registry};
