'use strict';
const v=require('./vectors.cjs'),c=require('./clear-vectors.cjs'),x=require('./extended-vectors.cjs');
// The traversal expands independently authored expected fixtures, never the
// validator's result or source input. It does not establish branch coverage.
const factories={
 '15':[v.history,require('./history-cases.cjs').base],
 '16':[()=>v.replay('sync-mutate'),()=>v.replay('sync-mutate',true),()=>x.failure('sync-mutate','ROLLBACK_CONFIRMED','STORAGE')],
 '17':[v.clear,c.excluded,x.captured],
 '18':[c.overlap,x.captured],
 '19':[c.privacy,x.privacyBaseline,x.captured],
 '20':[()=>v.replay('sync-clear'),()=>v.replay('sync-clear',true),()=>x.failure('sync-clear','ROLLBACK_CONFIRMED','HASH')],
 '21':[()=>v.tombstone(),()=>v.tombstone(true),require('./presentation-cases.cjs').tombstone],
};
function paths(o,p=[]){const out=[];for(const [k,v]of Object.entries(o)){const path=[...p,k];out.push(path);if(v&&typeof v==='object')out.push(...paths(v,path));}return out;}
function locate(o,path){return path.slice(0,-1).reduce((x,k)=>x[k],o);}
function register(r){
 for(const [id,cases]of Object.entries(factories))r[`${id}/complete-field-and-identifier-matrix`]=api=>{
  for(const factory of cases){
   const canonical=factory();api.accept(canonical.i,canonical.a);
   for(const path of paths(canonical.a)){
    const key=path.at(-1),original=locate(canonical.a,path)[key];
    for(const value of [null,'wrong',-991,false,{wrong:true},['wrong'],'\0malformed','', ' ',0]){
     const p=factory();
     // A canonical null/false/zero is a positive, not a fake negative count.
     if(JSON.stringify(original)===JSON.stringify(value)){api.accept(p.i,p.a);continue;}
     locate(p.a,path)[key]=value;api.reject(p.i,p.a);
    }
    const omitted=factory();delete locate(omitted.a,path)[key];api.reject(omitted.i,omitted.a);
    const inherited=factory(),parent=locate(inherited.a,path),prior=parent[key];delete parent[key];Object.setPrototypeOf(parent,{[key]:prior});api.reject(inherited.i,inherited.a);
    const extra=factory();extra.a.unexpected={coercible:'1'};api.reject(extra.i,extra.a);
   }
  }
 };
}
module.exports={register};
