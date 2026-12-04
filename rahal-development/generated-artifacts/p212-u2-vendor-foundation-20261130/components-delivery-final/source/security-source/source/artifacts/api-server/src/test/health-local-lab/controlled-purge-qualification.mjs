// Disposable experiment only; no production operation-grant verifier is invented.
import assert from "node:assert/strict";
import crypto from "node:crypto";

const target = "controlled-purge-target";
const sentinel = "controlled-purge-sentinel";
const marker = "rahal.allow_health_snapshot_purge";
const invocation = "select purge_lab.delete_fixed_snapshot() as result";
const verdict = "PARTIAL — PRIVILEGE BOUNDARY PROVEN, AUTHORIZATION UNRESOLVED";

export async function qualifyControlledPurge({ admin, connect, database, adminUser, appUser, appPassword, report }) {
  assert.equal(database, "phase2_test_qualification");
  assert.equal(adminUser, "lab_admin");
  assert.equal(appUser, "qual_app");
  assert.equal((await admin.query("show server_version_num")).rows[0].server_version_num, "170011");
  const guardBefore = (await admin.query(`select
    pg_get_functiondef('public.reject_health_snapshot_mutation()'::regprocedure) as definition,
    (select tgenabled::text from pg_trigger where tgrelid='public.health_snapshots'::regclass
      and tgname='health_snapshots_immutable') as enabled`)).rows[0];
  assert.equal(guardBefore.enabled, "O");
  assert(guardBefore.definition.includes(`current_setting('${marker}', true) = 'on'`));

  await admin.query("begin");
  await admin.query("insert into public.rahal_users(id,email) values($1,$2)",
    ["controlled-lab-owner", "controlled-lab@example.invalid"]);
  await admin.query(`insert into public.motorcycles
    (id,owner_id,rahal_motorcycle_id,manufacturer,model,model_year)
    values($1,$2,$3,'LAB','SYNTHETIC',2026)`,
  ["controlled-lab-bike", "controlled-lab-owner", `RAHAL-MC-${"B".repeat(32)}`]);
  await admin.query(`insert into public.motorcycle_ownerships(id,motorcycle_id,owner_id,started_at)
    values($1,$2,$3,'2026-01-01T00:00:00Z')`,
  ["controlled-lab-epoch", "controlled-lab-bike", "controlled-lab-owner"]);
  for (const id of [target, sentinel]) {
    await admin.query(`insert into public.health_snapshots
      (id,motorcycle_id,ownership_epoch,ownership_started_at,calculation_version,input_fingerprint,
      calculated_at,overall_score,overall_status,evidence_coverage,confidence)
      values($1,'controlled-lab-bike','controlled-lab-epoch','2026-01-01T00:00:00Z',
      '9.0.0',$2,'2026-01-01T00:00:00Z',null,'INSUFFICIENT_EVIDENCE',0,0)`,
    [id, crypto.createHash("sha256").update(id).digest("hex")]);
  }
  await admin.query(`create role purge_lab_owner nologin nosuperuser noinherit
    nocreaterole nocreatedb noreplication nobypassrls`);
  await admin.query("create schema purge_lab authorization lab_admin");
  await admin.query("revoke all on schema purge_lab from public");
  await admin.query("grant usage on schema purge_lab to qual_app,purge_lab_owner");
  await admin.query("grant select(id) on public.health_snapshots to qual_app,purge_lab_owner");
  await admin.query("grant delete on public.health_snapshots to purge_lab_owner");
  await admin.query("grant create on schema purge_lab to purge_lab_owner");
  await admin.query(`create function purge_lab.delete_fixed_snapshot()
    returns jsonb language plpgsql security definer
    set search_path = pg_catalog, pg_temp
    as $experiment$
    declare prior_marker text; deleted_id text;
    begin
      -- Positive harness control only. This is NOT an application operation grant.
      -- Ordinary invocation always fails closed until a real verifier is designed.
      if session_user <> 'lab_admin' then
        raise exception 'No trusted operation grant verifier is available for ordinary callers'
          using errcode='42501';
      end if;
      prior_marker := pg_catalog.current_setting('rahal.allow_health_snapshot_purge',true);
      perform pg_catalog.set_config('rahal.allow_health_snapshot_purge','on',true);
      delete from public.health_snapshots where id='controlled-purge-target'
        returning id into deleted_id;
      if deleted_id is null then
        raise exception 'Fixed experimental target is absent' using errcode='P0002';
      end if;
      perform pg_catalog.set_config('rahal.allow_health_snapshot_purge',
        coalesce(prior_marker,''),true);
      return pg_catalog.jsonb_build_object('deleted_id',deleted_id,
        'effective_role',current_user,'authenticated_session',session_user,
        'function_search_path',pg_catalog.current_setting('search_path'));
    end;
    $experiment$`);
  await admin.query("alter function purge_lab.delete_fixed_snapshot() owner to purge_lab_owner");
  await admin.query("revoke create on schema purge_lab from purge_lab_owner");
  await admin.query("revoke all on function purge_lab.delete_fixed_snapshot() from public");
  await admin.query("grant execute on function purge_lab.delete_fixed_snapshot() to qual_app");
  assert.equal((await admin.query("commit")).command, "COMMIT");
  const ordinary = await connect(appUser, database, appPassword);
  const observation = async () => (await admin.query(
    "select id from public.health_snapshots where id=any($1::text[]) order by id", [[target,sentinel]])).rows.map(r => r.id);
  const unchanged = async () => assert.deepEqual(await observation(), [sentinel,target]);
  await unchanged();

  const roles = (await admin.query(`select r.rolname,r.rolcanlogin,r.rolsuper,r.rolinherit,
    r.rolcreaterole,r.rolcreatedb,r.rolreplication,r.rolbypassrls,
    has_table_privilege(r.oid,'public.health_snapshots','DELETE') as delete_snapshot,
    has_table_privilege(r.oid,'public.health_snapshots','UPDATE') as update_snapshot,
    has_table_privilege(r.oid,'public.health_snapshots','INSERT') as insert_snapshot,
    has_table_privilege(r.oid,'public.health_snapshots','TRUNCATE') as truncate_snapshot,
    has_column_privilege(r.oid,'public.health_snapshots','id','SELECT') as select_id,
    has_schema_privilege(r.oid,'purge_lab','CREATE') as create_function_schema,
    has_schema_privilege(r.oid,'public','CREATE') as create_public
    from pg_roles r where rolname in ('qual_app','purge_lab_owner') order by rolname`)).rows;
  const memberships = (await admin.query(`select roleid::regrole::text as parent,member::regrole::text as member
    from pg_auth_members where member in (select oid from pg_roles
      where rolname in ('qual_app','purge_lab_owner'))`)).rows;
  assert.equal(memberships.length, 0);
  assert.equal(roles.length, 2);
  for (const r of roles) {
    assert(!r.rolsuper && !r.rolinherit && !r.rolcreaterole && !r.rolcreatedb && !r.rolreplication && !r.rolbypassrls);
    assert(r.select_id && !r.update_snapshot && !r.insert_snapshot && !r.truncate_snapshot);
    assert(!r.create_function_schema && !r.create_public);
    assert.equal(r.rolcanlogin, r.rolname === appUser);
    assert.equal(r.delete_snapshot, r.rolname === "purge_lab_owner");
  }
  const routine = (await admin.query(`select p.proname,p.pronargs,p.prosecdef,p.proconfig,
    pg_get_userbyid(p.proowner) as owner,pg_get_functiondef(p.oid) as definition,
    has_function_privilege('qual_app',p.oid,'EXECUTE') as ordinary_execute
    from pg_proc p where p.oid='purge_lab.delete_fixed_snapshot()'::regprocedure`)).rows[0];
  const executeAcl = (await admin.query(`select a.grantee::regrole::text as grantee,
    a.privilege_type,a.is_grantable from pg_proc p
    cross join lateral aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) a
    where p.oid='purge_lab.delete_fixed_snapshot()'::regprocedure`)).rows;
  assert.equal(routine.owner, "purge_lab_owner");
  assert.equal(routine.pronargs, 0);
  assert(routine.prosecdef && routine.ordinary_execute);
  assert.deepEqual(routine.proconfig, ["search_path=pg_catalog, pg_temp"]);
  assert(executeAcl.every(a => ["qual_app","purge_lab_owner"].includes(a.grantee)));
  assert(executeAcl.some(a => a.grantee === appUser && !a.is_grantable));
  report("controlled_setup", { experimentalOnly: true, roles, memberships, routine, executeAcl,
    fixtures: { target,sentinel, categoryRows: 0, parentRecords: "one synthetic user, bike and ownership" },
    operationAuthorization: "Unimplemented for ordinary callers; authenticated lab_admin session is ONLY a positive harness control",
    productionAuthorizationProven: false });

  const setMarker = async client => assert.equal((await client.query(
    "select pg_catalog.set_config($1,'on',true) as value", [marker])).rows[0].value, "on");
  const denied = async (label, sql, params, expected, mark = false, client = ordinary) => {
    await client.query("begin");
    if (mark) await setMarker(client);
    let error;
    try { await client.query(sql, params); } catch (e) { error = e; }
    assert.equal(error?.code, expected, `Unexpected result for ${label}`);
    let aborted;
    try { await client.query("select 1"); } catch (e) { aborted = e.code; }
    assert.equal(aborted, "25P02");
    assert.equal((await client.query("rollback")).command, "ROLLBACK");
    await unchanged();
    report("controlled_denial", { label, effectiveRole: client === ordinary ? appUser : adminUser,
      operation: sql, parameters: params, marker: mark ? "on" : "not supplied",
      sqlstate: error.code,message: error.message,where: error.where,
      abortedSqlstate: aborted,terminal: "ROLLBACK_ACKNOWLEDGED", observedCommittedRows: await observation() });
  };
  await denied("direct DELETE with caller marker",
    "delete from public.health_snapshots where id=$1", [target], "42501", true);
  await denied("direct UPDATE with caller marker",
    "update public.health_snapshots set overall_score=99 where id=$1", [target], "42501", true);
  await denied("direct TRUNCATE with caller marker", "truncate public.health_snapshots", [], "42501", true);
  await denied("switch to function owner", "set role purge_lab_owner", [], "42501");
  await denied("switch to bootstrap authority", "set role lab_admin", [], "42501");
  await denied("forge authenticated bootstrap principal", "set session authorization lab_admin", [], "42501");
  await denied("direct trigger invocation", "select public.reject_health_snapshot_mutation()", [], "0A000", true);
  await denied("ordinary controlled invocation without trusted grant", invocation, [], "42501");
  await denied("caller marker cannot authorize controlled invocation", invocation, [], "42501", true);
  await denied("arbitrary target argument rejected",
    "select purge_lab.delete_fixed_snapshot($1::text)", [sentinel], "42883", true);
  await denied("caller owner and revision are not accepted authority",
    "select purge_lab.delete_fixed_snapshot($1::text,$2::integer)", ["lab_admin",1], "42883");
  await denied("incomplete NULL request rejected", "select purge_lab.delete_fixed_snapshot(null)", [], "42883");
  await denied("cannot replace controlled function",
    "alter function purge_lab.delete_fixed_snapshot() owner to qual_app", [], "42501");
  await denied("cannot create shadow temporary relation", "create temp table health_snapshots(id text)", [], "42501");
  await denied("original trigger still rejects unmarked bootstrap DELETE",
    "delete from public.health_snapshots where id=$1", [target], "P0001", false, admin);

  const alternatives = (await admin.query(`select n.nspname,p.proname,p.prosecdef
    from pg_proc p join pg_namespace n on n.oid=p.pronamespace
    where n.nspname !~ '^pg_' and n.nspname<>'information_schema'
    and has_function_privilege('qual_app',p.oid,'EXECUTE')
    and (p.prosecdef or p.prosrc ~ 'health_snapshots|health_category_results|allow_health_snapshot_purge')
    order by n.nspname,p.proname`)).rows;
  assert.deepEqual(alternatives.map(f => `${f.nspname}.${f.proname}`),
    ["public.reject_health_snapshot_mutation","purge_lab.delete_fixed_snapshot"]);
  report("controlled_alternatives", { callableNonSystemDefinerOrHealthRoutines: alternatives,
    testedOrdinaryInvocationDenied: true, scope: "Installed experimental surface, not every possible deployed extension" });

  for (const terminal of ["rollback","commit"]) {
    await admin.query("begin");
    await admin.query("set local search_path=public");
    const result = (await admin.query(invocation)).rows[0].result;
    assert.equal(result.deleted_id, target);
    assert.equal(result.effective_role, "purge_lab_owner");
    assert.equal(result.authenticated_session, adminUser);
    assert.equal(result.function_search_path, "pg_catalog, pg_temp");
    assert.notEqual((await admin.query("select current_setting($1,true) as value", [marker])).rows[0].value, "on");
    // Independent role/session sees the prior committed row until terminal acknowledgment.
    const beforeTerminal = (await ordinary.query(
      "select id from public.health_snapshots where id=any($1::text[]) order by id", [[target,sentinel]])).rows;
    assert.deepEqual(beforeTerminal.map(r => r.id), [sentinel,target]);
    assert.equal((await admin.query(terminal)).command, terminal.toUpperCase());
    const afterTerminal = await observation();
    assert.deepEqual(afterTerminal, terminal === "rollback" ? [sentinel,target] : [sentinel]);
    report("controlled_positive_control", { effectiveRole: result.effective_role,
      authenticatedSession: adminUser, authorizationScope: "Bootstrap-only harness control, NOT product operation authorization",
      operation: invocation, result, sqlstate: "00000", sqlstateMeaning: "normal completion, no error",
      independentObserverBeforeTerminal: beforeTerminal, terminal: `${terminal.toUpperCase()}_ACKNOWLEDGED`,
      independentlyObservedCommittedRows: afterTerminal, markerRestoredBeforeReturn: true });
  }
  // Explicit post-commit replay check, not an automatic retry or continuation.
  await admin.query("begin");
  let replay;
  try { await admin.query(invocation); } catch (e) { replay = e; }
  assert.equal(replay?.code, "P0002");
  assert.equal((await admin.query("rollback")).command, "ROLLBACK");
  assert.deepEqual(await observation(), [sentinel]);
  const guardAfter = (await admin.query(`select
    pg_get_functiondef('public.reject_health_snapshot_mutation()'::regprocedure) as definition,
    (select tgenabled::text from pg_trigger where tgrelid='public.health_snapshots'::regclass
      and tgname='health_snapshots_immutable') as enabled`)).rows[0];
  assert.deepEqual(guardAfter, guardBefore);
  const identity = (await ordinary.query("select current_user,session_user")).rows[0];
  assert.deepEqual(identity, { current_user: appUser, session_user: appUser });
  report("controlled_final", { verdict, replaySqlstate: replay.code,replayMessage: replay.message,
    replayTerminal: "ROLLBACK_ACKNOWLEDGED", independentlyObservedCommittedRows: await observation(),
    fixedTargetOnly: true, originalGuardUnchangedAndEnabled: true, ordinaryIdentity: identity,
    trustedOperationGrantVerification: "NOT IMPLEMENTED", transactionAuthorityObjectCreated: false,
    signingKeyOrExtensionAdded: false, automaticRetries: 0, productionPrivilegesEstablished: false,
    h4: "OPEN", healthV9: "OPEN", h0ThroughH20: "UNCHANGED" });
  return { verdict };
}
