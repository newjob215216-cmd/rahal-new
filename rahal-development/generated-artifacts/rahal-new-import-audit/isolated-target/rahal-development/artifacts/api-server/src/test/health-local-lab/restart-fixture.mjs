import assert from "node:assert/strict";
import crypto from "node:crypto";
import { fork } from "node:child_process";
import { fileURLToPath } from "node:url";

export function startActor({dir,database,appUser,appPassword,key,cleanEnv}, actors) {
  const child=fork(fileURLToPath(new URL("./restart-worker.mjs",import.meta.url)),[],{
    env:cleanEnv,execArgv:["--experimental-transform-types"],stdio:["ignore","ignore","ignore","ipc"],
  });
  let exited=false;
  const exit=new Promise(resolve=>child.once("exit",(code,signal)=>{exited=true;resolve({code,signal});}));
  const messages=[],waiting=[];
  child.on("message",m=>{
    messages.push(m);
    for(const item of [...waiting]) if(item.type===m.type&&(item.name===undefined||item.name===m.name)) {
      waiting.splice(waiting.indexOf(item),1);clearTimeout(item.timer);item.resolve(m);
    }
  });
  const take=(type,name)=>new Promise((resolve,reject)=>{
    const old=messages.find(m=>m.type===type&&(name===undefined||m.name===name));
    if(old) return resolve(old);
    const item={type,name,resolve};
    item.timer=setTimeout(()=>{waiting.splice(waiting.indexOf(item),1);reject(new Error(`Actor deadline: ${type}/${name??""}`));},8000);
    waiting.push(item);
    child.once("exit",()=>{if(waiting.includes(item)){clearTimeout(item.timer);waiting.splice(waiting.indexOf(item),1);reject(new Error("Actor exited before response"));}});
  });
  const actor={
    pid:child.pid,ready:take("ready"),phase:name=>take("phase",name),
    run:message=>{
      const result=take("result"),error=take("error");
      // Both observers settle; racing must not retain an 8-second deadline.
      child.send({type:"run",...message});
      return Promise.race([result,error.then(e=>{throw Object.assign(new Error("Worker assertion/infrastructure failure"),e);})]);
    },
    resume:()=>child.send({type:"resume"}),
    stop:async()=>{
      if(!exited&&child.connected) child.send({type:"close"});
      const timer=setTimeout(()=>child.kill("SIGKILL"),1500);
      const outcome=await exit;clearTimeout(timer);
      for(const item of waiting.splice(0)) {clearTimeout(item.timer);item.resolve({type:"closed"});}
      assert.equal(outcome.code,0,"Actor did not stop cleanly");
      return {pid:child.pid,...outcome};
    },
  };
  actors.add(actor);
  child.send({type:"init",config:{host:dir,database,user:appUser,password:appPassword},
    key:key.toString("base64")});
  return actor;
}

export function fixture(admin) {
  let sequence=0;
  const state=async id=>(await admin.query(`select
    (select count(*)::int from motorcycles where id=$1) as parents,
    (select count(*)::int from health_snapshots where motorcycle_id=$1) as snapshots,
    (select count(*)::int from health_category_results where snapshot_id in
      (select id from health_snapshots where motorcycle_id=$1)) as categories,
    (select count(*)::int from motorcycle_ownerships where motorcycle_id=$1) as ownerships,
    (select count(*)::int from motorcycle_history_events where motorcycle_id=$1) as history,
    (select count(*)::int from maintenance_records where motorcycle_id=$1) as maintenance,
    (select count(*)::int from private_object_cleanup_jobs where id=$1) as cleanup,
    (select revision from motorcycles where id=$1) as revision,
    (select owner_id from motorcycles where id=$1) as owner,
    (select deleted_at is not null from motorcycles where id=$1) as tombstoned,
    (select description from motorcycle_history_events where id=$1) as description,
    (select count(*)::int from rahal_users where id in ('rs-owner','rs-stranger')) as accounts`,[id])).rows[0];
  const original={parents:1,snapshots:2,categories:2,ownerships:2,history:1,maintenance:1,cleanup:0,
    revision:1,owner:"rs-owner",tombstoned:true,description:"baseline",accounts:2};
  const intact=async id=>assert.deepEqual(await state(id),original);
  const gone=async id=>assert.deepEqual(await state(id),{parents:0,snapshots:0,categories:0,ownerships:0,
    history:0,maintenance:0,cleanup:1,revision:null,owner:null,tombstoned:null,description:null,accounts:2});
  const seed=async(past=false,live=false)=>{
    const id=`rs-${++sequence}`;
    await admin.query("begin");
    try {
      await admin.query(`insert into motorcycles(id,owner_id,rahal_motorcycle_id,manufacturer,model,model_year,
        deleted_at,purge_at,revision) values($1,'rs-owner',$2,'LAB','SYNTHETIC',2026,$3,$4,1)`,[
        id,`RAHAL-MC-${crypto.createHash("sha256").update(id).digest("hex").slice(0,32).toUpperCase()}`,
        live?null:"2019-01-01T00:00:00Z",past?"2020-01-01T00:00:00Z":"2099-01-01T00:00:00Z"]);
      for(let i=0;i<2;i++) {
        await admin.query(`insert into motorcycle_ownerships(id,motorcycle_id,owner_id,status,started_at,ended_at)
          values($1,$2,$3,$4,$5,$6)`,[`${id}-e${i}`,id,i?"rs-owner":"rs-stranger",i?"CURRENT":"HISTORICAL",
          i?"2018-01-01T00:00:00Z":"2017-01-01T00:00:00Z",i?null:"2017-12-31T00:00:00Z"]);
        await admin.query(`insert into health_snapshots(id,motorcycle_id,ownership_epoch,ownership_started_at,
          calculation_version,input_fingerprint,calculated_at,overall_status,evidence_coverage,confidence)
          values($1,$2,$3,$4,'9.0.0',$5,$4,'INSUFFICIENT_EVIDENCE',0,0)`,
          [`${id}-s${i}`,id,`${id}-e${i}`,i?"2018-01-01":"2017-01-01",
            crypto.createHash("sha256").update(`${id}-${i}`).digest("hex")]);
        await admin.query(`insert into health_category_results(id,snapshot_id,category_id,status,confidence,evidence_coverage)
          values($1,$2,'engine','INSUFFICIENT_EVIDENCE',0,0)`,[`${id}-c${i}`,`${id}-s${i}`]);
      }
      await admin.query(`insert into motorcycle_history_events
        (id,motorcycle_id,event_type,title,description,created_by,operation_id,operation_hash)
        values($1,$1,'NOTE','Synthetic','baseline','rs-owner',$1,$2)`,
        [id,crypto.createHash("sha256").update(id).digest("hex")]);
      await admin.query(`insert into maintenance_records(id,motorcycle_id,completed_mileage,completed_at,notes)
        values($1,$1,0,'2018-01-01','baseline')`,[id]);
      assert.equal((await admin.query("commit")).command,"COMMIT");
    } catch(e){await admin.query("rollback");throw e;}
    return id;
  };
  const backend=async pid=>(await admin.query(`select pid,usename,backend_start::text,state,
    xact_start::text,backend_xid::text,wait_event_type,wait_event from pg_stat_activity where pid=$1`,[pid])).rows[0]??null;
  const locks=async pids=>(await admin.query(`select l.pid,l.locktype,l.mode,l.granted,c.relname
    from pg_locks l left join pg_class c on c.oid=l.relation
    where l.pid=any($1::int[]) and (c.relname in('motorcycles','health_snapshots','health_category_results',
      'motorcycle_history_events','maintenance_records','sync_owner_state') or l.locktype='transactionid')
    order by l.pid,l.locktype,l.mode,c.relname`,[pids])).rows;
  return {seed,state,intact,gone,backend,locks};
}
