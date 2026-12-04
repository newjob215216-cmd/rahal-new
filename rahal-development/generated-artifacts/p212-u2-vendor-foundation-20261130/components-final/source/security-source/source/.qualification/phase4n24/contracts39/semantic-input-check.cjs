'use strict';
const assert=require('node:assert/strict');
const {canonicalBody,bodyHash,rideSemanticText,validateMileageDecision,validateSemanticDuplicate}=require('./semantic-input.cjs');
let count=0;
function check(name,run){run();count++;console.log('PASS',name);}
const result={dataClass:'EXPECTED',nativeProofVerified:false};
check('canonical nested request literal',()=>assert.equal(
  canonicalBody({z:[3,{b:2,a:1}],a:null}),
  '{"a":null,"z":[3,{"a":1,"b":2}]}'));
check('known SHA256 empty JSON object',()=>assert.equal(
  bodyHash({}),'44136fa355b3678a1146ad16f7e8649e94fb4fc21fe77e8310c060f61caaff8a'));
check('request object order does not matter',()=>assert.equal(bodyHash({a:1,b:2}),bodyHash({b:2,a:1})));
check('array order matters',()=>assert.notEqual(bodyHash({a:[1,2]}),bodyHash({a:[2,1]})));
check('owner context is not silently omitted',()=>assert.notEqual(bodyHash({owner:'A',body:{}}),bodyHash({owner:'B',body:{}})));
check('request unknown JSON value rejects',()=>assert.throws(()=>bodyHash({a:undefined})));
check('request hidden field rejects',()=>{const v={a:1};Object.defineProperty(v,'hidden',{value:2});assert.throws(()=>bodyHash(v));});
check('semantic literal preserves its distinct field order/defaults',()=>assert.equal(
  rideSemanticText({id:'ignored',motorcycleId:'ignored',startedAt:new Date('2026-10-07T00:00:00.000Z'),distanceKm:'12.04',durationSeconds:'60',route:[{longitude:2,latitude:1}]}),
  '{"startedAt":"2026-10-07T00:00:00.000Z","endedAt":null,"distanceKm":"12.0","durationSeconds":"60","averageSpeedKmh":null,"maxSpeedKmh":null,"route":[{"latitude":1,"longitude":2}],"startLocation":null,"endLocation":null,"syncStatus":"synced","clientRequestId":null}'));
const prepared={startedAt:'2026-10-07T00:00:00.000Z',distanceKm:12.04,durationSeconds:60};
const persisted={startedAt:new Date('2026-10-07T00:00:00.000Z'),distanceKm:'12.0',durationSeconds:60,syncStatus:'synced'};
check('numeric codec duplicate literal',()=>assert.deepEqual(validateSemanticDuplicate(prepared,persisted,true),result));
check('numeric codec false nonduplicate rejects',()=>assert.throws(()=>validateSemanticDuplicate(prepared,persisted,false),/SEMANTIC_DUPLICATE/));
check('different rounded distance not duplicate',()=>assert.deepEqual(validateSemanticDuplicate(prepared,{...persisted,distanceKm:'12.2'},false),result));
check('fabricated semantic match rejects',()=>assert.throws(()=>validateSemanticDuplicate(prepared,{...persisted,distanceKm:'12.2'},true),/SEMANTIC_DUPLICATE/));
check('null status differs from omitted status',()=>assert.deepEqual(validateSemanticDuplicate({}, {syncStatus:null},false),result));
check('equivalent offset strings are not rewritten by semantic hashing',()=>assert.deepEqual(validateSemanticDuplicate(
  {startedAt:'2026-10-07T00:00:00Z'},{startedAt:'2026-10-07T03:00:00+03:00'},false),result));
check('extra point telemetry remains semantic',()=>assert.deepEqual(validateSemanticDuplicate(
  {route:[{latitude:1,longitude:2,extra:1}]},{route:[{latitude:1,longitude:2,extra:2}]},false),result));
check('prototype-looking telemetry cannot disappear',()=>assert.deepEqual(validateSemanticDuplicate(
  {route:[JSON.parse('{"latitude":1,"longitude":2,"__proto__":{"x":1}}')]},
  {route:[{latitude:1,longitude:2}]},false),result));
check('prototype-looking telemetry false match rejects',()=>assert.throws(()=>validateSemanticDuplicate(
  {route:[JSON.parse('{"latitude":1,"longitude":2,"__proto__":{"x":1}}')]},
  {route:[{latitude:1,longitude:2}]},true),/SEMANTIC_DUPLICATE/));
check('semantic NaN input cannot be silently admitted',()=>assert.throws(()=>rideSemanticText({distanceKm:'NaN'})));
// Independent decision literals, not generated from the validator or branch table.
const cases=[
  ['sync first legacy-default ride','sync-mutate',true,null,{distanceKm:4},4,true],
  ['active first ride','sync-mutate',true,null,{syncStatus:'active'},4,false],
  ['ended ride overrides active status','sync-mutate',true,null,{syncStatus:'active',endedAt:'2026-10-07T01:00:00Z'},4,true],
  ['active to finalized update','sync-mutate',false,{syncStatus:'active'},{syncStatus:'synced'},4,true],
  ['finalized update does not add twice','sync-mutate',false,{syncStatus:'synced'},{syncStatus:'synced'},4,false],
  ['reverse transition does not subtract','sync-mutate',false,{syncStatus:'synced'},{syncStatus:'active'},4,false],
  ['zero distance','sync-mutate',true,null,{syncStatus:'synced'},0,false],
  ['negative distance','sync-mutate',true,null,{syncStatus:'synced'},-4,false],
  ['legacy first insertion','legacy-ride-create',true,null,{syncStatus:'synced'},'4.0',true],
  ['legacy duplicate cannot exploit active transition','legacy-ride-create',false,{syncStatus:'active'},{syncStatus:'synced'},4,false],
  ['case insensitive recording state','sync-mutate',true,null,{syncStatus:'RECORDING'},4,false],
  ['missing next uses legacy default on first insert','sync-mutate',true,null,null,4,true],
];
for(const [name,callback,inserted,previous,next,distanceKm,expected] of cases){
  const input={callback,inserted,previous,next,distanceKm};
  check(name,()=>assert.deepEqual(validateMileageDecision(input,expected),result));
  check(name+'/inverted decision rejected',()=>assert.throws(()=>validateMileageDecision(input,!expected)));
}
check('raw ride must not use legacy mileage transition policy',()=>assert.throws(()=>validateMileageDecision(
  {callback:'raw-ride',inserted:true,previous:null,next:{},distanceKm:4},true),/MILEAGE_CALLBACK/));
console.log(`COMPLETE: ${count} semantic-input controls; no full callback or frozen-item closure claimed`);
