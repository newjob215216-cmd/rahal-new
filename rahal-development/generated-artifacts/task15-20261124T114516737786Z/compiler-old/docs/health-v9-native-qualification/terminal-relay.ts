import net from "node:net";
import { createRequire } from "node:module";

// Native TCP fault lab, not a mock query adapter. Server protocol bytes are
// forwarded unchanged except the explicitly selected terminal acknowledgement.
// No application SQL, driver response, decoder or global environment is replaced.
export async function terminalRelay(databaseUrl:string,command:"COMMIT"|"ROLLBACK",
  ordinal:number,mode:"DROP"|"DELAY"|"PASS") {
  const url=new URL(databaseUrl);
  if(url.hostname!=="127.0.0.1"||url.port!=="55444"||!/^\/phase1_test_[a-z0-9_]+$/.test(url.pathname))
    throw Error("Relay refuses a non-private fixture");
  const sockets=new Set<net.Socket>(),timers=new Set<NodeJS.Timeout>();
  const evidence={terminalCommands:0,targetReached:false,targetFrameAt:undefined as number|undefined,
    lateAttempted:false,lateAttemptAt:undefined as number|undefined,lateDestinationDestroyed:false,
    cleanupCompleted:false,poolErrors:[] as Array<{at:number;code?:string;message:string}>,
    socketErrors:[] as Array<{at:number;message:string}>,
    leases:[] as Array<{pid:number;acquireAt:number;checkoutAt:number;deliveredAt:number;releaseAt?:number;
      endedAt?:number;queries:Array<{operation:string;dispatchAt:number;settledAt?:number;rejected?:boolean}>}>,
    releases:[] as Array<{pid:number;destroy:boolean;at:number;healthObservers:number}>};
  const server=net.createServer(downstream=>{
    const upstream=net.connect(55444,"127.0.0.1");
    for(const s of [downstream,upstream]) {
      sockets.add(s);s.on("error",error=>evidence.socketErrors.push({at:performance.now(),message:error.message}));
      s.on("close",()=>sockets.delete(s));
    }
    downstream.pipe(upstream);
    downstream.on("close",()=>upstream.destroy());
    upstream.on("close",()=>downstream.destroy());
    let buffered=Buffer.alloc(0),held=false;
    const queue:Buffer[]=[];
    upstream.on("data",chunk=>{
      buffered=Buffer.concat([buffered,chunk]);
      while(buffered.length>=5) {
        const size=1+buffered.readInt32BE(1);
        if(size<5||size>16*1024*1024)throw Error("Unexpected native protocol frame");
        if(buffered.length<size)break;
        const frame=Buffer.from(buffered.subarray(0,size));buffered=buffered.subarray(size);
        if(frame[0]===67&&frame.subarray(5,-1).toString()===command) {
          evidence.terminalCommands++;
          if(evidence.terminalCommands===ordinal&&mode!=="PASS") {
            evidence.targetReached=true;evidence.targetFrameAt=performance.now();held=true;
            if(mode==="DROP") {downstream.destroy();upstream.destroy();}
            else {
              const timer=setTimeout(()=>{
                timers.delete(timer);evidence.lateAttempted=true;evidence.lateAttemptAt=performance.now();
                evidence.lateDestinationDestroyed=downstream.destroyed;
                if(!downstream.destroyed)for(const b of queue)downstream.write(b);
              },2500);
              timers.add(timer);
            }
          }
        }
        if(held)queue.push(frame);else downstream.write(frame);
      }
    });
  }).listen(0,"127.0.0.1");
  await new Promise<void>(r=>server.once("listening",r));
  const require=createRequire(new URL("../../lib/db/package.json",import.meta.url));
  const {Pool}=require("pg");
  // The relay only forwards to the verified fixture. Main's DB adapter is
  // unchanged and continues to enforce its original port/database boundary.
  const relayUrl=new URL(url);relayUrl.port=String((server.address() as net.AddressInfo).port);
  const nativePool=new Pool({connectionString:relayUrl.toString(),ssl:false});
  const endRecords=new WeakMap<object,typeof evidence.leases>();
  // Diagnostic-only ownership in this private relay. NOT shared production policy.
  nativePool.on("error",(error:Error&{code?:string})=>{
    evidence.poolErrors.push({at:performance.now(),code:error.code,message:error.message});
  });
  const pool={connect:async()=>{
    const acquireAt=performance.now();
    const client=await nativePool.connect();
    const checkoutAt=performance.now();
    const pid=(await client.query("select pg_backend_pid() pid")).rows[0].pid;
    const lease={pid,acquireAt,checkoutAt,deliveredAt:performance.now(),queries:[]} as typeof evidence.leases[number];
    evidence.leases.push(lease);
    // End diagnostics only. No test-only leased-client ERROR listener.
    let records=endRecords.get(client);
    if(!records){
      records=[];endRecords.set(client,records);
      const entries=records;
      client.once("end",()=>{for(const entry of entries)entry.endedAt=performance.now();});
    }
    records.push(lease);
    return new Proxy(client,{get(target,key){
      if(key==="query")return (config:any)=>{
        const text=typeof config==="string"?config:config.text;
        const query={operation:["BEGIN","COMMIT","ROLLBACK"].includes(text)?text:"QUERY",
          dispatchAt:performance.now()} as typeof lease.queries[number];
        lease.queries.push(query);
        // Return the actual pg promise, untouched. Observe without replacing it.
        const result=target.query(config);
        void result.then(()=>{query.settledAt=performance.now();},
          ()=>{query.settledAt=performance.now();query.rejected=true;});
        return result;
      };
      if(key==="release")return (destroy=false)=>{
        lease.releaseAt=performance.now();
        evidence.releases.push({pid,destroy,at:lease.releaseAt,
          healthObservers:target.listeners("error").filter(l=>l.name==="healthClientError").length});
        target.release(destroy);
      };
      return typeof target[key]==="function"?target[key].bind(target):target[key];
    }});
  }};
  return {pool,evidence,port:(server.address() as net.AddressInfo).port,close:async()=>{
    for(const timer of timers)clearTimeout(timer);
    for(const socket of sockets)socket.destroy();
    await nativePool.end();
    await new Promise<void>(r=>server.close(()=>r()));
    evidence.cleanupCompleted=true;
  }};
}