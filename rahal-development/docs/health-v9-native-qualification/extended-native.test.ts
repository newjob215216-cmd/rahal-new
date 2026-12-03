import { beforeEach,afterEach,afterAll,describe,it,expect,vi } from "../../artifacts/api-server/node_modules/vitest";
import { randomUUID,createHash } from "node:crypto";
import { writeFile,mkdtemp,rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { spawn } from "node:child_process";
import { createRequire } from "node:module";
import { extendedFixture,T0,T1,categories,deferred,delay,instantOf } from "./extended-fixture";
import { terminalRelay } from "./terminal-relay";

let f:Awaited<ReturnType<typeof extendedFixture>>;
const receipts:any[]=[];
const serviceConfidence=(dto:any)=>dto.categories.find((c:any)=>c.id==="service_history").confidence;
// Evidence is registered BEFORE operations so failed assertions cannot erase it.
// Transport timing is diagnostic-only, with an explicit 100ms scheduler allowance;
// executor policy values remain untouched. Capture/current are separate phases.
function tracePhases() {
  const records:Array<{phase:string;start:number;settledAt?:number}>=[];
  const original=f.executor.ownedHealthPhase;
  vi.spyOn(f.executor,"ownedHealthPhase").mockImplementation((...args:any[])=>{
    const row={phase:args[1],start:performance.now(),settledAt:undefined as number|undefined};records.push(row);
    return (original as any)(...args).finally(()=>{row.settledAt=performance.now();});
  });
  return records;
}
function relayTiming(relay:Awaited<ReturnType<typeof terminalRelay>>,
  phases:ReturnType<typeof tracePhases>,settledAt:number) {
  const p=f.executor.healthPolicy(),allowanceMs=100,phaseEnds=relay.evidence.leases.map((lease,index)=>{
    const phase=phases[index];expect(phase).toBeDefined();
    const end=phase.settledAt??settledAt;
    const acquisitionMs=lease.deliveredAt-lease.acquireAt,phaseMs=end-phase.start;
    const commit=lease.queries.find(q=>q.operation==="COMMIT");
    const commitWaitMs=commit?Math.min(commit.settledAt??end,end)-commit.dispatchAt:undefined;
    expect(acquisitionMs).toBeLessThan(p.acquireMs+allowanceMs);
    expect(phaseMs).toBeLessThan(p.phaseMs+allowanceMs);
    if(commitWaitMs!==undefined)expect(commitWaitMs).toBeLessThan(
      Math.min(p.deliveryMs,p.phaseMs-(commit!.dispatchAt-phase.start))+allowanceMs);
    return {phase:phase.phase,start:phase.start,settledAt:end,acquisitionMs,phaseMs,commitWaitMs};
  });
  return {allowanceMs,policy:p,phaseEnds};
}
beforeEach(async()=>{f=await extendedFixture();},120000);
afterEach(async()=>{await f?.close();});
afterAll(async()=>{await writeFile(join(tmpdir(),`leased-client-focused-evidence-${process.pid}.json`),
  JSON.stringify(receipts,null,2)+"\n");});

describe.sequential("extended private native qualification",()=>{
  it("limited canonical INSERT arbitration: unchanged Health A, native SQL B, read-only observer C",async()=>{
    // B is NOT a Health action. No protection, policy, native result or ACK is mocked.
    const evidence:any={case:"limited canonical INSERT arbitration",classification:"IN_PROGRESS",
      participantBoundary:"one unchanged Health writer; one explicit SQL diagnostic actor; read-only C",
      queries:[],observations:[],releases:[],errors:[],cleanupErrors:[]};
    receipts.push(evidence);
    const output=process.env.HEALTH_RACE_EVIDENCE_OUT??
      join(tmpdir(),`limited-canonical-race-${process.pid}.json`);
    const reached=deferred(),release=deferred(),policy=f.executor.healthPolicy();
    const approved=["maintenance","engine_drivetrain","brakes","tires","chain_final_drive",
      "fluids","electrical_battery","suspension","service_history","evidence_coverage"].sort();
    const blocked=(message:string)=>Object.assign(Error(message),{classification:"BLOCKED"});
    const errorData=(error:any)=>({name:error?.name,message:error?.message,code:error?.code,
      phase:error?.phase,outcome:error?.outcome,operation:error?.operation,
      cause:error?.cause?{message:error.cause.message,code:error.cause.code}:undefined});
    const rows=(result:any)=>result.rows.map((row:any)=>Array.isArray(row)?
      Object.fromEntries(result.fields.map((field:any,index:number)=>[field.name,row[index]])):row);
    const query=async(actor:string,client:any,text:string,values:any[]=[])=>{
      const entry:any={actor,text,values:structuredClone(values),dispatchAt:performance.now()};
      evidence.queries.push(entry);
      try {
        const result=await client.query({text,values});
        Object.assign(entry,{ackAt:performance.now(),command:result.command,
          rowCount:result.rowCount,fields:result.fields,rows:rows(result)});
        return result;
      } catch(error) {entry.error=errorData(error);throw error;}
    };
    let b:any,c:any,aClient:any,aJob:Promise<any>|undefined,bJob:Promise<any>|undefined;
    let bBegun=false,bCommitted=false,cBegun=false,aDisposed=false,bFault=false,cFault=false;
    let aInsert:any,bInsert:any,aInsertRow:any,categoryStatements=0,tableNames:string[]=[];
    let failure:any,bSettled:any,aSettled:any;
    const bError=(error:any)=>{bFault=true;evidence.errors.push({actor:"B",...errorData(error)});};
    const cError=(error:any)=>{cFault=true;evidence.errors.push({actor:"C",...errorData(error)});};
    const snapshot=async()=>{
      // All public table rows, not DTOs/counts; stable full SQL row text preserves microseconds.
      const fragments=tableNames.map(name=>{
        const identifier='"'+name.replace(/"/g,'""')+'"';
        return `select '${name}'::text name,coalesce(jsonb_agg(j order by j),'[]'::jsonb) data
          from (select row_to_json(t)::text j from public.${identifier} t) s`;
      });
      return (await query("C",c,`select jsonb_object_agg(name,data) image from
        (${fragments.join(" union all ")}) tables`)).rows[0].image;
    };
    const keyWhere=`motorcycle_id=$1 and ownership_epoch=$2 and calculation_version='9.0.0'
      and identity_format='health-v9-option-b-1' and input_fingerprint=$3`;
    try {
      evidence.policy={...policy};
      expect([policy.lockMs,policy.statementMs,policy.acquireMs,policy.deliveryMs,policy.phaseMs])
        .toEqual([50,500,1000,2000,5000]);
      const id=await f.bike();await f.service(id);
      const preparedA=await f.prepare(id,T0),preparedB=await f.prepare(id,T0);
      const bytesA=Buffer.from(preparedA.capture.copyBytes()),bytesB=Buffer.from(preparedB.capture.copyBytes());
      expect(bytesA.equals(bytesB)).toBe(true);
      const digest=createHash("sha256").update("RAHAL\0HEALTH-SNAPSHOT-IDENTITY\0health-v9-option-b-1\0","utf8")
        .update(bytesA).digest("hex");
      expect(preparedA.capture.digest).toBe(digest);expect(preparedB.capture.digest).toBe(digest);
      const expected={motorcycle_id:id,ownership_epoch:preparedA.capture.epoch,
        calculation_version:"9.0.0",identity_format:"health-v9-option-b-1",input_fingerprint:digest};
      expect(preparedB.capture.epoch).toBe(expected.ownership_epoch);
      evidence.identity={expected,T:T0,bytesAHex:bytesA.toString("hex"),bytesBHex:bytesB.toString("hex"),
        digestA:preparedA.capture.digest,digestB:preparedB.capture.digest,independentDigest:digest};
      const keyValues=[id,expected.ownership_epoch,digest];
      b=await f.pool.connect();b.on("error",bError);
      c=await f.pool.connect();c.on("error",cError);
      const identitySql=`select pg_backend_pid() pid,current_database() database,
        (select oid from pg_database where datname=current_database()) database_oid,
        inet_server_port() port,current_setting('server_version') server_version`;
      evidence.B=(await query("B",b,identitySql)).rows[0];
      evidence.C=(await query("C",c,identitySql)).rows[0];
      expect(evidence.B.pid).not.toBe(evidence.C.pid);
      expect(evidence.B.database).toMatch(/^phase1_test_/);
      expect(evidence.B.port).toBe(55444);
      expect(evidence.C.database_oid).toBe(evidence.B.database_oid);
      expect((await query("B",b,"BEGIN ISOLATION LEVEL READ COMMITTED")).command).toBe("BEGIN");bBegun=true;
      expect((await query("C",c,"BEGIN READ ONLY ISOLATION LEVEL READ COMMITTED")).command).toBe("BEGIN");cBegun=true;
      const settings=`select set_config('lock_timeout',$1,true),set_config('statement_timeout',$2,true),
        set_config('idle_in_transaction_session_timeout',$3,true),
        set_config('TimeZone','UTC',true),set_config('DateStyle','ISO, MDY',true)`;
      for(const [actor,client] of [["B",b],["C",c]] as const)
        await query(actor,client,settings,[String(policy.lockMs),String(policy.statementMs),String(policy.phaseMs)]);
      expect((await query("C",c,"show transaction_read_only")).rows[0].transaction_read_only).toBe("on");
      evidence.ownership=(await query("C",c,`select id,motorcycle_id,owner_id,status from motorcycle_ownerships
        where id=$1 and motorcycle_id=$2 and owner_id=$3 and status='CURRENT'`,
        [expected.ownership_epoch,id,f.owner])).rows;
      expect(evidence.ownership).toHaveLength(1);
      const indexSql=`select ic.oid,indexrelid::regclass::text name,i.indisunique,i.indisvalid,i.indisready,
        i.indimmediate,am.amname,pg_get_expr(i.indpred,i.indrelid) predicate,
        array(select a.attname::text from unnest(i.indkey) with ordinality k(attnum,pos)
          join pg_attribute a on a.attrelid=i.indrelid and a.attnum=k.attnum order by pos) keys
        from pg_index i join pg_class ic on ic.oid=i.indexrelid join pg_am am on am.oid=ic.relam
        where i.indrelid='public.health_snapshots'::regclass`;
      evidence.indexes=(await query("C",c,indexSql)).rows;
      const canonical=evidence.indexes.find((row:any)=>row.name==="health_snapshots_canonical_input_unique");
      if(!canonical)throw blocked("Canonical arbiter metadata absent");
      expect(canonical).toMatchObject({indisunique:true,indisvalid:true,indisready:true,indimmediate:true,amname:"btree",
        predicate:"(identity_format = 'health-v9-option-b-1'::text)",
        keys:["motorcycle_id","ownership_epoch","calculation_version","identity_format","input_fingerprint"]});
      evidence.fks=(await query("C",c,`select conname,conrelid::regclass::text child,
        confrelid::regclass::text parent,convalidated,condeferrable,condeferred,confupdtype,confdeltype,
        pg_get_constraintdef(oid) definition,(select count(*)::int from pg_trigger t where t.tgconstraint=f.oid) triggers,
        (select bool_and(t.tgenabled='O') from pg_trigger t where t.tgconstraint=f.oid) enabled
        from pg_constraint f where contype='f' and conrelid in
          ('public.health_snapshots'::regclass,'public.health_category_results'::regclass)`)).rows;
      expect(evidence.fks).toHaveLength(2);
      for(const [child,parent,column] of [["health_snapshots","motorcycles","motorcycle_id"],
        ["health_category_results","health_snapshots","snapshot_id"]]) {
        expect(evidence.fks.find((row:any)=>row.child===child)).toMatchObject({parent,
          convalidated:true,condeferrable:false,condeferred:false,confupdtype:"a",confdeltype:"a",triggers:4,enabled:true});
        expect(evidence.fks.find((row:any)=>row.child===child).definition).toBe(`FOREIGN KEY (${column}) REFERENCES ${parent}(id)`);
      }
      evidence.relations=(await query("C",c,`select oid,relname,relkind,relrowsecurity,relforcerowsecurity
        from pg_class where oid in ('public.health_snapshots'::regclass,'public.health_category_results'::regclass,
          'public.motorcycles'::regclass)`)).rows;
      expect(evidence.relations.every((row:any)=>row.relkind==="r"&&!row.relrowsecurity&&!row.relforcerowsecurity)).toBe(true);
      evidence.triggers=(await query("C",c,`select t.tgname,t.tgtype,t.tgenabled,t.tgisinternal,
        c.relname,p.proname from pg_trigger t join pg_class c on c.oid=t.tgrelid
        join pg_proc p on p.oid=t.tgfoid where t.tgrelid in
          ('public.health_snapshots'::regclass,'public.health_category_results'::regclass)`)).rows;
      expect(evidence.triggers.filter((t:any)=>!t.tgisinternal&&(Number(t.tgtype)&4)!==0)).toEqual([]);
      evidence.rules=(await query("C",c,`select rulename from pg_rewrite
        where ev_class='public.health_snapshots'::regclass`)).rows;
      expect(evidence.rules).toEqual([]);
      expect((await query("C",c,`select attname from pg_attribute where attrelid='public.health_snapshots'::regclass
        and attgenerated<>'' and not attisdropped`)).rows).toEqual([]);
      expect((await query("B",b,`select id from health_snapshots where ${keyWhere}`,keyValues)).rows).toEqual([]);
      tableNames=(await query("C",c,`select c.relname from pg_class c join pg_namespace n on n.oid=c.relnamespace
        where n.nspname='public' and c.relkind in ('r','p') order by c.relname`)).rows.map((row:any)=>row.relname);
      expect(tableNames.every(name=>/^[a-zA-Z0-9_]+$/.test(name))).toBe(true);
      evidence.before=await snapshot();
      const wrapped={connect:async()=>{
        const client=await f.pool.connect();aClient=client;
        evidence.A=(await query("A",client,identitySql)).rows[0];
        return new Proxy(client,{get(target,key){
          if(key==="release")return (destroy:boolean)=>{
            aDisposed=true;evidence.releases.push({actor:"A",destroy,at:performance.now()});target.release(destroy);
          };
          if(key!=="query")return typeof target[key]==="function"?target[key].bind(target):target[key];
          return async(config:any)=>{
            const entry:any={actor:"A",text:config.text,values:structuredClone(config.values??[]),dispatchAt:performance.now()};
            evidence.queries.push(entry);
            if(config.text==="COMMIT") {
              evidence.barrier={at:performance.now(),rootAcknowledged:!!aInsertRow,
                categoryStatements,commitNativeDispatched:false};
              reached.resolve();await release.promise;
              if(aDisposed)throw blocked("A was disposed before native COMMIT dispatch; command withheld");
              evidence.barrier.commitNativeDispatched=true;
            }
            try {
              const result=await target.query(config);
              Object.assign(entry,{ackAt:performance.now(),command:result.command,rowCount:result.rowCount});
              if(/insert into health_snapshots/i.test(config.text)) {
                aInsert={text:config.text,values:structuredClone(config.values)};
                entry.rows=rows(result);entry.fields=result.fields;aInsertRow=entry.rows[0];
              }
              if(/insert into health_category_results/i.test(config.text))categoryStatements++;
              return result;
            } catch(error) {entry.error=errorData(error);throw error;}
          };
        }});
      }};
      aJob=f.current(wrapped,preparedA).then(value=>({ok:true,value}),error=>({ok:false,error}));
      await Promise.race([reached.promise,aJob.then(state=>{
        throw state.ok?blocked("A completed without reaching the pre-COMMIT gate"):state.error;
      })]);
      expect(new Set([evidence.A.pid,evidence.B.pid,evidence.C.pid]).size).toBe(3);
      expect(evidence.A.database_oid).toBe(evidence.C.database_oid);
      expect(evidence.barrier.rootAcknowledged).toBe(true);expect(categoryStatements).toBe(10);
      expect(aInsertRow).toBeDefined();
      const shape=aInsert.text.match(/insert into health_snapshots\s*\((.*?)\)\s*values\s*\((.*?)\)\s*on conflict/is);
      if(!shape)throw blocked("Actual candidate INSERT shape cannot be parsed independently");
      const columns=shape[1].split(",").map((s:string)=>s.trim());
      const expressions=shape[2].split(",").map((s:string)=>s.trim());
      const material=(values:any[])=>Object.fromEntries(columns.map((column:string,index:number)=>{
        const expression=expressions[index],parameter=expression.match(/^\$(\d+)$/),literal=expression.match(/^'([^']*)'$/);
        if(!parameter&&!literal)throw blocked("Unexpected INSERT expression: "+expression);
        return [column,parameter?values[Number(parameter[1])-1]:literal![1]];
      }));
      const aMaterial=material(aInsert.values);
      expect(Object.fromEntries(Object.keys(expected).map(k=>[k,aMaterial[k]]))).toEqual(expected);
      expect(aInsertRow.id).toBe(aMaterial.id);
      const idExpression=expressions[columns.indexOf("id")].match(/^\$(\d+)$/);
      if(!idExpression)throw blocked("Snapshot PK is not an independent parameter");
      const bId=randomUUID(),idOffset=Number(idExpression[1])-1;
      bInsert={text:aInsert.text,values:structuredClone(aInsert.values)};bInsert.values[idOffset]=bId;
      evidence.insertA={...aInsert,returnedRow:aInsertRow};evidence.insertB=bInsert;evidence.bId=bId;
      expect(bId).not.toBe(aMaterial.id);
      expect({...material(bInsert.values),id:aMaterial.id}).toEqual(aMaterial);
      expect(Object.fromEntries(Object.keys(expected).map(k=>[k,material(bInsert.values)[k]]))).toEqual(expected);
      expect(aInsert.text.replace(/\s+/g," ")).toMatch(/on conflict \(motorcycle_id,ownership_epoch,calculation_version,identity_format,input_fingerprint\) where identity_format='health-v9-option-b-1' do nothing returning \*/);
      evidence.explain=(await query("C",c,"EXPLAIN (VERBOSE, COSTS OFF, FORMAT JSON) "+bInsert.text,bInsert.values)).rows;
      const plan=evidence.explain[0]["QUERY PLAN"][0].Plan;
      expect(plan["Conflict Resolution"]).toBe("NOTHING");
      expect(plan["Conflict Arbiter Indexes"]).toEqual(["health_snapshots_canonical_input_unique"]);
      expect((await query("B",b,`select id from health_snapshots where ${keyWhere}`,keyValues)).rows).toEqual([]);
      const pids=[evidence.A.pid,evidence.B.pid,evidence.C.pid];
      const observeSql=`select jsonb_build_object('activity',(select jsonb_agg(to_jsonb(a)||
          jsonb_build_object('blocking_pids',pg_blocking_pids(a.pid))) from pg_stat_activity a where pid=any($1::int[])),
        'locks',(select jsonb_agg(jsonb_build_object('pid',l.pid,'locktype',l.locktype,'mode',l.mode,
          'granted',l.granted,'transactionid',l.transactionid::text,'virtualtransaction',l.virtualtransaction,
          'virtualxid',l.virtualxid,'relation_oid',l.relation,'relation_name',r.relname,'schema',n.nspname))
          from pg_locks l left join pg_class r on r.oid=l.relation left join pg_namespace n on n.oid=r.relnamespace
          where l.pid=any($1::int[]))) observation`;
      const start=performance.now();evidence.bDispatchAt=start;
      bJob=query("B",b,bInsert.text,bInsert.values).then(result=>{
        bSettled={ok:true,result};return bSettled;
      },error=>{bSettled={ok:false,error};return bSettled;});
      let observed=false;
      while(performance.now()-start<policy.lockMs&&!bSettled) {
        await query("C",c,"select pg_stat_clear_snapshot()");
        const sample=(await query("C",c,observeSql,[pids])).rows[0].observation;
        sample.at=performance.now();evidence.observations.push(sample);
        const a=sample.activity.find((row:any)=>row.pid===evidence.A.pid);
        const peer=sample.activity.find((row:any)=>row.pid===evidence.B.pid);
        const xid=a?.backend_xid;
        if(xid&&a.state==="idle in transaction"&&peer?.state==="active"&&
          peer.wait_event_type==="Lock"&&peer.wait_event==="transactionid"&&
          peer.blocking_pids.includes(evidence.A.pid)&&
          peer.query.trimStart().startsWith("insert into health_snapshots")&&
          sample.locks.some((l:any)=>l.pid===evidence.B.pid&&l.locktype==="transactionid"&&
            l.mode==="ShareLock"&&!l.granted&&l.transactionid===xid)&&
          sample.locks.some((l:any)=>l.pid===evidence.A.pid&&l.locktype==="transactionid"&&
            l.mode==="ExclusiveLock"&&l.granted&&l.transactionid===xid)) {
          evidence.waitWitness={aXid:xid,bXid:peer.backend_xid,at:sample.at,
            observationMs:sample.at-start,canonicalIndexOid:canonical.oid};observed=true;break;
        }
      }
      if(!observed) {
        if(bSettled&&!bSettled.ok&&bSettled.error?.code!=="55P03")throw bSettled.error;
        throw blocked("Canonical transactionid wait not observed within unchanged lock budget");
      }
      expect(bSettled).toBeUndefined();
      release.resolve();evidence.barrier.releasedAt=performance.now();
      aSettled=await aJob;if(!aSettled.ok)throw aSettled.error;
      expect(aSettled.value.resultKind).toBe("STORED");expect(instantOf(aSettled.value.calculatedAt)).toBe(T0);
      evidence.aDto=aSettled.value;
      expect(evidence.queries.filter((q:any)=>q.actor==="A"&&q.text==="COMMIT").map((q:any)=>q.command)).toEqual(["COMMIT"]);
      expect(evidence.releases.filter((r:any)=>r.actor==="A").map((r:any)=>r.destroy)).toEqual([false]);
      bSettled=await bJob;if(!bSettled.ok)throw bSettled.error;
      expect(bSettled.result.rows).toEqual([]);expect(bSettled.result.rowCount).toBe(0);
      evidence.bZeroRowReturning=true;
      evidence.bWinner=(await query("B",b,`select * from health_snapshots where ${keyWhere}`,keyValues)).rows;
      expect(evidence.bWinner).toHaveLength(1);expect(evidence.bWinner[0].id).toBe(aMaterial.id);
      evidence.bCategories=(await query("B",b,"select * from health_category_results where snapshot_id=$1 order by category_id",
        [aMaterial.id])).rows;
      expect(evidence.bCategories.map((row:any)=>row.category_id)).toEqual(approved);
      expect((await query("B",b,"select id from health_snapshots where id=$1",[bId])).rows).toEqual([]);
      expect((await query("B",b,"select id from health_category_results where snapshot_id=$1",[bId])).rows).toEqual([]);
      expect((await query("B",b,"COMMIT")).command).toBe("COMMIT");bCommitted=true;
      evidence.after=await snapshot();
      const roots=evidence.after.health_snapshots.map((j:string)=>JSON.parse(j));
      const children=evidence.after.health_category_results.map((j:string)=>JSON.parse(j));
      const canonicalRows=roots.filter((row:any)=>Object.keys(expected).every(k=>row[k]===expected[k as keyof typeof expected]));
      expect(canonicalRows).toHaveLength(1);expect(canonicalRows[0].id).toBe(aMaterial.id);
      expect(Date.parse(canonicalRows[0].calculated_at)).toBe(T0);
      expect(roots.some((row:any)=>row.id===bId)).toBe(false);
      expect(children.filter((row:any)=>row.snapshot_id===aMaterial.id).map((row:any)=>row.category_id).sort()).toEqual(approved);
      expect(children.filter((row:any)=>row.snapshot_id===bId)).toEqual([]);
      expect(children.every((row:any)=>roots.some((root:any)=>root.id===row.snapshot_id))).toBe(true);
      const tuples=roots.filter((row:any)=>row.identity_format==="health-v9-option-b-1")
        .map((row:any)=>JSON.stringify(Object.keys(expected).map(k=>row[k])));
      expect(new Set(tuples).size).toBe(tuples.length);
      for(const table of tableNames) {
        const retained=evidence.after[table].filter((j:string)=>{
          const row=JSON.parse(j);
          return table==="health_snapshots"?row.id!==aMaterial.id:
            table==="health_category_results"?row.snapshot_id!==aMaterial.id:true;
        });
        expect(retained,`unchanged pre-existing/unrelated rows in ${table}`).toEqual(evidence.before[table]);
      }
      evidence.invariants={singleCanonicalRoot:true,completeTenCategories:true,noBRootOrCategories:true,
        noOrphansOrDuplicateTuples:true,allPriorAndUnrelatedPublicRowsUnchanged:true,
        baselineRootCount:evidence.before.health_snapshots.length,
        baselineCategoryCount:evidence.before.health_category_results.length};
      evidence.classification="TRUE-RACE WITNESS PASS";
    } catch(error:any) {
      failure=error;evidence.error=errorData(error);
      evidence.classification=error.classification==="BLOCKED"?"TRUE-RACE WITNESS BLOCKED":"TRUE-RACE WITNESS FAIL";
    } finally {
      release.resolve();
      if(aJob){aSettled=await aJob;evidence.aTerminal=aSettled.ok?{outcome:"COMMITTED",resultKind:aSettled.value.resultKind}:errorData(aSettled.error);}
      if(bJob){bSettled=await bJob;evidence.bTerminalQuery=bSettled.ok?
        {command:bSettled.result.command,rowCount:bSettled.result.rowCount,rows:rows(bSettled.result)}:errorData(bSettled.error);}
      if(b&&bBegun&&!bCommitted&&!bFault)try {
        evidence.bCleanupRollback=(await query("B",b,"ROLLBACK")).command;
      } catch(error) {bFault=true;evidence.cleanupErrors.push({actor:"B",...errorData(error)});}
      if(c&&!cFault&&tableNames.length)try {evidence.finalBeforeTeardown=await snapshot();}
      catch(error) {cFault=true;evidence.cleanupErrors.push({actor:"C",...errorData(error)});}
      if(c&&cBegun&&!cFault)try {expect((await query("C",c,"COMMIT")).command).toBe("COMMIT");}
      catch(error) {cFault=true;evidence.cleanupErrors.push({actor:"C",...errorData(error)});}
      for(const [actor,client,listener,destroy] of [["B",b,bError,bFault||!bCommitted],
        ["C",c,cError,cFault]] as const)if(client) {
        try {client.release(destroy);client.removeListener("error",listener);
          evidence.releases.push({actor,destroy,at:performance.now()});}
        catch(error) {evidence.cleanupErrors.push({actor,...errorData(error)});}
      }
      evidence.healthListenerCount=aClient?.listeners("error").filter((l:any)=>l.name==="healthClientError").length;
      if(evidence.errors.length||evidence.cleanupErrors.length||evidence.healthListenerCount!==0&&aClient) {
        evidence.classification="TRUE-RACE WITNESS FAIL";
        failure??=Error("Unexpected native client/cleanup fault or retained Health listener");
      }
      evidence.persistedBeforeFixtureTeardown=true;
      await writeFile(output,JSON.stringify(evidence,null,2)+"\n");
    }
    if(failure)throw failure;
  });
  it("native 51/50 same-bucket witness preserves the original stored row and history",async()=>{
    const id=await f.bike();await f.service(id);
    const stored=await f.runtime.calculateOwnedHealth(f.pool,id,f.owner,{});
    expect(stored.resultKind).toBe("STORED");expect(serviceConfidence(stored)).toBe(51);
    const before=await f.saved(id);
    const wire=await f.call("GET",`/motorcycles/${id}/health`);
    expect(wire.status).toBe(200);
    expect(wire.body.calculatedAt).toBe("2026-10-06T10:06:59.999Z");
    expect(wire.body.resultKind).toBe("STORED");expect(serviceConfidence(wire.body)).toBe(51);
    f.clock.mockReturnValue(T1);
    const live=await f.runtime.calculateOwnedHealth(f.pool,id,f.owner,{});
    expect(live.resultKind).toBe("LIVE_ONLY");expect(serviceConfidence(live)).toBe(50);
    expect(instantOf(live.calculatedAt)).toBe(T1);expect(instantOf(stored.calculatedAt)).toBe(T0);
    expect(Math.floor(T0/900000)).toBe(Math.floor(T1/900000));
    expect(await f.saved(id)).toEqual(before);
    const history=await f.runtime.readOwnedHealthHistory(f.pool,id,f.owner);
    expect(history.snapshots).toHaveLength(1);expect(serviceConfidence(history.snapshots[0])).toBe(51);
    expect(await f.counts(id)).toEqual({roots:1,categories:10});
    receipts.push({case:"native 51/50",stored:51,live:50,storedInstant:T0,liveInstant:T1,historyUnchanged:true});
  });
  it("overlapping runtime requests keep different exact instants and do not share a promise",async()=>{
    const id=await f.bike();await f.service(id);
    const gate=deferred();let leases=0,held=false;
    const wrapped={connect:async()=>{
      const lease=++leases,client=await f.pool.connect();
      if(lease===1){held=true;await gate.promise;}return client;
    }};
    const a=f.runtime.calculateOwnedHealth(wrapped,id,f.owner,{});
    f.clock.mockReturnValue(T1);
    const b=f.runtime.calculateOwnedHealth(wrapped,id,f.owner,{});
    expect(a).not.toBe(b);
    let winner:any;
    try {winner=await b;} finally {gate.resolve();}
    const follower=await a;
    expect(held).toBe(true);
    expect(winner.resultKind).toBe("STORED");expect(instantOf(winner.calculatedAt)).toBe(T1);
    expect(follower.resultKind).toBe("LIVE_ONLY");expect(instantOf(follower.calculatedAt)).toBe(T0);
    expect(serviceConfidence(winner)).toBe(50);expect(serviceConfidence(follower)).toBe(51);
    expect(await f.counts(id)).toEqual({roots:1,categories:10});
    receipts.push({case:"overlapping runtime requests",winnerInstant:T1,followerInstant:T0,leases});
  });
  it.each([T0,T1])("competing current clients reject contention, then select eligible winner at %s",async(t)=>{
    const id=await f.bike();await f.service(id);
    const a=await f.prepare(id,T0),b=await f.prepare(id,t);
    expect(a.capture.copyBytes()).toEqual(b.capture.copyBytes());
    const reached=deferred(),release=deferred();let held=false;const pids:number[]=[];
    const wrapped={connect:async()=>{
      const client=await f.pool.connect();pids.push((await client.query("select pg_backend_pid() pid")).rows[0].pid);
      return new Proxy(client,{get(target,key){
        if(key!=="query")return typeof target[key]==="function"?target[key].bind(target):target[key];
        return async(config:any)=>{
          if(/insert into health_snapshots/i.test(config.text)&&!held){held=true;reached.resolve();await release.promise;}
          return target.query(config);
        };
      }});
    }};
    const first=f.current(wrapped,a);await reached.promise;
    try {
      await expect(f.current(wrapped,b)).rejects.toMatchObject({phase:"current",outcome:"ROLLED_BACK",sqlState:"55P03"});
    } finally {release.resolve();}
    const winner=await first;
    const before=await f.saved(id);
    const next=await f.current(f.pool,b); // Explicit new operation; no automatic retry.
    expect(new Set(pids).size).toBe(2);expect(winner.resultKind).toBe("STORED");
    expect(next.resultKind).toBe(t===T0?"STORED":"LIVE_ONLY");
    expect(instantOf(next.calculatedAt)).toBe(t);expect(serviceConfidence(next)).toBe(t===T0?51:50);
    expect(await f.saved(id)).toEqual(before);
    receipts.push({case:"competing current clients",nextInstant:t,contender:"55P03 / ROLLED_BACK",
      winnerSelection:next.resultKind,actualOnConflictRace:false});
  });
  it("same-fingerprint LEGACY row is preserved and never certified as canonical reuse",async()=>{
    const id=await f.bike(),prepared=await f.prepare(id,T0),legacy=randomUUID();
    await f.query(`insert into health_snapshots(id,motorcycle_id,ownership_epoch,ownership_started_at,
      calculation_version,identity_format,input_fingerprint,calculated_at,overall_score,overall_status,evidence_coverage,confidence)
      values($1,$2,$3,$4,'9.0.0','LEGACY',$5,$6,null,'INSUFFICIENT_EVIDENCE',0,0)`,
      [legacy,id,prepared.capture.epoch,prepared.capture.ownershipStartedAt,prepared.capture.digest,new Date(T0)]);
    for(const category of categories)await f.query(`insert into health_category_results
      (id,snapshot_id,category_id,score,status,confidence,evidence_coverage,evidence_count)
      values($1,$2,$3,null,'INSUFFICIENT_EVIDENCE',0,0,0)`,[randomUUID(),legacy,category]);
    const before=await f.saved(id);
    const current=await f.current(f.pool,prepared);
    expect(current.resultKind).toBe("STORED");
    expect(current).not.toHaveProperty("inputFingerprint");expect(current).not.toHaveProperty("id");
    const after=await f.saved(id);
    const canonical=after.roots.filter((r:any)=>r.identity_format==="health-v9-option-b-1");
    expect(canonical).toHaveLength(1);
    expect(canonical[0].id).not.toBe(legacy);
    expect(canonical[0].input_fingerprint).toBe(prepared.capture.digest);
    expect(after.roots.filter((r:any)=>r.id===legacy)).toEqual(before.roots);
    expect(after.categories.filter((r:any)=>r.snapshot_id===legacy)).toEqual(before.categories);
    expect(await f.counts(id)).toEqual({roots:2,categories:20});
    expect((await f.runtime.readOwnedHealthHistory(f.pool,id,f.owner)).snapshots).toHaveLength(2);
    receipts.push({case:"synthetic legacy compatibility",fingerprintCollision:true,legacyUnchanged:true,noBridge:true});
  });
  it("profile-only revision preserves history while a UTC bucket edge creates a separate snapshot",async()=>{
    const id=await f.bike();await f.service(id);
    const edge=Math.ceil(T0/900000)*900000;
    f.clock.mockReturnValue(edge-1);
    const stored=await f.runtime.calculateOwnedHealth(f.pool,id,f.owner,{}),before=await f.saved(id);
    await f.query("update motorcycles set nickname='Native profile only',revision=revision+1 where id=$1",[id]);
    expect(await f.runtime.calculateOwnedHealth(f.pool,id,f.owner,{})).toEqual(stored);
    expect(await f.saved(id)).toEqual(before);
    f.clock.mockReturnValue(edge);
    const next=await f.runtime.calculateOwnedHealth(f.pool,id,f.owner,{});
    expect(next.resultKind).toBe("STORED");expect(instantOf(next.calculatedAt)).toBe(edge);
    const after=await f.saved(id);
    const newRows=after.roots.filter((r:any)=>r.id!==before.roots[0].id);
    expect(newRows).toHaveLength(1);
    expect(newRows[0].input_fingerprint).not.toBe(before.roots[0].input_fingerprint);
    expect(after.roots.filter((r:any)=>r.id===before.roots[0].id)).toEqual(before.roots);
    expect(after.categories.filter((r:any)=>r.snapshot_id===before.roots[0].id)).toEqual(before.categories);
    expect(await f.counts(id)).toEqual({roots:2,categories:20});
    receipts.push({case:"profile and bucket edge",profileDidNotInvalidate:true,oldRowsUnchanged:true});
  });
  it("real component replacement retains original Health rows without promoting owner evidence",async()=>{
    const id=await f.bike();await f.service(id);
    const original=await f.runtime.calculateOwnedHealth(f.pool,id,f.owner,{}),before=await f.saved(id);
    await f.query(`insert into component_types(id,type_key,display_name)
      values('extended-filter','extended.filter','Native replacement filter')`);
    const component={componentTypeId:"extended-filter",slotKey:"oil-filter",brand:"Fixture",
      partNumber:"OF-1",oemClassification:"UNKNOWN",fitmentStatus:"UNCONFIRMED",
      fitmentProvenance:"OWNER_REPORTED",source:"Owner supplied"};
    const staged=await f.call("POST",`/motorcycles/${id}/components`,{operationId:randomUUID(),component});
    expect(staged.status).toBe(201);expect(staged.body.state).toBe("STAGED");
    const installed=await f.call("POST",`/motorcycles/${id}/components/${staged.body.id}/activate`,{
      operationId:randomUUID(),expectedRevision:staged.body.revision,mileage:0});
    expect(installed.status,JSON.stringify(installed.body)).toBe(200);expect(installed.body.state).toBe("CURRENT");
    const replaced=await f.call("POST",`/motorcycles/${id}/components/${staged.body.id}/replace`,{
      operationId:randomUUID(),expectedRevision:installed.body.revision,
      component:{...component,partNumber:"OF-2"}});
    expect(replaced.status,JSON.stringify(replaced.body)).toBe(200);
    expect(replaced.body.removedComponent.state).toBe("REMOVED");
    expect(replaced.body.component.state).toBe("CURRENT");
    expect(replaced.body.component.provenance).toBe("OWNER_REPORTED");
    const current=await f.runtime.calculateOwnedHealth(f.pool,id,f.owner,{});
    expect(current.categories).toEqual(original.categories);
    const after=await f.saved(id);
    expect(after.roots.filter((r:any)=>r.id===before.roots[0].id)).toEqual(before.roots);
    expect(after.categories.filter((r:any)=>r.snapshot_id===before.roots[0].id)).toEqual(before.categories);
    receipts.push({case:"actual component replacement",oldRowsUnchanged:true,currentCategoriesUnchanged:true,
      componentProvenance:"OWNER_REPORTED",fingerprintInvarianceNotAssumed:true});
  });
  it.each(["DROP","DELAY"] as const)("native TCP %s of current COMMIT ACK yields UNKNOWN, no success and bounded disposal",async(mode)=>{
    const id=await f.bike();await f.service(id);
    const relay=await terminalRelay(f.fixture.databaseUrl,"COMMIT",2,mode);
    f.cleanups.push(relay.close);
    const start=performance.now();
    const phases=tracePhases();
    const receipt:any={case:`native wire ${mode} COMMIT ACK`,evidence:relay.evidence,phases,providerQualified:false};
    receipts.push(receipt);
    await expect(f.runtime.calculateOwnedHealth(relay.pool as any,id,f.owner,{}))
      .rejects.toMatchObject({phase:"current",operation:"COMMIT",outcome:"UNKNOWN"});
    receipt.settledAt=performance.now();receipt.durationMs=receipt.settledAt-start;
    receipt.timing=relayTiming(relay,phases,receipt.settledAt);
    expect(relay.evidence.targetReached).toBe(true);expect(relay.evidence.terminalCommands).toBe(2);
    expect(relay.evidence.releases.map(r=>r.destroy)).toEqual([false,true]);
    const pid=relay.evidence.releases.at(-1)!.pid;await f.backendGone(pid);
    expect(relay.evidence.poolErrors).toEqual([]);
    expect(await f.counts(id)).toEqual({roots:1,categories:10}); // Native COMMIT happened; ACK withheld on wire.
    if(mode==="DELAY") {
      await delay(700);expect(relay.evidence.lateAttempted).toBe(true);
      expect(relay.evidence.lateDestinationDestroyed).toBe(true);
    }
    receipt.rowsCommitted=true;receipt.backendGone=true;
  });
  it("native lost ROLLBACK ACK reports UNKNOWN and destroys the backend without retry",async()=>{
    const id=await f.bike(),relay=await terminalRelay(f.fixture.databaseUrl,"ROLLBACK",1,"DROP");
    f.cleanups.push(relay.close);let reached=false;
    const receipt:any={case:"native lost ROLLBACK ACK",evidence:relay.evidence};receipts.push(receipt);
    await expect(f.executor.ownedHealthPhase(relay.pool as any,"history",f.runtime.healthScope(f.owner,id,{}),async cap=>{
      await cap.history();reached=true;throw Error("Intentional native body failure");
    })).rejects.toMatchObject({operation:"BODY",outcome:"UNKNOWN",cause:{message:"Intentional native body failure"}});
    expect(reached).toBe(true);expect(relay.evidence.targetReached).toBe(true);
    expect(relay.evidence.terminalCommands).toBe(1);expect(relay.evidence.releases.map(r=>r.destroy)).toEqual([true]);
    await f.backendGone(relay.evidence.releases[0].pid);
    expect(relay.evidence.poolErrors).toEqual([]);
    expect(await f.counts(id)).toEqual({roots:0,categories:0});
    receipt.noRetry=true;receipt.backendGone=true;
  });
  it("late acquisition of a real native client is NOT_STARTED and the late backend is destroyed",async()=>{
    const id=await f.bike();let pid=0,released=false;
    const receipt:any={case:"late native acquisition",seam:"adapter holds a checked-out client before returning it"};
    receipts.push(receipt);
    const wrapped={connect:async()=>{
      const client=await f.pool.connect();pid=(await client.query("select pg_backend_pid() pid")).rows[0].pid;
      await delay(1200);
      return new Proxy(client,{get(target,key){
        if(key==="release")return (destroy:boolean)=>{expect(destroy).toBe(true);released=true;target.release(destroy);};
        return typeof target[key]==="function"?target[key].bind(target):target[key];
      }});
    }};
    const start=performance.now();
    await expect(f.runtime.calculateOwnedHealth(wrapped as any,id,f.owner,{}))
      .rejects.toMatchObject({outcome:"NOT_STARTED",operation:"ACQUIRE"});
    expect(performance.now()-start).toBeLessThan(1500);
    await delay(300);expect(released).toBe(true);await f.backendGone(pid);
    expect(await f.counts(id)).toEqual({roots:0,categories:0});
    receipt.backendDestroyed=true;receipt.noHealthWrites=true;
  });
  it("N1: unfaulted native relay control retains exact DTO and complete snapshot",async()=>{
    const id=await f.bike();await f.service(id);
    const relay=await terminalRelay(f.fixture.databaseUrl,"COMMIT",2,"PASS");f.cleanups.push(relay.close);
    const phases=tracePhases(),receipt:any={case:"unfaulted relay control",evidence:relay.evidence,phases};receipts.push(receipt);
    const dto=await f.runtime.calculateOwnedHealth(relay.pool as any,id,f.owner,{});
    expect(dto.resultKind).toBe("STORED");expect(instantOf(dto.calculatedAt)).toBe(T0);
    expect(serviceConfidence(dto)).toBe(51);expect(dto.categories).toHaveLength(10);
    expect(await f.counts(id)).toEqual({roots:1,categories:10});
    expect(relay.evidence.releases.map(r=>r.destroy)).toEqual([false,false]);
    expect(relay.evidence.poolErrors).toEqual([]);
    receipt.timing=relayTiming(relay,phases,performance.now());
  });
  it("N6: native backend termination during owned history body has no later SQL or writes",async()=>{
    const id=await f.bike(),before=await f.saved(id);let pid=0,terminated=false;
    const operations:string[]=[],releases:boolean[]=[];
    const receipt:any={case:"native active-body termination",operations,releases};receipts.push(receipt);
    const wrapped={connect:async()=>{
      const client=await f.pool.connect();pid=(await client.query("select pg_backend_pid() pid")).rows[0].pid;
      return new Proxy(client,{get(target,key){
        if(key==="release")return (destroy:boolean)=>{releases.push(destroy);target.release(destroy);};
        if(key==="query")return async(config:any)=>{
          operations.push(config.text);
          const result=target.query(config);
          // Observe rejection immediately while the independent actor terminates.
          void result.catch(()=>{});
          if(/from health_snapshots/i.test(config.text)&&!terminated){
            terminated=true;expect((await f.query("select pg_terminate_backend($1) stopped",[pid]))[0].stopped).toBe(true);
            await delay(30);
          }
          return result;
        };
        return typeof target[key]==="function"?target[key].bind(target):target[key];
      }});
    }};
    await expect(f.runtime.readOwnedHealthHistory(wrapped as any,id,f.owner))
      .rejects.toMatchObject({outcome:"UNKNOWN",operation:"BODY"});
    expect(terminated).toBe(true);expect(releases).toEqual([true]);
    expect(operations).not.toContain("COMMIT");expect(operations).not.toContain("ROLLBACK");
    await f.backendGone(pid);expect(await f.saved(id)).toEqual(before);
    receipt.backendGone=true;receipt.historyUnchanged=true;
  });
  it("N7: native COMMIT accepted before pre-delivery event remains COMMITTED with no DTO",async()=>{
    const id=await f.bike();await f.service(id);const p=await f.prepare(id,T0);
    const fault=Error("controlled real-client pre-delivery event");let pid=0,acked=false,injected=false;
    const releases:boolean[]=[];
    const receipt:any={case:"native accepted ACK plus controlled client event",releases};receipts.push(receipt);
    const wrapped={connect:async()=>{
      const client=await f.pool.connect();pid=(await client.query("select pg_backend_pid() pid")).rows[0].pid;
      f.clock.mockImplementation(()=>{
        if(acked&&!injected){injected=true;client.emit("error",fault);}
        return T0;
      });
      return new Proxy(client,{get(target,key){
        if(key==="release")return (destroy:boolean)=>{releases.push(destroy);target.release(destroy);};
        if(key==="query")return async(config:any)=>{
          const result=await target.query(config);if(config.text==="COMMIT")acked=true;return result;
        };
        return typeof target[key]==="function"?target[key].bind(target):target[key];
      }});
    }};
    await expect(f.current(wrapped,p)).rejects.toMatchObject({outcome:"COMMITTED",operation:"COMMIT",cause:fault});
    expect(acked).toBe(true);expect(injected).toBe(true);expect(releases).toEqual([true]);
    await f.backendGone(pid);expect(await f.counts(id)).toEqual({roots:1,categories:10});
    receipt.backendGone=true;receipt.rowsCommitted=true;
  });
  it("N8/N10: pending real pool reuse leaves no old Health listener or duplicate release",async()=>{
    const id=await f.bike(),p=await f.prepare(id,T0),clients:any[]=[],counts:number[]=[];
    const receipt:any={case:"native reuse",releases:counts,pendingReached:false};receipts.push(receipt);
    const require=createRequire(new URL("../../lib/db/package.json",import.meta.url)),{Pool}=require("pg");
    const privatePool=new Pool({connectionString:f.fixture.databaseUrl,max:1});
    f.cleanups.push(()=>privatePool.end()); // Fixture-only capacity, no shared pool policy.
    const pending=deferred(),release=deferred();let stale!:Function,held=false;
    const wrapped={connect:async()=>{
      const client=await privatePool.connect();clients.push(client);
      return new Proxy(client,{get(target,key){
        if(key==="release")return (destroy:boolean)=>{
          expect(destroy).toBe(false);counts.push(1);target.release(destroy);
          // Still inside handoff: the old observer MUST remain through release.
          expect(target.listeners("error").filter(l=>l.name==="healthClientError")).toHaveLength(1);
        };
        if(key==="query")return async(config:any)=>{
          if(config.text==="BEGIN"&&held)stale(Error("late old-lease callback"));
          if(config.text==="COMMIT"&&!held){
            held=true;stale=target.listeners("error").find(l=>l.name==="healthClientError")!;
            pending.resolve();await release.promise;
          }
          return target.query(config);
        };
        return typeof target[key]==="function"?target[key].bind(target):target[key];
      }});
    }};
    const first=f.current(wrapped,p);void first.catch(()=>{});
    await Promise.race([pending.promise,first.then(()=>{throw Error("Native handoff target missed");})]);
    // Actual nativePool pending HEALTH checkout; explicit operation, not retry.
    const successor=f.current(wrapped,p);void successor.catch(()=>{});
    try {
      await delay(0);expect(privatePool.waitingCount).toBe(1);receipt.pendingReached=true;release.resolve();
      const results=await Promise.all([first,successor]);
      for(const result of results)expect(result.resultKind).toBe("STORED");
    } finally {release.resolve();await Promise.allSettled([first,successor]);}
    for(const client of clients)expect(client.listeners("error").filter(l=>l.name==="healthClientError")).toHaveLength(0);
    for(let i=0;i<2;i++)expect((await f.current(wrapped,p)).resultKind).toBe("STORED");
    expect(counts).toHaveLength(4);expect(await f.counts(id)).toEqual({roots:1,categories:10});
    Object.assign(receipt,{operations:4,healthListenerLeaks:0,automaticRetry:false,
      distinctBackendCount:new Set(clients.map(c=>c.processID)).size});
  });
  it("N9: post-release idle fault is recorded separately, not production pool qualification",async()=>{
    const id=await f.bike();await f.service(id);
    const relay=await terminalRelay(f.fixture.databaseUrl,"COMMIT",2,"PASS");f.cleanups.push(relay.close);
    const dto=await f.runtime.calculateOwnedHealth(relay.pool as any,id,f.owner,{});
    const before=await f.saved(id),pid=relay.evidence.releases.at(-1)!.pid;
    const receipt:any={case:"private idle-pool diagnostic",evidence:relay.evidence,
      productionIdlePolicy:"EXCLUDED / NOT QUALIFIED"};receipts.push(receipt);
    expect((await f.query("select pg_terminate_backend($1) stopped",[pid]))[0].stopped).toBe(true);
    for(let i=0;i<50&&!relay.evidence.poolErrors.length;i++)await delay(20);
    expect(relay.evidence.poolErrors).toHaveLength(1);
    expect(dto.resultKind).toBe("STORED");expect(await f.saved(id)).toEqual(before);
    await f.backendGone(pid);receipt.backendGone=true;
  });
  it("native subprocess control: owned COMMIT wire loss does not terminate a standalone worker",async()=>{
    const id=await f.bike();await f.service(id);
    const relay=await terminalRelay(f.fixture.databaseUrl,"COMMIT",2,"DROP");f.cleanups.push(relay.close);
    const scratch=await mkdtemp(join(tmpdir(),"leased-native-worker-"));
    f.cleanups.push(()=>rm(scratch,{recursive:true,force:true}));
    const root=new URL("../../",import.meta.url).pathname,candidate=root+"docs/health-v9-final-temporal-implementation/b/";
    // Disposable Node loader preserves original source URLs/package-local require.
    // It reproduces the existing native alias map; no Main output or tracked helper.
    const aliases={
      "@workspace/db/schema":candidate+"lib/db/src/schema/rahal.ts",
      "@workspace/db":root+"docs/health-v9-native-qualification/db-adapter.ts",
      "drizzle-orm":root+"lib/db/node_modules/drizzle-orm/index.js",
      "drizzle-zod":root+"lib/db/node_modules/drizzle-zod/index.mjs",
      "zod/v4":root+"lib/db/node_modules/zod/v4/index.js",
    };
    const loader=join(scratch,"loader.mjs"),worker=join(scratch,"worker.mts");
    await writeFile(loader,`
      import {existsSync} from 'node:fs';import {fileURLToPath,pathToFileURL} from 'node:url';
      import {readFile} from 'node:fs/promises';import {createRequire} from 'node:module';
      const {transform}=createRequire(${JSON.stringify(new URL("../../artifacts/api-server/package.json",import.meta.url).href)})('esbuild');
      const aliases=${JSON.stringify(aliases)},drizzle=${JSON.stringify(root+"lib/db/node_modules/drizzle-orm/")};
      export async function resolve(s,c,next){
        let path=aliases[s]||(s.startsWith('drizzle-orm/')?drizzle+s.slice(12):undefined);
        if(path){if(!/\\.(js|mjs|ts)$/.test(path))path+='/index.js';return {url:pathToFileURL(path).href,shortCircuit:true};}
        try{return await next(s,c);}catch(e){
          if((s.startsWith('.')||s.startsWith('file:'))&&c.parentURL){
            const u=new URL(s,c.parentURL);
            for(const suffix of ['.ts','/index.ts'])if(existsSync(fileURLToPath(u)+suffix))
              return {url:u.href+suffix,shortCircuit:true};
          }throw e;
        }
      }
      export async function load(url,c,next){
        if(url.startsWith('file:')&&/\\.(ts|mts)$/.test(url)){
          const source=await readFile(new URL(url),'utf8');
          const result=await transform(source,{loader:'ts',format:'esm',target:'es2022',sourcefile:fileURLToPath(url)});
          return {format:'module',source:result.code,shortCircuit:true};
        }return next(url,c);
      }`);
    await writeFile(worker,`
      import {createRequire} from 'node:module';
      const chunks=[];for await(const c of process.stdin)chunks.push(c);
      const input=JSON.parse(Buffer.concat(chunks).toString()),url=new URL(input.databaseUrl);
      if(process.env.NODE_ENV!=='test'||url.hostname!=='127.0.0.1'||url.port!=='55444'||
        !/^\\/phase1_test_[a-z0-9_]+$/.test(url.pathname))throw Error('Worker target refused');
      const require=createRequire(${JSON.stringify(new URL("../../lib/db/package.json",import.meta.url).href)});
      const {Pool}=require('pg'),pool=new Pool({connectionString:input.relayUrl});
      const executor=await import(${JSON.stringify(pathToFileURL(candidate+"artifacts/api-server/src/lib/healthPhaseExecutor.ts").href)});
      const runtime=await import(${JSON.stringify(pathToFileURL(candidate+"artifacts/api-server/src/lib/healthRuntime.ts").href)});
      const database=await import(${JSON.stringify(pathToFileURL(root+"docs/health-v9-native-qualification/db-adapter.ts").href)});
      executor.installQualifiedHealthPolicy(input.policy,p=>p.qualificationId===input.policy.qualificationId);
      Date.now=()=>input.instant;
      const releases=[],wrapped={connect:async()=>{
        const client=await pool.connect();
        const pid=(await client.query('select pg_backend_pid() pid')).rows[0].pid;
        return new Proxy(client,{get(target,key){
          if(key==='release')return destroy=>{releases.push({pid,destroy});target.release(destroy);};
          return typeof target[key]==='function'?target[key].bind(target):target[key];
        }});
      }};
      let failure;
      try{await runtime.calculateOwnedHealth(wrapped,input.id,input.owner,{});throw Error('Unexpected DTO');}
      catch(error){failure={phase:error.phase,operation:error.operation,outcome:error.outcome};}
      await pool.end();await database.pool.end();
      if(failure.phase!=='current'||failure.operation!=='COMMIT'||failure.outcome!=='UNKNOWN')
        throw Error('Worker outcome mismatch: '+JSON.stringify(failure));
      console.log('LEASE_RECOVERY_WORKER '+JSON.stringify({failure,releases,globalExceptionHandler:false}));`);
    const relayUrl=new URL(f.fixture.databaseUrl);
    // The relay endpoint is exposed only for this verified private worker.
    relayUrl.port=String(relay.port);
    const receipt:any={case:"standalone native worker",evidence:relay.evidence};receipts.push(receipt);
    const result=await new Promise<{code:number|null;signal:string|null;stdout:string;stderr:string}>((resolve,reject)=>{
      const child=spawn(process.execPath,["--loader",loader,worker],{
        env:{NODE_ENV:"test",DATABASE_URL:f.fixture.databaseUrl},stdio:["pipe","pipe","pipe"]});
      let stdout="",stderr="";
      const timer=setTimeout(()=>{child.kill("SIGKILL");},15000); // Diagnostic worker bound only.
      child.stdout.on("data",c=>stdout+=c);child.stderr.on("data",c=>stderr+=c);
      child.once("error",error=>{clearTimeout(timer);reject(error);});
      child.once("close",(code,signal)=>{clearTimeout(timer);resolve({code,signal,stdout,stderr});});
      child.stdin.end(JSON.stringify({databaseUrl:f.fixture.databaseUrl,relayUrl:relayUrl.toString(),
        owner:f.owner,id,instant:T0,policy:f.executor.healthPolicy()}));
    });
    Object.assign(receipt,result);expect(result.code,result.stderr).toBe(0);expect(result.signal).toBeNull();
    const line=result.stdout.split("\n").find(s=>s.startsWith("LEASE_RECOVERY_WORKER "));
    expect(line).toBeDefined();const observed=JSON.parse(line!.slice("LEASE_RECOVERY_WORKER ".length));
    expect(observed.failure).toEqual({phase:"current",operation:"COMMIT",outcome:"UNKNOWN"});
    expect(observed.releases.map((r:any)=>r.destroy)).toEqual([false,true]);
    expect(relay.evidence.targetReached).toBe(true);expect(relay.evidence.poolErrors).toEqual([]);
    await f.backendGone(observed.releases[1].pid);
    expect(await f.counts(id)).toEqual({roots:1,categories:10});
    receipt.workerSurvivedOwnedFault=true;receipt.backendGone=true;receipt.rowsCommitted=true;
  });
});

// G11 is a separate, not-yet-executed qualification scope. The parent adapter
// supplies fixtures/observation only. Each worker imports the ACTUAL shared
// bootstrap by source URL; it neither creates a substitute subject Pool nor
// installs a test pool-error owner. Existing accepted test bodies stay intact.
function assertG11DisposableTarget(target:string|undefined,environment:string|undefined):void {
  let url:URL;
  try {
    if(!target)throw Error("Missing target");
    url=new URL(target);
  }catch{throw Error("G11 refuses an invalid disposable target");}
  // Exact allowlist, not a name-based production denylist. Reject query/fragment
  // overrides as well: pg connection-string parameters can override URL fields.
  if(environment!=="test"||!["postgres:","postgresql:"].includes(url.protocol)||
     url.hostname!=="127.0.0.1"||url.port!=="55444"||
     !/^\/phase1_test_[a-z0-9_]+$/.test(url.pathname)||url.search!==""||url.hash!=="")
    throw Error("G11 refuses a non-private disposable target");
}
const g11Requested=process.env.HEALTH_NATIVE_G11_QUALIFICATION==="approved";
// Module collection precedes execution of ALL registered beforeEach hooks,
// including the unchanged parent hook at line 43. Fail collection before that
// hook can create a database, migrate, or connect when G11 is requested.
if(g11Requested)assertG11DisposableTarget(process.env.DATABASE_URL,process.env.NODE_ENV);

type G11Mode = "idle" | "immediate-release" | "pending-reuse" | "repeated-late" |
  "diagnostic-controls" | "closed-stderr" | "non-health" | "health-settled" | "health-unknown";

async function g11BootstrapWorker(mode:G11Mode) {
  const root=new URL("../../",import.meta.url).pathname;
  const candidate=root+"docs/health-v9-final-temporal-implementation/b/";
  const bootstrap=root+"lib/db/src/index.ts";
  const {readFile}=await import("node:fs/promises");
  const sourceHash=createHash("sha256").update(await readFile(bootstrap)).digest("hex");
  const id=await f.bike();
  const baseline=await f.saved(id);
  const scratch=await mkdtemp(join(tmpdir(),"g11-real-bootstrap-"));
  f.cleanups.push(()=>rm(scratch,{recursive:true,force:true}));
  const loader=join(scratch,"loader.mjs"),worker=join(scratch,"worker.mjs");
  const aliases={
    "@workspace/db":bootstrap,
    "@workspace/db/schema":candidate+"lib/db/src/schema/rahal.ts",
    "drizzle-orm":root+"lib/db/node_modules/drizzle-orm/index.js",
    "drizzle-zod":root+"lib/db/node_modules/drizzle-zod/index.mjs",
    "zod/v4":root+"lib/db/node_modules/zod/v4/index.js",
  };
  const loaderSource=`
    import {existsSync} from 'node:fs';import {fileURLToPath,pathToFileURL} from 'node:url';
    import {readFile} from 'node:fs/promises';import {createRequire} from 'node:module';
    const {transform}=createRequire(${JSON.stringify(new URL("../../artifacts/api-server/package.json",import.meta.url).href)})('esbuild');
    const aliases=${JSON.stringify(aliases)},drizzle=${JSON.stringify(root+"lib/db/node_modules/drizzle-orm/")};
    export async function resolve(s,c,next){
      // Let Node select pg's real import/require export; never redirect ESM to CJS.
      const path=aliases[s]||(s.startsWith('drizzle-orm/')?drizzle+s.slice(12):undefined);
      if(path){
        const resolved=/\\.(js|mjs|ts)$/.test(path)?path:path+'/index.js';
        return {url:pathToFileURL(resolved).href,shortCircuit:true};
      }
      try{return await next(s,c);}catch(e){
        if((s.startsWith('.')||s.startsWith('file:'))&&c.parentURL){
          const u=new URL(s,c.parentURL);
          for(const suffix of ['.ts','/index.ts'])if(existsSync(fileURLToPath(u)+suffix))
            return {url:u.href+suffix,shortCircuit:true};
        }throw e;
      }
    }
    export async function load(url,c,next){
      if(url.startsWith('file:')&&/\\.ts$/.test(url)){
        const source=await readFile(new URL(url),'utf8');
        const result=await transform(source,{loader:'ts',format:'esm',target:'es2022',sourcefile:fileURLToPath(url)});
        return {format:'module',source:result.code,shortCircuit:true};
      }return next(url,c);
    }`;
  const workerSource=`
    import assert from 'node:assert/strict';
    import {createRequire,syncBuiltinESMExports} from 'node:module';
    import {createHook} from 'node:async_hooks';
    import {fstatSync,statSync,openSync,closeSync,constants as fsConstants} from 'node:fs';
    import {readFile} from 'node:fs/promises';
    import {createHash} from 'node:crypto';
    const chunks=[];for await(const chunk of process.stdin)chunks.push(chunk);
    const input=JSON.parse(Buffer.concat(chunks).toString());
    const assertG11DisposableTarget=${assertG11DisposableTarget.toString()};
    assertG11DisposableTarget(input.databaseUrl,process.env.NODE_ENV);
    if(process.env.DATABASE_URL!==input.databaseUrl)
      throw Error('G11 worker refuses non-private fixture');
    const bootstrapUrl=${JSON.stringify(pathToFileURL(bootstrap).href)};
    const bootstrapHash=createHash('sha256').update(await readFile(new URL(bootstrapUrl))).digest('hex');
    assert.equal(bootstrapHash,input.sourceHash);
    const database=await import(bootstrapUrl),{pool,db,poolIdleErrorDiagnostics:stats}=database;
    assert.equal((await import('@workspace/db')).pool,pool);
    assert.equal(db.$client,pool);
    assert.equal(pool.listenerCount('error'),1);
    assert.equal(pool.listeners('error')[0].name,'onSharedPoolIdleError');
    assert.equal(Object.isFrozen(stats),true);
    const keys=['observedPoolErrors','diagnosticWriteFailures','suppressedReentrantDiagnosticAttempts'];
    assert.deepEqual(Object.keys(stats),keys);
    for(const key of keys){
      const descriptor=Object.getOwnPropertyDescriptor(stats,key);
      assert.equal(typeof descriptor.get,'function');assert.equal(descriptor.set,undefined);
      assert.equal(Reflect.set(stats,key,-1),false);assert.equal(stats[key],0);
    }
    const counts=()=>Object.fromEntries(keys.map(key=>[key,stats[key]]));
    const receipt={mode:input.mode,bootstrapUrl,bootstrapHash,owner:'onSharedPoolIdleError',
      workerPid:process.pid,
      nativeCases:!['diagnostic-controls'].includes(input.mode),events:[],terminatedPids:[],
      acquiredPids:[],verifiedGonePids:[],intentionallyDestroyedPids:[],
      globalExceptionHandler:false,testPoolErrorOwner:false,terminalRelay:false,
      caseFailed:false,poolEnded:false,observerEnded:false,
      cleanup:{poolAttempted:false,poolCompleted:false,backendVerificationAttempted:false,
        backendVerificationCompleted:false,observerAttempted:false,observerCompleted:false,errors:[]}};
    const require=createRequire(${JSON.stringify(new URL("../../lib/db/package.json",import.meta.url).href)});
    const {Client}=require('pg'),observer=new Client({connectionString:input.databaseUrl});
    const diagnosticMode=input.mode==='closed-stderr';
    const allowedCodes=new Set(['ERR_ASSERTION','EBADF','EPIPE','EAGAIN','EWOULDBLOCK',
      'EINTR','EIO','ENOSPC','EINVAL','ECONNRESET','ECONNREFUSED','ETIMEDOUT']);
    // Data properties and allowlisted scalar values only; no message, stack,
    // Error/client retention, serialization, getter evaluation or SQL evidence.
    const safeFailure=error=>{
      const own=key=>{
        try{
          const descriptor=Object.getOwnPropertyDescriptor(error,key);
          return descriptor&&Object.hasOwn(descriptor,'value')?descriptor.value:undefined;
        }catch{return undefined;}
      };
      const code=own('code'),safeCode=allowedCodes.has(code)?code:null;
      const scalar=value=>value===null||typeof value==='boolean'||
        (typeof value==='number'&&Number.isFinite(value))||
        (diagnosticMode&&['available','unavailable','observation-failed',
          'character-device','socket','EBADF'].includes(value))?value:null;
      return {kind:safeCode==='ERR_ASSERTION'?'assertion':
        safeCode?'allowlisted-system-error':'unclassified',
        code:safeCode,expectedScalar:scalar(own('expected')),observedScalar:scalar(own('actual'))};
    };
    let currentStage='bootstrap-validated',lastCompletedStage='bootstrap-validated';
    const beforeStage=stage=>{
      currentStage=stage;
      if(diagnosticMode)receipt.diagnostic.stages.push({stage,boundary:'before'});
    };
    const afterStage=stage=>{
      lastCompletedStage=stage;
      if(diagnosticMode)receipt.diagnostic.stages.push({stage,boundary:'after'});
    };
    if(diagnosticMode)receipt.diagnostic={stages:[],descriptorSnapshots:[],nativeDispatches:[],
      subjectTcpAsyncIds:[],productionWriteDependencyReplaced:false,descriptorAlteredByObservation:false};
    const descriptorState=point=>{
      let observation;
      try{
        const stat=fstatSync(2);
        observation={point,state:'available',kind:stat.isSocket()?'socket':
          stat.isFIFO()?'pipe':stat.isFile()?'file':stat.isCharacterDevice()?'character-device':'other',
          device:stat.dev,inode:stat.ino,specialDevice:stat.rdev};
      }catch(error){
        const failure=safeFailure(error);
        observation={point,state:failure.code==='EBADF'?'unavailable':'observation-failed',
          code:failure.code};
      }
      receipt.diagnostic.descriptorSnapshots.push(observation);
      return observation;
    };
    let reservedDescriptor=null,reservedIdentity,subjectIdentity,unreleasedDiagnosticSubject;
    const assertReservedDescriptor=point=>{
      const observation=descriptorState(point);
      assert.equal(reservedDescriptor,2);
      assert.equal(observation.state,'available');
      assert.equal(observation.kind,'character-device');
      assert.equal(observation.device,reservedIdentity.device);
      assert.equal(observation.inode,reservedIdentity.inode);
      assert.equal(observation.specialDevice,reservedIdentity.specialDevice);
      return observation;
    };
    const assertUnavailableDescriptor=point=>{
      const observation=descriptorState(point);
      assert.equal(observation.state,'unavailable');
      assert.equal(observation.code,'EBADF');
      return observation;
    };
    const reserveDiagnosticDescriptor=()=>{
      beforeStage('harmless-descriptor-reservation');
      const nullDevice=statSync('/dev/null');
      assert.equal(nullDevice.isCharacterDevice(),true);
      reservedIdentity={fd:2,device:nullDevice.dev,inode:nullDevice.ino,specialDevice:nullDevice.rdev};
      // Hold fd 2 with a harmless sink BEFORE any subject socket allocation.
      // If a concurrent allocation wins the close/open gap, abort before pool
      // acquisition; never accept an arbitrary returned fd as the reservation.
      closeSync(2);
      reservedDescriptor=openSync('/dev/null',fsConstants.O_WRONLY|fsConstants.O_NOFOLLOW);
      assert.equal(reservedDescriptor,2);
      const reserved=fstatSync(reservedDescriptor);
      assert.equal(reserved.isCharacterDevice(),true);
      assert.equal(reserved.dev,nullDevice.dev);assert.equal(reserved.ino,nullDevice.ino);
      assert.equal(reserved.rdev,nullDevice.rdev);
      receipt.diagnostic.reservation={...reservedIdentity,kind:'character-device',source:'dev-null'};
      assertReservedDescriptor('reservation-established');
      afterStage('harmless-descriptor-reservation');
    };
    const verifySubjectDescriptor=(client,point)=>{
      // Node's established native socket fd is observed, not reassigned. Refuse
      // qualification if the runtime cannot expose a safe non-stdio descriptor.
      const fd=client.connection.stream._handle?.fd;
      assert.equal(Number.isSafeInteger(fd),true);
      assert.equal(fd>2,true);assert.notEqual(fd,2);
      const stat=fstatSync(fd);assert.equal(stat.isSocket(),true);
      const observation={point,fd,kind:'socket',device:stat.dev,inode:stat.ino};
      if(subjectIdentity){
        assert.equal(fd,subjectIdentity.fd);assert.equal(stat.dev,subjectIdentity.device);
        assert.equal(stat.ino,subjectIdentity.inode);
      }else subjectIdentity={...observation};
      (receipt.diagnostic.subjectDescriptorSnapshots??=[]).push(observation);
      return observation;
    };
    const closeReservationAfterVerifiedAcquisition=client=>{
      beforeStage('verified-reservation-close');
      assertReservedDescriptor('reservation-before-close');
      verifySubjectDescriptor(client,'subject-before-reservation-close');
      closeSync(reservedDescriptor);reservedDescriptor=null;
      assertUnavailableDescriptor('after-reservation-close');
      verifySubjectDescriptor(client,'subject-after-reservation-close');
      afterStage('verified-reservation-close');
    };
    let acquiringDiagnosticSubject=false,diagnosticFaultArmed=false,diagnosticHook;
    const dispatches=new Map();
    // Observe the native TCP callback before it dispatches the idle Pool error.
    // fstatSync does not open/duplicate/replace a descriptor. No error listener,
    // write wrapper, binding replacement or production-handler change is used.
    const enableDiagnosticObservation=()=>{
      diagnosticHook=createHook({
        init(id,type){
          if(acquiringDiagnosticSubject&&type==='TCPWRAP')receipt.diagnostic.subjectTcpAsyncIds.push(id);
        },
        before(id){
          if(!diagnosticFaultArmed||stats.observedPoolErrors!==0||
            !receipt.diagnostic.subjectTcpAsyncIds.includes(id))return;
          const entry={asyncId:id,beforeCounters:counts(),
            descriptor:descriptorState('before-native-idle-error-dispatch')};
          dispatches.set(id,entry);receipt.diagnostic.nativeDispatches.push(entry);
        },
        after(id){
          const entry=dispatches.get(id);if(!entry)return;
          dispatches.delete(id);entry.afterCounters=counts();
          entry.afterDescriptor=descriptorState('after-native-idle-error-dispatch');
          const errors=entry.afterCounters.observedPoolErrors-entry.beforeCounters.observedPoolErrors;
          const failures=entry.afterCounters.diagnosticWriteFailures-entry.beforeCounters.diagnosticWriteFailures;
          const suppressed=entry.afterCounters.suppressedReentrantDiagnosticAttempts-
            entry.beforeCounters.suppressedReentrantDiagnosticAttempts;
          entry.containsNativePoolError=errors===1;
          if(errors===1)receipt.diagnostic.writeOutcome={
            method:'unchanged-owner-counter-inference',poolErrorDelta:errors,
            diagnosticFailureDelta:failures,reentrancySuppressionDelta:suppressed,
            outcome:suppressed!==0?'indeterminate':failures===0?'successful-full-write':
              failures===1?'write-error-or-short-write':'indeterminate',
            // The unchanged owner counts both thrown and short writes. An OS
            // trace must distinguish those when failures===1; do not guess errno.
            errorCode:null,returnedBytes:failures===0&&suppressed===0?
              Buffer.byteLength('{"event":"DB_POOL_IDLE_ERROR","scope":"shared-db-pool"}\\n'):null};
        },
      });
      diagnosticHook.enable();
    };
    let observerConnected=false;
    const pidOf=async client=>(await client.query('select pg_backend_pid() pid')).rows[0].pid;
    const pause=()=>new Promise(resolve=>setTimeout(resolve,10));
    // Polling only; the parent uses the existing standalone-worker watchdog.
    // No provider/Health timing budget or progress guarantee is introduced.
    const until=async predicate=>{while(!await predicate())await pause();};
    const manifest=async()=>({
      roots:(await observer.query('select * from health_snapshots where motorcycle_id=$1 order by id',[input.id])).rows,
      categories:(await observer.query('select c.* from health_category_results c join health_snapshots s on s.id=c.snapshot_id where s.motorcycle_id=$1 order by c.id',[input.id])).rows,
    });
    const removed=new Set(),ended=new Set(),known=new WeakMap();
    // Inert acquisition evidence only, including ordinary and Health consumers.
    // No client-error listener or extra pool-error owner is installed.
    pool.on('acquire',client=>{
      const pid=client.processID;
      if(!Number.isSafeInteger(pid)||pid<=0){receipt.invalidAcquisition=true;return;}
      if(!receipt.acquiredPids.includes(pid))receipt.acquiredPids.push(pid);
      if(known.has(client))return;
      known.set(client,pid);
      client.once('end',()=>{ended.add(pid);receipt.events.push({event:'end',pid,at:performance.now()});});
    });
    pool.on('remove',client=>{const pid=known.get(client);if(pid!==undefined){
      removed.add(pid);receipt.events.push({event:'remove',pid,at:performance.now()});}});
    const tracked=async()=>{
      if(diagnosticMode)assertReservedDescriptor('reservation-before-subject-acquisition');
      beforeStage('subject-pool-acquisition');
      acquiringDiagnosticSubject=diagnosticMode;
      const client=await pool.connect();
      if(diagnosticMode)unreleasedDiagnosticSubject=client;
      acquiringDiagnosticSubject=false;
      if(diagnosticMode){
        assertReservedDescriptor('reservation-after-subject-acquisition');
        verifySubjectDescriptor(client,'subject-acquired-under-reservation');
      }
      afterStage('subject-pool-acquisition');beforeStage('subject-pid-query');
      const pid=await pidOf(client);
      afterStage('subject-pid-query');beforeStage('subject-acquisition-assertions');
      assert.equal(known.get(client),pid);assert.ok(receipt.acquiredPids.includes(pid));
      afterStage('subject-acquisition-assertions');
      return {client,pid};
    };
    const terminate=async pid=>{
      const ack=await observer.query('select pg_terminate_backend($1) terminated',[pid]);
      assert.equal(ack.rows[0].terminated,true);receipt.terminatedPids.push(pid);
    };
    const gone=async pid=>!(await observer.query('select 1 from pg_stat_activity where pid=$1',[pid])).rowCount;
    const idleFault=async(immediate=false)=>{
      const {client,pid}=await tracked(),before=stats.observedPoolErrors;
      // tracked() has completed a backend PID round trip and its independent
      // acquisition assertions while the harmless reservation still occupies 2.
      if(diagnosticMode)closeReservationAfterVerifiedAcquisition(client);
      if(immediate){
        const killing=terminate(pid);
        client.release();receipt.events.push({event:'release',pid,at:performance.now()});
        await killing;
      }else{
        beforeStage('subject-release');
        client.release();receipt.events.push({event:'release',pid,at:performance.now()});
        if(diagnosticMode)unreleasedDiagnosticSubject=undefined;
        afterStage('subject-release');beforeStage('released-idle-count-assertion');
        assert.equal(pool.idleCount,1);afterStage('released-idle-count-assertion');
        if(diagnosticMode){
          assertUnavailableDescriptor('before-native-fault-trigger');
          verifySubjectDescriptor(client,'released-subject-before-native-fault');
          diagnosticFaultArmed=true;
        }
        beforeStage('native-backend-termination');await terminate(pid);
        afterStage('native-backend-termination');
      }
      beforeStage('idle-error-observation');
      await until(()=>stats.observedPoolErrors===before+1&&removed.has(pid)&&ended.has(pid));
      afterStage('idle-error-observation');beforeStage('native-backend-disappearance');
      await until(()=>gone(pid));afterStage('native-backend-disappearance');
      beforeStage('empty-pool-total-assertion');assert.equal(pool.totalCount,0);
      afterStage('empty-pool-total-assertion');beforeStage('empty-pool-idle-assertion');
      assert.equal(pool.idleCount,0);afterStage('empty-pool-idle-assertion');
      return {client,pid};
    };
    try{
      beforeStage('observer-connection');
      await observer.connect();observerConnected=true;
      afterStage('observer-connection');
      if(input.mode==='diagnostic-controls'){
        // Controlled reporting failures/reentrancy, NOT native transport evidence.
        // The actual bootstrap/handler stays unchanged; only node:fs's diagnostic
        // dependency is controlled in this isolated child, then restored.
        const fs=require('node:fs'),original=fs.writeSync,calls=[];
        let behavior='normal',nested=false;
        const opaque=new Proxy({}, {get(){throw Error('Forbidden raw event inspection');}});
        fs.writeSync=(fd,record)=>{
          calls.push({fd,record});assert.equal(fd,2);
          assert.equal(record,'{"event":"DB_POOL_IDLE_ERROR","scope":"shared-db-pool"}\\n');
          if(behavior==='throw')throw Error('Private diagnostic failure sentinel');
          if(behavior==='short')return 0;
          if(behavior==='reentrant'&&!nested){nested=true;pool.emit('error',opaque,opaque);}
          return record.length;
        };
        syncBuiltinESMExports();
        try{
          for(const selected of ['normal','throw','short','reentrant']){
            behavior=selected;pool.emit('error',opaque,opaque);
          }
          assert.deepEqual(counts(),{observedPoolErrors:5,diagnosticWriteFailures:2,
            suppressedReentrantDiagnosticAttempts:1});
          assert.equal(calls.length,4);assert.equal(pool.totalCount,0);
          receipt.controlledDiagnostics={calls,notNativeTransport:true};
        }finally{fs.writeSync=original;syncBuiltinESMExports();}
      }else if(input.mode==='closed-stderr'){
        enableDiagnosticObservation();
        reserveDiagnosticDescriptor();
        await idleFault();
        beforeStage('unavailable-descriptor-through-dispatch-assertions');
        const nativeDispatches=receipt.diagnostic.nativeDispatches.filter(entry=>entry.containsNativePoolError);
        assert.equal(nativeDispatches.length,1);
        assert.equal(nativeDispatches[0].descriptor.state,'unavailable');
        assert.equal(nativeDispatches[0].descriptor.code,'EBADF');
        assert.equal(nativeDispatches[0].afterDescriptor.state,'unavailable');
        assert.equal(nativeDispatches[0].afterDescriptor.code,'EBADF');
        assertUnavailableDescriptor('after-native-diagnostic-attempt');
        afterStage('unavailable-descriptor-through-dispatch-assertions');
        beforeStage('diagnostic-failure-counter-assertion');
        assert.equal(stats.diagnosticWriteFailures,1);
        assert.deepEqual(counts(),{observedPoolErrors:1,diagnosticWriteFailures:1,
          suppressedReentrantDiagnosticAttempts:0});
        afterStage('diagnostic-failure-counter-assertion');
        receipt.closedDiagnosticDescriptor=true;
      }else if(input.mode==='pending-reuse'){
        const held=[];
        const destroyHeld=()=>{
          let failed=false;
          while(held.length){
            const entry=held.pop();receipt.intentionallyDestroyedPids.push(entry.pid);
            try{entry.client.release(true);}catch{
              failed=true;receipt.cleanup.errors.push('pending-held-release');
            }
          }
          if(failed)throw Error('G11 held-client disposal failed');
        };
        try{
          for(let i=0;i<pool.options.max;i++)held.push(await tracked());
          receipt.pendingAcquiredPids=held.map(entry=>entry.pid);
          receipt.pendingPoolCapacity=pool.options.max;
          assert.deepEqual(receipt.pendingAcquiredPids,receipt.acquiredPids);
          const target=held.pop(),pending=pool.connect();
          assert.equal(pool.waitingCount,1);
          target.client.release();const successor=await pending;
          assert.equal(successor,target.client);assert.equal(await pidOf(successor),target.pid);
          assert.equal(stats.observedPoolErrors,0);
          successor.release();
          destroyHeld();
          await until(()=>pool.totalCount===1&&pool.idleCount===1);
          await terminate(target.pid);
          await until(()=>stats.observedPoolErrors===1&&removed.has(target.pid)&&ended.has(target.pid));
          await until(()=>gone(target.pid));
          assert.equal(pool.totalCount,0);receipt.pendingHealthyReuseThenIdleFault=true;
        }finally{destroyHeld();}
      }else if(input.mode==='repeated-late'){
        const first=await idleFault();await idleFault();
        const before=counts();
        // Controlled late client delivery to the native detached guard, labelled
        // separately from the preceding two native backend terminations.
        first.client.emit('error',Error('Controlled late client delivery'));
        assert.deepEqual(counts(),before);assert.equal(stats.observedPoolErrors,2);
        receipt.controlledLateEvent=true;
      }else if(input.mode==='non-health'){
        assert.equal((await pool.query('select 1 value')).rows[0].value,1);
        const {sql}=await import('drizzle-orm');
        assert.equal((await db.execute(sql.raw('select 1 value'))).rows[0].value,1);
        await db.transaction(async tx=>assert.equal((await tx.execute(sql.raw('select 1 value'))).rows[0].value,1));
        await idleFault();receipt.ordinaryQueryAndTransaction=true;
      }else if(input.mode==='health-settled'||input.mode==='health-unknown'){
        const executor=await import(${JSON.stringify(pathToFileURL(candidate+"artifacts/api-server/src/lib/healthPhaseExecutor.ts").href)});
        const runtime=await import(${JSON.stringify(pathToFileURL(candidate+"artifacts/api-server/src/lib/healthRuntime.ts").href)});
        executor.installQualifiedHealthPolicy(input.policy,p=>p.qualificationId===input.policy.qualificationId);
        const originalNow=Date.now;Date.now=()=>input.instant;
        try{
          if(input.mode==='health-settled'){
            const dto=await runtime.calculateOwnedHealth(pool,input.id,input.owner,{});
            assert.ok(dto);const serialized=JSON.stringify(dto),before=await manifest();
            assert.equal(before.roots.length,1);assert.equal(before.categories.length,10);
            await idleFault();
            assert.equal(JSON.stringify(dto),serialized);assert.deepEqual(await manifest(),before);
            receipt.acknowledgedDtoAndHistoryUnchanged=true;
          }else{
            const scope=runtime.healthScope(input.owner,input.id,{},input.instant),before=await manifest();
            let leased;
            const remember=client=>{leased=client;};pool.on('acquire',remember);
            let failure;
            try{
              await executor.ownedHealthPhase(pool,'capture',scope,async()=>{
                assert.ok(leased);const pid=leased.processID;
                await terminate(pid);
                return new Promise(()=>{});
              });
              throw Error('Unexpected successful Health DTO');
            }catch(error){failure=error;}finally{pool.removeListener('acquire',remember);}
            assert.equal(failure?.outcome,'UNKNOWN');
            assert.equal(stats.observedPoolErrors,0);
            const beforeOutcome={phase:failure.phase,operation:failure.operation,outcome:failure.outcome};
            await idleFault();
            assert.deepEqual({phase:failure.phase,operation:failure.operation,outcome:failure.outcome},beforeOutcome);
            assert.deepEqual(await manifest(),before);
            receipt.unknownPreserved=beforeOutcome;receipt.successfulDto=false;
          }
        }finally{Date.now=originalNow;}
      }else{
        await idleFault(input.mode==='immediate-release');
      }
      if(input.mode!=='diagnostic-controls'&&input.mode!=='closed-stderr'){
        assert.equal(stats.diagnosticWriteFailures,0);
        assert.equal(stats.suppressedReentrantDiagnosticAttempts,0);
      }
      beforeStage('final-pool-owner-assertion');
      assert.equal(pool.listenerCount('error'),1);afterStage('final-pool-owner-assertion');
      beforeStage('final-acquisition-assertion');
      assert.notEqual(receipt.invalidAcquisition,true);
      afterStage('final-acquisition-assertion');beforeStage('final-counter-validity-assertion');
      for(const value of Object.values(counts()))assert.ok(Number.isSafeInteger(value)&&value>=0);
      afterStage('final-counter-validity-assertion');
      receipt.counts=counts();
    }catch(error){
      receipt.failure={stage:currentStage,lastCompletedStage,...safeFailure(error),counters:counts()};
      receipt.caseFailed=true;
    }finally{
      acquiringDiagnosticSubject=false;diagnosticFaultArmed=false;
      diagnosticHook?.disable();
      receipt.caseFinalCounters=counts();
      receipt.caseLastCompletedStage=lastCompletedStage;
      if(diagnosticMode&&unreleasedDiagnosticSubject){
        beforeStage('cleanup-unreleased-diagnostic-subject');
        try{
          // New descriptor precondition guards can fail while this sole lease
          // is active. Destroy that lease before awaiting native pool.end().
          unreleasedDiagnosticSubject.release(true);unreleasedDiagnosticSubject=undefined;
          afterStage('cleanup-unreleased-diagnostic-subject');
        }catch{receipt.cleanup.errors.push('unreleased-diagnostic-subject');}
      }
      beforeStage('cleanup-subject-pool');
      receipt.cleanup.poolAttempted=true;
      try{
        await pool.end();assert.equal(pool.ended,true);
        receipt.poolEnded=true;receipt.cleanup.poolCompleted=true;
        afterStage('cleanup-subject-pool');
      }catch{receipt.cleanup.errors.push('subject-pool-end');}
      beforeStage('cleanup-backend-verification');
      try{
        receipt.cleanup.backendVerificationAttempted=true;
        // A failed subject shutdown cannot lead to waiting on still-live subject
        // backends before independently attempting observer shutdown.
        assert.equal(receipt.cleanup.poolCompleted,true);
        assert.equal(observerConnected,true);
        for(const pid of receipt.acquiredPids){
          try{
            await until(()=>gone(pid));receipt.verifiedGonePids.push(pid);
          }catch{receipt.cleanup.errors.push('backend-disappearance');}
        }
        assert.deepEqual(receipt.verifiedGonePids,receipt.acquiredPids);
        receipt.cleanup.backendVerificationCompleted=true;
        afterStage('cleanup-backend-verification');
      }catch{receipt.cleanup.errors.push('backend-verification');}
      finally{
        beforeStage('cleanup-observer');
        // Independently attempted even after Pool or backend-verification failure.
        receipt.cleanup.observerAttempted=true;
        try{
          await observer.end();receipt.observerEnded=true;
          receipt.cleanup.observerCompleted=true;
          afterStage('cleanup-observer');
        }catch{receipt.cleanup.errors.push('observer-end');}
      }
      if(diagnosticMode&&reservedDescriptor!==null){
        beforeStage('cleanup-harmless-reservation');
        try{
          // On a precondition failure, close only the descriptor returned by
          // our own open. Verify fd-2 identity before closing it a second time.
          if(reservedDescriptor===2&&reservedIdentity)assertReservedDescriptor('reservation-cleanup');
          closeSync(reservedDescriptor);reservedDescriptor=null;
          afterStage('cleanup-harmless-reservation');
        }catch{receipt.cleanup.errors.push('harmless-reservation-close');}
      }
      receipt.counts=counts();
      receipt.finalStage=currentStage;receipt.lastCompletedStage=lastCompletedStage;
    }
    console.log('G11_BOOTSTRAP_WORKER '+JSON.stringify(receipt));
    if(receipt.caseFailed||receipt.cleanup.errors.length||
       !receipt.cleanup.poolCompleted||!receipt.cleanup.backendVerificationCompleted||
       !receipt.cleanup.observerCompleted)process.exitCode=1;
  `;
  await writeFile(loader,loaderSource);await writeFile(worker,workerSource);
  const receipt:any={case:"G11 actual shared bootstrap",mode,sourceHash,classification:"IN_PROGRESS"};
  receipts.push(receipt);
  const result=await new Promise<{code:number|null;signal:string|null;stdout:string;stderr:string}>((resolve,reject)=>{
    // register() preserves the same loader without --loader's warning banner.
    // Stderr therefore has exactly one permitted class: fixed owner records.
    const registration="import {register} from 'node:module'; register("+
      JSON.stringify(pathToFileURL(loader).href)+","+JSON.stringify(pathToFileURL(root).href)+");";
    const child=spawn(process.execPath,["--import","data:text/javascript,"+encodeURIComponent(registration),worker],{
      env:{NODE_ENV:"test",DATABASE_URL:f.fixture.databaseUrl},stdio:["pipe","pipe","pipe"]});
    let stdout="",stderr="",watchdogExpired=false;
    // Same 15s standalone diagnostic watchdog as the existing worker, not
    // a production transport, acquisition, request or diagnostic-write budget.
    const timer=setTimeout(()=>{watchdogExpired=true;child.kill("SIGKILL");},15000);
    child.stdout.on("data",c=>stdout+=c);child.stderr.on("data",c=>stderr+=c);
    child.once("error",error=>{clearTimeout(timer);reject(error);});
    child.once("close",(code,signal)=>{
      clearTimeout(timer);receipt.watchdogExpired=watchdogExpired;resolve({code,signal,stdout,stderr});
    });
    child.stdin.on("error",error=>{receipt.stdinFailure=true;child.kill("SIGKILL");});
    child.stdin.end(JSON.stringify({mode,databaseUrl:f.fixture.databaseUrl,sourceHash,id,owner:f.owner,
      instant:T0,policy:f.executor.healthPolicy()}));
  });
  Object.assign(receipt,result);
  expect(result.code,result.stderr).toBe(0);expect(result.signal).toBeNull();
  expect(receipt.stdinFailure).not.toBe(true);expect(receipt.watchdogExpired).toBe(false);
  const marker="G11_BOOTSTRAP_WORKER ";
  const lines=result.stdout.split("\n").filter(line=>line.startsWith(marker));
  expect(lines).toHaveLength(1);
  const observed=JSON.parse(lines[0].slice(marker.length));receipt.observed=observed;
  expect(observed.bootstrapHash).toBe(sourceHash);expect(observed.poolEnded).toBe(true);
  expect(observed.observerEnded).toBe(true);expect(observed.testPoolErrorOwner).toBe(false);
  expect(observed.caseFailed).toBe(false);expect(observed.invalidAcquisition).not.toBe(true);
  expect(observed.cleanup).toEqual({poolAttempted:true,poolCompleted:true,
    backendVerificationAttempted:true,backendVerificationCompleted:true,
    observerAttempted:true,observerCompleted:true,errors:[]});
  const fixed='{"event":"DB_POOL_IDLE_ERROR","scope":"shared-db-pool"}';
  const expected=mode==="diagnostic-controls"||mode==="closed-stderr"?0:observed.counts.observedPoolErrors;
  receipt.stderrAccounting={allowedClass:"fixed-shared-pool-idle-error",expectedRecords:expected,
    completeMatch:result.stderr===(fixed+"\n").repeat(expected)};
  // Exact COMPLETE byte equality: no filtering, trimming, ignored blank lines,
  // loader notices, raw errors, client data, or unclassified trailing output.
  expect(result.stderr).toBe((fixed+"\n").repeat(expected));
  expect(new Set(observed.acquiredPids).size).toBe(observed.acquiredPids.length);
  expect(observed.verifiedGonePids).toEqual(observed.acquiredPids);
  for(const pid of [...observed.terminatedPids,...observed.intentionallyDestroyedPids])
    expect(observed.acquiredPids).toContain(pid);
  if(mode==="pending-reuse"){
    expect(observed.pendingAcquiredPids).toEqual(observed.acquiredPids);
    expect(observed.pendingAcquiredPids).toHaveLength(observed.pendingPoolCapacity);
    expect(observed.intentionallyDestroyedPids).toHaveLength(observed.pendingPoolCapacity-1);
  }
  for(const pid of observed.acquiredPids)await f.backendGone(pid);
  if(mode!=="health-settled")expect(await f.saved(id)).toEqual(baseline);
  else expect(await f.counts(id)).toEqual({roots:1,categories:10});
  expect(createHash("sha256").update(await readFile(bootstrap)).digest("hex")).toBe(sourceHash);
  receipt.classification="PASS";
}

// Opt-in registration keeps ordinary extended runs from starting this campaign.
// A future authorized run must explicitly set HEALTH_NATIVE_G11_QUALIFICATION=approved.
if(g11Requested)describe.sequential("G11 actual shared bootstrap qualification — execution requires separate approval",()=>{
  it("G11 native idle termination",()=>g11BootstrapWorker("idle"));
  it("G11 native immediate post-release fault",()=>g11BootstrapWorker("immediate-release"));
  it("G11 pending healthy reuse followed by native idle failure",()=>g11BootstrapWorker("pending-reuse"));
  it("G11 repeated native idle failures and controlled late client event",()=>g11BootstrapWorker("repeated-late"));
  it("G11 controlled sanitized diagnostics, throw, short write and reentrancy — not native transport",()=>g11BootstrapWorker("diagnostic-controls"));
  it("G11 native idle fault with unavailable diagnostic descriptor",()=>g11BootstrapWorker("closed-stderr"));
  it("G11 non-Health Pool and Drizzle consumers followed by idle failure",()=>g11BootstrapWorker("non-health"));
  it("G11 acknowledged Health DTO/history followed by unrelated idle failure",()=>g11BootstrapWorker("health-settled"));
  it("G11 UNKNOWN Health result followed by unrelated idle failure",()=>g11BootstrapWorker("health-unknown"));
});