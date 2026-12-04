import { sql } from "drizzle-orm";

const same=(a:any,b:any)=>JSON.stringify(a)===JSON.stringify(b);
export async function protectHealth(db:any,query:any,owner:string,bike:string):Promise<boolean> {
  // Ownership is established before *any* target child-row locking.
  const root=(await db.execute(sql`select id from motorcycles where id=${bike}
    and owner_id=${owner} and deleted_at is null for update nowait`)).rows[0];
  if(!root)return false;
  await query(`LOCK TABLE public.motorcycle_configurations,public.motorcycle_sources,
    public.manufacturer_source_versions,public.manufacturer_extracted_chunks,
    public.manufacturer_facts,public.manufacturer_fact_conflicts IN SHARE MODE NOWAIT`);
  await query(`LOCK TABLE public.rahal_users,public.sync_owner_state,public.motorcycles,
    public.motorcycle_ownerships,public.maintenance_records,public.motorcycle_history_events,
    public.billing_subscriptions,public.billing_entitlements,public.health_snapshots,
    public.health_category_results IN ROW EXCLUSIVE MODE NOWAIT`);
  const fks=(await query(`select child.relname as child,parent.relname as parent,
    cn.nspname as child_schema,pn.nspname as parent_schema,c.convalidated,c.condeferrable,c.condeferred,
    array(select a.attname::text from unnest(c.conkey) WITH ORDINALITY k(attnum,position)
      join pg_attribute a on a.attrelid=c.conrelid and a.attnum=k.attnum order by k.position) as child_keys,
    array(select a.attname::text from unnest(c.confkey) WITH ORDINALITY k(attnum,position)
      join pg_attribute a on a.attrelid=c.confrelid and a.attnum=k.attnum order by k.position) as parent_keys,
    (select count(*) from pg_trigger t where t.tgconstraint=c.oid) as trigger_count,
    (select bool_and(t.tgenabled='O') from pg_trigger t where t.tgconstraint=c.oid) as enabled
    from pg_constraint c join pg_class child on child.oid=c.conrelid
    join pg_class parent on parent.oid=c.confrelid
    join pg_namespace cn on cn.oid=child.relnamespace join pg_namespace pn on pn.oid=parent.relnamespace
    where c.contype='f' and cn.nspname='public' and child.relname in
    ('motorcycles','maintenance_records','motorcycle_ownerships','motorcycle_history_events',
     'billing_subscriptions','billing_entitlements','health_snapshots','health_category_results')`)).rows;
  const required=[
    ["motorcycles",["owner_id"],"rahal_users",["id"]],
    ...["maintenance_records","motorcycle_ownerships","motorcycle_history_events","health_snapshots"]
      .map(child=>[child,["motorcycle_id"],"motorcycles",["id"]]),
    ...["billing_subscriptions","billing_entitlements"].map(child=>[child,["user_id"],"rahal_users",["id"]]),
    ["motorcycle_history_events",["correction_of","motorcycle_id"],"motorcycle_history_events",["id","motorcycle_id"]],
    ["health_category_results",["snapshot_id"],"health_snapshots",["id"]],
  ];
  for(const [child,keys,parent,parentKeys] of required)if(!fks.some((r:any)=>
    r.child===child&&r.parent===parent&&r.child_schema==="public"&&r.parent_schema==="public"&&
    same(r.child_keys,keys)&&same(r.parent_keys,parentKeys)&&r.convalidated&&!r.condeferrable&&
    !r.condeferred&&r.enabled&&Number(r.trigger_count)===4))throw Error("Health FK protection unavailable");
  await db.execute(sql`select id from rahal_users where id=${owner} for update nowait`);
  await db.execute(sql`insert into sync_owner_state(owner_id,clear_epoch) values(${owner},0) on conflict do nothing`);
  await db.execute(sql`select owner_id from sync_owner_state where owner_id=${owner} for update nowait`);
  await db.execute(sql`select id from motorcycles where owner_id=${owner} order by id for update nowait`);
  await db.execute(sql`select id from motorcycle_ownerships where motorcycle_id=${bike} order by id for update nowait`);
  await db.execute(sql`select id from maintenance_records where motorcycle_id=${bike} order by id for update nowait`);
  await db.execute(sql`select id from motorcycle_history_events where motorcycle_id=${bike} order by id for update nowait`);
  await db.execute(sql`select id from billing_subscriptions where user_id=${owner} order by id for update nowait`);
  await db.execute(sql`select id from billing_entitlements where user_id=${owner} order by id for update nowait`);
  return true;
}
const compact=(s:string)=>s.replace(/\s+/g," ").trim();
const expectedFunction=compact(`BEGIN
  IF current_setting('rahal.allow_health_snapshot_purge', true) = 'on' THEN
    RETURN OLD;
  END IF;
  RAISE EXCEPTION 'health snapshots are immutable';
END;`);
export async function assertCanonicalStorage(query:any) {
  const column=(await query(`select a.attnotnull,a.atttypid,
    pg_get_expr(d.adbin,d.adrelid) as default_value from pg_attribute a
    left join pg_attrdef d on d.adrelid=a.attrelid and d.adnum=a.attnum
    where a.attrelid='public.health_snapshots'::regclass and a.attname='identity_format'
      and not a.attisdropped`)).rows;
  if(column.length!==1||!column[0].attnotnull||Number(column[0].atttypid)!==25||
    column[0].default_value!==null)throw Error("Health storage not cut over");
  const indexes=(await query(`select ic.relname,i.indisunique,i.indisvalid,i.indisready,
    am.amname,i.indexprs is null as simple,i.indnkeyatts,i.indnatts,
    array(select a.attname::text from unnest(i.indkey) WITH ORDINALITY k(attnum,position)
      join pg_attribute a on a.attrelid=i.indrelid and a.attnum=k.attnum order by k.position) as keys,
    pg_get_expr(i.indpred,i.indrelid) as predicate from pg_index i
    join pg_class ic on ic.oid=i.indexrelid join pg_am am on am.oid=ic.relam
    where i.indrelid='public.health_snapshots'::regclass`)).rows;
  const has=(name:string,keys:string[],predicate:string)=>indexes.some((r:any)=>
    r.relname===name&&r.indisunique&&r.indisvalid&&r.indisready&&r.amname==="btree"&&r.simple&&
    Number(r.indnkeyatts)===keys.length&&Number(r.indnatts)===keys.length&&same(r.keys,keys)&&r.predicate===predicate);
  if(!has("health_snapshots_legacy_input_unique",["motorcycle_id","calculation_version","input_fingerprint"],
    "(identity_format = 'LEGACY'::text)")||
    !has("health_snapshots_canonical_input_unique",["motorcycle_id","ownership_epoch","calculation_version","identity_format","input_fingerprint"],
      "(identity_format = 'health-v9-option-b-1'::text)")||
    indexes.some((r:any)=>r.indisunique&&!["health_snapshots_pkey",
      "health_snapshots_legacy_input_unique","health_snapshots_canonical_input_unique"].includes(r.relname)))
    throw Error("Health indexes unavailable");
  const checks=(await query(`select conname,convalidated,pg_get_constraintdef(oid,false) as definition
    from pg_constraint where conrelid='public.health_snapshots'::regclass and contype='c'`)).rows;
  const expected=[
    ["health_snapshots_identity_format_check","CHECK ((identity_format = ANY (ARRAY['LEGACY'::text, 'health-v9-option-b-1'::text])))"],
    ["health_snapshots_canonical_identity_check","CHECK (((identity_format <> 'health-v9-option-b-1'::text) OR ((calculation_version = '9.0.0'::text) AND (input_fingerprint ~ '^[0-9a-f]{64}$'::text))))"],
  ];
  for(const [name,definition] of expected)if(!checks.some((r:any)=>
    r.conname===name&&r.convalidated&&r.definition===definition))throw Error("Health format constraint mismatch");
  const triggers=(await query(`select c.relname,t.tgname,t.tgtype,t.tgenabled,t.tgnargs,
    cardinality(t.tgattr::smallint[]) as restricted_columns,t.tgqual is null as unconditional,
    n.nspname,p.proname,p.prosrc,p.prosecdef,p.proconfig,p.prorettype,p.pronargs,l.lanname
    from pg_trigger t join pg_class c on c.oid=t.tgrelid
    join pg_proc p on p.oid=t.tgfoid join pg_namespace n on n.oid=p.pronamespace
    join pg_language l on l.oid=p.prolang
    where t.tgrelid in ('public.health_snapshots'::regclass,'public.health_category_results'::regclass)
      and not t.tgisinternal`)).rows;
  for(const table of ["health_snapshots","health_category_results"])if(!triggers.some((r:any)=>
    r.relname===table&&r.tgname===`${table}_immutable`&&Number(r.tgtype)===27&&r.tgenabled==="O"&&
    Number(r.tgnargs)===0&&Number(r.restricted_columns)===0&&r.unconditional&&r.nspname==="public"&&
    r.proname==="reject_health_snapshot_mutation"&&r.lanname==="plpgsql"&&!r.prosecdef&&r.proconfig===null&&
    Number(r.prorettype)===2279&&Number(r.pronargs)===0&&compact(r.prosrc)===expectedFunction))
    throw Error("Health UPDATE/DELETE immutability mismatch");
}