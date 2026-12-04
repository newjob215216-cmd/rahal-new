// Real disposable issuer. Raw admission bytes NEVER cross IPC or appear in logs.
import fs from "node:fs";
import {createRequire} from "node:module";
import {randomBytes,createHash} from "node:crypto";
const c=JSON.parse(fs.readFileSync(process.env.RAHAL_H4_LOCAL_CONFIG,"utf8"));
if(!/^\/tmp\/rhp-[^/]+$/.test(c.host)||c.database!=="phase2_test_qualification")
 throw Error("Issuer target escape");
const lease=process.argv[2],raw=randomBytes(32);
const digest=createHash("sha256").update(lease+":admission-v1:").update(raw).digest();
const {Client}=createRequire(import.meta.url)("pg");
const client=new Client({host:c.host,port:5432,database:c.database,user:c.adminUser,
 password:c.adminPassword,ssl:false,application_name:"admission-issuer-child"});
let waiting=false,complete=false,idle=false;
client.connection.on("commandComplete",m=>{if(waiting&&m.text==="COMMIT")complete=true;});
client.connection.on("readyForQuery",m=>{if(waiting&&complete&&m.status==="I")idle=true;});
await client.connect();
// Digest is used only for the protected ledger INSERT, never logged by parent.
process.send({event:"ISSUER_READY",digest:digest.toString("base64"),pid:client.processID,worker:process.pid});
process.once("message",async m=>{
 if(m!=="CONSUME")throw Error("Unexpected issuer instruction");
 try{
  await client.query("BEGIN");
  const r=await client.query(`update durable_lease.authority set state='CONSUMED',
   consume_xid=pg_current_xact_id()::text where lease=$1 and state='READY'
   returning lease,consume_xid`,[lease]);
  if(r.rowCount!==1)throw Error("Consumption denied");
  waiting=true;const ack=await client.query("COMMIT");
  if(ack.command!=="COMMIT"||client.getTransactionStatus()!=="I"||!complete||!idle)
   throw Error("No native acknowledgment");
  process.send({event:"ISSUER_COMMIT_ACK_BEFORE_HANDOFF",pid:client.processID,
   worker:process.pid,...r.rows[0],command:ack.command,status:"I",commandComplete:complete,readyIdle:idle,deliveries:0});
  // Deliberate qualification cut point: issuer is SIGKILLed BEFORE delivering
  // its private capability to any callback. No raw capability IPC API exists.
  setInterval(()=>{},1000);
 }catch(e){
  process.send({event:"ISSUER_UNKNOWN",code:e.code??"ISSUER_FAILURE",deliveries:0});
  raw.fill(0);await client.end();process.exitCode=2;
 }
});
