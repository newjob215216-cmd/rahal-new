import type { Request } from "express";

const localhostOrigin = /^https?:\/\/localhost(?::\d+)?$/;
const loopbackOrigin = /^https?:\/\/127\.0\.0\.1(?::\d+)?$/;
const PUBLISHED_RAHAL_ORIGIN = "https://rahal-motorcycle-companion.replit.app";

const isProductionEnvironment = () => process.env.NODE_ENV === "production";

function configuredReplitOrigins(): Set<string> {
  const hosts = [
    ...(process.env.REPLIT_DOMAINS ?? "").split(","),
    process.env.REPLIT_EXPO_DEV_DOMAIN,
    process.env.REPLIT_DEV_DOMAIN,
  ];
  return new Set(
    hosts
      .flatMap((host) => {
        const trimmed = host?.trim();
        return trimmed && /^[a-z0-9](?:[a-z0-9.-]*[a-z0-9])?(?::\d+)?$/i.test(trimmed) ? [trimmed] : [];
      })
      .map((host) => `https://${host}`),
  );
}

function configuredCorsOrigins(): Set<string> {
  return new Set(
    (process.env.CORS_ORIGINS ?? process.env.CORS_ALLOWED_ORIGINS ?? process.env.APP_ORIGIN ?? "")
      .split(",")
      .map((origin) => origin.trim())
      .filter((origin) => origin && origin !== "*" && /^https?:\/\//.test(origin)),
  );
}

export function isAllowedCorsOrigin(origin: string): boolean {
  if (origin === PUBLISHED_RAHAL_ORIGIN) return true;
  if (configuredReplitOrigins().has(origin)) return true;
  if (configuredCorsOrigins().has(origin)) return true;
  return !isProductionEnvironment() &&
    (localhostOrigin.test(origin) || loopbackOrigin.test(origin));
}

function requestOrigin(req: Request): string | null {
  const host = req.get("host")?.trim();
  if (!host || /[/?#\s]/.test(host)) return null;
  return `${req.protocol}://${host}`;
}

export function isAllowedRequestOrigin(req: Request): boolean {
  const origin = req.get("Origin");
  // Native HTTP clients do not send the browser-controlled Origin header.
  // Their trust boundary is Clerk bearer verification, not CORS.
  if (!origin) return true;
  return origin === requestOrigin(req) || isAllowedCorsOrigin(origin);
}