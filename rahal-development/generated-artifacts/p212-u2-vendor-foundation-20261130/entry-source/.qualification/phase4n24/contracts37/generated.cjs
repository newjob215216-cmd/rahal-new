const c=require('../rows/core.cjs');
// Expected issuance ledger, never native issuance or a caller request field.
function validateGenerated(ledger,uses){
  c.exact(ledger,['dataClass','observed','issuances']);
  c.assert.equal(ledger.dataClass,'EXPECTED');c.assert.equal(ledger.observed,false);
  c.json(ledger);c.json(uses);c.assert(Array.isArray(ledger.issuances)&&Array.isArray(uses));
  const captures=new Map(),values=new Map();
  const kinds=['private-id','public-id','ownership-id','mileage-id','profile-id','maintenance-id','audit-id','change-id','timestamp'];
  for(const g of ledger.issuances){
    c.exact(g,['capture','operation','kind','value','origin']);
    c.text(g.capture);c.text(g.operation);c.assert(kinds.includes(g.kind),'GENERATOR_KIND');
    c.assert.equal(g.origin,'EXPECTED_SERVER_GENERATION','CALLER_GENERATION');
    c.assert(!captures.has(g.capture),'CAPTURE_REUSE');captures.set(g.capture,g);
    if(g.kind==='timestamp')c.time(g.value);
    else if(g.kind==='public-id')c.assert(/^RAHAL-MC-[A-F0-9]{32}$/.test(g.value),'PUBLIC_ID');
    else if(g.kind==='change-id')c.assert(Number.isSafeInteger(g.value)&&g.value>0,'CHANGE_ID');
    else c.assert(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(g.value),'UUID');
    // Different generators may legitimately collide structurally; identity
    // captures in the same namespace cannot be declared fresh twice.
    if(g.kind!=='timestamp'){
      const key=JSON.stringify([g.kind,g.value]);c.assert(!values.has(key),'ISSUANCE_REUSE');values.set(key,g.operation);
    }
  }
  for(const use of uses){
    c.exact(use,['capture','operation','kind','value']);
    const g=captures.get(use.capture);c.assert(g,'MISSING_GENERATION');
    c.assert.equal(use.operation,g.operation,'CROSS_OPERATION_GENERATION');
    c.assert.equal(use.kind,g.kind,'GENERATION_DIMENSION');
    c.assert.deepEqual(use.value,g.value,'FABRICATED_GENERATION');
  }
  return {dataClass:'EXPECTED',nativeProofVerified:false};
}
module.exports={validateGenerated};
