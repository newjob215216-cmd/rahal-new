const assert=require('node:assert/strict');
const {validateClearSelection:v}=require('./clear-selection.cjs');
const input={callback:'sync-clear',ownerId:'A',motorcycles:[
  {id:'owned',ownerId:'A',deletedAt:null,garageAccessType:'OWNED'},
  {id:'locked',ownerId:'A',deletedAt:null,garageAccessType:'SUBSCRIPTION_ONLY'},
  {id:'null-type',ownerId:'A',deletedAt:null,garageAccessType:null},
  {id:'other',ownerId:'B',deletedAt:null,garageAccessType:'OWNED'},
],entities:[
  {ownerId:'A',entityType:'motorcycle',entityId:'locked',deletedAt:null,payloadMotorcycleId:null},
  {ownerId:'A',entityType:'ride',entityId:'locked-ride',deletedAt:null,payloadMotorcycleId:'locked'},
  {ownerId:'A',entityType:'ride',entityId:'ride-A',deletedAt:null,payloadMotorcycleId:'owned'},
  {ownerId:'A',entityType:'motorcycle',entityId:'null-type',deletedAt:null,payloadMotorcycleId:null},
]};
const expected={motorcycleIds:['owned'],entities:[{entityType:'ride',entityId:'ride-A'},{entityType:'motorcycle',entityId:'null-type'}]};
let n=0;function check(name,f){f();n++;console.log('PASS',name);}
check('SQL NULL and subscription selection',()=>assert.deepEqual(v(input,expected),{status:'EXPECTED_CLEAR_SELECTION_VALID',nativeProofVerified:false}));
for(const id of ['locked','null-type','other'])check(`forbidden bike ${id}`,()=>assert.throws(()=>v(input,{...expected,motorcycleIds:['owned',id]})));
check('not all bike exclusion rules apply to entities',()=>assert.throws(()=>v(input,{motorcycleIds:['owned'],entities:[{entityType:'ride',entityId:'ride-A'}]})));
check('missing required bike',()=>assert.throws(()=>v(input,{...expected,motorcycleIds:[]})));
check('duplicate bike effect',()=>assert.throws(()=>v(input,{...expected,motorcycleIds:['owned','owned']})));
check('cross-callback',()=>assert.throws(()=>v({...input,callback:'sync-mutate'},expected)));
check('locked ride retained',()=>assert.throws(()=>v(input,{...expected,entities:[...expected.entities,{entityType:'ride',entityId:'locked-ride'}]})));
console.log(`COMPLETE: ${n} clear selection checks; pure only`);
