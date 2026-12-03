// LOCAL TEST ISSUER ONLY. Not exported by @workspace/db or configured by app boot.
import {createHash,createHmac,randomBytes,randomUUID} from "node:crypto";
import {sql} from "drizzle-orm";
import type {HealthPrototypeBoundary,PrototypeQueries,PrototypePublication} from "../../../lib/healthPrototypeBoundary";
import {localBootstrap} from "./bootstrap";
type Lease={identity:any;lease:string;nonce:string;witness:any;motorcycleId:string;objects:any;tickets:any;setup:any;invalid?:boolean};
export function createLocalAuthority(key:Buffer) {
 const safe=async<T>(operation:PromiseLike<T>):Promise<T>=>{
  try{return await operation;}catch(error:any){
   // Drizzle errors include bound parameters. Never propagate signed authority.
   const code=error?.cause?.code??error?.code??"BOUNDARY_FAILURE";
   const detail=error?.cause?.detail??error?.detail;
   const rule=typeof detail==="string"&&/^V9_RULE_[A-Za-z/_]+$/.test(detail)?detail:"";
   throw Object.assign(new Error(`Local authority operation failed (${code}) ${rule}`),{code});
  }
 };
 const leases=new WeakMap<object,Lease>();
 const sign=(claims:any)=>{const token=JSON.stringify(claims);return{token,tag:createHmac("sha256",key).update(token).digest()};};
 const boot=localBootstrap(sign);
 const prepare=async(tx:PrototypeQueries,motorcycleId:string)=>{
  if(leases.has(tx))throw Error("Authority already created for callback");
  const identity=(await tx.execute(sql`select health_private.identity() as identity`)).rows[0].identity;
  const objects=(await tx.execute(sql`select health_private.objects() as state`)).rows[0].state;
  const lease:Lease={identity,lease:randomUUID(),nonce:randomBytes(32).toString("hex"),witness:null,
   motorcycleId,objects,tickets:null,setup:null};
  leases.set(tx,lease); // Never reissue after an uncertain reservation.
  const reservation=sign({...identity,...objects,protocol:"local-health-v2",purpose:"RESERVE",
   lease:lease.lease,nonce:lease.nonce,motorcycleId});
  try{
   lease.tickets=(await safe(tx.execute(sql`select health_private.reserve(${reservation.token},${reservation.tag}) as tickets`))).rows[0].tickets;
  }catch(error){lease.invalid=true;throw error;}
  lease.witness=(await tx.execute(sql`select health_private.acquire(array[${motorcycleId}]) as witness`)).rows[0].witness;
  lease.setup=issue(lease,"","SETUP",{});
  console.log("CORRECTION_LEASE",JSON.stringify({...identity,lease:lease.lease,...objects,...lease.tickets}));
  return lease;
 };
 const activate=async(tx:PrototypeQueries,lease:Lease)=>{
  if(lease.invalid)throw Error("Lease invalidated");
  try{await safe(tx.execute(sql`select health_private.setup(${lease.setup.token},${lease.setup.tag})`));}
  catch(error){lease.invalid=true;throw error;}
 };
 const open=async(tx:PrototypeQueries,motorcycleId:string)=>{
  const lease=await prepare(tx,motorcycleId);await activate(tx,lease);return lease;
 };
 const issue=(lease:Lease,payload:string,purpose:string,frame:any)=>{
  if(lease.invalid)throw Error("Invalidated lease cannot issue authority");
  return sign({...lease.identity,...lease.objects,...lease.tickets,protocol:"local-health-v2",purpose,lease:lease.lease,nonce:lease.nonce,
   witness:lease.witness,motorcycleId:lease.motorcycleId,ownerId:frame.ownerId,epoch:frame.epoch,
   expectedFingerprint:frame.expectedFingerprint??frame.fingerprint,evaluationAt:frame.asOf,
   digest:createHash("sha256").update(payload).digest("hex")});
 };
 const envelope=(publication:PrototypePublication)=>{
  const r=publication.result, bounded=(v:string[],max:number)=>v.slice(0,max);
  return {...publication,result:{...r,warnings:bounded(r.warnings,20),positiveFactors:bounded(r.positiveFactors,10),
   negativeFactors:bounded(r.negativeFactors,10),missingEvidence:bounded(r.missingEvidence,20),
   categories:r.categories.map((c:any)=>({...c,warnings:bounded(c.warnings,20),positiveFactors:bounded(c.positiveFactors,10),
    negativeFactors:bounded(c.negativeFactors,10),missingEvidence:bounded(c.missingEvidence,20)}))}};
 };
 const boundary:HealthPrototypeBoundary={
  acquire:async(tx,motorcycleId)=>{await open(tx,motorcycleId);},
  publish:async(tx,publication)=>{
   const lease=leases.get(tx);if(!lease)throw Error("No local issuer lease");
   const exact=(await tx.execute(sql`select started_at::text as value from motorcycle_ownerships
    where id=${publication.epoch}`)).rows[0]?.value;
   const payload=JSON.stringify(envelope({...publication,epochStartedAtNative:exact})),signed=issue(lease,payload,"PUBLISH",publication);
   await safe(tx.execute(sql`select health_private.publish_v9(${payload},${signed.token},${signed.tag})`));
  },
  purge:async(tx,frame)=>{
   const epochs=(await tx.execute(sql`select id from motorcycle_ownerships
    where motorcycle_id=${frame.motorcycleId} and owner_id=${frame.ownerId} and status='CURRENT'`)).rows;
   if(epochs.length>1)throw Error("Ambiguous purge epoch");
   const scoped={...frame,epoch:epochs[0]?.id??null},lease=await open(tx,frame.motorcycleId);
   const payload=JSON.stringify(scoped),signed=issue(lease,payload,"PURGE",scoped);
   await safe(tx.execute(sql`select health_private.purge_v9(${payload},${signed.token},${signed.tag})`));
  },
 };
 return {boundary,open,prepare,activate,issue,envelope,bootstrap:boot.bootstrap,install:boot.install,
  // Privileged harness hooks for adversarial protocol tests, not application APIs.
  async purge(tx:PrototypeQueries,frame:{ownerId:string;motorcycleId:string;epoch:string;reason:"EXPLICIT"|"EXPIRED";asOf:Date}){
   const lease=await open(tx,frame.motorcycleId),payload=JSON.stringify(frame),signed=issue(lease,payload,"PURGE",frame);
   await safe(tx.execute(sql`select health_private.purge_v9(${payload},${signed.token},${signed.tag})`));
  }};
}
