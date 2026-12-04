// Private PostgreSQL protocol relay; no auth, SQL, token or payload logging.
import net from "node:net";
import fs from "node:fs";
import {performance} from "node:perf_hooks";
type Receipt={order:number;ms:number;event:string;[key:string]:unknown};
export class RollbackRelay{
 readonly timeline:Receipt[]=[];
 readonly sessions=new Set<any>();
 private faultPid:number|undefined;
 private serial=0;
 private server:net.Server;
 constructor(readonly target:string,readonly socket:string){
  if(!/^\/tmp\/rhp-[^/]+\/\.s\.PGSQL\.5432$/.test(target)||
   socket!==target.replace(".s.PGSQL.5432","r6-rollback.sock"))throw Error("Relay target escape");
  this.server=net.createServer(front=>this.accept(front));
 }
 record(event:string,facts:Record<string,unknown>={}){
  const row={order:++this.serial,ms:performance.now(),event,...facts};
  this.timeline.push(row);console.log("R6_ROLLBACK",JSON.stringify(row));return row;
 }
 arm(pid:number){
  if(this.faultPid!==undefined)throw Error("Only one fault");
  this.faultPid=pid;this.record("FAULT_ARMED",{pid});
 }
 async start(){
  await new Promise<void>((resolve,reject)=>{
   this.server.once("error",reject);
   this.server.listen(this.socket,()=>{this.server.off("error",reject);resolve();});
  });
  fs.chmodSync(this.socket,0o700);
 }
 stream(){
  const stream=new net.Socket(),connect=stream.connect.bind(stream);
  stream.connect=((...args:any[])=>{
   if(args[0]!==this.target)throw Error("Unexpected target");
   return (connect as any)(this.socket,...args.slice(1));
  }) as any;
  return stream;
 }
 private accept(front:net.Socket){
  const upstream=net.connect(this.target);
  const s={front,upstream,pid:0,cut:false,pending:false,frontClosed:false,upstreamClosed:false};
  this.sessions.add(s);
  let startup=true,fb=Buffer.alloc(0),bb=Buffer.alloc(0);
  front.on("error",e=>this.record("FRONT_ERROR",{pid:s.pid,code:(e as any).code}));
  upstream.on("error",e=>{this.record("UPSTREAM_ERROR",{pid:s.pid,code:(e as any).code});front.destroy();});
  front.on("close",()=>{s.frontClosed=true;upstream.destroy();});
  upstream.on("close",()=>{s.upstreamClosed=true;front.destroy();});
  front.on("end",()=>upstream.end());upstream.on("end",()=>front.end());
  front.on("data",chunk=>{
   if(!Buffer.isBuffer(chunk))throw Error("Binary frontend required");
   fb=Buffer.concat([fb,chunk]);
   while(fb.length>=(startup?4:5)){
    const len=startup?fb.readInt32BE(0):fb.readInt32BE(1)+1;
    if(len<4||len>16777216)throw Error("Invalid frontend frame");
    if(fb.length<len)return;
    const frame=fb.subarray(0,len);fb=fb.subarray(len);
    if(startup){startup=false;upstream.write(frame);continue;}
    if(String.fromCharCode(frame[0])==="Q"&&frame.subarray(5).toString("utf8")==="ROLLBACK\0"){
     s.pending=true;this.record("ROLLBACK_FRAME_FORWARDED",{pid:s.pid,bytes:len});
    }
    if(s.cut)throw Error("Data after cut");
    upstream.write(frame);
   }
  });
  upstream.on("data",chunk=>{
   if(!Buffer.isBuffer(chunk))throw Error("Binary backend required");
   bb=Buffer.concat([bb,chunk]);
   while(bb.length>=5){
    const len=bb.readInt32BE(1)+1;
    if(len<5||len>16777216)throw Error("Invalid backend frame");
    if(bb.length<len)return;
    const frame=bb.subarray(0,len);bb=bb.subarray(len);
    const type=String.fromCharCode(frame[0]);
    if(type==="K"){s.pid=frame.readInt32BE(5);this.record("BACKEND_IDENTIFIED",{pid:s.pid});}
    if(type==="C"&&s.pending&&frame.subarray(5).toString("utf8")==="ROLLBACK\0"){
     this.record("SERVER_ROLLBACK_COMPLETE",{pid:s.pid,forwarded:s.pid!==this.faultPid});
     if(s.pid===this.faultPid){
      s.cut=true;
      this.record("PHYSICAL_CUT",{pid:s.pid,withheld:"ROLLBACK CommandComplete and every following byte",
       alreadyBufferedFollowingBytes:bb.length});
      front.destroy();upstream.destroy();bb=Buffer.alloc(0);return;
     }
    }
    if(type==="Z"&&s.pending){
     this.record("ROLLBACK_READY_FOR_QUERY_FORWARDED",{pid:s.pid,status:String.fromCharCode(frame[5])});
     s.pending=false;
    }
    if(!s.cut)front.write(frame);
   }
  });
 }
 async close(){
  for(const s of this.sessions){s.front.destroy();s.upstream.destroy();}
  await new Promise<void>(resolve=>this.server.close(()=>resolve()));
  if(fs.existsSync(this.socket))fs.unlinkSync(this.socket);
  this.record("RELAY_CLEANUP",{socketAbsent:!fs.existsSync(this.socket),
   allDestroyed:[...this.sessions].every(s=>s.front.destroyed&&s.upstream.destroyed)});
 }
}
