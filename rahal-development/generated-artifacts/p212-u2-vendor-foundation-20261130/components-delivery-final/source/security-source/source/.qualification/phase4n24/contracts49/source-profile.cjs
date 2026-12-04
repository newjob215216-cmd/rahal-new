'use strict';
const fs=require('node:fs'),vm=require('node:vm'),ts=require('typescript'),assert=require('node:assert/strict');
const source=fs.readFileSync('artifacts/api-server/src/routes/sync.ts','utf8');
const start=source.indexOf('        const value: Record<string, unknown> = {',source.indexOf('exactIdentity = { configurationId:'));
const end=source.indexOf('      return response;',start)+'      return response;'.length;
assert(start>=0&&end>start);
// The contiguous source ends the motorcycle upsert block before publishing.
// The opening brace below supplies that lexical block, not new behavior.
const code=ts.transpileModule('async function execute(ctx){ const {data,exactIdentity,body,ownerId,garageAccessType,now,current,initialMileage,operationId,bodyHash,identity,state,ownerState,tx,t,crypto}=ctx;const entityType="motorcycle",op="upsert";let row;{'+source.slice(start,end)+'}',{compilerOptions:{target:ts.ScriptTarget.ES2022}}).outputText;
async function execute(i){
 const observed={generated:[],statements:[],result:null,error:null,committedEffects:'NOT ESTABLISHED'},uuids=i.uuids.slice();
 const t=Object.fromEntries(['motorcyclesTable','motorcycleProfileChangeEventsTable','motorcycleMileageEventsTable','motorcycleKnowledgeProfilesTable','syncEntitiesTable','syncChangesTable','syncOperationsTable'].map(n=>[n,new Proxy({name:n},{get:(o,k)=>k in o?o[k]:n+'.'+k})]));
 function query(method,table){
  const s={method,table:table.name,values:null,where:null,conflict:null};let used=false;
  async function resolve(){
   assert(!used);used=true;observed.statements.push(structuredClone(s));
   if(i.failure===table.name)throw Error('captured statement failure');
   if(table.name==='syncChangesTable'&&i.cursorCapture!==undefined){
    assert(!Object.hasOwn(s.values,'cursor'),'APPLICATION_ASSIGNED_CURSOR');
    assert(Number.isSafeInteger(i.cursorCapture)&&i.cursorCapture>0,'INVALID_SCRIPTED_DATABASE_CURSOR');
    observed.publicationRows=[{...structuredClone(s.values),cursor:i.cursorCapture,createdAt:i.publicationCreatedAt}];
   }
   return method==='update'&&table.name==='motorcyclesTable'?structuredClone(i.returnedRows):[];
  }
  return {set(v){s.values=structuredClone(v);return this;},values(v){s.values=structuredClone(v);return this;},where(v){s.where=structuredClone(v);return this;},onConflictDoUpdate(v){s.conflict=structuredClone(v);return this;},onConflictDoNothing(v){s.conflict={nothing:v};return this;},returning:resolve,then(a,b){return resolve().then(a,b);}};
 }
 const ctx=vm.createContext({SYNC_PROFILE_FIELDS:['nickname','color','description','plateNumber','vin'],eq:(a,b)=>({eq:[a,b]}),and:(...v)=>({and:v}),insertMotorcycleWithIdentity:async({values})=>{
  const parent=await require('./source-identity.cjs').execute({...i.parent,values});observed.parent=parent;if(parent.error)throw Error(parent.error);return parent.result;
 }});
 vm.runInContext(code,ctx);
 try{observed.result=await ctx.execute({...structuredClone(i.context),t,tx:{update:t=>query('update',t),insert:t=>query('insert',t)},crypto:{randomUUID(){assert(uuids.length,'UNEXPECTED_UUID');const value=uuids.shift();observed.generated.push(value);return value;}}});}catch(e){observed.error=e.message;}
 observed.remainingUUIDs=uuids.length;return JSON.parse(JSON.stringify(observed));
}
module.exports={execute};
