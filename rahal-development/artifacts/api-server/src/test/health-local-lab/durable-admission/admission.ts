// Private test issuer context. No raw capability on a lease, return value or log.
import {createHash,randomBytes} from "node:crypto";
export const consumeSQL=`update durable_lease.authority set state='CONSUMED',
 consume_xid=pg_current_xact_id()::text where lease=$1 and state='READY'
 returning lease,consume_xid`;
export function admissionIssuer(record:(event:string,data:any)=>unknown){
 type Context={raw:Buffer;phase:string;deliver:(capability:Buffer)=>Promise<unknown>;
  commandComplete:boolean;readyIdle:boolean;deliveries:number};
 const contexts=new WeakMap<object,Context>(),buffers:Buffer[]=[];
 const get=(lease:object)=>{const c=contexts.get(lease);if(!c)throw Error("No private context");return c;};
 return{
  register(lease:{id:string},deliver:Context["deliver"]){
   if(contexts.has(lease))throw Error("No replacement capability");
   const raw=randomBytes(32);buffers.push(raw);
   contexts.set(lease,{raw,phase:"HELD",deliver,commandComplete:false,readyIdle:false,deliveries:0});
   return createHash("sha256").update(lease.id+":admission-v1:").update(raw).digest();
  },
  inspect(lease:object){
   const c=get(lease);return{phase:c.phase,commandComplete:c.commandComplete,readyIdle:c.readyIdle,deliveries:c.deliveries};
  },
  async consume(lease:{id:string},client:any){
   const ctx=get(lease);
   if(ctx.phase!=="HELD")throw Error("Unresolved/spent admission cannot consume again");
   let waiting=false;
   const complete=(m:any)=>{
    if(waiting&&m.text==="COMMIT"){
     ctx.commandComplete=true;record("ISSUER_COMMIT_COMMAND_COMPLETE",{lease:lease.id,pid:client.processID});
    }
   };
   const ready=(m:any)=>{
    if(waiting&&ctx.commandComplete&&m.status==="I"){
     ctx.readyIdle=true;record("ISSUER_COMMIT_READY_IDLE",{lease:lease.id,pid:client.processID});
    }
   };
   client.connection.on("commandComplete",complete);client.connection.on("readyForQuery",ready);
   ctx.phase="CONSUMING";
   try{
    const began=await client.query("BEGIN");if(began.command!=="BEGIN")throw Error("No BEGIN");
    const r=await client.query(consumeSQL,[lease.id]);
    if(r.rowCount!==1)throw Error("Lease not ready");
    record("CONSUMPTION_UPDATE",{lease:lease.id,pid:client.processID,...r.rows[0]});
    waiting=true;
    const ack=await client.query("COMMIT");
    if(ack.command!=="COMMIT"||client.getTransactionStatus()!=="I"||
      !ctx.commandComplete||!ctx.readyIdle)throw Error("Native COMMIT not confirmed");
    ctx.phase="ACKNOWLEDGED";
    record("ADMISSION_ACKNOWLEDGED",{lease:lease.id,pid:client.processID,command:ack.command,status:client.getTransactionStatus()});
   }catch{
    ctx.phase="UNKNOWN";
    record("ISSUER_OUTCOME",{lease:lease.id,outcome:"UNKNOWN",deliveries:ctx.deliveries,
     commandComplete:ctx.commandComplete,readyIdle:ctx.readyIdle});
    throw Object.assign(Error("Consumption UNKNOWN; capability withheld"),{code:"CONSUMPTION_UNKNOWN"});
   }finally{
    client.connection.off("commandComplete",complete);client.connection.off("readyForQuery",ready);
   }
  },
  async enter(lease:{id:string}){
   const c=get(lease);
   if(c.phase!=="ACKNOWLEDGED"||!c.commandComplete||!c.readyIdle)throw Error("Admission withheld");
   c.phase="DELIVERED";c.deliveries++;
   record("CAPABILITY_HANDOFF",{lease:lease.id,deliveries:c.deliveries,commandComplete:c.commandComplete,readyIdle:c.readyIdle});
   // Only the exact closure registered for this lease can receive the bytes.
   return c.deliver(c.raw);
  },
  dispose(){for(const b of buffers)b.fill(0);},
 };
}
