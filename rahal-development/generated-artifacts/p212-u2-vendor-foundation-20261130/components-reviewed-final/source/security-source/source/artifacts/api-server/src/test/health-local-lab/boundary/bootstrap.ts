// Test-only leased-connection bootstrap. Never installed by application boot.
import type {Pool,PoolClient} from "pg";
import {randomBytes,randomUUID} from "node:crypto";

type NativeClient=Pick<PoolClient,"query"> & {getTransactionStatus():unknown};
export function localBootstrap(sign:(claims:any)=>{token:string;tag:Buffer}) {
 const acknowledged=new WeakMap<object,any>(),uncertain=new WeakSet<object>();
 const safe=async<T>(operation:PromiseLike<T>)=>{
  try{return await operation;}catch{
   throw Object.assign(new Error("Local bootstrap UNKNOWN; authority withheld"),{code:"BOOTSTRAP_UNKNOWN"});
  }
 };
 async function bootstrap(client:NativeClient) {
  if(uncertain.has(client))throw Error("Uncertain bootstrap cannot be retried");
  if(client.getTransactionStatus()!=="I")throw Error("Bootstrap must precede caller transaction");
  if(acknowledged.has(client))return acknowledged.get(client);
  try{
   const began:any=await safe(client.query("BEGIN"));
   if(began.command!=="BEGIN"||client.getTransactionStatus()!=="T")throw Error("Bootstrap BEGIN unconfirmed");
   const identity=(await safe(client.query("select health_private.identity() as identity"))).rows[0].identity;
   const signed=sign({...identity,protocol:"local-health-v2",purpose:"BOOTSTRAP",
    lease:randomUUID(),nonce:randomBytes(32).toString("hex")});
   const state=(await safe(client.query("select health_private.bootstrap($1,$2) as state",[signed.token,signed.tag]))).rows[0].state;
   const committed:any=await safe(client.query("COMMIT"));
   if(committed.command!=="COMMIT"||client.getTransactionStatus()!=="I")throw Error("Bootstrap COMMIT unconfirmed");
   const observed=(await safe(client.query("select health_private.objects() as state"))).rows[0].state;
   if(JSON.stringify(state)!==JSON.stringify(observed))throw Error("Bootstrap object identities changed");
   const receipt={...identity,...observed,bootstrapCommit:"ACKNOWLEDGED"};
   acknowledged.set(client,receipt);
   console.log("CORRECTION_BOOTSTRAP",JSON.stringify(receipt));
   return receipt;
  }catch{
   uncertain.add(client);
   throw Object.assign(new Error("Local bootstrap UNKNOWN; connection must not be reused"),{code:"BOOTSTRAP_UNKNOWN"});
  }
 }
 function install(pool:Pool) {
  const connect=pool.connect.bind(pool);
  // Pool.query uses callback-style connect; the executor uses promise-style.
  pool.connect=((callback?:any)=>{
   const operation=connect().then(async client=>{
    try{await bootstrap(client as unknown as NativeClient);return client;}
    catch(error){
     // A request to remove is not proof of termination. Independent native/OS
     // evidence is required by the tests; no replacement authority is issued.
     client.release(true);throw error;
    }
   });
   if(callback){void operation.then(c=>callback(null,c,c.release.bind(c)),e=>callback(e));return;}
   return operation;
  }) as Pool["connect"];
  return()=>{pool.connect=connect as Pool["connect"];};
 }
 return{bootstrap,install};
}
