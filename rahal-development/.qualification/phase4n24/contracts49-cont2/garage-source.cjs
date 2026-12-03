'use strict';
const fs=require('node:fs'),vm=require('node:vm'),ts=require('typescript'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const source=fs.readFileSync('artifacts/api-server/src/routes/garage.ts','utf8');
const tree=ts.createSourceFile('garage.ts',source,ts.ScriptTarget.Latest,true);let callback;
function visit(node){if(ts.isArrowFunction(node)&&node.parameters[0]?.name.getText(tree)==='tx'&&node.body.getText(tree).includes('const initialMileage = Number(body.currentMileage'))callback=node.getText(tree);ts.forEachChild(node,visit);}visit(tree);assert(callback);
const helpers=['motorcycleIdentity','syncPrimitives','maintenanceCommand','healthEligibility','measurementAdjudication','odometerAuthority','configurationTruth'].map(name=>{
 const text=fs.readFileSync(`artifacts/api-server/src/lib/${name}.ts`,'utf8');
 const ast=ts.createSourceFile(name+'.ts',text,ts.ScriptTarget.Latest,true);
 const names=ast.statements.filter(n=>ts.getModifiers(n)?.some(m=>m.kind===ts.SyntaxKind.ExportKeyword)&&(ts.isFunctionDeclaration(n)||ts.isClassDeclaration(n))).map(n=>n.name.text);
 return `var {${names.join(',')}}=(()=>{${text.replace(/^import .*;\r?$/gm,'').replace(/^export /gm,'')}\nreturn {${names.join(',')}};})();`;
}).join('\n');
const sync=fs.readFileSync('artifacts/api-server/src/routes/sync.ts','utf8'),syncTree=ts.createSourceFile('sync.ts',sync,ts.ScriptTarget.Latest,true);
const claim=syncTree.statements.find(n=>ts.isFunctionDeclaration(n)&&n.name.text==='claimSyncOperation').getText(syncTree);
const start=sync.indexOf('        const value: Record<string, unknown> = {',sync.indexOf('exactIdentity = { configurationId:')),end=sync.indexOf('      return response;',start)+'      return response;'.length;
const replayStart=sync.indexOf('      const receipt = await claimSyncOperation'),replayEnd=sync.indexOf('      if (isProbe)',replayStart);
const profile=`async function profileCandidate(ctx){const {data,exactIdentity,body,ownerId,garageAccessType,now,current,initialMileage,operationId,bodyHash,identity,state,ownerState,tx,t,crypto}=ctx;${sync.slice(replayStart,replayEnd)}const entityType="motorcycle",op="upsert";let row;{${sync.slice(start,end)}}`;
const fieldDeclaration=syncTree.statements.find(n=>ts.isVariableStatement(n)&&n.declarationList.declarations.some(d=>d.name.getText(syncTree)==='SYNC_PROFILE_FIELDS')).getText(syncTree);
const compiled=ts.transpileModule(helpers+'\n'+fieldDeclaration+'\n'+claim+'\n'+profile+'\nvar candidate='+callback+';',{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
function responseStatement(ast,prefix){
 let found;function visit(n){if(ts.isExpressionStatement(n)&&n.getText(ast).startsWith(prefix))found=n.getText(ast);ts.forEachChild(n,visit);}visit(ast);assert(found);
 return ts.transpileModule(found,{compilerOptions:{target:ts.ScriptTarget.ES2022}}).outputText;
}
const garageResponse=responseStatement(tree,'res.status(result.created ?'),profileResponse=responseStatement(syncTree,'res.status(200).json((body.entityType');
const fields=['motorcyclesTable','motorcycleIdentityReservationsTable','motorcycleOwnershipsTable','motorcycleMileageEventsTable','motorcycleKnowledgeProfilesTable','motorcycleProfileChangeEventsTable','maintenanceRecordsTable','motorcycleConfigurationsTable','syncOwnerStateTable','syncOperationsTable','syncEntitiesTable','syncChangesTable'];
const cp=x=>JSON.parse(JSON.stringify(x));
async function execute(i){
 const state=Object.fromEntries(fields.map(t=>[t,cp(i.baseline[t]??[])])),events=[],generated=[],unresolved=[];
 const tables=Object.fromEntries(fields.map(t=>[t,new Proxy({name:t},{get:(x,k)=>k in x?x[k]:{column:k}})]));
 if(i.ownershipTableAbsent){delete tables.motorcycleOwnershipsTable;unresolved.push({table:'motorcycleOwnershipsTable',reason:'DEPENDENCY_ABSENT'});}
 const uuids=i.uuids.slice(),bytes=i.bytes.slice();
 function defaults(table,v){
  const now=i.sqlNow;
  if(table==='motorcycleProfileChangeEventsTable')return {beforeValue:null,afterValue:null,reason:null,createdAt:now,...v};
  if(table==='motorcyclesTable')return {description:null,status:'ready',createdAt:now,updatedAt:now,revision:1,deletedAt:null,purgeAt:null,...v,currentMileage:Number(v.currentMileage??0).toFixed(3)};
  if(table==='motorcycleOwnershipsTable')return {status:'CURRENT',startedAt:now,endedAt:null,createdAt:now,updatedAt:now,...v};
  if(table==='motorcycleKnowledgeProfilesTable')return {status:'PENDING',profileVersion:1,verifiedAt:null,facts:{},createdAt:now,updatedAt:now,...v};
  if(table==='motorcycleMileageEventsTable')return {evidenceId:null,originEventId:null,createdAt:now,...v,mileage:Number(v.mileage).toFixed(1)};
  if(table==='maintenanceRecordsTable')return {scheduleId:null,partsUsed:null,oilType:null,cost:null,receiptUrl:null,createdAt:now,...v};
  if(table==='syncOperationsTable')return {status:'applied',createdAt:now,...v};
  if(table==='syncChangesTable'){unresolved.push({table,field:'cursor',reason:'DATABASE_GENERATION_NOT_OBSERVED'});return {...v,createdAt:now};}
  if(table==='motorcycleIdentityReservationsTable')return {createdAt:now,...v};
  return v;
 }
 function equal(a,b){return a===b;}
 function matches(row,p){if(!p)return true;if(p.and)return p.and.every(x=>matches(row,x));if(p.eq)return equal(row[p.eq[0].column],p.eq[1]);throw Error('UNSUPPORTED_PREDICATE');}
 function conflict(table,a,b){
  if(table==='motorcycleIdentityReservationsTable')return a.rahalMotorcycleId===b.rahalMotorcycleId;
  if(table==='syncOperationsTable')return a.ownerId===b.ownerId&&a.operationId===b.operationId;
  if(table==='syncEntitiesTable')return a.ownerId===b.ownerId&&a.entityType===b.entityType&&a.entityId===b.entityId;
  if(a.id!==undefined&&a.id===b.id)return true;
  if(table==='motorcyclesTable')return a.rahalMotorcycleId===b.rahalMotorcycleId;
  if(table==='motorcycleOwnershipsTable')return a.status==='CURRENT'&&b.status==='CURRENT'&&a.motorcycleId===b.motorcycleId;
  if(table==='motorcycleKnowledgeProfilesTable')return a.configurationId===b.configurationId;
  if(table==='motorcycleMileageEventsTable')return a.ownerId===b.ownerId&&a.operationId===b.operationId;
  return false;
 }
 function query(method,table){
  let name=table?.name,values,predicate,nothing=false,targets,upsert,done=false;
  async function resolve(){
   assert(!done);done=true;events.push({method,table:name,values:values===undefined?null:cp(values)});
   if(i.failAt===name&&method!=='select')throw Error('CAPTURED_STATEMENT_FAILURE');
   if(method==='select')return cp(state[name].filter(r=>matches(r,predicate)));
   if(method==='update'){const rows=state[name].filter(r=>matches(r,predicate));for(const r of rows)Object.assign(r,cp(values));return cp(rows);}
   const rows=[];
   for(const v of Array.isArray(values)?values:[values]){
    const row=defaults(name,cp(v)),old=state[name].find(r=>conflict(name,r,row));
    if(old){if(upsert){Object.assign(old,cp(upsert.set));rows.push(old);}else if(!nothing||(targets&&!targets.every(c=>old[c.column]===row[c.column])))throw Error('FIXTURE_UNIQUE_CONFLICT');}
    else{state[name].push(row);rows.push(row);}
   }return cp(rows);
  }
  return {from(t){name=t.name;return this;},where(p){predicate=p;return this;},values(v){values=v;return this;},set(v){values=v;return this;},onConflictDoNothing(v){nothing=true;if(v?.target)targets=Array.isArray(v.target)?v.target:[v.target];return this;},onConflictDoUpdate(v){upsert=v;return this;},limit:resolve,returning:resolve,then(a,b){return resolve().then(a,b);}};
 }
 const tx={select:()=>query('select'),insert:t=>query('insert',t),update:t=>query('update',t),execute:async q=>{
  events.push({method:'sql',text:q.text,values:cp(q.values)});
  if(q.text.includes('information_schema.columns'))return {rows:i.operationHashColumn?[{}]:[]};
  if(q.text.includes('insert into sync_operations')){
   const [ownerId,operationId,requestHash]=q.values;
   if(state.syncOperationsTable.some(r=>r.ownerId===ownerId&&r.operationId===operationId))return {rows:[]};
   state.syncOperationsTable.push(defaults('syncOperationsTable',{ownerId,operationId,requestHash,response:{},...(i.operationHashColumn?{operationHash:q.values[2]}:{})}));
   return {rows:[{operation_id:operationId}]};
  }
  if(q.text.includes('from sync_operations')){
   const [ownerId,operationId]=q.values,row=state.syncOperationsTable.find(r=>r.ownerId===ownerId&&r.operationId===operationId);
   return {rows:row?[{request_hash:row.requestHash,response:cp(row.response)}]:[]};
  }
  assert(q.text.includes('max(completed_mileage)'),'UNSUPPORTED_SQL');
  return {rows:[{mileage:Math.max(0,...state.maintenanceRecordsTable.filter(r=>r.motorcycleId===q.values[0]).map(r=>Number(r.completedMileage)))}]};
 }};
 class Clock extends Date{constructor(...args){super(...(args.length?args:[i.applicationNow]));}}
 class ResourceValidationError extends Error{}
 const context=vm.createContext({Date:Clock,createHash:crypto.createHash,createHmac:crypto.createHmac,Buffer,
  randomUUID(){assert(uuids.length,'UUID_CAPTURE_EXHAUSTED');const value=uuids.shift();generated.push({kind:'uuid',value});return value;},
  randomBytes(n){assert.equal(n,16);assert(bytes.length);const value=bytes.shift();generated.push({kind:'public-bytes',value});return Buffer.from(value,'hex');},
  eq:(a,b)=>({eq:[a,b]}),and:(...args)=>({and:args}),sql:(strings,...values)=>({text:strings.join('?'),values}),
  ownerId:i.ownerId,body:cp(i.body),suppliedId:typeof i.body.id==='string'?i.body.id:undefined,isProbe:i.isProbe??false,
  receiptId:i.body.operationId?`motorcycle-create:${i.body.operationId}`:undefined,bodyHash:undefined,probeAbort:Symbol('fixture probe'),
  t:tables,require(name){assert.equal(name,'@workspace/db');return tables;},ResourceValidationError,lockSyncOwner:async()=>events.push({method:'owner-lock'}),
  assertGarageCapacity:async()=>{assert(i.garageCapacity,'MISSING_CAPTURED_CAPACITY');events.push({method:'captured-capacity',value:cp(i.garageCapacity)});return cp(i.garageCapacity);},
 });
 vm.runInContext(compiled,context);
 if(i.profile)assert.equal(i.profile.bodyHash,context.requestHash(i.profile.body),'PROFILE_HASH_CONTEXT_MISMATCH');
 if(i.body.operationId)context.bodyHash=context.requestHash({kind:'motorcycle-create',body:cp(i.body)});
 let result=null,error=null,wire=null;
 try{result=i.profile?await context.profileCandidate({...cp(i.profile),tx,t:tables,crypto:{randomUUID:context.randomUUID}}):await context.candidate(tx);}catch(e){
  error=typeof e==='symbol'?'PLANNED_PROBE_ABORT':e.message;
  if(typeof e!=='symbol')wire=e.hashMismatch?{status:409,body:{error:'Operation ID was already used with a different request',code:'IDEMPOTENCY_HASH_MISMATCH'}}:
   e instanceof ResourceValidationError||e instanceof vm.runInContext('MotorcycleIdentityCollisionError',context)?{status:409,body:{error:'Motorcycle ID is unavailable'}}:{status:503,body:{error:'Storage unavailable'}};
 }
 if(result){
  context.result=result;
  context.res={status(status){return {json(body){wire={status,body};}};}};
  vm.runInContext(i.profile?profileResponse:garageResponse,context);
 }
 return cp({state,events,generated,result,wire,error,unresolved,committedEffects:'NOT ESTABLISHED',nativeProofVerified:false});
}
module.exports={execute};
