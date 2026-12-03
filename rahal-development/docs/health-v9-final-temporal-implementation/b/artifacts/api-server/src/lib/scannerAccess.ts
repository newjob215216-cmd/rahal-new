import { and, eq, isNull } from "drizzle-orm";
import { lockGarageOwner, resolveAccessibleMotorcycle } from "./garageAccess";

type Tables = typeof import("@workspace/db");
type Transaction = Parameters<Parameters<Tables["db"]["transaction"]>[0]>[0];

/** Call inside the transaction that consumes the authorization. Owner locking
 * shares the ordering used by transfer, deletion and entitlement changes. */
export async function resolveScannerAccess(
  tx: Transaction, tables: Tables, ownerId: string, motorcycleId: string,
  expectedEpoch?: string | null,
) {
  await lockGarageOwner(tx, tables, ownerId);
  const bike: typeof tables.motorcyclesTable.$inferSelect | undefined =
    await resolveAccessibleMotorcycle(tx, tables, ownerId, motorcycleId);
  if (!bike) throw Object.assign(new Error("Motorcycle not found"), { status: 404, code: "MOTORCYCLE_NOT_FOUND" });
  const epoch = (await tx.select().from(tables.motorcycleOwnershipsTable).where(and(
    eq(tables.motorcycleOwnershipsTable.motorcycleId, motorcycleId),
    eq(tables.motorcycleOwnershipsTable.ownerId, ownerId),
    eq(tables.motorcycleOwnershipsTable.status, "CURRENT"),
    isNull(tables.motorcycleOwnershipsTable.endedAt),
  )).limit(1))[0];
  if (!epoch || (expectedEpoch !== undefined && expectedEpoch !== epoch.id)) {
    throw Object.assign(new Error("Scanner ownership context is no longer valid"), {
      status: 409, code: "SCANNER_OWNERSHIP_EPOCH_MISMATCH",
    });
  }
  return { bike, epochId: String(epoch.id) };
}

/** Legacy pending proposals have no captured epoch and must be re-extracted.
 * Never infer historical authority from today's owner. */
export function proposalEpoch(proposal: { ocrData: unknown }): string | null {
  const data = proposal.ocrData as { ownershipEpoch?: unknown } | null;
  return typeof data?.ownershipEpoch === "string" ? data.ownershipEpoch : null;
}