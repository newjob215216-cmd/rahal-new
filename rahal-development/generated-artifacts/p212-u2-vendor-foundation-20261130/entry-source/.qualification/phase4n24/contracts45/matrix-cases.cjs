'use strict';
const {cp}=require('./vectors.cjs');
function paths(o,p=[]){return Object.entries(o).flatMap(([k,v])=>{const x=[...p,k];return [x,...(v&&typeof v==='object'?paths(v,x):[])];});}
const parent=(o,p)=>p.slice(0,-1).reduce((x,k)=>x[k],o);
function register(r,bases){
 for(const [id,base]of Object.entries(bases)){
  r[id+'/fields']=api=>{
   const baseline=base();api.accept(baseline.i,baseline.a);
   for(const p of paths(baseline.a)){
    const key=p.at(-1),original=parent(baseline.a,p)[key];
    for(const value of [null,'wrong',-99,false,{},[],'\0','', ' ',1]){
     const f=base();if(JSON.stringify(value)===JSON.stringify(original))api.accept(f.i,f.a);else{parent(f.a,p)[key]=value;api.reject(f.i,f.a);}
    }
    const f=base();delete parent(f.a,p)[key];api.reject(f.i,f.a);
    const g=base(),q=parent(g.a,p);delete q[key];Object.setPrototypeOf(q,{[key]:original});api.reject(g.i,g.a);
   }
  };
  r[id+'/independence']=api=>{const f=base(),saved=JSON.stringify(f.a);api.accept(f.i,f.a);f.i.bike.ownerId='other';if(JSON.stringify(f.a)!==saved)throw Error('ALIASED_EXPECTATION');api.reject(f.i,f.a);const g=base();g.i.body.injected=g.a.sessionWrites;g.a.sessionWrites.push({fake:true});api.reject(g.i,g.a,true);};
  const changes={
   callback:(i,a)=>a.callback='sync-clear',operation:(i,a)=>a.operationId='other',owner:(i,a)=>a.ownerId='other',epoch:(i,a)=>a.epoch='other',motorcycle:(i,a)=>a.receipt.response.motorcycle.id='other',
   branch:(i,a)=>a.branch='WRONG',physical:(i,a)=>a.rideWrites.push({fake:true}),child:(i,a)=>a.auditWrites.push({fake:true}),
   Y:(i,a)=>a.Y.push({fake:true}),publication:(i,a)=>a.publications.push({fake:true}),receipt:(i,a)=>a.receipt.ownerId='other',generated:(i,a)=>a.receipt.createdAt='2025-01-01T00:00:00.000Z',
   missing:(i,a)=>a.receipt=null,duplicate:(i,a)=>a.receipts=[cp(a.receipt)],substitution:(i,a)=>a.rideWrites=[cp(a.receipt)],identity:(i,a)=>a.receipt.response.officialRide?a.receipt.response.officialRide.id='other':a.receipt.response.session.clientRideId='other',
  };
  for(const [name,change]of Object.entries(changes))r[id+'/attack/'+name]=api=>{const f=base();change(f.i,f.a);api.reject(f.i,f.a,true);};
 }
}
module.exports={register};
