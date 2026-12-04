import type { NextFunction, Request, Response } from "express";

import { isDeployedRuntime } from "./deploymentRuntime";

export const DEVELOPMENT_MOCK_USER_ID = "dev_local_tester";
export const DEVELOPMENT_MOCK_TOKEN = "rahal-development-mock-session";

export function developmentMockAuthEnabled(): boolean {
  return process.env.NODE_ENV === "development" && !isDeployedRuntime();
}

export function isDevelopmentMockRequest(req: Request): boolean {
  if (!developmentMockAuthEnabled()) return false;
  return req.header("authorization") === `Bearer ${DEVELOPMENT_MOCK_TOKEN}`;
}

export async function provisionDevelopmentMockAccount(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  if (!isDevelopmentMockRequest(req)) {
    next();
    return;
  }
  try {
    const { db, usersTable, syncOwnerStateTable } = await import("@workspace/db");
    await db.transaction(async (tx) => {
      await tx.insert(usersTable).values({
        id: DEVELOPMENT_MOCK_USER_ID,
        email: "dev-local-tester@rahal.invalid",
        displayName: "Developer Mock User",
      }).onConflictDoNothing({ target: usersTable.id });
      await tx.insert(syncOwnerStateTable).values({
        ownerId: DEVELOPMENT_MOCK_USER_ID,
        clearEpoch: 0,
      }).onConflictDoNothing({ target: syncOwnerStateTable.ownerId });
      const { provisionDevelopmentMockCredits } = await import("./aiCredits");
      const tables = await import("@workspace/db");
      await provisionDevelopmentMockCredits(tx, tables, new Date());
    });
    next();
  } catch (error) {
    req.log?.error({ error }, "Development mock account provisioning failed");
    res.status(503).json({ error: "Development mock account unavailable", code: "DEV_MOCK_ACCOUNT_UNAVAILABLE" });
  }
}