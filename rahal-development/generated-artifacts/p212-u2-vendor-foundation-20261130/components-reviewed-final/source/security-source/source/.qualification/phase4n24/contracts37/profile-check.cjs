const assert=require('node:assert/strict');
const {validateProfile:v}=require('./profile.cjs');
const i={callback:'sync-mutate',operationId:'profile-A',ownerId:'A',motorcycleId:'bike-A',
  before:{nickname:'Old',color:null,description:null,plateNumber:null,vin:null},patch:{nickname:'New',reason:'owner edit'},revision:3,
  generations:{dataClass:'EXPECTED',observed:false,issuances:[{capture:'audit-A',operation:'profile-A',kind:'audit-id',origin:'EXPECTED_SERVER_GENERATION',value:'12345678-1234-4123-8123-123456789012'}]},
  captures:{nickname:{capture:'audit-A',id:'12345678-1234-4123-8123-123456789012'}}};
const a={profile:{before:{nickname:'Old',color:null,description:null,plateNumber:null,vin:null},
  after:{nickname:'New',color:null,description:null,plateNumber:null,vin:null}},
  profileAudit:[{id:'12345678-1234-4123-8123-123456789012',motorcycleId:'bike-A',ownerId:'A',actorId:'A',
    fieldName:'nickname',beforeValue:'Old',afterValue:'New',reason:'owner edit',revision:3}]};
let n=0;function check(name,f){f();n++;console.log('PASS',name);}
check('literal profile and separate audit',()=>assert.deepEqual(v(i,a),{dataClass:'EXPECTED',nativeProofVerified:false}));
for(const [name,edit] of [
  ['missing-audit',b=>b.profileAudit=[]],['duplicate-audit',b=>b.profileAudit.push({...b.profileAudit[0]})],
  ['history-substitution',b=>{b.history=b.profileAudit;delete b.profileAudit;}],
  ['publication-substitution',b=>{b.publication=b.profileAudit;delete b.profileAudit;}],
  ['wrong-domain',b=>b.profile.after.nickname='Other'],['wrong-owner',b=>b.profileAudit[0].ownerId='B'],
  ['fabricated-id',b=>b.profileAudit[0].id='22345678-1234-4123-8123-123456789012'],
])check(name,()=>{const b=structuredClone(a);edit(b);assert.throws(()=>v(i,b));});
check('cross-operation generation',()=>assert.throws(()=>v({...i,operationId:'profile-B'},a),/CROSS_OPERATION_GENERATION/));
check('null-to-empty has physical profile change but no audit',()=>{
  const input={callback:'sync-mutate',operationId:'profile-A',ownerId:'A',motorcycleId:'bike-A',before:{nickname:null,color:null,description:null,plateNumber:null,vin:null},
    patch:{nickname:''},revision:3,generations:{dataClass:'EXPECTED',observed:false,issuances:[]},captures:{}};
  const expected={profile:{before:{nickname:null,color:null,description:null,plateNumber:null,vin:null},after:{nickname:'',color:null,description:null,plateNumber:null,vin:null}},profileAudit:[]};
  assert.deepEqual(v(input,expected),{dataClass:'EXPECTED',nativeProofVerified:false});
});
console.log(`COMPLETE: ${n} profile/audit checks; publication and receipt not substituted`);
