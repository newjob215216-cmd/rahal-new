import type { Request, Response, NextFunction } from "express";
import { authenticatedUserId } from "../lib/authenticatedUser";
import { isDevelopmentMockRequest, DEVELOPMENT_MOCK_USER_ID } from "../lib/developmentMockAuth";
import { provisionDevelopmentMockCredits } from "../lib/aiCredits";
import { ownedHealthPhase } from "../lib/healthPhaseExecutor";
import { isHealthPath } from "../lib/healthRuntime";
import { sensitiveRateLimitKey, sensitiveRateLimitMax } from "./rateLimit";
import * as t from "@workspace/db/schema";
let healthCleanupBucket: number | undefined;

export async function healthIngress(req: Request, res: Response, next: NextFunction) {
  if (!isHealthPath(req.path)) { next(); return; }
  const actor = authenticatedUserId(req);
  try {
    const { pool } = await import("@workspace/db");
    if (actor && isDevelopmentMockRequest(req)) await ownedHealthPhase(pool,"bootstrap",async(db) => {
      await db.insert(t.usersTable).values({ id: DEVELOPMENT_MOCK_USER_ID,
        email: "dev-local-tester@rahal.invalid", displayName: "Developer Mock User" })
        .onConflictDoNothing({ target: t.usersTable.id });
      await db.insert(t.syncOwnerStateTable).values({ ownerId: actor, clearEpoch: 0 }).onConflictDoNothing();
      await provisionDevelopmentMockCredits(db,t,new Date());
    });
    const ip = req.ip || req.socket.remoteAddress || "unknown";
    const now = Date.now(), window = Math.floor(now/60000)*60000;
    const row = await ownedHealthPhase(pool,"ingress",async(_db,query) => {
      const counter = await query(`insert into api_rate_limit_windows
        ("key","window_started_at","hits","updated_at") values($1,$2,1,now())
        on conflict ("key","window_started_at") do update
        set hits=api_rate_limit_windows.hits+1,updated_at=now() returning hits`,
        [sensitiveRateLimitKey(req.path,actor,ip),new Date(window)]);
      // Deliberately no background pool cleanup on this path.
      return counter.rows[0];
    });
    const bucket=Math.floor(now/60000);
    if(bucket%100===0 && bucket!==healthCleanupBucket){
      healthCleanupBucket=bucket;
      try {
        await ownedHealthPhase(pool,"ingress",async(_db,query)=>{
          await query("delete from api_rate_limit_windows where updated_at < now()-interval '120 seconds'");
        });
      } catch(error:any) {
        req.log?.warn({error},"Bounded Health rate-window cleanup failed");
        if(error?.outcome==="UNKNOWN") throw error;
        // Acknowledged cleanup rollback cannot undo the committed quota debit.
      }
    }
    const hits = Number(row.hits), retryAfter = Math.max(1,Math.ceil((window+60000-now)/1000));
    res.setHeader("RateLimit-Limit",sensitiveRateLimitMax);
    res.setHeader("RateLimit-Remaining",Math.max(0,sensitiveRateLimitMax-hits));
    res.setHeader("RateLimit-Reset",Math.ceil(now/1000)+retryAfter);
    if (hits > sensitiveRateLimitMax) {
      res.setHeader("Retry-After",retryAfter);
      res.status(429).json({ error:"Too many requests",code:"API_RATE_LIMITED",retryAfter }); return;
    }
    next();
  } catch (error) {
    req.log?.error({error},"Owned Health ingress failed");
    res.status(503).json({error:"Health unavailable",code:"HEALTH_UNAVAILABLE"});
  }
}