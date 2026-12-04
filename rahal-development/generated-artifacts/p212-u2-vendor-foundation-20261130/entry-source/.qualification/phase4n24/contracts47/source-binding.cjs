'use strict';
const fs=require('node:fs'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const inventory=fs.readFileSync('Phase-4N.38-Callback-Manifest-and-Branch-Closure/01-frozen-remaining-gap-inventory.md');
assert.equal(crypto.createHash('sha256').update(inventory).digest('hex'),'7a9ef774603199ccd16f70f44d511a664395142feebaddbb5d07016ef69da016');
const s=fs.readFileSync('artifacts/api-server/src/routes/garage.ts','utf8');
for(const text of ['`motorcycle-create-mileage:${id}`','if (inserted.created && service)','status: "PENDING"','created: false, replayed: true','Object.assign(value, structuredClone(value))'])assert(s.includes(text));
console.log('COMPLETE: 6 source-binding assertions; source read only, no application imports');
