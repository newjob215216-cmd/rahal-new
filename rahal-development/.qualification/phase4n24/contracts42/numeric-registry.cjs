'use strict';
const h=require('../contracts40/harness.cjs'),cases=require('../contracts40/cases.cjs');
const groups=[
 ['01',['mileageInterval','timeIntervalDays','lastCompletedMileage','nextMileage'],'integer'],
 ['02',['completedMileage'],'integer'],['02',['cost'],'money'],
 ['03',['mileage'],'integer'],['03',['liters'],'liters'],['03',['price'],'money'],
 ['04',['mileage'],'integer'],['04',['amount'],'money'],
 ['05',['installedMileage'],'integer'],['05',['price'],'money'],
];
const bounds={integer:[-2147483648,2147483647],money:['-99999999.99','99999999.99'],liters:['-999999.99','999999.99']};
function registry(){
 const tests={};
 for(const [id,fields,type]of groups)for(const field of fields)for(const name of ['integer','fractional','zero','negative','minimum','maximum','numeric-string','nan','infinity']){
  tests[`${id}/numeric/${field}/${name}`]=api=>{
   const f=cases.find(c=>c.id===id+'-insert'),i=h.input(f),a=h.manifest(f);
   const input={integer:17,fractional:1.5,zero:0,negative:-1,minimum:bounds[type][0],maximum:bounds[type][1],'numeric-string':'17',nan:NaN,infinity:Infinity}[name];
   i.body.data[field]=input;
   if(['nan','infinity'].includes(name)){api.reject(i,a);return;}
   if(type==='integer'&&name==='fractional'){
    api.accept(i,h.rollback(f,'STORAGE_CONSTRAINT'),{dataClass:'EXPECTED',nativeProofVerified:false,outcome:'ROLLBACK',code:'STORAGE_CONSTRAINT'});return;
   }
   const expected=type==='integer'?{integer:17,zero:0,negative:-1,minimum:-2147483648,maximum:2147483647,'numeric-string':17}[name]:
    {integer:'17.00',fractional:'1.50',zero:'0.00',negative:'-1.00',minimum:bounds[type][0],maximum:bounds[type][1],'numeric-string':'17.00'}[name];
   for(const row of [a.child.after,a.Y.after.payload,a.publication.payload,a.receipt.response.entity])row[field]=expected;
   a.receipt.requestHash=h.independentHash(i.body);a.receiptClaim.requestHash=h.independentHash(i.body);
   api.accept(i,a,{dataClass:'EXPECTED',nativeProofVerified:false,outcome:'INSERT'});
  };
 }
 return tests;
}
module.exports={registry};
