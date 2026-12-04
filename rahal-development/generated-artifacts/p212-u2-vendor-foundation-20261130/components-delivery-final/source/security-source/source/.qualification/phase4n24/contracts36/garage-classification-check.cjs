const assert=require('node:assert/strict');
const {validateClassification:v}=require('./garage-classification.cjs');
const i={callback:'sync-mutate',ownerId:'A',purchasedSlots:1,now:'2026-10-07T12:00:00.000Z',bikes:[
  {id:'bike-A',ownerId:'A',createdAt:'2026-01-01T00:00:00.000Z',garageAccessType:'SUBSCRIPTION_ONLY',updatedAt:'2026-01-01T00:00:00.000Z'},
  {id:'bike-B',ownerId:'A',createdAt:'2026-02-01T00:00:00.000Z',garageAccessType:null,updatedAt:'2026-02-01T00:00:00.000Z'}]};
const a={callback:'sync-mutate',ownerId:'A',writes:[
  {id:'bike-B',before:null,after:'OWNED',updatedAt:'2026-10-07T12:00:00.000Z'},
  {id:'bike-A',before:'SUBSCRIPTION_ONLY',after:'OWNED',updatedAt:'2026-10-07T12:00:00.000Z'}],after:[
  {id:'bike-A',ownerId:'A',createdAt:'2026-01-01T00:00:00.000Z',garageAccessType:'OWNED',updatedAt:'2026-10-07T12:00:00.000Z'},
  {id:'bike-B',ownerId:'A',createdAt:'2026-02-01T00:00:00.000Z',garageAccessType:'OWNED',updatedAt:'2026-10-07T12:00:00.000Z'}]};
let n=0;function check(name,f){f();n++;console.log('PASS',name);}
check('classification then promotion order',()=>assert.deepEqual(v(i,a),{status:'EXPECTED_CLASSIFICATION_VALID',nativeProofVerified:false}));
check('missing indirect write',()=>assert.throws(()=>v(i,{...a,writes:[]})));
check('reversed source ordering',()=>assert.throws(()=>v({...i,bikes:[...i.bikes].reverse()},a),/SOURCE_ORDER/));
check('no clear classification writer',()=>assert.throws(()=>v({...i,callback:'sync-clear'},a),/NO_CLASSIFICATION_WRITER/));
check('no raw classification writer',()=>assert.throws(()=>v({...i,callback:'raw-ride'},a),/NO_CLASSIFICATION_WRITER/));
check('wrong owner',()=>assert.throws(()=>v({...i,ownerId:'B'},a),/CLASSIFICATION_OWNER/));
check('wrong capacity projection',()=>assert.throws(()=>v({...i,purchasedSlots:0},a)));
console.log(`COMPLETE: ${n} classification checks; pure only`);
