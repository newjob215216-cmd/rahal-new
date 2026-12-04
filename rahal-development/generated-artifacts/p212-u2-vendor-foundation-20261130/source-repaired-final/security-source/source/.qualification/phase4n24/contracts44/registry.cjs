'use strict';
const v=require('./vectors.cjs');
const clear=require('./clear-vectors.cjs');
function registry(){
 const r={};
 const add=(ref,factory)=>r[ref]=api=>{const p=factory();api.accept(p.i,p.a);const a=v.cp(p.a);a.effects.push({kind:'fabricated-physical'});api.reject(p.i,a,'false-evidence');};
 add('15/history-rejection',v.history);
 for(const [id,callback]of [['16','sync-mutate'],['20','sync-clear'],['21','raw-ride']]){
  add(`${id}/historical-replay`,()=>v.replay(callback));add(`${id}/hash-mismatch`,()=>v.replay(callback,true));
 }
 add('17/empty-clear',v.clear);add('19/empty-clear',v.clear);
 add('21/tombstone',()=>v.tombstone());add('21/duplicate-tombstone',()=>v.tombstone(true));
 add('17/owner-null-subscription-selection',clear.excluded);
 add('18/two-loop-overlap',clear.overlap);
 add('19/evidence-unlink',clear.privacy);
 r['18/cross-write-substitution']=api=>{const p=clear.overlap();api.accept(p.i,p.a);p.a.effects[0].syncChanges[1].payload=v.cp(p.a.effects[0].syncChanges[0].payload);api.reject(p.i,p.a,'false-evidence');};
 const extra=require('./extended-vectors.cjs');
 add('17/full-physical-clear-integration',extra.captured);
 add('18/independent-generated-publication-fields',extra.captured);
 add('19/full-owner-state-receipt',extra.captured);
 add('19/privacy-status-time-matrix',extra.privacyBaseline);
 for(const [id,callback]of [['16','sync-mutate'],['20','sync-clear']]){
  r[`${id}/confirmed-versus-unproven-termination`]=api=>{
   for(const termination of ['ROLLBACK_CONFIRMED','TERMINATION_UNPROVEN','COMMIT_UNKNOWN']){
    const p=extra.failure(callback,termination,'STORAGE');api.accept(p.i,p.a);
    p.a.effects=termination==='ROLLBACK_CONFIRMED'?null:[];api.reject(p.i,p.a);
   }
  };
 }
 r['20/contextual-error-wrapper']=api=>{
  for(const error of ['HASH','STORAGE']){const p=extra.failure('sync-clear','ROLLBACK_CONFIRMED',error);api.accept(p.i,p.a);p.a.response.body.error='Operation ID was already used with a different request';api.reject(p.i,p.a);}
 };
 require('./matrix-registry.cjs').register(r);
 require('./history-cases.cjs').register(r);
 require('./presentation-cases.cjs').register(r);
 require('./authority-cases.cjs').register(r);
 require('./exhaustive-fields.cjs').register(r);
 require('./selection-cases.cjs').register(r);
 return r;
}
module.exports={registry};
