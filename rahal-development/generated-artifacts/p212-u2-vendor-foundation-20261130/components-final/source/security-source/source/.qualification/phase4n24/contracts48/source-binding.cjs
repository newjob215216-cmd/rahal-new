'use strict';
const fs=require('node:fs'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const inventory=fs.readFileSync('Phase-4N.38-Callback-Manifest-and-Branch-Closure/01-frozen-remaining-gap-inventory.md');assert.equal(crypto.createHash('sha256').update(inventory).digest('hex'),'7a9ef774603199ccd16f70f44d511a664395142feebaddbb5d07016ef69da016');
const g=fs.readFileSync('artifacts/api-server/src/routes/garage.ts','utf8'),p=fs.readFileSync('artifacts/api-server/src/lib/privateHistory.ts','utf8');
for(const s of ['`ride-create:${operationId}`','Ride retry could not be resolved','Ride clientRequestId was reused with a different payload','if (!result.duplicate)','const id = suppliedId ?? randomUUID()'])assert(g.includes(s));
for(const s of ['numeric.toFixed(1)','if (!inserted) return { row: await input.findDuplicate(), duplicate: true }'])assert(p.includes(s));
console.log('COMPLETE: 8 source-binding assertions; read-only source, no application imports');
