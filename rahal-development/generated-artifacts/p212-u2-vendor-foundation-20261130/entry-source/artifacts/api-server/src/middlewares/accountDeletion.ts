import type { RequestHandler } from "express";
import { authenticatedUserId } from "../lib/authenticatedUser";
import { hasDeletionRequest } from "../lib/accountDeletion";

/** Stop optional dispatch and offline writes, but keep authenticated status,
 * existing transfer resolution and non-mutating core reads accessible.
 * Already admitted provider work cannot be recalled by this middleware. */
export const accountDeletionBoundary: RequestHandler = async (req, res, next) => {
  // Express routes are case insensitive and non-strict about trailing slashes.
  // req.path excludes the query; never lowercase resource identifiers in use.
  const path = req.path.toLowerCase().replace(/\/+$/, "") || "/";
  if (path === "/account/deletion" || path === "/account/deletion/cancel" || path === "/account/bootstrap") { next(); return; }
  const optional = /^\/(?:ai|storage|map)(?:\/|$)/.test(path);
  const transfer = /^\/motorcycles\/[^/]+\/(?:transfer-credentials(?:\/|$)|ownership-transfer\/qr\/prepare$)/.test(path);
  const recovery = req.method === "POST" && /^\/motorcycles\/[^/]+\/restore$/.test(path) &&
    req.body?.deletionRecovery === true;
  // These GETs can reconcile classifications, seed credits/billing, record
  // public access or publish Health snapshots. Do not change their internals.
  const effectfulRead = /^\/(?:motorcycles|garage|billing|ride|passport|sale|sale-listings|public\/(?:passport|sale))(?:\/|$)/.test(path);
  const write = !["GET", "HEAD", "OPTIONS"].includes(req.method);
  if (!optional && !effectfulRead && !write || transfer || recovery) { next(); return; }
  const userId = authenticatedUserId(req);
  if (!userId) { next(); return; }
  try {
    const { db } = await import("@workspace/db");
    if (await hasDeletionRequest(db, userId)) {
      res.status(423).json({ code: "ACCOUNT_DELETION_PENDING",
        error: "Account deletion is pending. Inspect account deletion status." });
      return;
    }
    next();
  } catch {
    res.status(503).json({ code: "ACCOUNT_STATE_UNAVAILABLE" });
  }
};
