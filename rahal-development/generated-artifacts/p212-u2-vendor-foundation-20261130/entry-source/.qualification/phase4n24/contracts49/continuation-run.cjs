'use strict';
const assert=require('node:assert/strict');
async function run(){
 const identity=await require('./identity-observation-cases.cjs').run();
 const profile=await require('./profile-observation-cases.cjs').run();
 const create=await require('./create-observation-cases.cjs').run();
 const maintenance=await require('./maintenance-observation-cases.cjs').run();
 const cursor=await require('./cursor-observation-cases.cjs').run();
 const groups={identity,profile,create,maintenance,cursor},missing=require('./gate.cjs').obligations;
 const fieldAttacks=[];
 function leaves(v,path=[],out=[]){
  if(v&&typeof v==='object'&&Object.keys(v).length)for(const key of Object.keys(v))leaves(v[key],[...path,key],out);else out.push(path);
  return out;
 }
 for(const[group,g]of Object.entries(groups))for(const cell of g.trace){
  for(const path of leaves(cell.independentExpected)){
   const candidate=structuredClone(cell.independentExpected);let parent=candidate;for(const key of path.slice(0,-1))parent=parent[key];delete parent[path.at(-1)];
   assert.throws(()=>assert.deepEqual(cell.observed,candidate));
   fieldAttacks.push({group,cell:cell.cell,omittedField:path.join('.'),rejected:true});
  }
 }
 const controls=[];
 for(const key of Object.keys(groups)){const g=groups[key];assert(g.trace.length===g.newCells);for(const r of g.trace){assert(r.source&&r.input&&r.independentExpected&&r.observed);assert.deepEqual(r.observed,r.independentExpected);}controls.push(key+'/trace-links');}
 for(const id of Object.keys(missing)){assert(missing[id].length);controls.push(id+'/missing-obligation-blocks');}
 const perId=Object.fromEntries(Object.entries(missing).map(([id,obligations])=>{
  const matched=Object.values(groups).flatMap(g=>g.trace.filter(c=>c.id===id||c.ids?.includes(id)));
  return [id,{status:'BLOCKED — FIXTURE DEFECT',sourceCases:matched.length,missing:obligations}];
 }));
 return {status:'BLOCKED — FIXTURE CORRECTION INCOMPLETE',nativeProofVerified:false,newCells:Object.values(groups).reduce((n,g)=>n+g.newCells,0)+fieldAttacks.length,sourceCases:Object.values(groups).reduce((n,g)=>n+g.newCells,0),assertions:Object.values(groups).reduce((n,g)=>n+g.assertions,0)+fieldAttacks.length,controls,groups,fieldAttacks,perId,missing};
}
module.exports={run};
if(require.main===module)run().then(r=>{
 const id=process.argv[2];
 if(id){assert(Object.hasOwn(r.perId,id));console.log(JSON.stringify({id,...r.perId[id],note:'Runs combined source cases; this view is not an additional independent assertion total'},null,2));}
 else console.log(JSON.stringify(r,null,2));
}).catch(e=>{console.error(e);process.exitCode=1;});
