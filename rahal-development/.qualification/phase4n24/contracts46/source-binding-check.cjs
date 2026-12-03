'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const inventory=fs.readFileSync('Phase-4N.38-Callback-Manifest-and-Branch-Closure/01-frozen-remaining-gap-inventory.md');
assert.equal(crypto.createHash('sha256').update(inventory).digest('hex'),'7a9ef774603199ccd16f70f44d511a664395142feebaddbb5d07016ef69da016');
const ride=fs.readFileSync('artifacts/api-server/src/routes/ride.ts','utf8'),identity=fs.readFileSync('artifacts/api-server/src/lib/motorcycleIdentity.ts','utf8'),garage=fs.readFileSync('artifacts/api-server/src/routes/garage.ts','utf8');
for(const text of ['if (!ride) fail("Ride save conflicts with existing clientRideId", "RIDE_CONFLICT")','if (Number(session.distanceKm) > 0)','command !== "UNDO"','return prior.response'])assert(ride.includes(text));
for(const text of ['MAX_IDENTITY_ATTEMPTS = 5','if (existingBeforeReservation) return','if (tables.motorcycleOwnershipsTable)','throw new MotorcycleIdentityCollisionError()'])assert(identity.includes(text));
assert(garage.indexOf('Configuration identity does not match catalog')<garage.indexOf('const inserted = await insertMotorcycleWithIdentity'));
console.log('COMPLETE: 10 frozen-inventory/source-binding assertions; read-only source, no application imports');
