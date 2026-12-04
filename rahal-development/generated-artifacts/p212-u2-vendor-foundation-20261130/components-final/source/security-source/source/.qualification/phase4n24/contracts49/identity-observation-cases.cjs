'use strict';
const assert=require('node:assert/strict'),{execute}=require('./source-identity.cjs');
const PUBLIC='RAHAL-MC-0123456789ABCDEF0123456789ABCDEF',UUID='11111111-1111-4111-8111-111111111111';
const values={id:'private-bike',ownerId:'owner',manufacturer:'Honda',configurationId:'configuration-a'};
const row={...values,rahalMotorcycleId:PUBLIC,revision:1,currentMileage:'0.000'};
const sel=result=>({method:'select',table:'motorcyclesTable',result});
const ins=(table,result,error)=>({method:'insert',table,result,...(error?{error}:{})});
const query={method:'select',table:'motorcyclesTable',values:null,where:{eq:['motorcyclesTable.id','private-bike']},conflict:false};
function statement(table,values){return {method:'insert',table,values,where:null,conflict:true};}
function vector(name){
 const i={values:structuredClone(values),ownershipTable:true,bytes:['0123456789abcdef0123456789abcdef'],uuids:[UUID],statements:[sel([]),ins('motorcycleIdentityReservationsTable',[{rahalMotorcycleId:PUBLIC}]),ins('motorcyclesTable',[structuredClone(row)]),ins('motorcycleOwnershipsTable',[])]};
 const a={generated:[{kind:'public-bytes',value:'0123456789abcdef0123456789abcdef'},{kind:'ownership-uuid',value:UUID}],statements:[structuredClone(query),statement('motorcycleIdentityReservationsTable',{rahalMotorcycleId:PUBLIC}),statement('motorcyclesTable',{...values,rahalMotorcycleId:PUBLIC}),statement('motorcycleOwnershipsTable',{id:UUID,motorcycleId:'private-bike',ownerId:'owner',status:'CURRENT'})],result:{row:structuredClone(row),created:true},error:null,committedEffects:'NOT ESTABLISHED',remainingStatements:0,remainingBytes:0,remainingUUIDs:0};
 if(name==='ownership-insert')i.statements[3].result=[{id:UUID}];
 if(name==='absent-ownership-table'){i.ownershipTable=false;i.statements.pop();a.statements.pop();a.generated.pop();a.remainingUUIDs=1;}
 if(name==='existing-private'){i.statements=[sel([structuredClone(row)])];a.statements=[structuredClone(query)];a.generated=[];a.result.created=false;a.remainingBytes=1;a.remainingUUIDs=1;}
 if(name==='existing-after-conflict'){i.statements[2].result=[];i.statements[3]=sel([structuredClone(row)]);a.statements[3]=structuredClone(query);a.generated.pop();a.result.created=false;a.remainingUUIDs=1;}
 if(name==='reservation-conflict-then-create'){i.bytes.unshift('ffffffffffffffffffffffffffffffff');i.statements.splice(1,0,ins('motorcycleIdentityReservationsTable',[]));a.generated.unshift({kind:'public-bytes',value:'ffffffffffffffffffffffffffffffff'});a.statements.splice(1,0,statement('motorcycleIdentityReservationsTable',{rahalMotorcycleId:'RAHAL-MC-FFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFF'}));}
 if(name==='public-collision-then-create'){
  i.bytes.unshift('ffffffffffffffffffffffffffffffff');i.statements.splice(1,0,ins('motorcycleIdentityReservationsTable',[{}]),ins('motorcyclesTable',[]),sel([]));
  a.generated.unshift({kind:'public-bytes',value:'ffffffffffffffffffffffffffffffff'});
  a.statements.splice(1,0,statement('motorcycleIdentityReservationsTable',{rahalMotorcycleId:'RAHAL-MC-FFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFF'}),statement('motorcyclesTable',{...values,rahalMotorcycleId:'RAHAL-MC-FFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFF'}),structuredClone(query));
 }
 if(name==='exhausted'){i.bytes=Array(5).fill('0123456789abcdef0123456789abcdef');i.statements=[sel([]),...Array.from({length:5},()=>ins('motorcycleIdentityReservationsTable',[]))];a.generated=Array.from({length:5},()=>({kind:'public-bytes',value:'0123456789abcdef0123456789abcdef'}));a.statements=[structuredClone(query),...Array.from({length:5},()=>statement('motorcycleIdentityReservationsTable',{rahalMotorcycleId:PUBLIC}))];a.result=null;a.error='Unable to assign a permanent motorcycle identity';a.remainingUUIDs=1;}
 if(name==='ownership-late-failure'){i.statements[3].error='captured ownership statement failure';a.result=null;a.error='captured ownership statement failure';}
 return {i,a};
}
const names=['ownership-insert','ownership-conflict','absent-ownership-table','existing-private','existing-after-conflict','reservation-conflict-then-create','public-collision-then-create','exhausted','ownership-late-failure'];
async function run(){
 const trace=[];let assertions=0;
 for(const name of names){const {i,a}=vector(name),observed=await execute(i);assert.deepEqual(observed,a);assertions++;
  for(const key of ['generated','statements','result','remainingUUIDs','committedEffects']){const falseEvidence=structuredClone(a);falseEvidence[key]='fabricated';assert.notDeepEqual(observed,falseEvidence);assertions++;}
  trace.push({cell:name,ids:['50','51'],source:'motorcycleIdentity.ts:29–68',input:i,independentExpected:a,observed});
 }
 return {newCells:names.length,assertions,trace,nativeProofVerified:false,closure:false};
}
module.exports={run,vector};
if(require.main===module)run().then(r=>console.log(JSON.stringify(r,null,2))).catch(e=>{console.error(e);process.exitCode=1;});
