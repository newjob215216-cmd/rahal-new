// Qualification-only adapter of the retained native fixture; no production patch.
const fs = require('node:fs');
const path = require('node:path');
const root = process.cwd();
let source = fs.readFileSync('.qualification/phase4n/runner.cjs', 'utf8');
function replaceOnce(from, to) {
  if (!source.includes(from) || source.indexOf(from) !== source.lastIndexOf(from)) {
    throw Error('Retained fixture adaptation mismatch');
  }
  source = source.replace(from, to);
}
const entry = `
import express from "express";
import {createHmac} from "node:crypto";
import {errorMonitor} from "node:events";
import {sql} from "drizzle-orm";
import router from ${JSON.stringify(path.join(root, 'artifacts/api-server/src/routes/sync.ts'))};
import {pool,runD1Transaction} from ${JSON.stringify(path.join(root, 'lib/db/src/index.ts'))};
const observed=[], identities=new WeakMap(), leases=new WeakMap(), seen=new WeakSet();
let identity=0,lease=0;
const account=()=>({total:pool.totalCount,idle:pool.idleCount,waiting:pool.waitingCount});
const log=(v)=>observed.push({us:Number(process.hrtime.bigint()/1000n),...v});
pool.on("acquire",c=>{
  if(!identities.has(c)) identities.set(c,++identity);
  leases.set(c,{id:++lease,released:false});
  log({event:"acquire",client:identities.get(c),pid:c.processID,lease:leases.get(c).id});
  if(!seen.has(c)){
    seen.add(c);
    // errorMonitor observes but does NOT handle/suppress an unhandled error.
    c.on(errorMonitor,e=>log({event:"active-error-monitor",client:identities.get(c),pid:c.processID,code:e.code}));
  }
});
pool.on("release",(e,c)=>{
  const l=leases.get(c);
  log({event:"release",client:identities.get(c),pid:c.processID,lease:l?.id,duplicate:!l||l.released,destructive:!!e});
  if(l) l.released=true;
});
pool.on("remove",c=>log({event:"remove",client:identities.get(c),pid:c.processID}));
async function borrow(){
  const c=await pool.connect();
  const r={client:identities.get(c),pid:c.processID,before:account()};
  try{r.result=(await c.query("SELECT 42 AS next_borrower_probe")).rows;}
  catch(e){r.error={code:e.code,message:e.message};}
  c.release();r.after=account();return r;
}
const input=()=>new Promise(r=>process.stdin.once("data",r));
async function fixtureMain(){
  const app=express();app.use(express.json());app.use(router);
  const server=app.listen(0,"127.0.0.1");await new Promise(r=>server.once("listening",r));
  async function request(op){
    const body={operationId:op,entityId:"native-bike",entityType:"motorcycle",operation:"update",clearEpoch:1,data:{nickname:"qualification"}};
    const r=await fetch("http://127.0.0.1:"+server.address().port+"/sync/mutate",{method:"POST",
      headers:{"Content-Type":"application/json","x-phase1-test-user":"native-owner-4n",
        "x-phase1-test-signature":createHmac("sha256","public-qualification-fixture").update("native-owner-4n").digest("hex")},
      body:JSON.stringify(body)});
    return {status:r.status,body:await r.json(),pool:account()};
  }
  let callbackCount=0;
  const success=await runD1Transaction(async tx=>{callbackCount++;return (await tx.execute(sql.raw("SELECT 7 AS ordinary_control"))).rows;});
  const successBorrower=await borrow();
  const sentinel=Symbol("ordinary callback rejection");
  let failureSame=false,failureCalls=0;
  try{await runD1Transaction(async tx=>{failureCalls++;await tx.execute(sql.raw("SELECT 8 AS failure_control"));throw sentinel;});}
  catch(e){failureSame=e===sentinel;}
  const failureBorrower=await borrow();
  const control=await request("n4n7-control");
  console.log(JSON.stringify({phase:"control",control,success,callbackCount,successBorrower,failureSame,failureCalls,failureBorrower,observed}));
  await input();
  let fatalCalls=0,fatalError;
  const removed=new Promise(r=>pool.once("remove",r));
  try{
    await runD1Transaction(async tx=>{
      fatalCalls++;
      try{
        await tx.execute(sql.raw("DO $$ BEGIN RAISE NOTICE 'phase4n7 pending barrier'; PERFORM pg_sleep(60); END $$"));
      }finally{log({event:"fatal-operation-settled"});}
    });
  }catch(e){fatalError={name:e.name,message:e.message,phase:e.phase,outcome:e.outcome,disposition:e.disposition,callbackOutcome:e.callbackOutcome};}
  await removed;
  const fatalBorrower=await borrow();
  console.log(JSON.stringify({phase:"fatal",fatalCalls,fatalError,fatalBorrower,pool:account(),observed}));
  await input();
  const removedFault=new Promise(r=>pool.once("remove",r));
  const fault=await request("n4n7-fault");
  await removedFault;
  const next=await pool.connect();
  const borrower={client:identities.get(next),pid:next.processID,poolCheckedOut:account()};
  try{borrower.result=(await next.query("SELECT 42 AS next_borrower_probe")).rows;}
  catch(e){borrower.error={code:e.code,message:e.message};}
  console.log(JSON.stringify({phase:"fault",fault,borrower,observed}));
  await input();
  next.release();await pool.end();
  console.log(JSON.stringify({phase:"shutdown",observed,pool:account()}));
  server.close(()=>process.exit(0));
}
fixtureMain().catch(e=>{console.error(e.stack);process.exit(1)});
`;
const start = source.indexOf('  const entry = `');
const end = source.indexOf('  await esbuild.build', start);
if (start < 0 || end < start) throw Error('Missing retained entry boundary');
source = source.slice(0, start) + '  const entry = ' + JSON.stringify(entry) + ';\n' + source.slice(end);
replaceOnce("fs.mkdtempSync('/tmp/phase4n-')", "fs.mkdtempSync('/tmp/phase4n7-')");
replaceOnce("let mode = 'control', injected = false", "let fatalInjected = false; let mode = 'control', injected = false");
replaceOnce("      front.write(frame);", `      if (type === 'N' && mode === 'fatal' && !fatalInjected) {
        fatalInjected = true;
        event({connection:id,pid:backendPid,nativePendingNotice:true});
        // A genuine server Notice precedes pg_sleep in the same pending command.
        // Native backend termination, not a fabricated pg client error.
        admin.query('SELECT pg_terminate_backend($1) AS terminated',[backendPid])
          .then(r=>event({nativeTermination:r.rows,pid:backendPid}))
          .catch(e=>{event({terminationFailure:e.message});front.destroy();});
      }
      front.write(frame);`);
replaceOnce("            stage = 1; mode = 'rollback-error'; child.stdin.write('fault\\n');", `            if(record.callbackCount!==1 || record.success?.[0]?.ordinary_control!==7 ||
              record.failureCalls!==1 || !record.failureSame ||
              record.successBorrower.error || record.failureBorrower.error ||
              record.observed.some(e=>e.event==='release'&&(e.duplicate||e.destructive))) throw Error('A/B control failed');
            stage = 1; mode = 'fatal'; child.stdin.write('fatal\\n');`);
replaceOnce("          } else if (record.phase === 'fault') {", `          } else if (record.phase === 'fatal') {
            const state=(await admin.query("select pid,state,query from pg_stat_activity where datname=current_database() and pid<>pg_backend_pid()")).rows;
            const killed=events.find(e=>e.nativePendingNotice)?.pid;
            const settled=record.observed.find(e=>e.event==='fatal-operation-settled');
            const released=record.observed.find(e=>e.event==='release'&&e.pid===killed&&e.destructive);
            const monitored=record.observed.some(e=>e.event==='active-error-monitor'&&e.pid===killed);
            event({independentFatal:{...record,state,killed}});
            if(!fatalInjected || record.fatalCalls!==1 || record.fatalError?.name!=='D1TransactionInfrastructureError' ||
              !settled || !released || released.us<settled.us || !monitored ||
              record.fatalBorrower.error || record.fatalBorrower.pid===killed ||
              state.some(s=>s.pid===killed) || record.observed.some(e=>e.duplicate)) throw Error('fatal accounting not established');
            mode='rollback-error';child.stdin.write('fault\\n');
          } else if (record.phase === 'fault') {`);
replaceOnce(`            if (!injected || record.fault.status !== 503 || record.borrower.error?.code !== '25P02' ||
                !state.some(s => s.pid === record.borrower.pid && s.state === 'idle in transaction (aborted)')) throw Error('fault not established');`,
`            const faultEvent=events.find(e=>e.fault==='one ROLLBACK frame replaced');
            const originalPid=faultEvent?.pid;
            const release=record.observed.find(e=>e.event==='release'&&e.pid===originalPid&&e.destructive);
            const nativeError=events.some(e=>e.mode==='rollback-error'&&e.pid===originalPid&&e.errorCode==='22012');
            const aborted=events.some(e=>e.mode==='rollback-error'&&e.pid===originalPid&&e.ready==='E');
            const inserted=events.some(e=>e.mode==='rollback-error'&&e.pid===originalPid&&e.tag==='INSERT 0 1');
            const removed=record.observed.some(e=>e.event==='remove'&&e.pid===originalPid);
            if (!injected || !nativeError || !aborted || !inserted || !release || !removed ||
              record.fault.status!==503 || record.borrower.error || record.borrower.result?.[0]?.next_borrower_probe!==42 ||
              record.borrower.pid===originalPid || state.some(s=>s.pid===originalPid) ||
              after.receipts!==0 || after.owner_states!==0 || record.observed.some(e=>e.duplicate) ||
              record.borrower.poolCheckedOut.total!==1 || record.borrower.poolCheckedOut.idle!==0 ||
              record.borrower.poolCheckedOut.waiting!==0) throw Error('corrected fault/accounting not established');`);
replaceOnce("main().catch(e => { console.error(e.stack); process.exitCode = 1; })",
  "main().catch(e => { fs.writeFileSync(`${dir}/failure.json`,JSON.stringify({error:e.stack,events},null,2)); console.error(e.stack); process.exitCode = 1; })");
// Execute only the disposable fixture. Application source is bundled unchanged.
new Function('require', source)(require);
