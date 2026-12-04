import type { Pool } from "pg";
import { ownedHealthPhase, type Scope } from "./healthPhaseExecutor";
import { calculateDetachedHealth } from "./healthLiveAdmission";

// Express's default case-insensitive, non-strict Health Router; GET also serves
// HEAD. req.path remains encoded like Express's route matcher. No query is read.
export function isHealthRequest(req:{path:string;method:string}):boolean {
  const read=/^\/motorcycles\/[^/]+\/health(?:\/(?:categories|explanation|history))?\/?$/i;
  const recalculate=/^\/motorcycles\/[^/]+\/health\/recalculate\/?$/i;
  return ["GET","HEAD"].includes(req.method.toUpperCase())?read.test(req.path):
    req.method.toUpperCase()==="POST"&&recalculate.test(req.path);
}
export function healthScope(owner:string,bike:string,req:any,instant=Date.now()):Scope {
  if(!owner||!bike||!Number.isSafeInteger(instant))throw Error("Invalid Health scope");
  return {owner,bike,instant,request:{query:structuredClone(req.query??{})}};
}
export async function captureOwnedHealth(pool:Pool,scope:Scope) {
  return ownedHealthPhase(pool,"capture",scope,cap=>cap.capture());
}
export async function calculateOwnedHealth(pool:Pool,bike:string,owner:string,req:any) {
  const scope=healthScope(owner,bike,req);
  const capture=await captureOwnedHealth(pool,scope);
  if(!capture)return null;
  // This factory only accepts a privately admitted capture, never caller input.
  const computed=calculateDetachedHealth(capture);
  return ownedHealthPhase(pool,"current",scope,cap=>cap.current(computed));
}
export async function readOwnedHealthHistory(pool:Pool,bike:string,owner:string) {
  return ownedHealthPhase(pool,"history",healthScope(owner,bike,{}),cap=>cap.history());
}