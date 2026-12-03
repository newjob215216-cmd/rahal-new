// Expectations come from pinned RETAINED receipts and unchanged source, never
// from the target under test. Absence/drift of either witness is fatal.
import fs from "node:fs";
import path from "node:path";
import {createHash} from "node:crypto";
export const sha=(x:string|Buffer)=>createHash("sha256").update(x).digest("hex");
export const stable=(x:any):string=>JSON.stringify(x,(_k,v)=>v&&!Array.isArray(v)&&typeof v==="object"
 ?Object.fromEntries(Object.entries(v).sort(([a],[b])=>a.localeCompare(b))):v);
export const sourceTables=["motorcycles","motorcycle_configurations","manufacturer_facts","motorcycle_sources",
 "manufacturer_source_versions","manufacturer_fact_conflicts","maintenance_records","motorcycle_history_events",
 "motorcycle_ownerships","billing_entitlements","billing_subscriptions"];
export const callers=["acquire","objects","bootstrap","reserve","identity","setup","publish_v9","purge_v9"];
export const roles=["lab_admin","qual_app","health_boundary_owner","health_parent_lock_owner"];
export function buildContract(root:string){
 const refs=[
  ["generated-artifacts/h4-local-20261027/final-retained.log","4b85e65330098e6c5acf12789097038355bfd6c33bb3137fd4301919e00bee68","h4_installed_schema"],
  ["generated-artifacts/h4-parent-helper-20261028-269ba3df/native-attempt-5.log","688fea06047746cfc3cdef06ff1342b34045ccc10274b642a995fb56d321be52","boundary_installed"],
  ["generated-artifacts/h4-r7-http-20261028-a39c3b80/native-attempt-2.log","5fb33d05b162efe4992ed948f598dd993c05bedca1b6058b0abc22a2c4b97f0a","r7_http_candidate"],
 ] as const;
 const observations=refs.map(([file,hash,event])=>{
  const text=fs.readFileSync(path.join(root,file),"utf8");
  if(sha(text)!==hash)throw Error("Retained witness changed: "+file);
  const lines=text.split("\n"),at=lines.findIndex(l=>l.startsWith(`{"event":"${event}"`));
  if(at<0)throw Error("Missing retained event "+event);
  return{file,sha256:hash,line:at+1,event:JSON.parse(lines[at])};
 });
 const base=observations[0].event.inventory,boundary=observations[1].event.schema;
 const acceptedSources=observations[2].event.hashes;
 const runtimePaths=["artifacts/api-server/src/lib/healthEngine.ts",
  "artifacts/api-server/src/routes/healthIntelligence.ts","artifacts/api-server/src/routes/maintenance.ts",
  "artifacts/api-server/src/lib/healthProtectedRead.ts","artifacts/api-server/src/lib/healthAccessDecision.ts",
  "artifacts/api-server/src/lib/healthPublicationOwner.ts","artifacts/api-server/src/lib/garageAccess.ts",
  "artifacts/api-server/src/lib/maintenanceEngine.ts","artifacts/api-server/src/middlewares/garageAccess.ts",
  "lib/db/src/transactionDisposition.ts","lib/db/src/healthTransactionDisposition.ts"];
 const runtimePins=Object.fromEntries(runtimePaths.map(p=>{
  if(!acceptedSources[p]||sha(fs.readFileSync(path.join(root,p)))!==acceptedSources[p])
   throw Error("Accepted publication dependency source drift: "+p);
  return[p,acceptedSources[p]];
 }));
 const sqlPins={
  "artifacts/api-server/src/test/health-local-lab/boundary/0068_local_health_boundary.sql":"4f9fb2a1b1d021c25c5a5ec8c1a2f8c1478e7e3c843aaeb0b01d4c4b7130228f",
  "artifacts/api-server/src/test/health-local-lab/boundary/payload-validation.sql":"09d84ccb5cf8aef999365ba97b09b8faeb2420d753c8ff0498aa2c68066b04a3",
 };
 for(const [p,h] of Object.entries(sqlPins))if(sha(fs.readFileSync(path.join(root,p)))!==h)throw Error("Accepted SQL drift "+p);
 const journalPath="lib/db/migrations/meta/_journal.json",journal=fs.readFileSync(path.join(root,journalPath),"utf8");
 if(sha(journal)!=="cecd1b160dc429e013c53e62fb4671bcb28282578292d50fde9b4f5982a973b2")throw Error("Journal drift");
 // Independently bind every source migration to the preexisting native witness.
 const retainedText=fs.readFileSync(path.join(root,refs[0][0]),"utf8");
 const plan=JSON.parse(retainedText.split("\n").find(l=>l.startsWith('{"event":"migration_plan"'))!).order;
 const migrations=JSON.parse(journal).entries.map((m:any)=>{
  const hash=sha(fs.readFileSync(path.join(root,"lib/db/migrations",m.tag+".sql")));
  if(!plan.some((p:any)=>p.idx===m.idx&&p.tag===m.tag&&p.when===m.when&&p.hash===hash))
   throw Error("Migration witness mismatch "+m.tag);
  return{...m,hash};
 });
 if(migrations.length!==68)throw Error("Migration count drift");
 const numericTypes:Record<string,{type:string;source:string}>={};
 for(const m of migrations){
  const text=fs.readFileSync(path.join(root,"lib/db/migrations",m.tag+".sql"),"utf8");
  // This intentionally limited declaration reader only admits literal NUMERIC
  // type declarations. An unaccounted numeric field blocks, never guesses.
  for(const t of text.matchAll(/CREATE TABLE\s+(?:IF NOT EXISTS\s+)?["]?(\w+)["]?\s*\(([\s\S]*?)\);/gi))
   for(const col of t[2].matchAll(/["]?(\w+)["]?\s+(numeric(?:\s*\(\s*\d+\s*,\s*\d+\s*\))?)/gi))
    numericTypes[t[1]+"."+col[1]]={type:col[2].toLowerCase().replace(/\s/g,""),source:m.tag};
  for(const t of text.matchAll(/ALTER TABLE\s+(?:ONLY\s+)?["]?(\w+)["]?([\s\S]*?);/gi))
   for(const col of t[2].matchAll(/(?:ADD\s+(?:COLUMN\s+)?(?:IF NOT EXISTS\s+)?|ALTER\s+(?:COLUMN\s+)?)["]?(\w+)["]?\s+(?:TYPE\s+)?(numeric(?:\s*\(\s*\d+\s*,\s*\d+\s*\))?)/gi))
    numericTypes[t[1]+"."+col[1]]={type:col[2].toLowerCase().replace(/\s/g,""),source:m.tag};
 }
 const typeNames:Record<string,string>={text:"text",timestamptz:"timestamp with time zone",
  int4:"integer",int8:"bigint",bool:"boolean",jsonb:"jsonb"};
 const columnTypes=base.columns.map((r:any)=>{
  const key=r.table_name+"."+r.column_name,type=r.udt_name==="numeric"?numericTypes[key]?.type:typeNames[r.udt_name];
  if(!type)throw Error("Unaccounted declared column type: "+key);
  return{key,type,source:r.udt_name==="numeric"?numericTypes[key].source:"pinned native baseline + literal SQL base type"};
 });
 const cryptoSql="/nix/store/75j5gfpk6889ziq91cx86pvkicq18khs-postgresql-17.11/share/postgresql/extension/pgcrypto--1.3.sql";
 const cryptoText=fs.readFileSync(cryptoSql,"utf8"),cryptoHash=sha(cryptoText);
 if(cryptoHash!=="84f8eee1d6b03982fac596988b46bf89d5d5d8790d3133783eedad38bc7d8d38")
  throw Error("Unreviewed pgcrypto install recipe");
 const cryptoFunctions=[...cryptoText.matchAll(/CREATE FUNCTION\s+(\w+)\s*\(([^)]*)\)([\s\S]*?);/gi)].map(m=>{
  // regprocedure identifies INPUT types, not output columns. The installed
  // recipe uses both int4 and named OUT arguments ("key OUT text").
  const args=m[2].split(",").map(a=>a.trim()).filter(a=>a&&!/\bOUT\b/i.test(a))
   .map(a=>a.replace(/\b(?:int|int4)\b/gi,"integer").replace(/\s+/g,""));
  const symbol=m[3].match(/AS\s+'MODULE_PATHNAME',\s*'([^']+)'/i)?.[1];
  if(!symbol)throw Error("Unaccounted crypto function body: "+m[1]);
  return{identity:"lease_crypto."+m[1]+"("+args.join(",")+")",body:symbol,strict:/\bSTRICT\b/.test(m[3]),
   volatility:/\bIMMUTABLE\b/.test(m[3])?"i":/\bSTABLE\b/.test(m[3])?"s":"v",
   parallel:/PARALLEL SAFE/.test(m[3])?"s":/PARALLEL RESTRICTED/.test(m[3])?"r":"u"};
 });
 const sets:Record<string,any[]>={};
 sets.columns=base.columns;
 sets.constraints=base.constraints;
 sets.indexes=base.indexes;
 // Only PostgreSQL-generated trigger OID suffixes are canonicalized. Preserve
 // multiplicity, action, relation, timing, deferrability, body and arguments.
 sets.triggers=[...base.triggers,...boundary.triggers.filter((t:any)=>
   t.tgname==="health_source_guard"||t.tgname==="health_root_removed").map((t:any)=>({
    relation:t.relname,tgname:t.tgname,tgisinternal:false,definition:t.definition,
   }))].map((t:any)=>({relation:t.relation,tgisinternal:t.tgisinternal,
    definition:t.tgisinternal?t.definition.replace(/RI_ConstraintTrigger_[ac]_\d+/g,"RI_ConstraintTrigger_<oid>"):t.definition}));
 sets.functions=base.functions.map((f:any)=>({identity:f.identity,definitionSha256:sha(f.definition)}));
 sets.privateFunctions=boundary.functions.map((f:any)=>({name:f.proname,owner:f.owner,
  securityDefiner:f.prosecdef,settings:f.proconfig,definitionSha256:sha(f.definition)}));
 return{version:1,provenance:observations.map(({event,...r})=>r),sqlPins,runtimePins,migrations,sets,columnTypes,
  cryptoRecipe:{file:cryptoSql,sha256:cryptoHash,functions:cryptoFunctions},
  tables:[...new Set(base.columns.map((r:any)=>r.table_name))].sort(),sourceTables,callers,roles,
  rationale:{
   baseline:"Closed full public-schema object sets from retained native receipt, bound to all unchanged source migrations.",
   private:"Exact final accepted helper exception and publication bodies, not an all-functions-one-owner assumption.",
   dependencies:"All public tables are included, covering source graph, owner-state/user ancestry, FK parents and trigger ancestry.",
   settings:"Current fixture/D1 uses plain BEGIN; native observed settings are checked without inventing a new timeout.",
   limitations:"Disposable local contract only; expected legacy broad-DML/public-function capability is not production least privilege.",
  }};
}
