const assert=require('node:assert/strict');
const {validateGenerated:v}=require('./generated.cjs');
const ledger={dataClass:'EXPECTED',observed:false,issuances:[
  {capture:'id-1',operation:'create-A',kind:'private-id',origin:'EXPECTED_SERVER_GENERATION',value:'12345678-1234-4123-8123-123456789012'},
  {capture:'time-1',operation:'create-A',kind:'timestamp',origin:'EXPECTED_SERVER_GENERATION',value:'2026-10-07T12:00:00.001Z'},
]};
const uses=[{capture:'id-1',operation:'create-A',kind:'private-id',value:'12345678-1234-4123-8123-123456789012'},
  {capture:'time-1',operation:'create-A',kind:'timestamp',value:'2026-10-07T12:00:00.001Z'}];
let n=0;function check(name,f){f();n++;console.log('PASS',name);}
check('independent issuance/use literals',()=>assert.deepEqual(v(ledger,uses),{dataClass:'EXPECTED',nativeProofVerified:false}));
for(const [key,value] of [['capture','absent'],['operation','create-B'],['kind','ownership-id'],['value','22345678-1234-4123-8123-123456789012']]){
  check(`wrong-${key}`,()=>{const u=structuredClone(uses);u[0][key]=value;assert.throws(()=>v(ledger,u));});
}
check('caller cannot issue',()=>{const l=structuredClone(ledger);l.issuances[0].origin='CALLER';assert.throws(()=>v(l,uses),/CALLER_GENERATION/);});
check('cross-operation fresh reuse',()=>{const l=structuredClone(ledger);l.issuances.push({...l.issuances[0],capture:'other',operation:'create-B'});assert.throws(()=>v(l,uses),/ISSUANCE_REUSE/);});
check('no native claim',()=>assert.throws(()=>v({...ledger,observed:true},uses)));
check('unknown generator',()=>{const l=structuredClone(ledger);l.issuances[0].kind='health';assert.throws(()=>v(l,uses),/GENERATOR_KIND/);});
check('wrong generated timestamp',()=>{const u=structuredClone(uses);u[1].value='2026-10-07T12:00:00.002Z';assert.throws(()=>v(ledger,u),/FABRICATED_GENERATION/);});
console.log(`COMPLETE: ${n} generated-value checks; EXPECTED ledger only, no native issuance`);
