'use strict';
const {full}=require('./complete-vectors.cjs'),v=require('./vectors.cjs'),{source,states,commands,outputPaths}=require('./coverage-spec.cjs');
const values=[null,'wrong',-99,false,{},[],'\0','', ' ',1];
const {independentHash}=require('../contracts40/harness.cjs');
const parent=(x,path)=>path.slice(0,-1).reduce((o,k)=>o[k],x);
function paths(x,p=[]){return Object.entries(x).flatMap(([k,v])=>{const path=[...p,k];return [path,...(v&&typeof v==='object'?paths(v,path):[])];});}
function mutateFields(api,make,root,path){
 const p=path.split('.'),base=make(),original=parent(base[root],p)[p.at(-1)];api.fullAccept(base.frame,base.expected);
 for(const value of values){
  const f=make();
  if(JSON.stringify(original)===JSON.stringify(value)){api.fullAccept(f.frame,f.expected);continue;}
  parent(f[root],p)[p.at(-1)]=value;
  const unusedAudit=path==='input.captures.auditId'&&base.expected.effects.auditWrites.length===0;
  const unusedCursor=path==='input.captures.cursor'&&base.expected.effects.publications.length===0&&Number.isSafeInteger(value)&&value>=0;
  if(unusedAudit||unusedCursor)api.fullAccept(f.frame,f.expected);else api.fullReject(f.frame,f.expected);
 }
 for(const inherited of [false,true]){
  const f=make(),o=parent(f[root],p),k=p.at(-1);delete o[k];if(inherited)Object.setPrototypeOf(o,{[k]:original});api.fullReject(f.frame,f.expected);
 }
}
function register(r){
 for(const id of Object.keys(source)){
  const make=()=>full(id);
  r[id+'/full-input-and-capture-matrix']=api=>{const f=make();api.fullAccept(f.frame,f.expected);};
  for(const path of outputPaths(id))r[id+'/complete/field/'+path]=api=>mutateFields(api,make,'expected',path);
  for(const path of source[id])r[id+'/complete/source/'+path]=api=>mutateFields(api,make,'frame','input.'+path);
  for(const path of ['requestAt','auditCreatedAt','returned','failure'])r[id+'/complete/capture/'+path]=api=>mutateFields(api,make,'frame',path);
  for(const dimension of ['effects','receiptTransitions','wire'])r[id+'/complete/output/'+dimension]=api=>{
   const f=make();api.fullAccept(f.frame,f.expected);
   for(const path of [[dimension],...paths(f.expected[dimension]??{},[dimension])]){
    const p=make();delete parent(p.expected,path)[path.at(-1)];api.fullReject(p.frame,p.expected,true);
    const q=make();parent(q.expected,path)[path.at(-1)]={fabricated:true};api.fullReject(q.frame,q.expected,true);
   }
  };
  for(const cmd of commands[id])for(const state of states)r[id+'/complete/state/'+cmd+'/'+state]=api=>{
   const p=id==='27'&&cmd!=='START'||id==='28'?full(id,cmd):make();
   // Source and oracle state rows come from separately authored fixture objects.
   const sourceRow=v.command('DISCARD').i.session,oracleRow=v.command('DISCARD').a.sessionWrites[0].before;
   sourceRow.state=state;oracleRow.state=state;
   if(p.frame.input.session){p.frame.input.session.state=state;}
   else p.frame.input.session=sourceRow;
   const legal={'22':['STOPPING'],'23':['SAVED','DISCARDED'],'24':['SAVED'],'25':['SAVED'],'26':['SAVED']};
   const valid=id==='27'?({START:[],PAUSE:['ACTIVE'],RESUME:['PAUSED'],STOP:['ACTIVE','PAUSED']}[cmd].includes(state)):
    id==='28'?({DISCARD:['ACTIVE','PAUSED','STOPPING','DISCARDED'],UNDO:['STOPPING'],RESTORE:['DISCARDED']}[cmd].includes(state)):legal[id].includes(state);
   if(!valid){api.fullReject(p.frame,p.expected);return;}
   if(p.expected.effects.sessionWrites.length)p.expected.effects.sessionWrites[0].before.state=state;
   if(['23','24','25','26'].includes(id)){
    p.expected.effects.receipt.response.session=v.cp(oracleRow);
    p.expected.receiptTransitions[1].after.response.session=v.cp(oracleRow);
    p.expected.wire.body.session={...v.cp(oracleRow),...require('./complete-vectors.cjs').annotations('ride',true)};
   }
   if(id==='28'&&cmd==='DISCARD'&&state==='DISCARDED'){
    p.expected.branch='DISCARD_DUPLICATE';p.expected.effects.branch='DISCARD_DUPLICATE';p.expected.effects.sessionWrites=[];
    p.expected.effects.receipt.response.session=v.cp(oracleRow);p.expected.receiptTransitions[1].after.response.session=v.cp(oracleRow);
    p.expected.wire.body.session={...v.cp(oracleRow),...require('./complete-vectors.cjs').annotations('ride',true)};
   }
   api.fullAccept(p.frame,p.expected);
  };
  r[id+'/complete/late/receiptResponse']=api=>{
   const p=make();p.frame.failure={at:'receiptResponse',message:'Synthetic statement failure'};
   api.fullAccept(p.frame,{branch:p.expected.branch,dataClass:'EXPECTED',nativeProofVerified:false,termination:'NOT_ESTABLISHED',committedEffects:'NOT_ESTABLISHED',wire:{status:400,body:{error:'Synthetic statement failure'}}});
   api.fullReject(p.frame,p.expected,true);
  };
  for(const stage of {'22':['session','audit','Y','publication'],'23':[],'24':['ride','deletionEvent','Y','publication'],'25':[],'26':['ride','deletionEvent','Y','publication'],'27':['session'],'28':['session']}[id]){
   r[id+'/complete/late/'+stage]=api=>{
    const p=make();p.frame.failure={at:stage,message:'Synthetic statement failure'};
    api.fullAccept(p.frame,{branch:p.expected.branch,dataClass:'EXPECTED',nativeProofVerified:false,termination:'NOT_ESTABLISHED',committedEffects:'NOT_ESTABLISHED',wire:{status:400,body:{error:'Synthetic statement failure'}}});
    api.fullReject(p.frame,p.expected,true);
   };
  }
  const attacks={
   'generated-origin':p=>{p.expected.effects.receipt.createdAt='caller';},
   response:p=>{p.expected.wire.body.operationId='forged';},
   persisted:p=>{p.expected.effects.rideWrites.push({createdAt:'forged'});},
   deadline:p=>{p.expected.wire.body.deadline='forged';},
   'cross-state':p=>{p.expected.effects.sessionWrites.push({state:'SAVED'});},
   'missing-effect':p=>{p.expected.receiptTransitions=[];},
  };
  for(const [name,edit]of Object.entries(attacks))r[id+'/complete/attack/'+name]=api=>{const p=make();edit(p);api.fullReject(p.frame,p.expected,true);};
  if(['26','28'].includes(id))r[id+'/complete/late/absent-return']=api=>{
   const p=id==='28'?full(id,'RESTORE'):make();p.frame.returned='ABSENT';
   api.fullAccept(p.frame,{branch:id==='28'?'RESTORE':'SAVED_RESTORE',dataClass:'EXPECTED',nativeProofVerified:false,termination:'NOT_ESTABLISHED',committedEffects:'NOT_ESTABLISHED',wire:{status:410,body:{error:'Ride Trash replay window has expired',code:'RIDE_TRASH_EXPIRED'}}});
   api.fullReject(p.frame,p.expected,true);
  };
  if(['22','28'].includes(id))r[id+'/complete/capture/audit-created-at']=api=>{
   const makeAudit=()=>id==='28'?full(id,'FINALIZE'):make();
   mutateFields(api,makeAudit,'expected','effects.auditWrites.0.createdAt');
  };
  if(id==='27')for(const [key,command,value,stored]of [
   ['startedAt','START','2026-10-09T08:00:00.123456Z','2026-10-09T08:00:00.123456Z'],
   ['deviceMetadata','START',{battery:10,nested:{x:1}},{battery:'10',nested:'[object Object]'}],
   ['distanceKm','STOP','3.0045','3.005'],['durationSeconds','STOP','604800',604800],
  ])r[id+'/complete/optional/'+key]=api=>{
   function prepared(){
    const p=command==='START'?full('27'):full('27',command);p.frame.input.body[key]=v.cp(value);
    const a=p.expected;
    for(const row of [a.effects.sessionWrites[0].after,a.effects.receipt.response.session,a.receiptTransitions[1].after.response.session,a.wire.body.session])row[key]=v.cp(stored);
    const hash=independentHash({operationId:'op',clientRideId:'ride',motorcycleId:'bike',command,recordedAt:'2026-10-09T09:00:00.000Z',[key]:v.cp(value)});
    a.effects.receipt.requestHash=hash;for(const t of a.receiptTransitions){if(t.before)t.before.requestHash=hash;t.after.requestHash=hash;}
    return p;
   }
   mutateFields(api,prepared,'frame','input.body.'+key);
  };
 }
}
module.exports={register};
