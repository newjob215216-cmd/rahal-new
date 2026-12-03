const assert=require('node:assert/strict');
const {inventory,assessCoverage}=require('./coverage.cjs');
let n=0;function check(name,f){f();n++;console.log('PASS',name);}
check('exact five callback inventory',()=>assert.deepEqual(Object.keys(inventory),['sync-mutate','sync-clear','raw-ride','motorcycle-create','legacy-ride-create']));
check('manifest completeness fails closed',()=>assert.equal(assessCoverage().status,'BLOCKED — FIXTURE CORRECTION INCOMPLETE'));
check('branch completeness does not promote projections',()=>assert(assessCoverage().remaining.every(b=>b.status!=='COMPLETE')));
check('clear overlap explicitly named',()=>assert.equal(inventory['sync-clear']['bike-entity-overlap-publications'],'PROJECTED'));
check('no row delete explicitly unresolved',()=>assert.equal(inventory['raw-ride']['no-row-tombstone'],'UNQUALIFIED'));
check('unqualified child types not hidden',()=>assert.equal(inventory['sync-mutate']['document-insert-update-delete-attachment'],'UNQUALIFIED'));
check('native remains blocked',()=>assert.equal(assessCoverage().nativeProofVerified,false));
console.log(`COMPLETE: ${n} completeness-gate controls; manifest and branch completeness are BLOCKED, not PASS`);
