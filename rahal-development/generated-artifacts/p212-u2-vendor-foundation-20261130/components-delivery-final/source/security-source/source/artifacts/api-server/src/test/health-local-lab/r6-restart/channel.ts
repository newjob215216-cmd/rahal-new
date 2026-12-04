// Memory-only private control channel. Never records its raw contents.
import net from "node:net";
export type Message={type:string;pid:number;ns:string;data:any;privateReplay?:any};
export function channel(socket:net.Socket,onMessage:(m:Message)=>void){
 let pending="";
 socket.setEncoding("utf8");
 socket.on("data",chunk=>{
  pending+=chunk;
  if(pending.length>2000000)throw Error("Control frame exceeded bound");
  let index:number;
  while((index=pending.indexOf("\n"))>=0){
   const text=pending.slice(0,index);pending=pending.slice(index+1);
   const m=JSON.parse(text);
   if(!m||typeof m.type!=="string"||!Number.isSafeInteger(m.pid))throw Error("Invalid control message");
   onMessage(m);
  }
 });
 return (type:string,data:any={},privateReplay?:any)=>socket.write(JSON.stringify({
  type,pid:process.pid,ns:process.hrtime.bigint().toString(),data,
  ...(privateReplay?{privateReplay}:{}),
 })+"\n");
}
export async function connectChannel(file:string,onMessage:(m:Message)=>void){
 if(!/^\/tmp\/rhp-[^/]+\/restart-control\.sock$/.test(file))throw Error("Control socket escape");
 const socket=net.connect(file);
 const send=channel(socket,onMessage);
 await new Promise<void>((resolve,reject)=>{socket.once("connect",resolve);socket.once("error",reject);});
 return{socket,send};
}
