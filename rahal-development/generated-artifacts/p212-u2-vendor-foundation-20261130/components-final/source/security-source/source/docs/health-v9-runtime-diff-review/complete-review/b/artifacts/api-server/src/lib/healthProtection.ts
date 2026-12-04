import { sql } from "drizzle-orm";

// Candidate lock set: empirical writer-victim/native-lock qualification remains
// a prerequisite of installQualifiedHealthPolicy, not asserted by this code.
export async function protectHealth(db: any, query: any, ownerId: string, motorcycleId: string) {
  await query(`LOCK TABLE public.motorcycle_configurations,public.motorcycle_sources,
    public.manufacturer_source_versions,public.manufacturer_facts,
    public.manufacturer_fact_conflicts IN SHARE MODE NOWAIT`);
  await query(`LOCK TABLE public.rahal_users,public.sync_owner_state,public.motorcycles,
    public.motorcycle_ownerships,public.maintenance_records,public.motorcycle_history_events,
    public.billing_subscriptions,public.billing_entitlements,public.health_snapshots,
    public.health_category_results IN ROW EXCLUSIVE MODE NOWAIT`);
  // Validate exact relevant FK structure rather than assuming declarations are deployed.
  const fks = await query(`select c.conrelid::regclass::text as child,
    to_json(array(select a.attname from unnest(c.conkey) k
      join pg_attribute a on a.attrelid=c.conrelid and a.attnum=k)) as child_keys,
    to_json(array(select a.attname from unnest(c.confkey) k
      join pg_attribute a on a.attrelid=c.confrelid and a.attnum=k)) as parent_keys,
    c.confrelid::regclass::text as parent,c.convalidated,c.condeferrable,
    (select bool_and(t.tgenabled='O') from pg_trigger t where t.tgconstraint=c.oid) as enabled
    from pg_constraint c where c.contype='f' and c.conrelid in
    ('maintenance_records'::regclass,'motorcycle_ownerships'::regclass,
     'motorcycle_history_events'::regclass,'billing_subscriptions'::regclass,
     'billing_entitlements'::regclass)`);
  for (const child of ["maintenance_records","motorcycle_ownerships","motorcycle_history_events"]) {
    if (!fks.rows.some((r: any) => r.child.replace(/^public\./,"") === child &&
      r.parent.replace(/^public\./,"") === "motorcycles" && r.convalidated && !r.condeferrable &&
      r.enabled && Array.isArray(r.child_keys) && Array.isArray(r.parent_keys) &&
      r.child_keys.length === 1 && r.child_keys[0] === "motorcycle_id" &&
      r.parent_keys.length === 1 && r.parent_keys[0] === "id")) throw new Error("Health FK protection unavailable");
  }
  if(!fks.rows.some((r:any)=>r.child.replace(/^public\./,"")==="motorcycle_history_events" &&
    r.parent.replace(/^public\./,"")==="motorcycle_history_events" && r.convalidated &&
    !r.condeferrable && r.enabled && Array.isArray(r.child_keys) &&
    r.child_keys.join()==="correction_of,motorcycle_id" && Array.isArray(r.parent_keys) &&
    r.parent_keys.join()==="id,motorcycle_id")) throw new Error("Health correction FK protection unavailable");
  for (const child of ["billing_subscriptions","billing_entitlements"]) {
    if (!fks.rows.some((r: any) => r.child.replace(/^public\./,"") === child &&
      r.parent.replace(/^public\./,"") === "rahal_users" && r.convalidated && !r.condeferrable &&
      r.enabled && Array.isArray(r.child_keys) && r.child_keys.join() === "user_id" &&
      Array.isArray(r.parent_keys) && r.parent_keys.join() === "id")) throw new Error("Health access FK protection unavailable");
  }
  await db.execute(sql`select id from rahal_users where id=${ownerId} for update nowait`);
  // Owner initialization uniqueness can wait implicitly; bounded settings apply first.
  await db.execute(sql`insert into sync_owner_state(owner_id,clear_epoch) values (${ownerId},0) on conflict do nothing`);
  await db.execute(sql`select owner_id from sync_owner_state where owner_id=${ownerId} for update nowait`);
  await db.execute(sql`select id from motorcycles where owner_id=${ownerId} order by id for update nowait`);
  await db.execute(sql`select id from motorcycle_ownerships where motorcycle_id=${motorcycleId} order by id for update nowait`);
  await db.execute(sql`select id from maintenance_records where motorcycle_id=${motorcycleId} order by id for update nowait`);
  await db.execute(sql`select id from motorcycle_history_events where motorcycle_id=${motorcycleId} order by id for update nowait`);
  await db.execute(sql`select id from billing_subscriptions where user_id=${ownerId} order by id for update nowait`);
  await db.execute(sql`select id from billing_entitlements where user_id=${ownerId} order by id for update nowait`);
}

export async function assertCanonicalStorage(query: any) {
  const columns = await query(`select column_default,is_nullable from information_schema.columns
    where table_schema='public' and table_name='health_snapshots' and column_name='identity_format'`);
  const indexes = await query(`select i.indisunique,i.indisvalid,i.indisready,
    pg_get_indexdef(i.indexrelid) as definition from pg_index i
    where i.indrelid='health_snapshots'::regclass`);
  if (columns.rows.length !== 1 || columns.rows[0].is_nullable !== "NO" ||
      columns.rows[0].column_default !== null) throw new Error("Health storage not cut over");
  const has = (parts: string[]) => indexes.rows.some((r: any) =>
    r.indisunique && r.indisvalid && r.indisready &&
    parts.every(p => r.definition.includes(p)));
  if (!has(["(motorcycle_id, calculation_version, input_fingerprint)", "identity_format", "'LEGACY'"]) ||
      !has(["(motorcycle_id, ownership_epoch, calculation_version, identity_format, input_fingerprint)",
        "identity_format", "'health-v9-option-b-1'"]) ||
      indexes.rows.some((r: any) => r.definition.includes("health_snapshots_input_unique"))) {
    throw new Error("Health indexes unavailable");
  }
  const checks = await query(`select convalidated,pg_get_constraintdef(oid) as definition
    from pg_constraint where conrelid='health_snapshots'::regclass and contype='c'`);
  if (!checks.rows.some((r: any) => r.convalidated && ["LEGACY","health-v9-option-b-1"].every(s=>r.definition.includes(s))) ||
      !checks.rows.some((r: any) => r.convalidated && ["9.0.0","^[0-9a-f]{64}$"].every(s=>r.definition.includes(s)))) {
    throw new Error("Health format checks unavailable");
  }
  const triggers = await query(`select pg_get_triggerdef(oid) as definition,tgenabled
    from pg_trigger where tgrelid='health_snapshots'::regclass and not tgisinternal`);
  if (!triggers.rows.some((r: any) => r.tgenabled === "O" &&
    /UPDATE|DELETE/.test(r.definition))) throw new Error("Health immutability unavailable");
}