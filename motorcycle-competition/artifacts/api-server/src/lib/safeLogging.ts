import type { Request } from "express";
import { logger } from "./logger";

const secretInPath = /(\/(?:passport|public\/passports?|sale|sale-listings|public\/sale-listings|workshops\/qr)\/)[^/]+/g;

export function safeRequestPath(req: Request): string {
  return (req.path || req.originalUrl || "").split("?")[0].replace(secretInPath, "$1[credential]");
}

export function safeError(error: unknown): { name: string; code?: string; status?: number } {
  if (!error || typeof error !== "object") return { name: "UnknownError" };
  const value = error as { name?: unknown; code?: unknown; status?: unknown };
  return {
    name: typeof value.name === "string" ? value.name.slice(0, 80) : "Error",
    ...(typeof value.code === "string" ? { code: value.code.slice(0, 80) } : {}),
    ...(typeof value.status === "number" && Number.isSafeInteger(value.status) ? { status: value.status } : {}),
  };
}

export function logSecurityEvent(req: Request, event: string, details: Record<string, unknown> = {}): void {
  req.log?.warn({
    event,
    requestId: req.id,
    method: req.method,
    path: safeRequestPath(req),
    ...details,
  }, event);
}

export function logSafeError(req: Request, event: string, error: unknown, details: Record<string, unknown> = {}): void {
  logger.error({
    event,
    requestId: req.id,
    method: req.method,
    path: safeRequestPath(req),
    error: safeError(error),
    ...details,
  }, event);
}