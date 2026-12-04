const assert=require('node:assert/strict');
const {validateLegacyPayload:v}=require('./legacy-payload.cjs');
const base={id:'ride-A',motorcycleId:'bike-A',startedAt:'2026-10-07T10:00:00.000001Z',endedAt:'2026-10-07T10:00:00.000002Z',
  distanceKm:'12.345',durationSeconds:'3600',averageSpeedKmh:'12.3',maxSpeedKmh:20,clientRequestId:'client-A',
  route:[{latitude:25,longitude:50,timestamp:1000},{lat:26,lng:51,timestamp:2000}]};
let n=0;function check(name,f){f();n++;console.log('PASS',name);}
check('decimal compatibility and microseconds',()=>assert.deepEqual(v(base,'bike-A'),{dataClass:'EXPECTED',nativeProofVerified:false}));
check('omitted optional fields',()=>assert.deepEqual(v({id:'ride-A',motorcycleId:'bike-A',startedAt:'2026-10-07'},'bike-A'),{dataClass:'EXPECTED',nativeProofVerified:false}));
const attacks={
  'missing-start':b=>delete b.startedAt,'wrong-bike':b=>b.motorcycleId='bike-B',
  'microsecond-inversion':b=>b.endedAt='2026-10-07T10:00:00.000000Z',
  'negative-distance':b=>b.distanceKm=-1,'boolean-distance':b=>b.distanceKm=true,
  'empty-numeric':b=>b.distanceKm='','infinite-speed':b=>b.maxSpeedKmh=Infinity,
  'excessive-speed':b=>b.maxSpeedKmh=1000001,'fractional-duration':b=>b.durationSeconds=1.1,
  'excessive-duration':b=>b.durationSeconds=604801,'null-route':b=>b.route=null,
  'object-route':b=>b.route={},'latitude-bound':b=>b.route[0].latitude=91,
  'longitude-bound':b=>b.route[0].longitude=-181,'string-coordinate':b=>b.route[0].latitude='25',
  'missing-coordinate':b=>delete b.route[0].longitude,'timestamp-order':b=>b.route[1].timestamp=500,
  'heading-bound':b=>b.route[0].heading=361,'negative-accuracy':b=>b.route[0].accuracy=-1,
  'empty-client-key':b=>b.clientRequestId='','long-client-key':b=>b.clientRequestId='a'.repeat(257),
  'unknown-prepared-field':b=>b.health=100,
};
for(const [name,edit] of Object.entries(attacks))check(name,()=>{const b=structuredClone(base);edit(b);assert.throws(()=>v(b,'bike-A'));});
check('source permits null point',()=>assert.deepEqual(v({...base,route:[null]},'bike-A'),{dataClass:'EXPECTED',nativeProofVerified:false}));
check('source permits extra point telemetry',()=>assert.deepEqual(v({...base,route:[{latitude:25,longitude:50,sensor:'GPS',altitude:-10}]},'bike-A'),{dataClass:'EXPECTED',nativeProofVerified:false}));
check('point cap',()=>assert.throws(()=>v({...base,route:Array(21601).fill(null)},'bike-A'),/ROUTE_LIMIT/));
console.log(`COMPLETE: ${n} legacy payload checks; prepared JSON boundary, no producer or DB codecs`);
