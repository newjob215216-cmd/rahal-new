import type { Request,Response,NextFunction } from "express";
import { authenticatedUserId } from "../lib/authenticatedUser";
import { isDevelopmentMockRequest } from "../lib/developmentMockAuth";
import { ownedHealthPhase } from "../lib/healthPhaseExecutor";
import { healthScope,isHealthRequest } from "../lib/healthRuntime";

// No new distributed quota, headers, cleanup or policy. Existing explicit
// recalculation limit and the existing sensitive limiter remain unchanged.
export async function healthIngress(req:Request,res:Response,next:NextFunction) {
  if(!isHealthRequest(req)||!isDevelopmentMockRequest(req)){next();return;}
  const actor=authenticatedUserId(req);
  if(!actor){next();return;}
  try {
    const {pool}=await import("@workspace/db");
    await ownedHealthPhase(pool,"bootstrap",healthScope(actor,"mock-bootstrap",req),cap=>cap.bootstrap());
    next();
  } catch(error) {
    req.log?.error({error},"Development mock account provisioning failed");
    res.status(503).json({error:"Development mock account unavailable",code:"DEV_MOCK_ACCOUNT_UNAVAILABLE"});
  }
}