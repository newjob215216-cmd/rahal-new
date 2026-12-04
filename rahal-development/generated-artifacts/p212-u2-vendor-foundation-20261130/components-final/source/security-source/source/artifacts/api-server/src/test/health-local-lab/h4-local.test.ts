import { beforeAll, beforeEach, afterAll, afterEach, expect, it, vi } from "vitest";
import { sql } from "drizzle-orm";
import * as lab from "./h4-local.fixture";
import { HEALTH_CATEGORIES } from "../../lib/healthEngine";
import { lockExistingHealthOwner } from "../../lib/healthPublicationOwner";
import { readHealthAccess } from "../../lib/healthProtectedRead";
vi.mock("@workspace/db", async()=>{
  const f=await import("./h4-local.fixture");
  return {db:f.db,pool:f.pool,runHealthTransaction:f.runHealthTransaction};
});
vi.mock("../../lib/authenticatedUser",()=>({authenticatedUserId:()=> "owner"}));
const route=await import("../../routes/healthIntelligence");
const T=new Date("2026-10-27T10:01:00.123Z");
const operation=()=>route.calculateAndPersist(lab.db,"bike","owner",{query:{}} as any);
beforeAll(lab.start);
beforeEach(async context=>{
  vi.useFakeTimers({toFake:["Date"]});vi.setSystemTime(T);await lab.reset();
  await lab.schemaState(context.task.name);
});
afterEach(async()=>{lab.setHook(undefined);vi.useRealTimers();await lab.writer.query("rollback");await lab.maintenance.query("rollback");});
afterAll(lab.stop);

it("R1 positive: migrated real route publishes all categories and immutable history",async()=>{
  const value=await operation();
  expect(value.calculationVersion).toBe("9.0.0");
  expect(value.categories).toHaveLength(HEALTH_CATEGORIES.length);
  expect(await lab.state()).toMatchObject({snapshots:1,categories:HEALTH_CATEGORIES.length});
  await lab.roster("positive migrated publication");
  await expect(lab.writer.query("update health_snapshots set overall_score=42")).rejects.toThrow();
  await expect(lab.writer.query("delete from health_category_results")).rejects.toThrow();
  console.log("H4_COMPLETE_OUTPUT",JSON.stringify(await lab.state()));
});

it("R1 publication category failure rolls back the snapshot and all preceding categories",async()=>{
  let inserts=0;
  lab.setHook(async text=>{
    if(/insert into health_category_results/.test(text)&&++inserts===2){
      throw new Error("explicit category-boundary fault after two real INSERTs");
    }
  });
  await expect(operation()).rejects.toThrow();
  expect(inserts).toBe(2);
  expect(await lab.state()).toMatchObject({snapshots:0,categories:0});
});

it("R1 unchanged inputs reuse history without altering V9 fingerprint or evaluation timestamp",async()=>{
  const first=await operation(),second=await operation();
  expect(new Date(first.calculatedAt).getTime()).toBe(T.getTime());
  expect(second).toEqual(first);
  expect((await lab.state()).snapshots).toBe(1);
});

it("R2 synthetic denominator includes eligible missing O; duplicates rejected by native constraints",async()=>{
  await lab.observer.query(`insert into motorcycles(id,owner_id,configuration_id,manufacturer,model,model_year,engine_size,current_mileage,garage_access_type,rahal_motorcycle_id)
    values('other-bike','other','cfg','M','X',2020,'500',0,'OWNED','RAHAL-MC-00000000000000000000000000000002')`);
  const population=(await lab.observer.query(`select m.id,m.owner_id,
    exists(select 1 from sync_owner_state s where s.owner_id=m.owner_id) as has_owner_state
    from motorcycles m where m.deleted_at is null
    and exists(select 1 from motorcycle_ownerships e where e.motorcycle_id=m.id and e.owner_id=m.owner_id and e.status='CURRENT')
    order by m.id`)).rows;
  expect(population).toHaveLength(1); // Explicitly excluded: missing CURRENT E.
  await lab.observer.query(`insert into motorcycle_ownerships(id,motorcycle_id,owner_id,status,started_at)
    values('other-epoch','other-bike','other','CURRENT','2020-01-01')`);
  const denominator=(await lab.observer.query(`select count(*)::int as eligible,
    count(*) filter(where not exists(select 1 from sync_owner_state s where s.owner_id=m.owner_id))::int as missing
    from motorcycles m where deleted_at is null and exists(select 1 from motorcycle_ownerships e
      where e.motorcycle_id=m.id and e.owner_id=m.owner_id and e.status='CURRENT')`)).rows[0];
  expect(denominator).toEqual({eligible:2,missing:1});
  await expect(lab.writer.query("insert into sync_owner_state(owner_id) values('owner')")).rejects.toMatchObject({code:"23505"});
  console.log("H4_POPULATION",JSON.stringify({definition:"live motorcycle + matching CURRENT E; O is NOT eligibility",
    origin:"reset SQL and this test; entirely synthetic",beforeEpoch:population,denominator,
    excludedBeforeEpoch:["other-bike"],window:"committed fixture statements before Health"}));
});

it("R3 missing O is not initialized by Health, including concurrent uncommitted ordinary establishment",async()=>{
  await lab.observer.query("delete from sync_owner_state where owner_id='owner'");
  await lab.writer.query("begin");
  await lab.writer.query("insert into sync_owner_state(owner_id) values('owner')");
  const work=await operation().then(value=>({value}),error=>({error:error.name}));
  expect(work).toHaveProperty("error");
  expect(await lab.state()).toMatchObject({owners:0,snapshots:0,categories:0});
  expect(lab.trace.some(t=>/insert into sync_owner_state/i.test(t.text))).toBe(false);
  expect((await lab.writer.query("commit")).command).toBe("COMMIT");
  console.log("H4_MISSING_STATE",JSON.stringify({work,afterBoth:await lab.state(),
    note:"uncommitted INSERT is invisible to existing-row-only Health; no invented row wait"}));
});

it("R3 native concurrent establishment: unique wait, commit winner, DO NOTHING loser",async()=>{
  await lab.observer.query("delete from sync_owner_state where owner_id='owner'");
  const contender=await lab.pool.connect();
  try{
    await lab.writer.query("begin");
    await lab.writer.query("insert into sync_owner_state(owner_id) values('owner')");
    await contender.query("begin");
    const pending=contender.query("insert into sync_owner_state(owner_id) values('owner') on conflict do nothing returning owner_id");
    await lab.waitForBlock(lab.backendPid(contender),lab.backendPid(lab.writer),"O unique establishment");
    expect((await lab.writer.query("commit")).command).toBe("COMMIT");
    expect((await pending).rowCount).toBe(0);
    expect((await contender.query("commit")).command).toBe("COMMIT");
    expect((await lab.state()).owners).toBe(1);
  }finally{await contender.query("rollback");contender.release();}
});

it("R3 ordinary O holder rejects Health NOWAIT with rollback; ordinary writer commits",async()=>{
  await lab.writer.query("begin");
  await lab.writer.query("select owner_id from sync_owner_state where owner_id='owner' for update");
  const result=await lab.runHealthTransaction(async tx=>lockExistingHealthOwner(tx,"owner"));
  expect(result).toMatchObject({kind:"ROLLED_BACK",outcome:"ROLLBACK_CONFIRMED"});
  expect((result as any).rejection).toMatchObject({cause:{code:"55P03"}});
  await lab.writer.query("update motorcycles set current_mileage=1001 where id='bike'");
  expect((await lab.writer.query("commit")).command).toBe("COMMIT");
  console.log("H4_NOWAIT",JSON.stringify({result,afterBoth:await lab.state()}));
});

it("R3 Health O holder blocks cooperating writer: native waiter/XID then both commit",async()=>{
  const gate=lab.barrier(s=>/select owner_id from sync_owner_state/.test(s));
  const work=operation().then(value=>({value}),error=>({error:error.name}));
  await gate.reached;
  try{
    const healthPid=lab.trace.at(-1)!.pid;
    await lab.writer.query("begin");
    const pending=lab.writer.query("select owner_id from sync_owner_state where owner_id='owner' for update");
    await lab.waitForBlock(lab.backendPid(lab.writer),healthPid,"Health O -> ordinary O");
    gate.resume();
    await pending;
    await lab.writer.query("update motorcycles set current_mileage=1002 where id='bike'");
    expect((await lab.writer.query("commit")).command).toBe("COMMIT");
    const result=await work;
    expect((await lab.state()).snapshots).toBe(1);
    console.log("H4_BOTH_COMMITTED",JSON.stringify({result,afterBoth:await lab.state(),
      note:"publication commits before writer; separate consumer may NOWAIT-deny while writer holds O"}));
  }finally{gate.resume();await work.catch(()=>{});}
});

for(const [name,write] of [
  ["mileage", "update motorcycles set current_mileage=2000 where id='bike'"],
  ["maintenance", "update maintenance_records set verification='owner_recorded' where id='service'"],
] as const) it(`FRESHNESS regression: ${name} commit after initial capture is withheld`,async()=>{
  const gate=lab.barrier(s=>/select event_type/.test(s));
  const work=operation().then(value=>({value}),error=>({error:error.name}));
  await gate.reached;
  try{
    const stopped=lab.trace.length;
    expect((await lab.writer.query(write)).rowCount).toBe(1);
    expect(lab.trace.length).toBe(stopped);
  }finally{gate.resume();}
  const outcome=await work;
  console.log("H4_FRESHNESS",JSON.stringify({name,outcome,afterBoth:await lab.state()}));
  expect(outcome).toHaveProperty("error");
  expect(await lab.state()).toMatchObject({snapshots:0,categories:0});
});

it("R4 adversary: direct writer after final source read BYPASSES cooperating O protection",async()=>{
  const gate=lab.barrier(s=>/select \* from health_snapshots where motorcycle_id/.test(s));
  const work=operation();
  await gate.reached;
  try{
    const stopped=lab.trace.length;
    await lab.writer.query("update motorcycles set current_mileage=4444 where id='bike'");
    expect(lab.trace.length).toBe(stopped);
  }finally{gate.resume();}
  expect(await work).toBeTruthy();
  expect(await lab.state()).toMatchObject({mileage:"4444.000",snapshots:1,categories:HEALTH_CATEGORIES.length});
  console.log("H4_COUNTEREXAMPLE",JSON.stringify({invariant:"no stale publication",
    result:"VIOLATED for noncooperating direct DML after source comparison",
    afterBoth:await lab.state(),remedy:"requires approved common enforced boundary; not solved by reread"}));
});

it("R4 adversary: ordinary role can insert output directly without API or one-shot authority",async()=>{
  await lab.writer.query(`insert into health_snapshots(id,motorcycle_id,ownership_epoch,ownership_started_at,
    calculation_version,input_fingerprint,calculated_at,overall_status,evidence_coverage,confidence)
    values('unrecognized','bike','epoch','2020-01-01','9.0.0','direct-synthetic',now(),'UNKNOWN',0,0)`);
  expect(await lab.state()).toMatchObject({snapshots:1,categories:0});
  console.log("H4_COUNTEREXAMPLE",JSON.stringify({invariant:"controlled complete publication",
    result:"VIOLATED under fixture broad-DML capabilities",after:await lab.state(),
    note:"local grant simulation; no assertion of production grants"}));
});

it("R5 native child FK check blocks behind parent deletion, then aborts after parent commit",async()=>{
  const child=await lab.pool.connect();
  try{
    await lab.writer.query("begin");
    await lab.writer.query("delete from rahal_users where id='other'");
    await child.query("begin");
    const pending=child.query("insert into sync_owner_state(owner_id) values('other')")
      .then(r=>({command:r.command}),e=>({code:e.code}));
    await lab.waitForBlock(lab.backendPid(child),lab.backendPid(lab.writer),"O implicit U FK");
    await lab.writer.query("commit");
    expect(await pending).toEqual({code:"23503"});
    expect((await child.query("rollback")).command).toBe("ROLLBACK");
    expect((await lab.observer.query("select * from sync_owner_state where owner_id='other'")).rowCount).toBe(0);
  }finally{await child.query("rollback");child.release();}
});

it("R5 output uniqueness wait uses real index; loser DO NOTHING after holder commits",async()=>{
  const child=await lab.pool.connect();
  const insert=(id:string)=>`insert into health_snapshots(id,motorcycle_id,ownership_epoch,ownership_started_at,
    calculation_version,input_fingerprint,calculated_at,overall_status,evidence_coverage,confidence)
    values('${id}','bike','epoch','2020-01-01','9.0.0','unique-test',now(),'UNKNOWN',0,0)
    on conflict(motorcycle_id,calculation_version,input_fingerprint) do nothing returning id`;
  try{
    await lab.writer.query("begin");await lab.writer.query(insert("winner"));
    await child.query("begin");const pending=child.query(insert("loser"));
    await lab.waitForBlock(lab.backendPid(child),lab.backendPid(lab.writer),"snapshot unique arbitration");
    await lab.writer.query("commit");expect((await pending).rowCount).toBe(0);
    await child.query("commit");
    expect((await lab.state()).snapshots).toBe(1);
  }finally{await child.query("rollback");child.release();}
});

it("R5 native REINDEX conflict: exact waiting relation observed; Health succeeds after maintenance commit",async()=>{
  await lab.maintenance.query("begin");
  await lab.maintenance.query("reindex table health_snapshots");
  const work=operation();
  try{
    // Find the actual leased Health backend; don't assume a table-lock mode.
    let waiter:any;
    for(let i=0;i<100;i++){
      waiter=(await lab.observer.query(`select pid from pg_stat_activity where application_name='h4-local-health'
        and wait_event_type='Lock' and $1=any(pg_blocking_pids(pid))`,[lab.backendPid(lab.maintenance)])).rows[0];
      if(waiter)break;await new Promise(r=>setTimeout(r,10));
    }
    expect(waiter).toBeTruthy();
    await lab.waitForBlock(waiter.pid,lab.backendPid(lab.maintenance),"REINDEX -> Health output");
    await lab.maintenance.query("commit");
    expect(await work).toBeTruthy();
    expect((await lab.state()).categories).toBe(HEALTH_CATEGORIES.length);
  }finally{await lab.maintenance.query("rollback");await work.catch(()=>{});}
});

it("R5 explicit lab timeout rejects implicit wait with rollback ACK, no output, holder unaffected",async()=>{
  await lab.writer.query("begin");await lab.writer.query("lock table health_snapshots in access exclusive mode");
  let pid=0;
  const work=lab.runHealthTransaction(async tx=>{
    await tx.execute(sql`set local lock_timeout='400ms'`);
    pid=Number((await tx.execute(sql`select pg_backend_pid() as pid`)).rows[0].pid);
    await tx.execute(sql`select * from health_snapshots`);
  });
  for(let i=0;!pid&&i<100;i++)await new Promise(r=>setTimeout(r,5));
  await lab.waitForBlock(pid,lab.backendPid(lab.writer),"bounded laboratory implicit wait");
  const result=await work;
  expect(result).toMatchObject({kind:"ROLLED_BACK",outcome:"ROLLBACK_CONFIRMED"});
  expect((result as any).rejection).toMatchObject({cause:{code:"55P03"}});
  expect((await lab.writer.query("commit")).command).toBe("COMMIT");
  expect((await lab.state()).snapshots).toBe(0);
  console.log("H4_LAB_BOUND",JSON.stringify({result,note:"400ms local test setting, NOT approved production budget"}));
});

it("R6 publication COMMIT acknowledgement suppression: UNKNOWN withheld, complete persisted output retained",async()=>{
  let injected=false;
  lab.setHook(async text=>{if(text==="COMMIT"&&!injected){injected=true;throw new Error("explicit test ACK suppression");}});
  await expect(operation()).rejects.toThrow();
  lab.setHook(undefined);
  expect(injected).toBe(true);
  expect(await lab.state()).toMatchObject({snapshots:1,categories:HEALTH_CATEGORIES.length});
  console.log("H4_ACK_AMBIGUITY",JSON.stringify({realPostgres:"COMMIT",
    fault:"suppressed application acknowledgement, NOT actual network failure",after:await lab.state()}));
});

it("R6 native backend termination: UNKNOWN, independent session/process absence before new checkout",async()=>{
  let pid=0;
  const work=lab.runHealthTransaction(async tx=>{
    pid=Number((await tx.execute(sql`select pg_backend_pid() as pid`)).rows[0].pid);
    await tx.execute(sql`select pg_sleep(20)`);
  });
  for(let i=0;!pid&&i<100;i++)await new Promise(r=>setTimeout(r,5));
  expect(pid).toBeGreaterThan(0);
  // Prove the sleep query was dispatched, not just the earlier identity query.
  for(let i=0;i<100;i++){
    const s=(await lab.observer.query("select wait_event from pg_stat_activity where pid=$1",[pid])).rows[0];
    if(s?.wait_event==="PgSleep")break;
    if(i===99)throw new Error("sleep fault phase not reached");
    await new Promise(r=>setTimeout(r,5));
  }
  await lab.observer.query("select pg_terminate_backend($1)",[pid]);
  const result=await work;
  expect(result).toMatchObject({kind:"INFRASTRUCTURE_FAILURE",outcome:"UNKNOWN"});
  let absent=false;
  for(let i=0;i<150;i++){
    const row=await lab.observer.query("select pid from pg_stat_activity where pid=$1",[pid]);
    let osPresent=true;try{process.kill(pid,0);}catch{osPresent=false;}
    if(!row.rowCount&&!osPresent){absent=true;break;}
    await new Promise(r=>setTimeout(r,10));
  }
  expect(absent).toBe(true);
  const next=await lab.pool.connect();
  try{expect(lab.backendPid(next)).not.toBe(pid);expect((await next.query("select 1 as n")).rows[0].n).toBe(1);}
  finally{next.release();}
  console.log("H4_DISPOSAL",JSON.stringify({pid,result,sessionAndOsAbsent:absent,
    note:"actual backend termination, not production network-loss equivalence"}));
});

it("R6 adversarial callback boundary: retained facade can issue late SQL (not a one-shot admission)",async()=>{
  let retained:any;
  const first=await lab.runHealthTransaction(async tx=>{retained=tx;await tx.execute(sql`select 1`);});
  expect(first.kind).toBe("COMMITTED");
  // Existing executor explicitly requires well-behaved callbacks. Characterize
  // the excluded case rather than claiming its facade enforces one-shot use.
  await retained.execute(sql`update motorcycles set current_mileage=9876 where id='bike'`);
  expect((await lab.state()).mileage).toBe("9876.000");
  console.log("H4_COUNTEREXAMPLE",JSON.stringify({invariant:"revoked callback capability",
    result:"NOT ENFORCED by production executor; late retained execute mutated outside owned transaction",
    scope:"deliberate callback-contract violation; do not adopt this as a supported application path"}));
});

it("R6 adversarial concurrent callback SQL is queued, not rejected by production executor",async()=>{
  // V2's protected function is separately exercised after this runner. This
  // operation-path test characterizes the production executor, not V2 issuance.
  const work=lab.runHealthTransaction(async tx=>{
    const rows=await Promise.all([tx.execute(sql`select 1 as n`),tx.execute(sql`select 2 as n`)]);
    return rows.map(r=>r.rows[0].n);
  });
  const result=await work;
  expect(result).toMatchObject({kind:"COMMITTED",value:[1,2]});
  console.log("H4_CALLBACK_CONCURRENCY",JSON.stringify({result,
    limit:"pg queues calls; production executor is not V2 guard admission; no new authority inferred"}));
});

it("R7 delayed release after publication cannot authorize a new consumer after subscription expiry",async()=>{
  await lab.observer.query(`insert into motorcycles(id,owner_id,configuration_id,manufacturer,model,model_year,
    engine_size,current_mileage,garage_access_type,created_at,rahal_motorcycle_id)
    values('permanent','owner','cfg','M','X',2020,'500',0,'OWNED','2000-01-01','RAHAL-MC-00000000000000000000000000000004');
    update motorcycles set garage_access_type='SUBSCRIPTION_ONLY' where id='bike';
    insert into billing_subscriptions(id,user_id,status,current_period_ends_at,provider,provider_subscription_id,
      product_id,provider_event_time) values('sub','owner','ACTIVE','2026-10-27T10:01:00.124Z','MOCK','synthetic',
        'rahal_plus_monthly',now())`);
  let reached=false;
  lab.setHook(async text=>{if(text==="COMMIT"&&!reached){
    reached=true;vi.setSystemTime(new Date(T.getTime()+2));
  }});
  await expect(operation()).rejects.toThrow();
  expect(reached).toBe(true);
  expect(await lab.state()).toMatchObject({snapshots:1,categories:HEALTH_CATEGORIES.length});
  console.log("H4_TEMPORAL_COMMIT",JSON.stringify({fault:"controlled Date advanced after real publication ACK, before release/consumer",
    publication:"COMMITTED",consumer:"DENIED",after:await lab.state(),note:"no grace or receive-time extension"}));
});

it("R7 CURRENT epoch change after capture withholds without restoring old authority",async()=>{
  const gate=lab.barrier(s=>/select event_type/.test(s));
  const work=operation().then(value=>({value}),error=>({error:error.name}));
  await gate.reached;
  try{
    await lab.writer.query(`begin;
      update motorcycle_ownerships set status='HISTORICAL',ended_at=now() where id='epoch';
      insert into motorcycle_ownerships(id,motorcycle_id,owner_id,status,started_at)
        values('epoch-new','bike','owner','CURRENT',now());commit`);
  }finally{gate.resume();}
  expect((await work as any).value).toBeFalsy();
  expect((await lab.state()).snapshots).toBe(0);
});

for(const [status,end,allowed] of [
  ["REVOKED","2026-10-28",false],
  ["ACTIVE","2026-10-26",false],
  ["ACTIVE","2026-10-28",true],
] as const) it(`R7 native granting rows: ${status}, end=${end}, accessible=${allowed}`,async()=>{
  await lab.observer.query(`insert into motorcycles(id,owner_id,configuration_id,manufacturer,model,model_year,
    engine_size,current_mileage,garage_access_type,created_at,rahal_motorcycle_id)
    values('permanent','owner','cfg','M','X',2020,'500',0,'OWNED','2000-01-01','RAHAL-MC-00000000000000000000000000000005');
    update motorcycles set garage_access_type='SUBSCRIPTION_ONLY' where id='bike'`);
  await lab.observer.query(`insert into billing_subscriptions(id,user_id,status,current_period_ends_at,
    provider,provider_subscription_id,product_id,provider_event_time)
    values('sub','owner',$1,$2,'MOCK','synthetic-sub','rahal_plus_monthly',now())`,[status,end]);
  const result=await lab.runHealthTransaction(tx=>readHealthAccess(tx,"owner","bike",T));
  expect(result.kind).toBe(allowed?"COMMITTED":"ROLLED_BACK");
});

it("R7 real SQL with fixed A: expiry before/exactly A denies; after A authorizes that operation only",async()=>{
  // The first OWNED bike occupies the permanent slot; target is subscription-only.
  await lab.observer.query(`insert into motorcycles(id,owner_id,configuration_id,manufacturer,model,model_year,engine_size,current_mileage,garage_access_type,created_at,rahal_motorcycle_id)
    values('permanent','owner','cfg','M','X',2020,'500',0,'OWNED','2000-01-01','RAHAL-MC-00000000000000000000000000000003');
    update motorcycles set garage_access_type='SUBSCRIPTION_ONLY' where id='bike'`);
  // Insert only required subscription columns, using installed defaults for the rest.
  await lab.observer.query(`insert into billing_subscriptions(id,user_id,status,current_period_ends_at,
    provider,provider_subscription_id,product_id,provider_event_time)
    values('sub','owner','ACTIVE','2026-10-27T10:01:00.124Z','MOCK','synthetic-sub','rahal_plus_monthly',now())`);
  for(const delta of [-1,0,1]){
    await lab.observer.query("update billing_subscriptions set current_period_ends_at=$1 where id='sub'",[new Date(T.getTime()+delta)]);
    const outcome=await lab.runHealthTransaction(tx=>readHealthAccess(tx,"owner","bike",T));
    expect(outcome.kind).toBe(delta>0?"COMMITTED":"ROLLED_BACK");
    console.log("H4_TEMPORAL",JSON.stringify({A:T.toISOString(),delta,outcome}));
  }
  vi.setSystemTime(new Date(T.getTime()+100));
  const expired=await lab.runHealthTransaction(tx=>readHealthAccess(tx,"owner","bike"));
  expect(expired.kind).toBe("ROLLED_BACK");
});

it("R7 transfer/revocation between capture and publication withholds without writing history",async()=>{
  const gate=lab.barrier(s=>/select event_type/.test(s));
  const work=operation().then(value=>({value}),error=>({error:error.name}));
  await gate.reached;
  try{await lab.writer.query("update motorcycles set owner_id='other' where id='bike'");}finally{gate.resume();}
  expect((await work as any).value).toBeFalsy();
  expect(await lab.state()).toMatchObject({snapshots:0,categories:0});
});
