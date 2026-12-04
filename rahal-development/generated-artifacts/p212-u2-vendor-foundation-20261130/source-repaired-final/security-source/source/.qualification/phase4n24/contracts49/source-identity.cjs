'use strict';
// Only this host loader reads source. The evaluated function has no filesystem,
// network, database or application-module access.
const fs=require('node:fs'),vm=require('node:vm'),ts=require('typescript'),assert=require('node:assert/strict');
const path='artifacts/api-server/src/lib/motorcycleIdentity.ts';
const text=fs.readFileSync(path,'utf8');
const code=ts.transpileModule(text,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
async function execute(input){
 const i=structuredClone(input),observed={generated:[],statements:[],result:null,error:null,committedEffects:'NOT ESTABLISHED'};
 const scripts=i.statements.slice(),bytes=i.bytes.slice(),uuids=i.uuids.slice();
 const tables=Object.fromEntries(['motorcyclesTable','motorcycleIdentityReservationsTable','motorcycleOwnershipsTable'].filter(n=>n!=='motorcycleOwnershipsTable'||i.ownershipTable).map(n=>[n,{name:n,id:n+'.id'}]));
 function query(method,table){
  const statement={method,table:table?.name,values:null,where:null,conflict:false};let done=false;
  async function resolve(){assert(!done,'QUERY_REUSED');done=true;const step=scripts.shift();assert(step,'UNEXPECTED_STATEMENT');assert.equal(step.method,method);assert.equal(step.table,statement.table);observed.statements.push(structuredClone(statement));if(step.error)throw Error(step.error);return structuredClone(step.result);}
  return {from(t){statement.table=t.name;return this;},values(v){statement.values=structuredClone(v);return this;},where(v){statement.where=structuredClone(v);return this;},onConflictDoNothing(){statement.conflict=true;return this;},limit:resolve,returning:resolve,then(a,b){return resolve().then(a,b);}};
 }
 const modules={
  'node:crypto':{randomBytes(n){assert.equal(n,16);assert(bytes.length,'UNEXPECTED_BYTE_GENERATION');const value=bytes.shift();observed.generated.push({kind:'public-bytes',value});return Buffer.from(value,'hex');},randomUUID(){assert(uuids.length,'UNEXPECTED_UUID_GENERATION');const value=uuids.shift();observed.generated.push({kind:'ownership-uuid',value});return value;}},
  'drizzle-orm':{eq:(a,b)=>({eq:[a,b]})},
 };
 const exports={};
 const sandbox=vm.createContext({exports,require(name){assert(Object.hasOwn(modules,name),'FORBIDDEN_IMPORT');return modules[name];}});
 vm.runInContext(code,sandbox,{filename:path});
 try{observed.result=await exports.insertMotorcycleWithIdentity({tx:{select:()=>query('select'),insert:t=>query('insert',t)},tables,values:i.values});}catch(e){observed.error=e.message;}
 observed.remainingStatements=scripts.length;observed.remainingBytes=bytes.length;observed.remainingUUIDs=uuids.length;
 return JSON.parse(JSON.stringify(observed));
}
module.exports={execute,path};
