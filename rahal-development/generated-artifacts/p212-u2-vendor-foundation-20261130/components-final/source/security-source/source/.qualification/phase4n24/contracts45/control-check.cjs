'use strict';
const assert=require('node:assert/strict'),{gate}=require('./gate.cjs'),{registry}=require('./registry.cjs'),{required,effects}=require('./requirements.cjs');
let checks=0,nested=0;
for(const id of Object.keys(required())){
 const base=required()[id];
 const run=(r,m=base,e=effects()[id])=>{const g=gate(r,{[id]:m},{[id]:e},false);nested+=g.assertions;return g;};
 for(const type of ['missing-reference','metadata','no-assertion','duplicate','wildcard','invalid-reference','empty-effects','dropped-effect']){
  const r=registry(),m=structuredClone(base),ref=m[0].testReference;
  if(type==='missing-reference')delete r[ref];
  if(type==='metadata')r[ref]={assertion:true};
  if(type==='no-assertion')r[ref]=()=>{};
  if(type==='duplicate')r[m[1].testReference]=r[ref];
  if(type==='wildcard')m[0].testReference='*';
  if(type==='invalid-reference')m[0].testReference=null;
  assert.equal(run(r,m,type==='empty-effects'?[]:type==='dropped-effect'?effects()[id].slice(1):effects()[id]).closed,false);checks++;
 }
 assert.equal(run(registry()).closed,true);checks++;
 const omitted=base.slice(1);assert.notEqual(gate(registry(),{[id]:omitted},effects(),true).ids[id].status,'CLOSED');checks++;
 const wrong=registry(),other=id==='22'?'23':'22';
 wrong[base[0].testReference]=api=>{const p=require('./complete-vectors.cjs').full(other);api.fullAccept(p.frame,p.expected);};
 assert.equal(run(wrong).closed,false);checks++;
}
assert.equal(gate(registry()).closed,true);checks++;
console.log(`COMPLETE: ${checks} control assertions; ${nested} nested assertions; restored full inventory CLOSED`);
