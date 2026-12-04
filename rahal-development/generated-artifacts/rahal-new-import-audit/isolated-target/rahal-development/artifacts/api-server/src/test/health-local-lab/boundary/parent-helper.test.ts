// Native least-privilege audit; never installed in normal application boot.
import {beforeAll,beforeEach,afterEach,afterAll,it,expect} from "vitest";
import * as lab from "../h4-local.fixture";
import * as e from "./native-evidence";
const role="health_parent_lock_owner",publisher="health_boundary_owner";
beforeAll(async()=>{await lab.start();});
beforeEach(async()=>{
 await lab.observer.query("truncate health_private.motorcycle_guard");await lab.reset();
 await e.graph("helper privilege case baseline");
});
afterEach(async()=>{
 await e.terminal(lab.writer,"ROLLBACK","helper ordinary final idle");
 await e.terminal(lab.maintenance,"ROLLBACK","helper privileged final idle");
 await e.graph("helper privilege case final graph");
});
afterAll(async()=>{await lab.stop();});

it("HELPER 1 installed role column privileges ownership defaults and complete callable surface",async()=>{
 const roles=(await lab.observer.query(`select rolname,rolsuper,rolinherit,rolcreaterole,rolcreatedb,
  rolcanlogin,rolbypassrls,rolreplication,rolconfig from pg_roles where rolname=$1`,[role])).rows;
 expect(roles).toHaveLength(1);
 expect(roles[0]).toMatchObject({rolsuper:false,rolinherit:false,rolcreaterole:false,rolcreatedb:false,
  rolcanlogin:false,rolbypassrls:false,rolreplication:false,rolconfig:null});
 const memberships=(await lab.observer.query(`select roleid::regrole::text,member::regrole::text,
  admin_option,inherit_option,set_option from pg_auth_members`)).rows;
 expect(memberships.filter(m=>m.roleid===role||m.member===role)).toHaveLength(0);
 const tables=(await lab.observer.query(`select c.relname,c.relowner::regrole::text as owner,
  c.relrowsecurity,c.relforcerowsecurity,c.relacl,
  has_table_privilege($1,c.oid,'UPDATE') as table_update,
  has_table_privilege($2,c.oid,'UPDATE') as publisher_update
  from pg_class c where c.oid in('motorcycles'::regclass,'health_snapshots'::regclass,'health_category_results'::regclass)`,[role,publisher])).rows;
 expect(tables.every(t=>t.owner!==role&&!t.table_update&&!t.publisher_update)).toBe(true);
 const columns=(await lab.observer.query(`select a.attname,format_type(a.atttypid,a.atttypmod) as type,
  a.attacl,has_column_privilege($1,a.attrelid,a.attnum,'UPDATE') as can_update,
  has_column_privilege($1,a.attrelid,a.attnum,'SELECT') as can_select,
  has_column_privilege($2,a.attrelid,a.attnum,'UPDATE') as publisher_update
  from pg_attribute a where a.attrelid='motorcycles'::regclass and a.attnum>0 and not a.attisdropped order by a.attnum`,[role,publisher])).rows;
 expect(columns.filter(c=>c.can_update).map(c=>c.attname)).toEqual(["color"]);
 expect(columns.filter(c=>c.can_select).map(c=>c.attname)).toEqual(["id"]);
 expect(columns.some(c=>c.publisher_update)).toBe(false);
 const functions=(await lab.observer.query(`select n.nspname,p.proname,p.proowner::regrole::text as owner,
  p.prosecdef,p.proconfig,p.proacl,pg_get_functiondef(p.oid) as definition,
  has_function_privilege('qual_app',p.oid,'EXECUTE') as app_execute,
  has_function_privilege($2,p.oid,'EXECUTE') as publisher_execute,
  exists(select 1 from aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) x
   where x.grantee=0 and x.privilege_type='EXECUTE') as public_execute
  from pg_proc p join pg_namespace n on n.oid=p.pronamespace where p.proowner=$1::regrole`,[role,publisher])).rows;
 expect(functions).toHaveLength(1);const helper=functions[0];
 expect(helper).toMatchObject({nspname:"health_private",proname:"lock_snapshot_parent",prosecdef:true,
  app_execute:false,publisher_execute:true,public_execute:false});
 expect(helper.proconfig).toEqual(["search_path=pg_catalog, pg_temp"]);
 expect(helper.definition).toContain("FROM public.motorcycles");
 expect(helper.definition).toContain("FOR KEY SHARE NOWAIT");
 expect(helper.definition).not.toMatch(/\b(?:INSERT|UPDATE|DELETE|EXECUTE)\s+(?:INTO|FROM|public|format)/i);
 const externalDefiners=(await lab.observer.query(`select n.nspname,p.proname,p.proowner::regrole::text as owner,p.proacl
  from pg_proc p join pg_namespace n on n.oid=p.pronamespace
  where p.prosecdef and n.nspname not like 'pg_%' and n.nspname<>'information_schema'
  and has_schema_privilege($1,n.oid,'USAGE') and has_function_privilege($1,p.oid,'EXECUTE')
  order by n.nspname,p.proname`,[role])).rows;
 // No secondary user-schema definer that could write on behalf of the helper.
 expect(externalDefiners.filter(f=>f.owner!==role)).toHaveLength(0);
 const schemas=(await lab.observer.query(`select nspname,nspowner::regrole::text,nspacl,
  has_schema_privilege($1,oid,'CREATE') as helper_create,
  has_schema_privilege('qual_app',oid,'CREATE') as app_create
  from pg_namespace where nspname in('public','health_private')`,[role])).rows;
 expect(schemas.some(s=>s.helper_create)).toBe(false);
 expect(schemas.find(s=>s.nspname==="health_private").app_create).toBe(false);
 const defaults=(await lab.observer.query(`select defaclrole::regrole::text,defaclnamespace::regnamespace::text,
  defaclobjtype,defaclacl from pg_default_acl where defaclrole=$1::regrole`,[role])).rows;
 console.log("HELPER_INSTALLED_AUDIT",JSON.stringify({roles,memberships,tables,columns,functions,
  externalDefiners,schemas,defaults,qualification:"local installed roles only; superuser harness remains capable"}));
});

it("HELPER 2 unconflicted static parent lock and missing parent rejection without data changes",async()=>{
 const before=await e.graph("unconflicted helper baseline");
 const caller=await e.begin(lab.maintenance,"trusted publisher invokes helper");
 await lab.maintenance.query("set local role health_boundary_owner");
 await lab.maintenance.query("select health_private.lock_snapshot_parent('bike')");
 const contender=await e.begin(lab.writer,"ordinary conflicting parent probe");
 const pending=lab.writer.query("select id from motorcycles where id='bike' for update");
 try{
  const wait=await e.wait("helper key-share conflicts with independent FOR UPDATE",contender.pid,caller.pid);
  await e.terminal(lab.maintenance,"COMMIT","helper lock ends");
  expect((await pending).rowCount).toBe(1);await e.terminal(lab.writer,"COMMIT","ordinary after helper");
  await e.begin(lab.maintenance,"missing parent helper request");
  await lab.maintenance.query("set local role health_boundary_owner");
  await e.denied(lab.maintenance.query("select health_private.lock_snapshot_parent($1)",["bike'); UPDATE public.motorcycles SET color='changed'; --"]),"23503");
  await e.terminal(lab.maintenance,"ROLLBACK","missing literal ID not arbitrary SQL");
  expect(await e.graph("helper body caused no business writes")).toEqual(before);
  console.log("HELPER_UNCONFLICTED",JSON.stringify({caller,contender,wait,missingSqlstate:"23503",businessWrites:false}));
 }finally{await lab.maintenance.query("rollback");await pending;await lab.writer.query("rollback");}
});

it("HELPER 3 Case D ordinary invoke SET ROLE ALTER GRANT schema and data-authority denials",async()=>{
 const probes=[
  "select health_private.lock_snapshot_parent('bike')",
  "set local role health_parent_lock_owner",
  "set local role health_boundary_owner",
  "alter function health_private.lock_snapshot_parent(text) owner to qual_app",
  "create function health_private.forged_parent() returns void language sql as 'select 1'",
  "grant execute on function health_private.lock_snapshot_parent(text) to public",
  "grant health_parent_lock_owner to qual_app",
 ] as const;
 const before=await e.graph("ordinary privilege attacks baseline");
 const receipts=[];
 for(const text of probes){
  await e.begin(lab.writer,"ordinary denied authority probe");
  await e.denied(lab.writer.query(text),"42501");
  await e.terminal(lab.writer,"ROLLBACK","privilege rejection");
  receipts.push({text,sqlstate:"42501",rollbackAcknowledged:true});
 }
 await e.begin(lab.maintenance,"helper lacks authority-column UPDATE");
 await lab.maintenance.query("set local role health_parent_lock_owner");
 await e.denied(lab.maintenance.query("update public.motorcycles set current_mileage=9999 where id='bike'"),"42501");
 await e.terminal(lab.maintenance,"ROLLBACK","helper cannot update mileage");
 expect(await e.graph("privilege attacks have no data effects")).toEqual(before);
 console.log("HELPER_DENIALS",JSON.stringify({receipts,helperMileageUpdate:"42501",
  caveat:"UPDATE(color) is a real column capability isolated behind a NOLOGIN role; only the static lock function is exposed"}));
});
