import express, { type Express } from "express";
import cors from "cors";
import pinoHttp from "pino-http";
import { clerkMiddleware } from "@clerk/express";
import { withIsolatedFixtureAuth } from "./lib/testFixtureAuth";
import { publishableKeyFromHost } from "@clerk/shared/keys";
import { CLERK_PROXY_PATH, clerkProxyMiddleware, getClerkProxyHost } from "./middlewares/clerkProxyMiddleware";
import router from "./routes";
import { accountDeletionBoundary } from "./middlewares/accountDeletion";
import { logger } from "./lib/logger";
import { garageAccessMiddleware, provisionOutsideHealth } from "./middlewares/garageAccess";
import { preAuthAbuseRateLimit, sensitiveEndpointRateLimit } from "./middlewares/rateLimit";
import { logSafeError, logSecurityEvent } from "./lib/safeLogging";
import { isAllowedRequestOrigin } from "./lib/requestOrigin";
import { negotiateLocale, text } from "./lib/localization";
import { isDevelopmentMockRequest, provisionDevelopmentMockAccount } from "./lib/developmentMockAuth";
export { isAllowedCorsOrigin, isAllowedRequestOrigin } from "./lib/requestOrigin";

export const HISTORY_BODY_LIMIT = "10mb";
export const API_BODY_LIMIT = process.env.API_BODY_LIMIT ?? HISTORY_BODY_LIMIT;
export const VOICE_JSON_BODY_LIMIT = "14mb";
const isProductionEnvironment = () => process.env.NODE_ENV === "production";

function validateProductionConfiguration(): void {
  if (!isProductionEnvironment()) return;
  const required = ["DATABASE_URL", "CLERK_SECRET_KEY", "CLERK_PUBLISHABLE_KEY"] as const;
  const missing = required.filter((name) => !process.env[name]?.trim());
  if (missing.length) {
    throw new Error(`Missing required production configuration: ${missing.join(", ")}`);
  }
  if (!process.env.CLERK_SECRET_KEY!.startsWith("sk_live_") || !process.env.CLERK_PUBLISHABLE_KEY!.startsWith("pk_live_")) {
    throw new Error("Production API requires live Clerk keys");
  }
}

export function configureTrustedProxy(target: Express): void {
  const rawHops = process.env.TRUST_PROXY_HOPS;
  if (process.env.NODE_ENV === "production" && rawHops == null) {
    throw new Error("TRUST_PROXY_HOPS must be explicitly configured in production");
  }
  const hops = rawHops == null ? 0 : Number(rawHops);
  if (!Number.isInteger(hops) || hops < 0 || hops > 10) {
    throw new Error("TRUST_PROXY_HOPS must be an integer between 0 and 10");
  }
  const trusted = new Set(
    (process.env.TRUSTED_PROXY_IPS ?? "")
      .split(",")
      .map((value) => value.trim())
      .filter((value) => value && value !== "*"),
  );
  if (process.env.NODE_ENV === "production" && hops > 0 && trusted.size === 0) {
    throw new Error("TRUSTED_PROXY_IPS is required when TRUST_PROXY_HOPS is greater than zero");
  }
  // A hop count alone trusts attacker-supplied X-Forwarded-For headers when
  // the service is reachable directly. Only explicitly named proxy peers are
  // trusted, while the hop limit bounds the accepted chain.
  target.set("trust proxy", (address: string, index: number) => index < hops && trusted.has(address));
}

function corsOriginCheck(req: express.Request, res: express.Response, next: express.NextFunction): void {
  const origin = req.get("Origin");
  if (origin && !isAllowedRequestOrigin(req)) {
    logSecurityEvent(req, "cors_origin_rejected", { origin: origin.slice(0, 200) });
    res.status(403).json({ error: "Origin is not allowed", code: "CORS_ORIGIN_NOT_ALLOWED" });
    return;
  }
  next();
}

function securityHeaders(_req: express.Request, res: express.Response, next: express.NextFunction): void {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader("Permissions-Policy", "camera=(), geolocation=(), microphone=()");
  res.setHeader("Content-Security-Policy", "default-src 'none'; frame-ancestors 'none'; base-uri 'none'");
  if (isProductionEnvironment()) res.setHeader("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
  next();
}

export function configureHistoryBodyParsing(target: Express) {
  // Only this new binary endpoint bypasses JSON/urlencoded parsers. Its own
  // authenticated consent gate owns bounded reading of the raw request.
  const scannerPut = (req: express.Request) => req.method === "PUT" &&
    /^\/api\/storage\/uploads\/smart-scanner\/[^/]+$/.test(req.path);
  const json = express.json({ limit: API_BODY_LIMIT, strict: true, type: ["application/json", "application/*+json"] });
  const form = express.urlencoded({ extended: false, limit: "100kb" });
  target.use((req, res, next) => scannerPut(req) ? next() : json(req, res, next));
  // URL encoded bodies are only used by a small number of compatibility
  // clients; do not give them the history upload budget.
  target.use((req, res, next) => scannerPut(req) ? next() : form(req, res, next));
}

function unsupportedBodyContentType(req: express.Request, res: express.Response, next: express.NextFunction): void {
  if (req.method === "PUT" && /^\/api\/storage\/uploads\/smart-scanner\/[^/]+$/.test(req.path)) {
    next(); return;
  }
  if (!["POST", "PUT", "PATCH", "DELETE"].includes(req.method)) {
    next();
    return;
  }
  const contentLength = Number(req.get("content-length") ?? 0);
  const isVoiceMultipart = req.path === "/api/ai/media/transcribe" &&
    (req.get("content-type") ?? "").toLowerCase().startsWith("multipart/form-data");
  if (contentLength > 0 && !isVoiceMultipart && req.is(["application/json", "application/x-www-form-urlencoded"]) === false) {
    res.status(415).json({ error: "Unsupported request content type", code: "UNSUPPORTED_MEDIA_TYPE" });
    return;
  }
  next();
}

export function historyPayloadErrorHandler(error: unknown, _req: express.Request, res: express.Response, next: express.NextFunction) {
  if ((error as { type?: string })?.type === "entity.too.large") {
    res.status(413).json({ error: "Request payload exceeds the configured request limit", code: "PAYLOAD_TOO_LARGE" });
    return;
  }
  if ((error as { type?: string })?.type === "entity.parse.failed") {
    res.status(400).json({ error: "Malformed JSON request", code: "MALFORMED_JSON" });
    return;
  }
  next(error);
}
const app: Express = express();

validateProductionConfiguration();
configureTrustedProxy(app);
app.use(securityHeaders);
app.use(
  pinoHttp({
    logger,
    serializers: {
      req(req) {
        const path = req.url?.split("?")[0] ?? "";
        // Passport credentials are bearer secrets. Keep request correlation
        // while ensuring pino never records the raw path credential.
        const safeUrl = path
          .replace(/(\/(?:passport|public\/passports?)\/)RAHAL-PASSPORT-[A-Za-z0-9_-]{20,}(?=\/|\.|$)/, "$1[credential]")
          .replace(/(\/(?:sale|sale-listings|public\/sale-listings)\/)RAHAL-SALE-[A-Za-z0-9_-]{20,}(?=\/|\.|$)/, "$1[credential]")
          .replace(/(\/workshops\/qr\/)RAHAL-WQR-[A-Za-z0-9_-]{20,}(?=\/|$)/, "$1[credential]");
        return {
          id: req.id,
          method: req.method,
          url: safeUrl,
        };
      },
      res(res) {
        return {
          statusCode: res.statusCode,
        };
      },
    },
  }),
);
app.use(CLERK_PROXY_PATH, clerkProxyMiddleware());
app.use(corsOriginCheck);
app.use(cors({
  credentials: true,
  // corsOriginCheck already rejected untrusted origins and has access to the
  // request host needed to recognize the published app's same-origin calls.
  origin: true,
}));
// This executes before Clerk and before body parsing, so credential abuse and
// malformed-body floods cannot consume expensive authentication resources.
app.use(preAuthAbuseRateLimit);
// A 10 MiB audio file expands to at most ~13.34 MiB in Base64. Parse only
// this endpoint with the larger bounded budget before the global JSON parser.
app.use(
  "/api/ai/media/transcribe",
  express.json({ limit: VOICE_JSON_BODY_LIMIT, strict: true, type: ["application/json", "application/*+json"] }),
);
configureHistoryBodyParsing(app);
app.use(unsupportedBodyContentType);
// Public Passport routes are representation-stable even when a browser sends
// a conflicting preference. Keep Clerk's development browser handshake from
// intercepting these unauthenticated reads before the route can respond.
app.use((req, _res, next) => {
  const publicPassportPath =
    /^\/api\/passport\/[^/]+(?:\.json)?$/.test(req.path) ||
    /^\/api\/passport\/s\/[^/]+\.json$/.test(req.path) ||
    /^\/api\/public\/passports?\/[^/]+$/.test(req.path);
  if (publicPassportPath) req.headers.accept = "application/json";
  if (
    /^\/api\/passport\/[^/]+\/page$/.test(req.path) ||
    /^\/api\/passport\/s\/[^/.]+(?:\/page)?$/.test(req.path)
  ) req.headers.accept = "text/html";
  const publicSalePath =
    /^\/api\/(?:sale|sale-listings|public\/sale-listings)\/[^/]+(?:\.json)?$/.test(req.path) ||
    /^\/api\/(?:sale|sale-listings)\/[^/]+\/page$/.test(req.path);
  if (publicSalePath) req.headers.accept = "application/json";
  if (/^\/api\/(?:sale|sale-listings)\/[^/]+\/page$/.test(req.path)) req.headers.accept = "text/html";
  next();
});
const clerkAuthMiddleware = withIsolatedFixtureAuth(clerkMiddleware((req) => ({
    publishableKey: publishableKeyFromHost(
      getClerkProxyHost(req) ?? "",
      process.env.CLERK_PUBLISHABLE_KEY,
    ),
  })));
app.use((req, res, next) => {
  const isPublicPassportRead =
    req.method === "GET" && /^\/api\/(?:healthz|readyz)$/.test(req.path) ||
    req.method === "GET" &&
    (
      /^\/api\/passport\/[^/]+(?:\.json)?$/.test(req.path) ||
      /^\/api\/passport\/[^/]+\/page$/.test(req.path) ||
      /^\/api\/passport\/s\/[^/]+(?:\.json)?$/.test(req.path) ||
      /^\/api\/passport\/s\/[^/]+\/page$/.test(req.path) ||
      /^\/api\/public\/passports?\/[^/]+$/.test(req.path)
      ||
      /^\/api\/(?:sale|sale-listings|public\/sale-listings)\/[^/]+(?:\.json)?$/.test(req.path) ||
      /^\/api\/(?:sale|sale-listings)\/[^/]+\/page$/.test(req.path)
      ||
      /^\/api\/workshops\/(?:[^/]+\/page|[^/]+|qr\/[^/]+)$/.test(req.path)
    );
  if (isPublicPassportRead) {
    next();
    return;
  }
  if (isDevelopmentMockRequest(req)) {
    next();
    return;
  }
  clerkAuthMiddleware(req, res, next);
});

app.use("/api", provisionOutsideHealth(provisionDevelopmentMockAccount));
app.use("/api", sensitiveEndpointRateLimit);
app.use("/api", accountDeletionBoundary);
// Distributed protection must run before the ownership/lock guard so denied
// locked-bike attempts still consume the account/IP budget.
app.use("/api", garageAccessMiddleware);
app.use("/api", router);
app.use(historyPayloadErrorHandler);

app.use((req, res) => {
  const locale = negotiateLocale(req);
  res.status(404).json({ error: text(locale, "notFound"), code: "NOT_FOUND" });
});

export function apiErrorHandler(error: unknown, req: express.Request, res: express.Response, _next: express.NextFunction): void {
  logSafeError(req, "api_request_failed", error);
  if (res.headersSent) return;
  const locale = negotiateLocale(req);
  res.status(500).json({ error: text(locale, "internal"), code: "INTERNAL_ERROR" });
}
app.use(apiErrorHandler);

export default app;
