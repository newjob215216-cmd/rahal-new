const assert=require('node:assert/strict');
const {validateInitialService:v}=require('./initial-service.cjs');
const i={callback:'motorcycle-create',operationId:'create-A',motorcycleId:'bike-A',created:true,currentMileage:100,greatestMileage:50,
  service:{completedAt:'2026-10-07T12:00:00.000Z',completedMileage:80.4,performedWork:' Oil change ',providerName:null,notes:null},
  capture:{capture:'service-A',id:'12345678-1234-4123-8123-123456789012'},
  generation:{dataClass:'EXPECTED',observed:false,issuances:[{capture:'service-A',operation:'create-A',kind:'maintenance-id',origin:'EXPECTED_SERVER_GENERATION',value:'12345678-1234-4123-8123-123456789012'}]}};
const a={maintenance:{id:'12345678-1234-4123-8123-123456789012',motorcycleId:'bike-A',completedMileage:80,completedAt:'2026-10-07T12:00:00.000Z',
  verification:'owner_recorded',provenance:'SELF_REPORTED',workshopId:null,providerName:null,partsUsed:null,notes:null,
  maintenanceRuleId:null,maintenanceRuleKey:null,maintenanceEventKey:null,performedWork:'Oil change',completionOperationId:'motorcycle-create:create-A:initial-service',
  calculationMetadata:null,evidenceTier:'SELF_REPORTED',receiptDate:null,invoiceFingerprint:null,ocrEvidence:null}};
let n=0;function check(name,f){f();n++;console.log('PASS',name);}
check('literal maintenance not history',()=>assert.deepEqual(v(i,a),{dataClass:'EXPECTED',nativeProofVerified:false}));
check('no optional service',()=>assert.deepEqual(v({...i,service:null,capture:null},{maintenance:null}),{dataClass:'EXPECTED',nativeProofVerified:false}));
check('duplicate create no service',()=>assert.deepEqual(v({...i,created:false,capture:null},{maintenance:null}),{dataClass:'EXPECTED',nativeProofVerified:false}));
check('duplicate cannot insert',()=>assert.throws(()=>v({...i,created:false,capture:null},a),/FORBIDDEN_SERVICE/));
for(const [name,edit] of [
  ['history-substitution',b=>{b.history=b.maintenance;delete b.maintenance;}],
  ['wrong-receipt-key',b=>b.maintenance.completionOperationId='create-A'],
  ['wrong-motorcycle',b=>b.maintenance.motorcycleId='bike-B'],
  ['wrong-authority',b=>b.maintenance.evidenceTier='VERIFIED_OCR'],
  ['wrong-generated-id',b=>b.maintenance.id='22345678-1234-4123-8123-123456789012'],
  ['wrong-rounding',b=>b.maintenance.completedMileage=80.4],
])check(name,()=>{const b=structuredClone(a);edit(b);assert.throws(()=>v(i,b));});
check('above-current-mileage',()=>assert.throws(()=>v({...i,currentMileage:79},a),/SERVICE_MILEAGE/));
check('below-history-mileage',()=>assert.throws(()=>v({...i,greatestMileage:81},a),/SERVICE_MILEAGE/));
console.log(`COMPLETE: ${n} initial-service checks; explicit maintenance write and absence rules`);
