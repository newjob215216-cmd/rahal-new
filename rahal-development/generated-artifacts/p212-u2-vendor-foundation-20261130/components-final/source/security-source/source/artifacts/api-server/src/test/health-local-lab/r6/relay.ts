// Protocol-aware PRIVATE UNIX relay. Never logs startup/auth/bind payloads.
import net from "node:net";
import fs from "node:fs";
import {performance} from "node:perf_hooks";
export type Receipt={order:number;ms:number;event:string;[key:string]:unknown};
export class CommitRelay {
 readonly timeline:Receipt[]=[];
 readonly sessions=new Set<any>();
 private serial=0;
 private faultPid:number|undefined;
 private server:net.Server;
 constructor(readonly target:string,readonly socket:string){
  if(!/^\/tmp\/rhp-[^/]+\/\.s\.PGSQL\.5432$/.test(target)||
   socket!==target.replace(".s.PGSQL.5432","r6-relay.sock"))throw Error("Relay target escape");
  this.server=net.createServer(front=>this.accept(front));
 }
 record(event:string,facts:Record<string,unknown>={}){
  const row={order:++this.serial,ms:performance.now(),event,...facts};
  this.timeline.push(row);console.log("R6_WIRE",JSON.stringify(row));return row;
 }
 async start(){
  await new Promise<void>((resolve,reject)=>{this.server.once("error",reject);
   this.server.listen(this.socket,()=>{this.server.off("error",reject);resolve();});});
  fs.chmodSync(this.socket,0o700);
 }
 arm(pid:number){if(this.faultPid!==undefined)throw Error("Only one fault");this.faultPid=pid;
  this.record("FAULT_ARMED",{pid});}
 stream(){
  const stream=new net.Socket(),connect=stream.connect.bind(stream);
  stream.connect=((...args:any[])=>{
   if(args[0]!==this.target)throw Error("Unexpected driver socket target");
   this.record("CLIENT_CONNECT",{target:this.target,relay:this.socket});
   return (connect as any)(this.socket,...args.slice(1));
  }) as any;
  return stream;
 }
 private accept(front:net.Socket){
  const upstream=net.connect(this.target);
  const s={front,upstream,pid:0,cut:false,pendingCommit:false,frontClosed:false,upstreamClosed:false};
  this.sessions.add(s);
  let startup=true,fb=Buffer.alloc(0),bb=Buffer.alloc(0);
  front.on("error",e=>this.record("RELAY_CLIENT_ERROR",{pid:s.pid,code:(e as any).code}));
  upstream.on("error",e=>{this.record("RELAY_UPSTREAM_ERROR",{pid:s.pid,code:(e as any).code});front.destroy();});
  front.on("close",()=>{s.frontClosed=true;this.record("CLIENT_SOCKET_CLOSED",{pid:s.pid});upstream.destroy();});
  upstream.on("close",()=>{s.upstreamClosed=true;this.record("UPSTREAM_SOCKET_CLOSED",{pid:s.pid});front.destroy();});
  front.on("end",()=>upstream.end());upstream.on("end",()=>front.end());
  front.on("data",chunk=>{
   if(!Buffer.isBuffer(chunk))throw Error("Binary frontend stream required");
   fb=Buffer.concat([fb,chunk]);
   while(fb.length>=(startup?4:5)){
    const len=startup?fb.readInt32BE(0):fb.readInt32BE(1)+1;
    if(len<4||len>16777216)throw Error("Invalid frontend frame");
    if(fb.length<len)return;
    const frame=fb.subarray(0,len);fb=fb.subarray(len);
    if(startup){startup=false;upstream.write(frame);continue;}
    const type=String.fromCharCode(frame[0]);
    if(type==="Q"&&frame.subarray(5).toString("utf8")==="COMMIT\0"){
     s.pendingCommit=true;
     this.record("COMMIT_FRAME_FORWARDED",{pid:s.pid,bytes:len,fault:s.pid===this.faultPid});
    }
    if(s.cut)throw Error("Client sent data after cut");
    upstream.write(frame); // Real bytes, unchanged. No result substitution.
   }
  });
  upstream.on("data",chunk=>{
   if(!Buffer.isBuffer(chunk))throw Error("Binary backend stream required");
   bb=Buffer.concat([bb,chunk]);
   while(bb.length>=5){
    const len=bb.readInt32BE(1)+1;if(len<5||len>16777216)throw Error("Invalid backend frame");
    if(bb.length<len)return;
    const frame=bb.subarray(0,len);bb=bb.subarray(len);
    const type=String.fromCharCode(frame[0]);
    if(type==="K"){s.pid=frame.readInt32BE(5);this.record("BACKEND_IDENTIFIED",{pid:s.pid});}
    const isCommit=type==="C"&&frame.subarray(5).toString("utf8")==="COMMIT\0";
    if(isCommit&&s.pendingCommit){
     this.record("SERVER_COMMIT_COMPLETE",{pid:s.pid,bytes:len,forwarded:s.pid!==this.faultPid});
     if(s.pid===this.faultPid){
      s.cut=true;
      this.record("PHYSICAL_CUT",{pid:s.pid,withheld:"CommandComplete(COMMIT) and every following byte",
       alreadyBufferedFollowingBytes:bb.length,action:"destroy both real Unix transport sockets"});
      front.destroy();upstream.destroy();bb=Buffer.alloc(0);return;
     }
    }
    if(type==="Z"&&s.pendingCommit){
     this.record("COMMIT_READY_FOR_QUERY_FORWARDED",{pid:s.pid,status:String.fromCharCode(frame[5])});
     s.pendingCommit=false;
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
