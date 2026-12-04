'use strict';
const {vector,service}=require('./sequence-vectors.cjs'),{independentHash}=require('../contracts40/harness.cjs');
const ids=['36','37','38','39','40','41'];
function leaves(x,p='',out=[]){if(x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).length){for(const k of Object.keys(x))leaves(x[k],p?p+'.'+k:k,out);}else if(Array.isArray(x)&&x.length)x.forEach((v,n)=>leaves(v,p+'.'+n,out));else out.push(p);return out;}
// Freeze field inventory from the independent literal oracle, never from execute().
const paths=leaves(service('37').a);
const branches=['service','no-receipt','service-no-receipt','profile-conflict','included-conflict','mileage-conflict',...['access','parent','mileage','profile','service-parse','history','maintenance','publication','receipt'].map(s=>'late-'+s)];
function expectedFailure(p,stage){
 const a=p.a,index=a.stages.indexOf(stage);a.stages=a.stages.slice(0,index+1);
 if(index<=a.stages.indexOf('access')){a.entitlements=[];a.access=null;}
 if(['access','parent'].includes(stage))a.parent=null;
 else if(stage!=='receipt'){a.parent.Y=[];a.parent.publications=[];}
 if(['access','parent','mileage'].includes(stage))a.mileage=[];
 if(['access','parent','mileage','profile'].includes(stage))a.profiles=[];
 if(!['publication','receipt'].includes(stage)){a.maintenance=[];a.history=[];}
 a.receipts=[];a.result=null;a.wire={status:503,body:{error:'Storage unavailable'}};
}
function variant(id,name){
 const p=name==='service'||name==='service-no-receipt'||name.startsWith('late-')?service(id):vector(id);
 if(name==='profile-conflict'){p.i.profileConflict=true;p.a.profiles=[];}
 if(name==='included-conflict'){p.i.includedConflict=true;p.a.entitlements=[];}
 if(name.includes('no-receipt')){
  delete p.i.parent.body.operationId;p.a.receipts=[];p.a.stages.pop();
  for(const r of [...p.a.maintenance,...p.a.history])r.completionOperationId=null;
 }
 if(name==='mileage-conflict'){p.i.mileageReturned=false;expectedFailure(p,'mileage');}
 if(name.startsWith('late-')){p.i.failure=name.slice(5);expectedFailure(p,p.i.failure);}
 return p;
}
function requirements(id){return ids.includes(id)?[...paths.map(p=>'sequence/field/'+p),...branches.map(b=>'sequence/branch/'+b)]:[];}
function register(r){
 for(const id of ids){
  for(const path of paths)r[id+'/sequence/field/'+path]=api=>{
   const p=service(id);api.accept(p.i,p.a);const keys=path.split('.');let o=p.a;for(const k of keys.slice(0,-1))o=o[k];delete o[keys.at(-1)];api.reject(p.i,p.a);
  };
  for(const name of branches)r[id+'/sequence/branch/'+name]=api=>{const p=variant(id,name);api.accept(p.i,p.a);p.a.committedEffects=[];api.reject(p.i,p.a);};
 }
}
module.exports={requirements,register};
