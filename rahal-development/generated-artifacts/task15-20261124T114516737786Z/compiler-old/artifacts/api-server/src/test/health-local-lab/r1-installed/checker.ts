import {sha,stable,roles,callers,sourceTables} from "./contract.ts";
type Facts=Record<string,any[]>;
export type Finding={name:string;pass:boolean;expected:any;observed:any};
export function verify(f:Facts,c:any):Finding[]{
 const results:Finding[]=[];
 const check=(name:string,expected:any,observed:any)=>{
  results.push({name,pass:stable(expected)===stable(observed),expected,observed});
 };
 const exact=(name:string,expected:any[],observed:any[],key:(r:any)=>string)=>{
  const group=(rows:any[])=>{
   const m=new Map<string,any[]>();for(const r of rows){const k=key(r);m.set(k,[...(m.get(k)??[]),r]);}
   for(const a of m.values())a.sort((a,b)=>stable(a).localeCompare(stable(b)));return m;
  };
  const a=group(expected),b=group(observed);
  for(const k of [...new Set([...a.keys(),...b.keys()])].sort())
   check(name+"/"+k,a.get(k)??[],b.get(k)??[]);
 };
 for(const name of ["columns","constraints","indexes","functions","privateFunctions","triggers"]){
  let rows=f[name];
  if(name==="functions")rows=rows.map(r=>({identity:r.identity,definitionSha256:sha(r.definition)}));
  if(name==="privateFunctions")rows=rows.map(({definition,...r})=>({...r,definitionSha256:sha(definition)}));
  if(name==="triggers")rows=rows.map(r=>({...r,definition:r.tgisinternal
   ?r.definition.replace(/RI_ConstraintTrigger_[ac]_\d+/g,"RI_ConstraintTrigger_<oid>"):r.definition}));
  const key=(r:any)=>name==="columns"?r.table_name+"."+r.column_name:
   name==="constraints"?r.relation+"."+r.conname:name==="indexes"?r.tablename+"."+r.indexname:
   name==="functions"?r.identity:name==="privateFunctions"?r.name:r.relation+":"+sha(r.definition).slice(0,16);
  exact(name,c.sets[name],rows,key);
 }
 const schema=(s:string)=>s.startsWith("pg_temp_")?"pg_temp":s;
 const relations=f.relations.filter(r=>["r","p"].includes(r.kind));
 const expectedTables=[...c.tables.map((n:string)=>"public."+n),"drizzle.__drizzle_migrations",
  "health_private.authority_key","health_private.global_guard","health_private.motorcycle_guard",
  "pg_temp.health_boot","pg_temp.health_context"].sort();
 check("closed relation set",expectedTables,relations.map(r=>schema(r.schema)+"."+r.relname).sort());
 for(const r of f.relations){
  const expectedOwner=r.schema==="health_private"||schema(r.schema)==="pg_temp"?"health_boundary_owner":"lab_admin";
  check("relation owner/"+r.schema+"."+r.relname,expectedOwner,r.owner);
  check("RLS/"+r.schema+"."+r.relname,[false,false],[r.relrowsecurity,r.relforcerowsecurity]);
  check("relation kind/"+r.schema+"."+r.relname,true,["r","i","S"].includes(r.kind));
 }
 check("no unreviewed views",[],f.views);
 check("no unreviewed policies",[],f.policies);
 for(const r of f.constraintDetails){
  check("constraint metadata/"+r.relation+"."+r.conname,
   [!r.definition.includes("NOT VALID"),/\bDEFERRABLE\b/.test(r.definition)&&!r.definition.includes("NOT DEFERRABLE"),
    r.definition.includes("INITIALLY DEFERRED")],[r.convalidated,r.condeferrable,r.condeferred]);
  if(r.contype==="f"){
   const action=(s:string)=>s.includes("CASCADE")?"c":s.includes("SET NULL")?"n":
    s.includes("SET DEFAULT")?"d":s.includes("RESTRICT")?"r":"a";
   const part=(s:string)=>r.definition.split("ON "+s+" ")[1]?.split(" ON ")[0]??"";
   check("FK actions/"+r.relation+"."+r.conname,
    [action(part("DELETE")),action(part("UPDATE")),r.definition.includes("MATCH FULL")?"f":"s"],
    [r.delete_action,r.update_action,r.match]);
   const keys=(s:string)=>s.split(",").map(x=>x.trim().replaceAll('"',""));
   const local=r.definition.match(/^FOREIGN KEY \(([^)]+)\)/),parent=r.definition.match(/REFERENCES [^(]+\(([^)]+)\)/);
   check("FK ordered keys/"+r.relation+"."+r.conname,[keys(local![1]),keys(parent![1])],[r.keys,r.referenced_keys]);
   check("FK indexed parent/"+r.relation+"."+r.conname,true,
    f.indexDetails.some(i=>i.oid===r.index_oid&&i.indisunique&&i.indisvalid&&i.indisready));
  }
 }
 const extraConstraints=f.constraintDetails.filter(r=>!c.tables.includes(r.relation)).map(r=>({
  relation:r.relation,name:r.conname,definition:r.definition}));
 exact("auxiliary constraints",[
  {relation:"health_private.global_guard",name:"global_guard_pkey",definition:"PRIMARY KEY (id)"},
  {relation:"health_private.global_guard",name:"global_guard_id_check",definition:"CHECK (id = 1)"},
  {relation:"health_private.motorcycle_guard",name:"motorcycle_guard_pkey",definition:"PRIMARY KEY (motorcycle_id)"},
  {relation:"drizzle.__drizzle_migrations",name:"__drizzle_migrations_pkey",definition:"PRIMARY KEY (id)"},
 ],extraConstraints,r=>r.relation+"."+r.name);
 const ancestry=f.constraintDetails.find(r=>r.relation==="sync_owner_state"&&r.conname==="sync_owner_state_owner_id_fkey");
 check("owner-state ancestry","FOREIGN KEY (owner_id) REFERENCES rahal_users(id)",ancestry?.definition??null);
 for(const i of f.indexDetails){
  check("index state/"+i.schema+"."+i.name,[true,true,true,true],
   [i.indisvalid,i.indisready,i.indislive,i.indimmediate]);
  check("index uniqueness/"+i.schema+"."+i.name,i.definition.startsWith("CREATE UNIQUE INDEX"),i.indisunique);
  check("index predicate/"+i.schema+"."+i.name,i.definition.includes(" WHERE "),i.predicate!==null);
 }
 for(const name of ["health_snapshots_input_unique","health_category_snapshot_category_unique"]){
  const i=f.indexDetails.find(r=>r.name===name);
  check("conflict arbiter/"+name,[true,"btree",null,true],[i?.indisunique,i?.method,i?.predicate,i?.indimmediate]);
 }
 check("auxiliary index set",["drizzle.__drizzle_migrations_pkey","health_private.global_guard_pkey",
  "health_private.motorcycle_guard_pkey"],f.indexDetails.filter(r=>r.schema!=="public")
  .map(r=>r.schema+"."+r.name).sort());
 for(const t of f.triggerDetails){
  check("trigger enabled/"+t.table_name+"."+t.tgname,"O",t.enabled);
  if(t.tgisinternal)check("FK trigger binding/"+t.table_name+"."+t.tgname,true,
   t.function_schema==="pg_catalog"&&f.constraintDetails.some(k=>k.oid===t.tgconstraint&&k.contype==="f"));
 }
 for(const table of sourceTables){
  const matches=f.triggerDetails.filter(r=>r.table_name===table&&r.tgname==="health_source_guard");
  check("source protection/"+table,[["health_private","source_mutation","health_boundary_owner"]],
   matches.map(t=>[t.function_schema,t.function_name,t.function_owner]));
 }
 const userRoles=f.roles.filter(r=>!r.rolname.startsWith("pg_"));
 check("closed local role set",roles.slice().sort(),userRoles.map(r=>r.rolname).sort());
 for(const r of userRoles){
  const admin=r.rolname==="lab_admin",app=r.rolname==="qual_app";
  check("role boundary/"+r.rolname,[admin,admin,admin,admin,admin||app,admin,admin,app?6:-1],
   [r.rolsuper,r.rolinherit,r.rolcreaterole,r.rolcreatedb,r.rolcanlogin,r.rolreplication,r.rolbypassrls,r.rolconnlimit]);
 }
 check("no application/helper role memberships",[],f.memberships.filter(r=>roles.includes(r.parent)||roles.includes(r.member)));
 const tableAllowed=(role:string,s:string,name:string,privilege:string)=>{
  const n=schema(s);
  if(role==="lab_admin")return true;
  if(role==="qual_app")return n==="public"&&(privilege==="SELECT"||
   (!["health_snapshots","health_category_results"].includes(name)&&["INSERT","UPDATE","DELETE"].includes(privilege)));
  if(role==="health_parent_lock_owner")return false;
  return n==="health_private"||n==="pg_temp"||(n==="public"&&(
   (["motorcycles","motorcycle_ownerships"].includes(name)&&privilege==="SELECT")||
   (["health_snapshots","health_category_results"].includes(name)&&["SELECT","INSERT","DELETE"].includes(privilege))));
 };
 const grouped=(rows:any[],key:(r:any)=>string)=>{
  const result=new Map<string,any[]>();for(const r of rows){const k=key(r);result.set(k,[...(result.get(k)??[]),r]);}return result;
 };
 for(const [k,rows] of grouped(f.tablePrivileges,r=>r.role+"/"+r.schema+"."+r.name)){
  check("table privileges/"+k,rows.filter(r=>tableAllowed(r.role,r.schema,r.name,r.privilege)).map(r=>r.privilege).sort(),
   rows.filter(r=>r.allowed).map(r=>r.privilege).sort());
 }
 for(const [k,rows] of grouped(f.columnPrivileges,r=>r.role+"/"+r.schema+"."+r.name)){
  const expected=rows.filter(r=>tableAllowed(r.role,r.schema,r.name,r.privilege)||
   (r.role==="health_parent_lock_owner"&&r.schema==="public"&&r.name==="motorcycles"&&
    (r.column_name==="id"&&r.privilege==="SELECT"||r.column_name==="color"&&r.privilege==="UPDATE")));
  const keys=(a:any[])=>a.map(r=>r.column_name+":"+r.privilege).sort();
  check("column privileges/"+k,keys(expected),keys(rows.filter(r=>r.allowed)));
 }
 for(const r of f.functionPrivileges){
  const expected=r.role==="lab_admin"||r.schema!=="health_private"||
   (r.role==="health_boundary_owner")||
   (r.role==="qual_app"&&callers.includes(r.proname))||
   (r.role==="health_parent_lock_owner"&&r.proname==="lock_snapshot_parent");
  check("function execute/"+r.role+"/"+r.schema+"."+r.proname+"#"+r.oid,expected,r.allowed);
 }
 for(const r of f.schemaPrivileges){
  const n=schema(r.nspname),expected=r.role==="lab_admin"||
   r.role==="health_boundary_owner"&&n==="health_private"||
   r.privilege==="USAGE"&&(n==="public"||
    n==="health_private"&&r.role==="qual_app"||n==="lease_crypto"&&r.role==="health_boundary_owner");
  check("schema privilege/"+r.role+"/"+n+"/"+r.privilege,expected,r.allowed);
 }
 for(const r of f.database)check("database privilege/"+r.role,
  ["lab_admin",r.role==="lab_admin"||r.role==="qual_app",
   r.role==="lab_admin"||r.role==="health_boundary_owner",r.role==="lab_admin"],
  [r.owner,r.connect,r.temp,r.create]);
 // Source: 0001_sync_foundation.sql identity; 0064_scanner_consent.sql
 // bigserial. The accepted recipe grants USAGE/SELECT, not UPDATE.
 const sequenceNames=["drizzle.__drizzle_migrations_id_seq","pg_temp.health_publish_once","pg_temp.health_setup_once",
  "public.scanner_consent_decisions_id_seq","public.sync_changes_cursor_seq"];
 check("closed sequence set",sequenceNames.sort(),f.sequences.map(r=>schema(r.schema)+"."+r.relname).sort());
 for(const r of f.sequences)if(schema(r.schema)==="pg_temp")
  check("one-shot sequence definition/"+r.relname,["bigint","1","1","1","9223372036854775807","1",false],
   [r.type,r.seqstart,r.seqincrement,r.seqmin,r.seqmax,r.seqcache,r.seqcycle]);
 for(const r of f.sequencePrivileges)check("sequence privilege/"+r.role+"/"+r.schema+"."+r.relname+"/"+r.privilege,
  r.role==="lab_admin"||(schema(r.schema)==="pg_temp"&&r.role==="health_boundary_owner")||
  r.role==="qual_app"&&r.schema==="public"&&["SELECT","USAGE"].includes(r.privilege),r.allowed);
 const extraCols:Record<string,string[]>={"health_private.global_guard":["id:integer","revision:bigint"],
  "health_private.motorcycle_guard":["motorcycle_id:text","revision:bigint"],
  "health_private.authority_key":["key:bytea","target:text","namespace_owner:oid"],
  "pg_temp.health_boot":["lease:text","xid:text","backend:integer","setup_oid:oid","publish_oid:oid","context_oid:oid"],
  "pg_temp.health_context":["lease:text","nonce:text","xid:text","setup_ticket:bigint","publish_ticket:bigint"],
  "drizzle.__drizzle_migrations":["id:integer","hash:text","created_at:bigint"]};
 for(const [name,cols] of Object.entries(extraCols)){
  const rows=f.columnDetails.filter(r=>schema(r.schema)+"."+r.relname===name).sort((a,b)=>a.attnum-b.attnum);
  check("auxiliary column contract/"+name,cols,rows.map(r=>r.attname+":"+r.type));
 }
 for(const [table,col] of [["health_snapshots","ownership_started_at"],["health_snapshots","calculated_at"],
  ["motorcycle_ownerships","started_at"]]){
  const row=f.columnDetails.find(r=>r.schema==="public"&&r.relname===table&&r.attname===col);
  check("native temporal precision/"+table+"."+col,["timestamp with time zone",-1],[row?.type,row?.atttypmod]);
 }
 for(const column of c.columnTypes){
  const row=f.columnDetails.find(r=>r.schema==="public"&&r.relname+"."+r.attname===column.key);
  check("exact public column type/"+column.key,column.type,row?.type??null);
 }
 const crypto=f.functionDetails.filter(r=>r.schema==="lease_crypto");
 check("closed crypto function signatures",c.cryptoRecipe.functions.map((r:any)=>r.identity).sort(),
  crypto.map(r=>r.identity).sort());
 for(const p of crypto){
  const expected=c.cryptoRecipe.functions.find((r:any)=>r.identity===p.identity);
  check("crypto implementation/"+p.identity,expected?[expected.body,expected.strict,expected.volatility,expected.parallel,
   "c","$libdir/pgcrypto",false,"pgcrypto"]:null,
   [p.body,p.proisstrict,p.volatility,p.parallel,p.language,p.binary,p.prosecdef,p.extension]);
 }
 check("private default-ACL roles",["health_boundary_owner","health_parent_lock_owner"],
  f.defaults.map(r=>r.role).sort());
 for(const r of f.defaults)check("default function ACL/"+r.role,["0","f",`{${r.role}=X/${r.role}}`],
  [String(r.defaclnamespace),r.type,r.acl]);
 for(const p of f.functionDetails)check("function owner/"+p.schema+"/"+p.identity,
  p.schema==="health_private"?(p.proname==="lock_snapshot_parent"?"health_parent_lock_owner":"health_boundary_owner")
   :"lab_admin",p.owner);
 for(const r of f.grantOptions){
  const owner=r.role==="lab_admin"||r.role===r.owner;
  check("grant option/"+r.role+"/"+r.kind+"/"+r.identity+"/"+r.privilege,owner,r.allowed);
 }
 for(const a of f.aclEntries){
  check("ACL grantee/"+a.kind+"/"+a.identity+"/"+a.grantee,true,
   ["PUBLIC",...roles,"pg_database_owner"].includes(a.grantee));
  if(a.grantee!==a.owner)check("no unreviewed delegation/"+a.kind+"/"+a.identity+"/"+a.grantee,false,a.is_grantable);
 }
 // Every non-system type must be a known row/array or the pinned btree_gist
 // extension's type. Domains/enums cannot silently enter the dependency graph.
 for(const t of f.types)check("type classification/"+t.schema+"."+t.typname,true,
  f.relations.some(r=>r.oid===t.typrelid)||t.extension==="btree_gist"||
  t.typelem!==0&&f.types.some(x=>x.oid===t.typelem&&(x.extension==="btree_gist"||f.relations.some(r=>r.oid===x.typrelid))));
 check("closed extension set",["btree_gist","pgcrypto","plpgsql"],f.extensions.map(e=>e.extname).sort());
 for(const e of f.extensions)check("extension identity/"+e.extname,["lab_admin",
  e.extname==="pgcrypto"?"lease_crypto":e.extname==="btree_gist"?"public":"pg_catalog",
  e.extname==="pgcrypto"?"1.3":e.extname==="btree_gist"?"1.7":"1.0"],[e.owner,e.schema,e.extversion]);
 const allowedSchemas=["public","health_private","lease_crypto","drizzle","pg_catalog"];
 for(const e of f.dependencyEdges){
  const nullSchemaAllowed=e.referenced_schema===null&&(
   e.referenced_class==="pg_namespace"&&(allowedSchemas.includes(e.referenced_identity)||
    e.referenced_identity.startsWith("pg_temp_"))||
   e.referenced_class==="pg_extension"&&["btree_gist","pgcrypto","plpgsql"].includes(e.referenced_identity)||
   e.referenced_class==="pg_language"&&["internal","c","sql","plpgsql"].includes(e.referenced_identity)||
   e.referenced_class==="pg_trigger"&&f.triggerDetails.some(t=>t.oid===e.refobjid&&
    t.tgname==="motorcycle_components_create_transition_required"&&t.tgdeferrable&&t.tginitdeferred));
  check("dependency classification/"+e.class+"#"+e.objid+"->"+e.referenced_class+"#"+e.refobjid,true,
   nullSchemaAllowed||e.referenced_schema!==null&&
    (allowedSchemas.includes(e.referenced_schema)||e.referenced_schema.startsWith("pg_temp_")));
 }
 const ledger=f.ledger.map(r=>({hash:r.hash,when:r.created_at})).sort((a,b)=>a.when.localeCompare(b.when));
 check("installed exact migration ledger",c.migrations.map((m:any)=>({hash:m.hash,when:String(m.when)}))
  .sort((a:any,b:any)=>a.when.localeCompare(b.when)),ledger);
 return results;
}
