// Synthetic local-lab roles/data only. No replacement guard or application imports.
import assert from "node:assert/strict";
import crypto from "node:crypto";

const marker = "rahal.allow_health_snapshot_purge";
const ids = Object.fromEntries(["A", "B", "C", "D"].map(c => [c, `purge-lab-snapshot-${c}`]));
const deletion = "delete from public.health_snapshots where id=$1";
const success = { sqlstate: "00000", sqlstateMeaning: "successful completion; no error raised" };

export async function qualifyPurgeGuard({ admin, connect, database, adminUser, appUser, appPassword, report }) {
  assert.equal((await admin.query("show server_version_num")).rows[0].server_version_num, "170011");
  const definitions = (await admin.query(`select c.relname as table_name,a.attname as name,
    format_type(a.atttypid,a.atttypmod) as type,a.attnotnull,
    pg_get_expr(d.adbin,d.adrelid) as default_value
    from pg_attribute a join pg_class c on c.oid=a.attrelid
    left join pg_attrdef d on d.adrelid=c.oid and d.adnum=a.attnum
    where c.relnamespace='public'::regnamespace and c.relname=any($1::text[])
    and a.attnum>0 and not a.attisdropped order by c.relname,a.attnum`,
  [["rahal_users", "motorcycles", "motorcycle_ownerships", "health_snapshots"]])).rows;
  const constraints = (await admin.query(`select c.relname as table_name,k.conname,
    pg_get_constraintdef(k.oid,true) as definition,k.convalidated
    from pg_constraint k join pg_class c on c.oid=k.conrelid
    where c.relnamespace='public'::regnamespace and c.relname=any($1::text[]) order by c.relname,k.conname`,
  [["rahal_users", "motorcycles", "motorcycle_ownerships", "health_snapshots"]])).rows;
  const triggers = (await admin.query(`select t.tgname,t.tgenabled::text,
    pg_get_triggerdef(t.oid,true) as definition
    from pg_trigger t where t.tgrelid='public.health_snapshots'::regclass and not t.tgisinternal`)).rows;
  const guard = (await admin.query(`select p.oid::text,p.prosrc,p.prosecdef,p.proconfig,
    pg_get_functiondef(p.oid) as definition from pg_proc p
    where p.oid='public.reject_health_snapshot_mutation()'::regprocedure`)).rows[0];
  assert.equal(triggers.length, 1);
  assert.equal(triggers[0].tgname, "health_snapshots_immutable");
  assert.equal(triggers[0].tgenabled, "O");
  assert(guard.prosrc.includes(`current_setting('${marker}', true) = 'on'`));
  assert(guard.prosrc.includes("RETURN OLD"));
  assert.equal(guard.prosecdef, false);
  assert(constraints.every(c => c.convalidated));
  report("purge_installed_path", { version: "17.11", definitions, constraints, triggers, guard });

  // Installed constraints are used without disabling triggers or deferring checks.
  await admin.query("begin");
  await admin.query(`insert into rahal_users(id,email) values($1,$2)`,
    ["purge-lab-owner", "purge-lab@example.invalid"]);
  await admin.query(`insert into motorcycles
    (id,owner_id,rahal_motorcycle_id,manufacturer,model,model_year)
    values($1,$2,$3,$4,$5,$6)`,
  ["purge-lab-bike", "purge-lab-owner", `RAHAL-MC-${"A".repeat(32)}`, "LAB", "SYNTHETIC", 2026]);
  await admin.query(`insert into motorcycle_ownerships(id,motorcycle_id,owner_id,started_at)
    values($1,$2,$3,$4)`,
  ["purge-lab-epoch", "purge-lab-bike", "purge-lab-owner", "2026-01-01T00:00:00Z"]);
  for (const id of Object.values(ids)) {
    await admin.query(`insert into health_snapshots
      (id,motorcycle_id,ownership_epoch,ownership_started_at,calculation_version,input_fingerprint,
      calculated_at,overall_score,overall_status,evidence_coverage,confidence)
      values($1,$2,$3,$4,'9.0.0',$5,$4,null,'INSUFFICIENT_EVIDENCE',0,0)`,
    [id, "purge-lab-bike", "purge-lab-epoch", "2026-01-01T00:00:00Z",
      crypto.createHash("sha256").update(id).digest("hex")]);
  }
  assert.equal((await admin.query("commit")).command, "COMMIT");
  report("purge_fixture", { syntheticOnly: true, owner: "purge-lab-owner", bike: "purge-lab-bike",
    ownershipEpoch: "purge-lab-epoch", snapshots: ids, categoryRows: 0,
    scope: "DB-valid DELETE fixtures, not calculator-produced complete Health evaluations",
    constraintsOrTriggersDisabled: false });

  const restrictedName = "qual_restricted";
  const password = crypto.randomBytes(32).toString("hex");
  await admin.query(`create role qual_restricted login nosuperuser nocreatedb nocreaterole
    noinherit noreplication nobypassrls connection limit 3 password '${password}'`);
  assert.equal(database, "phase2_test_qualification");
  assert.equal(appUser, "qual_app");
  await admin.query("grant connect on database phase2_test_qualification to qual_restricted");
  await admin.query("grant select(id) on public.health_snapshots to qual_app,qual_restricted");
  await admin.query("grant delete on public.health_snapshots to qual_app");
  const writer = await connect(appUser, database, appPassword);
  const restricted = await connect(restrictedName, database, password);
  const roles = (await admin.query(`select r.rolname,r.rolsuper,r.rolinherit,r.rolcreaterole,
    r.rolcreatedb,r.rolbypassrls,r.rolreplication,
    has_column_privilege(r.oid,'public.health_snapshots','id','SELECT') as select_id,
    has_table_privilege(r.oid,'public.health_snapshots','DELETE') as delete_snapshot,
    has_table_privilege(r.oid,'public.health_snapshots','TRUNCATE') as truncate_snapshot,
    has_schema_privilege(r.oid,'public','CREATE') as create_public
    from pg_roles r where r.rolname=any($1::text[]) order by r.rolname`,
  [[appUser, restrictedName]])).rows;
  const memberships = (await admin.query(`select roleid::regrole::text as parent,
    member::regrole::text as member from pg_auth_members
    where member in (select oid from pg_roles where rolname=any($1::text[]))`,
  [[appUser, restrictedName]])).rows;
  assert.equal(memberships.length, 0);
  for (const r of roles) {
    assert(!r.rolsuper && !r.rolcreaterole && !r.rolcreatedb && !r.rolbypassrls && !r.rolreplication);
    assert(r.select_id && !r.truncate_snapshot && !r.create_public);
    assert.equal(r.delete_snapshot, r.rolname === appUser);
  }
  report("purge_roles", { fixtureRolesOnly: true, bootstrapAuthority: adminUser, roles, memberships });
  const exists = async id => (await admin.query(
    "select exists(select 1 from public.health_snapshots where id=$1) as present", [id])).rows[0].present;
  const setting = async client => (await client.query("select current_setting($1,true) as marker", [marker])).rows[0].marker;
  const setMarker = async client => {
    const value = (await client.query("select set_config($1,'on',true) as marker", [marker])).rows[0].marker;
    assert.equal(value, "on");
    return value;
  };
  const deniedTransaction = async (client, sql, params, expected) => {
    let error;
    try { await client.query(sql, params); } catch (e) { error = e; }
    assert.equal(error?.code, expected, `Unexpected SQLSTATE for ${sql}`);
    let aborted;
    try { await client.query("select 1"); } catch (e) { aborted = e.code; }
    assert.equal(aborted, "25P02");
    assert.equal((await client.query("rollback")).command, "ROLLBACK");
    return { sqlstate: error.code, message: error.message, where: error.where,
      abortedTransactionSqlstate: aborted, terminal: "ROLLBACK_ACKNOWLEDGED" };
  };

  await writer.query("begin");
  const absent = await setting(writer);
  assert.equal(absent, null);
  const A = await deniedTransaction(writer, deletion, [ids.A], "P0001");
  assert(await exists(ids.A));
  report("purge_case", { case: "A", role: appUser, marker: absent, ...A, committedRowPresent: true,
    enforcement: "Installed immutable trigger", fixture: ids.A });

  await writer.query("begin");
  await setMarker(writer);
  const B = await writer.query(deletion, [ids.B]);
  assert.equal(B.rowCount, 1);
  assert(await exists(ids.B)); // Observer still sees the committed row before COMMIT.
  assert.equal((await writer.query("commit")).command, "COMMIT");
  assert.equal(await exists(ids.B), false);
  assert.notEqual(await setting(writer), "on");
  report("purge_case", { case: "B", role: appUser, marker: "on", ...success,
    command: B.command, rowCount: B.rowCount, observerBeforeCommitPresent: true,
    terminal: "COMMIT_ACKNOWLEDGED", committedRowPresent: false, markerAfterCommit: await setting(writer),
    enforcement: "DELETE privilege granted; caller marker satisfies real trigger", fixture: ids.B });

  await restricted.query("begin");
  await setMarker(restricted);
  const C = await deniedTransaction(restricted, deletion, [ids.C], "42501");
  assert(await exists(ids.C));
  const alternativeAttempts = [];
  for (const target of [appUser, adminUser]) {
    assert(["qual_app", "lab_admin"].includes(target));
    await restricted.query("begin");
    alternativeAttempts.push({ operation: `SET ROLE ${target}`,
      ...await deniedTransaction(restricted, `set role ${target}`, [], "42501") });
  }
  await restricted.query("begin");
  await setMarker(restricted);
  alternativeAttempts.push({ operation: "Direct invocation of installed trigger function",
    ...await deniedTransaction(restricted, "select public.reject_health_snapshot_mutation()", [], "0A000") });
  const alternatives = (await admin.query(`select n.nspname,p.proname,p.prosecdef,p.proconfig
    from pg_proc p join pg_namespace n on n.oid=p.pronamespace
    where n.nspname !~ '^pg_' and n.nspname<>'information_schema'
    and has_function_privilege($1,p.oid,'EXECUTE')
    and (p.prosecdef or p.prosrc ~ 'health_snapshots|health_category_results|allow_health_snapshot_purge')
    order by n.nspname,p.proname`, [restrictedName])).rows;
  assert.equal(alternatives.length, 1);
  assert.equal(alternatives[0].proname, "reject_health_snapshot_mutation");
  assert.equal(alternatives[0].prosecdef, false);
  const identity = (await restricted.query("select current_user,session_user")).rows[0];
  assert.equal(identity.current_user, restrictedName);
  assert.equal(identity.session_user, restrictedName);
  report("purge_case", { case: "C", role: restrictedName, marker: "on", ...C,
    committedRowPresent: await exists(ids.C), fixture: ids.C,
    enforcement: "DELETE privilege denied before row trigger", alternativeAttempts, alternatives, identity,
    scope: "Tested role switches and trigger call; inventoried callable non-system definer/Health alternatives" });

  await writer.query("begin");
  await setMarker(writer);
  const D = await writer.query(deletion, [ids.D]);
  assert.equal(D.rowCount, 1);
  assert(await exists(ids.D));
  assert.equal((await writer.query("rollback")).command, "ROLLBACK");
  assert(await exists(ids.D));
  assert.notEqual(await setting(writer), "on");
  report("purge_case", { case: "D", role: appUser, marker: "on", ...success,
    command: D.command, rowCount: D.rowCount, observerDuringTransactionPresent: true,
    terminal: "ROLLBACK_ACKNOWLEDGED", committedRowPresent: true, markerAfterRollback: await setting(writer),
    fixture: ids.D, enforcement: "Transaction rollback preserves previously committed row" });

  await writer.query("begin");
  assert.notEqual(await setting(writer), "on");
  const endedMarker = await deniedTransaction(writer, deletion, [ids.A], "P0001");
  assert(await exists(ids.A));
  report("purge_marker_lifetime", { ...endedMarker, markerDidNotSurviveTransactionTermination: true,
    subsequentDeleteDenied: true, futurePublicationTested: false });
  const state = (await admin.query(
    "select id from public.health_snapshots where id=any($1::text[]) order by id", [Object.values(ids)])).rows;
  assert.deepEqual(state.map(r => r.id), [ids.A, ids.C, ids.D]);
  const finalGuard = (await admin.query(
    "select pg_get_functiondef('public.reject_health_snapshot_mutation()'::regprocedure) as definition")).rows[0];
  assert.equal(finalGuard.definition, guard.definition);
  report("purge_final", { verdict: "PASS — TARGETED PURGE-GUARD BEHAVIOR ESTABLISHED",
    independentlyObservedCommittedRows: state, guardUnchanged: true,
    productionPrivilegesEstablished: false, original79TestResultsChanged: false,
    h4: "OPEN", healthV9: "OPEN", h0ThroughH20: "UNCHANGED" });
}
