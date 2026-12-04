'use strict';
const assert=require('node:assert/strict'),{full}=require('./complete-vectors.cjs'),{validateComplete}=require('./complete-manifest.cjs'),{independentHash}=require('../contracts40/harness.cjs');
let assertions=0;
for(const [id,command]of [['22','delete_saved'],['23','delete_saved'],['24','delete_saved'],['25','delete_saved'],['26','restore_saved'],['27','start'],['28','discard']]){
 const p=full(id);p.frame.input.body.command=command;
 const hash=independentHash({operationId:'op',clientRideId:'ride',motorcycleId:'bike',command,recordedAt:'2026-10-09T09:00:00.000Z'});
 p.expected.effects.receipt.requestHash=hash;
 for(const t of p.expected.receiptTransitions){if(t.before)t.before.requestHash=hash;t.after.requestHash=hash;}
 assert.deepEqual(validateComplete(p.frame,p.expected),{dataClass:'EXPECTED',nativeProofVerified:false});assertions++;
}
const p=full('22');p.frame.input.body.command='delete_saved';p.frame.input.body.recordedAt='2020-01-01T00:00:00.000Z';
const hash=independentHash({operationId:'op',clientRideId:'ride',motorcycleId:'bike',command:'delete_saved',recordedAt:'2020-01-01T00:00:00.000Z'});
p.expected.effects.receipt.requestHash=hash;
for(const t of p.expected.receiptTransitions){if(t.before)t.before.requestHash=hash;t.after.requestHash=hash;}
assert.deepEqual(validateComplete(p.frame,p.expected),{dataClass:'EXPECTED',nativeProofVerified:false});assertions++;
console.log(`COMPLETE: ${assertions} command-case and historical timestamp assertions; full manifest; EXPECTED only`);
