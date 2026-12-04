// Admission for independently supplied domain/publication/receipt dimensions.
// This is not a callback manifest generator or native producer.
const c=require('../rows/core.cjs');
const callbacks=['sync-mutate','sync-clear','raw-ride','motorcycle-create','legacy-ride-create'];
function validateDimensions(required,actual){
  c.exact(required,['callback','operationId','ownerId','ownershipEpoch','domain','publications','receipt']);
  c.assert(callbacks.includes(required.callback),'CALLBACK');
  for(const k of ['operationId','ownerId','ownershipEpoch'])c.text(required[k]);
  c.exact(actual,['dataClass','observed','callback','operationId','ownerId','ownershipEpoch','domain','publications','receipt']);
  c.assert.equal(actual.dataClass,'EXPECTED');c.assert.equal(actual.observed,false);
  for(const k of ['callback','operationId','ownerId','ownershipEpoch'])c.assert.equal(actual[k],required[k],'SCOPE_MISMATCH');
  for(const [key,dimension] of [['domain','DOMAIN_EFFECT'],['publications','PUBLICATION_EFFECT']]){
    c.assert(Array.isArray(required[key])&&Array.isArray(actual[key]),'EFFECT_ARRAY');
    c.assert.equal(actual[key].length,required[key].length,'MISSING_OR_EXTRA_EFFECT');
    const seen=new Set();
    for(let n=0;n<actual[key].length;n++){
      const row=actual[key][n];c.exact(row,['dimension','identity','resource','operation','before','after']);
      c.assert.equal(row.dimension,dimension,'DIMENSION_SUBSTITUTION');
      c.text(row.identity);c.text(row.resource);
      c.assert(['INSERT','UPDATE','DELETE','NONE'].includes(row.operation),'EFFECT_OPERATION');
      c.json(row.before);c.json(row.after);
      const id=JSON.stringify([row.resource,row.identity]);c.assert(!seen.has(id),'DUPLICATE_EFFECT');seen.add(id);
      c.assert.deepEqual(row,required[key][n],'EFFECT_MISMATCH');
    }
  }
  if(required.receipt===null)c.assert.equal(actual.receipt,null,'FORBIDDEN_RECEIPT');
  else{
    c.exact(actual.receipt,['dimension','ownerId','operationId','requestHash','response']);
    c.json(actual.receipt);
    c.assert.equal(actual.receipt.dimension,'RECEIPT_EFFECT','DIMENSION_SUBSTITUTION');
    c.assert.equal(actual.receipt.ownerId,required.ownerId,'RECEIPT_OWNER');
    c.assert.deepEqual(actual.receipt,required.receipt,'RECEIPT_MISMATCH');
  }
  c.assert(required.domain.length+required.publications.length+(required.receipt===null?0:1)>0,'EMPTY_CONTRACT');
  return {status:'EXPECTED_DIMENSIONS_MATCH',nativeProofVerified:false};
}
module.exports={validateDimensions};
