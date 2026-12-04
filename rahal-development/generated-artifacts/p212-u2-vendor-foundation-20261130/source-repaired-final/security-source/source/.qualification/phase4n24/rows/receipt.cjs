const c=require('./core.cjs');
const prefixes={'sync-mutate':'','sync-clear':'','raw-ride':'','motorcycle-create':'motorcycle-create:','legacy-ride-create':'ride-create:'};
module.exports=function receipt(e){
  c.exact(e.input,['response']);c.json(e.input.response);
  const x=e.context;
  if(x.operationId===null){
    c.assert(['motorcycle-create','legacy-ride-create'].includes(e.callback),'RECEIPT_REQUIRED');
    c.assert.equal(e.before,null,'NO_OPERATION_HAS_NO_RECEIPT');
    return c.unchanged(e,'sync_operations',null);
  }
  const key=prefixes[e.callback]+x.operationId;
  if(e.before!==null){
    c.row(e.before,['ownerId','operationId','requestHash','status','response']);
    c.assert.equal(e.before.ownerId,x.ownerId,'RECEIPT_OWNER');
    c.assert.equal(e.before.operationId,key,'RECEIPT_OPERATION');
    c.assert.equal(e.before.requestHash,x.requestHash,'RECEIPT_HASH');
    c.assert.equal(e.before.status,'applied','RECEIPT_STATUS');
  }
  if(e.scenario==='REPLAY'){
    c.assert(e.before!==null,'REPLAY_REQUIRES_RECEIPT');
    c.assert.deepEqual(e.input.response,e.before.response,'REPLAY_RESPONSE');
    return c.unchanged(e,'sync_operations',key);
  }
  if(e.scenario==='ROLLBACK')return c.unchanged(e,'sync_operations',key);
  // A fresh receipt can wrap a domain duplicate; duplicate != receipt replay.
  c.assert.equal(e.before,null,'DUPLICATE_RECEIPT');
  return c.finish(e,'sync_operations','INSERT',key,{
    ownerId:x.ownerId,operationId:key,requestHash:x.requestHash,status:'applied',response:e.input.response});
};
