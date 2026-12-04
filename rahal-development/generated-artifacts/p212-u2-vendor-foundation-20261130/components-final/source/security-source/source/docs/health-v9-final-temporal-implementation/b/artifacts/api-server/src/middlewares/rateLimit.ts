import type { NextFunction, Request, RequestHandler, Response } from "express";
import { authenticatedUserId } from "../lib/authenticatedUser";

export type RateLimitOptions = {
  limit: number;
  windowMs?: number;
  maxKeys?: number;
  keyGenerator?: (req: Request) => string;
  message?: string;
  code?: string;
};

type Hit = { startedAt: number; count: number; expiresAt: number };
type Expiration = { key: string; expiresAt: number };

/**
 * Dependency-free process-local limiter. Expirations are queued in request
 * order and drained incrementally; unlike a per-request map sweep, cleanup is
 * O(1) amortized and cannot turn one request into an unbounded pause.
 */
export function createRateLimiter(options: RateLimitOptions): RequestHandler & { reset(): void } {
  const windowMs = options.windowMs ?? 60_000;
  const maxKeys = options.maxKeys ?? 10_000;
  const hits = new Map<string, Hit>();
  const expirations: Expiration[] = [];
  let cleanupIndex = 0;
  const keyGenerator = options.keyGenerator ?? ((req) => req.ip || req.socket.remoteAddress || "unknown");

  const cleanup = (now: number) => {
    let cleaned = 0;
    while (cleanupIndex < expirations.length && expirations[cleanupIndex].expiresAt <= now && cleaned < 256) {
      const expired = expirations[cleanupIndex++];
      const current = hits.get(expired.key);
      if (current && current.expiresAt <= now && current.expiresAt === expired.expiresAt) hits.delete(expired.key);
      cleaned++;
    }
    // Retain only a bounded queue prefix after it has been consumed.
    if (cleanupIndex > 1024 && cleanupIndex * 2 > expirations.length) {
      expirations.splice(0, cleanupIndex);
      cleanupIndex = 0;
    }
  };

  const middleware: RequestHandler & { reset(): void } = (req: Request, res: Response, next: NextFunction) => {
    const now = Date.now();
    cleanup(now);
    const key = keyGenerator(req);
    const prior = hits.get(key);
    if (!prior && hits.size >= maxKeys) {
      // Map insertion order gives a bounded, deterministic eviction without
      // inspecting every key.
      const oldest = hits.keys().next().value;
      if (oldest !== undefined) hits.delete(oldest);
    }
    const hit = !prior || prior.expiresAt <= now
      ? { startedAt: now, count: 1, expiresAt: now + windowMs }
      : { startedAt: prior.startedAt, count: prior.count + 1, expiresAt: prior.expiresAt };
    hits.set(key, hit);
    if (!prior || prior.expiresAt <= now) expirations.push({ key, expiresAt: hit.expiresAt });
    const remaining = Math.max(0, options.limit - hit.count);
    const retryAfter = Math.max(1, Math.ceil((hit.expiresAt - now) / 1000));
    res.setHeader("RateLimit-Limit", String(options.limit));
    res.setHeader("RateLimit-Remaining", String(remaining));
    res.setHeader("RateLimit-Reset", String(Math.ceil(hit.expiresAt / 1000)));
    if (hit.count > options.limit) {
      res.setHeader("Retry-After", String(retryAfter));
      res.status(429).json({
        error: options.message ?? "Too many requests",
        code: options.code ?? "RATE_LIMITED",
        retryAfter,
      });
      return;
    }
    next();
  };

  middleware.reset = () => {
    hits.clear();
    expirations.length = 0;
    cleanupIndex = 0;
  };
  return middleware;
}

const sensitivePath = /^\/(?:account(?:\/|$)|billing(?:\/|$)|sync(?:\/|$)|ai(?:\/|$)|storage(?:\/|$)|map(?:\/|$)|ownership\/transfers(?:\/|$)|motorcycles\/[^/]+\/(?:transfer-credentials|passport\/shares|sale-listings?|sale-listing)(?:\/|$)|workshops\/(?:qr\/|[^/]+\/qr(?:\/|$))|passport\/|public\/passports?\/|sale(?:-listings?)?\/|public\/sale-listings\/)/;
const authAbusePath = /^\/api\/(?:account(?:\/|$)|billing(?:\/|$)|sync(?:\/|$)|ai(?:\/|$)|storage(?:\/|$)|ownership\/transfers(?:\/|$)|motorcycles\/[^/]+\/transfer-credentials|workshops\/(?:qr\/|[^/]+\/qr(?:\/|$))|map(?:\/|$))/;
export const isSensitiveEndpointPath = (path: string): boolean => sensitivePath.test(path);

const configuredLimit = (name: string, fallback: number) => {
  const value = Number.parseInt(process.env[name] ?? "", 10);
  return Number.isSafeInteger(value) && value > 0 ? value : fallback;
};

export const preAuthRateLimit = createRateLimiter({
  limit: configuredLimit("API_PREAUTH_RATE_LIMIT", 300),
  code: "PREAUTH_RATE_LIMITED",
  message: "Too many authentication-sensitive requests",
  keyGenerator: (req) => `preauth:${req.ip || req.socket.remoteAddress || "unknown"}`,
});

export function preAuthAbuseRateLimit(req: Request, res: Response, next: NextFunction): void {
  if (authAbusePath.test(req.path)) {
    preAuthRateLimit(req, res, next);
    return;
  }
  next();
}

export const sensitiveFamilyForPath = (path: string): string => {
  if (/^\/(?:motorcycles\/[^/]+\/)?transfer-credentials|^\/ownership\/transfers|\/transfer-credentials/.test(path)) return "transfer";
  if (/^\/(?:motorcycles\/[^/]+\/)?passport\/shares|^\/passport\/|^\/public\/passports?/.test(path)) return "passport";
  if (/^\/(?:motorcycles\/[^/]+\/)?sale-listings?|^\/sale(?:-listings?)?|^\/public\/sale-listings/.test(path)) return "sale";
  return path.split("/").filter(Boolean)[0] || "api";
};

const stableIp = (req: Request) => req.ip || req.socket.remoteAddress || "unknown";
export const sensitiveRateLimitKey = (path: string, actor: string | null, ip: string): string =>
  `v1:${sensitiveFamilyForPath(path)}:${actor ?? "anonymous"}:${ip}`;
let lastCleanupBucket = -1;
let distributedPoolOverride: { query: (...args: any[]) => Promise<any> } | undefined;

export function setDistributedRateLimitPoolForTests(
  pool: typeof distributedPoolOverride,
): void {
  distributedPoolOverride = pool;
}

/**
 * Distributed fixed-window limiter. The migration-backed counter is atomic
 * across API replicas. It intentionally fails closed when the limiter table
 * cannot be reached for sensitive operations.
 */
export async function consumeDistributedRateLimit(key: string, limit: number, windowMs = 60_000): Promise<{
  allowed: boolean;
  hits: number;
  retryAfter: number;
}> {
  const pool: { query: (...args: any[]) => Promise<any> } =
    distributedPoolOverride ?? await import("@workspace/db").then((database) => database.pool);
  const now = Date.now();
  const windowStartedAt = new Date(Math.floor(now / windowMs) * windowMs);
  const result = await pool.query(
    `insert into api_rate_limit_windows ("key", "window_started_at", "hits", "updated_at")
       values ($1, $2, 1, now())
       on conflict ("key", "window_started_at")
       do update set "hits" = api_rate_limit_windows."hits" + 1, "updated_at" = now()
       returning "hits"`,
    [key, windowStartedAt],
  );
  const hits = Number((result.rows[0] as { hits?: number | string } | undefined)?.hits ?? limit + 1);
  // Cleanup is deliberately infrequent and indexed. A failed cleanup must
  // not turn an otherwise successful authorization decision into a failure.
  const cleanupBucket = Math.floor(now / windowMs);
  if (cleanupBucket % 100 === 0 && cleanupBucket !== lastCleanupBucket) {
    lastCleanupBucket = cleanupBucket;
    void pool.query(
      `delete from api_rate_limit_windows where "updated_at" < now() - ($1::text || ' milliseconds')::interval`,
      [String(windowMs * 2)],
    ).catch(() => undefined);
  }
  return {
    allowed: hits <= limit,
    hits,
    retryAfter: Math.max(1, Math.ceil((windowStartedAt.getTime() + windowMs - now) / 1000)),
  };
}

export const sensitiveRateLimitMax = configuredLimit("API_SENSITIVE_RATE_LIMIT", 120);

export async function sensitiveEndpointRateLimit(req: Request, res: Response, next: NextFunction): Promise<void> {
  if (!isSensitiveEndpointPath(req.path)) {
    next();
    return;
  }
  // Public read-only representations deliberately bypass Clerk. Calling
  // getAuth() for them would throw because Clerk has not populated request
  // auth state, so these families are limited by stable client IP only.
  const isPublicRead = req.method === "GET" && /^\/(?:passport\/|public\/passports?\/|sale(?:-listings?)?\/|public\/sale-listings\/|workshops\/(?:qr\/|[^/]+(?:\/page)?$))/.test(req.path);
  const actor = isPublicRead ? null : authenticatedUserId(req);
  const key = sensitiveRateLimitKey(req.path, actor, stableIp(req));
  try {
    const result = await consumeDistributedRateLimit(key, sensitiveRateLimitMax);
    res.setHeader("RateLimit-Limit", String(sensitiveRateLimitMax));
    res.setHeader("RateLimit-Remaining", String(Math.max(0, sensitiveRateLimitMax - result.hits)));
    res.setHeader("RateLimit-Reset", String(Math.ceil(Date.now() / 1000) + result.retryAfter));
    if (!result.allowed) {
      res.setHeader("Retry-After", String(result.retryAfter));
      res.status(429).json({ error: "Too many requests", code: "API_RATE_LIMITED", retryAfter: result.retryAfter });
      return;
    }
    next();
  } catch {
    res.setHeader("Retry-After", "1");
    res.status(503).json({ error: "Request protection is temporarily unavailable", code: "RATE_LIMIT_UNAVAILABLE" });
  }
}