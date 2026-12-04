// A real disposable issuer process. Never receives production configuration.
import fs from "node:fs";
import {createRequire} from "node:module";
const c=JSON.parse(fs.readFileSync(process.env.RAHAL_H4_LOCAL_CONFIG,"utf8"));
if(!/^\/tmp\/rhp-[^/]+$/.test(c.host)||c.database!=="phase2_test_qualification")
 throw Error("Issuer target escape");
const {Client}=createRequire(import.meta.url)("pg");
const client=new Client({host:c.host,port:5432,database:c.database,user:c.adminUser,
 password:c.adminPassword,ssl:false,application_name:"durable-issuer-child"});
try{
 await client.connect();
 await client.query("BEGIN");
 const r=await client.query(`update durable_lease.authority set state='CONSUMED',
  consume_xid=pg_current_xact_id()::text where lease=$1 and state='READY'
  returning lease,consume_xid`,[process.argv[2]]);
 if(r.rowCount!==1)throw Error("Issuer consume denied");
 const commit=await client.query("COMMIT");
 if(commit.command!=="COMMIT"||client.getTransactionStatus()!=="I")
  throw Error("Issuer terminal unconfirmed");
 process.send({event:"ISSUER_COMMIT_ACK",worker:process.pid,pid:client.processID,...r.rows[0]});
 // Parent will SIGKILL this actual process, independently observing its DB and
 // OS termination. No clean client-disposal or fake protocol signal substitutes.
 setInterval(()=>{},1000);
}catch(e){
 process.send?.({event:"ISSUER_FAILED",code:e.code??"ISSUER_FAILURE"});
 await client.end();process.exitCode=2;
}
