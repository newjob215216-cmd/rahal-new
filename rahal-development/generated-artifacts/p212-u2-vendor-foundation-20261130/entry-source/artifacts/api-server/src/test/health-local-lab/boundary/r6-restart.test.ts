// Independent controller/observer. Health code executes in separately spawned
// issuer Node processes, not in this controller's adapter or callback.
import {it,expect} from "vitest";
import fs from "node:fs";
import net from "node:net";
import path from "node:path";
import {spawn,type ChildProcess} from "node:child_process";
import {createRequire} from "node:module";
import {fileURLToPath} from "node:url";
import * as lab from "../h4-local.fixture";
import {channel,type Message} from "../r6-restart/channel";
const require=createRequire(import.meta.url);
const here=path.dirname(fileURLToPath(import.meta.url));
const root=path.resolve(here,"../../../../../..");
const c=JSON.parse(fs.readFileSync(process.env.RAHAL_H4_LOCAL_CONFIG!,"utf8"));
const control=path.join(c.host,"restart-control.sock");
let serial=0;
function record(event:string,facts:any={}){
 const receipt={order:++serial,ns:process.hrtime.bigint().toString(),event,...facts};
 console.log("R6_RESTART",JSON.stringify(receipt));return receipt;
}
const delay=()=>new Promise(r=>setTimeout(r,10));
async function until(check:()=>boolean|Promise<boolean>,label:string){
 for(let n=0;n<1500;n++){if(await check())return;await delay();}
 throw Error("BLOCKED: "+label);
}
type Issuer={child:ChildProcess;closed:boolean;status:number|null;signal:NodeJS.Signals|null;output:string;mode:string};
it("R6 real issuer process termination and separate restart preserve UNKNOWN and immutable winner recovery",async()=>{
 const issuers:Issuer[]=[],sockets=new Set<net.Socket>(),messages:Message[]=[];
 const senders=new Map<number,ReturnType<typeof channel>>();
 let replay:any,started=false;
 const server=net.createServer(socket=>{
  sockets.add(socket);socket.on("close",()=>sockets.delete(socket));
  const send=channel(socket,m=>{
   messages.push({...m,privateReplay:undefined});
   senders.set(m.pid,send);
   if(m.privateReplay){if(replay)throw Error("Unexpected second authority envelope");replay=m.privateReplay;}
   record("ISSUER_MESSAGE",{issuerPid:m.pid,issuerNs:m.ns,type:m.type,data:m.data,
    ...(m.privateReplay?{privateAuthorityRetainedInMemory:true}:{})});
  });
  socket.on("error",e=>record("CONTROL_CHANNEL_ERROR",{name:e.name}));
 });
 function launch(mode:string){
  const config=path.resolve(here,"../r6-restart/issuer.config.ts");
  const args=[require.resolve("vitest/vitest.mjs"),"run",
   "--config",config,"--no-cache","--reporter=verbose"];
  const env:any={NODE_ENV:"test",RAHAL_H4_LOCAL_CONFIG:process.env.RAHAL_H4_LOCAL_CONFIG,R6_RESTART_MODE:mode};
  for(const k of ["PATH","HOME","LANG","LOCALE_ARCHIVE","TMPDIR"])if(process.env[k])env[k]=process.env[k];
  const child=spawn(process.execPath,args,{cwd:root,env,stdio:["ignore","pipe","pipe"],detached:true});
  const x:Issuer={child,closed:false,status:null,signal:null,output:"",mode};issuers.push(x);
  record("PROCESS_SPAWN",{mode,pid:child.pid,executable:process.execPath,args,cwd:root});
  child.stdout!.on("data",b=>{x.output+=b.toString();process.stdout.write(b);});
  child.stderr!.on("data",b=>{x.output+=b.toString();process.stderr.write(b);});
  child.on("close",(status,signal)=>{x.closed=true;x.status=status;x.signal=signal;
   record("PROCESS_EXIT",{mode,pid:child.pid,status,signal});});
  return x;
 }
 async function message(type:string,pid:number){
  await until(()=>messages.some(m=>m.type===type&&m.pid===pid),type);
  return messages.find(m=>m.type===type&&m.pid===pid)!;
 }
 async function state(label:string){
  const snapshots=(await lab.observer.query("select * from health_snapshots order by id")).rows;
  const categories=(await lab.observer.query("select * from health_category_results order by snapshot_id,category_id")).rows;
  expect(snapshots).toHaveLength(1);expect(categories).toHaveLength(10);
  expect(new Set(categories.map(r=>r.category_id)).size).toBe(10);
  expect(categories.every(r=>r.snapshot_id===snapshots[0].id)).toBe(true);
  const value={snapshots,categories};record("INDEPENDENT_STATE",{label,value});return value;
 }
 async function absent(pids:number[],label:string){
  await until(async()=>{
   const sessions=(await lab.observer.query("select pid from pg_stat_activity where pid=any($1::int[])",[pids])).rows;
   return !sessions.length&&pids.every(pid=>!fs.existsSync(`/proc/${pid}`));
  },label);
  record("INDEPENDENT_BACKEND_DISPOSITION",{label,pids,allSessionsAbsent:true,allOsProcessesAbsent:true});
 }
 try{
  await new Promise<void>((resolve,reject)=>{server.once("error",reject);server.listen(control,resolve);});
  fs.chmodSync(control,0o700);
  await lab.start();started=true;await lab.reset();
  const original=launch("original"),originalPid=original.child.pid!;
  await message("ISSUER_HELLO",originalPid);
  const unknown=await message("ORIGINAL_UNKNOWN_READY",originalPid);
  expect(unknown.data.result).toMatchObject({outcome:"UNKNOWN",executorOutcome:"COMMIT_UNKNOWN",hasValue:false});
  expect(unknown.data.pool).toEqual({total:0,idle:0});expect(replay).toBeTruthy();
  const wires=messages.filter(m=>m.pid===originalPid&&m.type==="PHYSICAL_WIRE").map(m=>m.data);
  const cut=wires.find(w=>w.event==="PHYSICAL_CUT");
  expect(cut).toBeDefined();
  const completed=wires.find(w=>w.event==="SERVER_COMMIT_COMPLETE"&&w.forwarded===false);
  expect(completed?.order).toBeLessThan(cut.order);
  // The unknown outcome and lack of driver ACK correlate to the armed backend.
  const armed=messages.findIndex(m=>m.pid===originalPid&&m.type==="PHYSICAL_WIRE"&&m.data.event==="FAULT_ARMED");
  expect(messages.slice(armed).some(m=>m.pid===originalPid&&m.type==="DRIVER_ACCEPTED_COMMIT")).toBe(false);
  const before=await state("original UNKNOWN; before termination");
  expect(before.snapshots[0].id).toBe(JSON.parse(replay.payload).snapshotId);
  // The child's afterAll hook parks after its asserted operation. Terminate
  // the actual Node process, rather than settling a callback or adapter object.
  await message("ORIGINAL_PROCESS_PARKED",originalPid);
  expect(fs.existsSync(`/proc/${originalPid}`)).toBe(true);
  record("ORIGINAL_PROCESS_ALIVE",{pid:originalPid,stat:fs.readFileSync(`/proc/${originalPid}/stat`,"utf8")});
  record("TERMINATE_ORIGINAL_ISSUER",{pid:originalPid,signal:"SIGKILL"});
  original.child.kill("SIGKILL");
  await until(()=>original.closed&&!fs.existsSync(`/proc/${originalPid}`),"actual issuer process death");
  expect(original.signal).toBe("SIGKILL");expect(original.status).toBeNull();
  record("ORIGINAL_PROCESS_DEATH_CONFIRMED",{pid:originalPid,waitpidSignal:original.signal,osAbsent:true});
  await absent(unknown.data.participantBackends,"old issuer and all its recorded DB participants");
  expect(await state("after original process death; before fresh process")).toEqual(before);
  // A crashed server's filesystem socket node is not a live listener; remove
  // only this test-owned artifact after proving the owning process is absent.
  const oldRelay=path.join(c.host,"r6-relay.sock");
  if(fs.existsSync(oldRelay))fs.unlinkSync(oldRelay);
  const fresh=launch("fresh"),freshPid=fresh.child.pid!;
  expect(freshPid).not.toBe(originalPid);
  const hello=await message("ISSUER_HELLO",freshPid);
  expect(hello.data.poolAtStartup).toEqual({total:0,idle:0});
  expect(hello.data.priorResultImported).toBe(false);
  await message("FRESH_BOOTSTRAP_READY",freshPid);
  // Transfer only the old envelope for the negative test, never an old success,
  // issuer-result object, lease continuation or recovery permission.
  senders.get(freshPid)!("NEGATIVE_REPLAY_ONLY",{},replay);
  const rejected=await message("OLD_AUTHORITY_ROUTE_REJECTED",freshPid);
  expect(rejected.data.error.code).toBe("42501");
  expect(rejected.data.backend).not.toBe(unknown.data.backend);
  const afterReplay=await state("negative replay rejected by actual route");expect(afterReplay).toEqual(before);
  const recovery=await message("FRESH_RECOVERY_COMPLETE",freshPid);
  expect(recovery.data.result).toMatchObject({kind:"COMMITTED",outcome:"COMMIT_CONFIRMED",hasValue:true});
  expect(recovery.data.priorUnknownUpgraded).toBe(false);
  const after=await state("new process fresh authorized recovery");expect(after).toEqual(before);
  expect(unknown.data.result.outcome).toBe("UNKNOWN");
  await until(()=>fresh.closed,"fresh issuer runner completion");
  expect(fresh.status).toBe(0);expect(fresh.signal).toBeNull();
  expect(fresh.output).toMatch(/Tests\s+1 passed/);
  await absent(recovery.data.participantBackends,"fresh issuer pool after clean completion");
  record("BOUNDED_RESTART_PASS",{originalPid,freshPid,oldBackend:unknown.data.backend,
   freshBackend:recovery.data.backend,predecessorStillUnknown:true,immutableWinner:true,
   oldAuthorityRouteSqlstate:"42501",fullR6Closed:false,fullH4Closed:false});
 }finally{
  replay=undefined;
  for(const x of issuers)if(!x.closed){try{process.kill(-x.child.pid!,"SIGKILL");}catch(e:any){if(e.code!=="ESRCH")throw e;}}
  for(const x of issuers)await until(()=>x.closed&&!fs.existsSync(`/proc/${x.child.pid}`),"owned issuer cleanup");
  for(const socket of sockets)socket.destroy();
  await new Promise<void>(resolve=>server.close(()=>resolve()));
  if(fs.existsSync(control))fs.unlinkSync(control);
  if(started)await lab.stop();else await lab.pool.end();
  record("CONTROLLER_CLEANUP",{issuerPids:issuers.map(x=>x.child.pid),allIssuerProcessesAbsent:true,
   controlSocketAbsent:!fs.existsSync(control)});
 }
});
