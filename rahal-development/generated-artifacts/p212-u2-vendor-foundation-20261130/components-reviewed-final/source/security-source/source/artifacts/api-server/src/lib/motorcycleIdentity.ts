import { randomBytes, randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";

export const RAHAL_MOTORCYCLE_ID_PATTERN = /^RAHAL-MC-[A-F0-9]{32}$/;
const MAX_IDENTITY_ATTEMPTS = 5;

/** Generates a public-safe, non-sequential motorcycle identity inside the trusted server boundary. */
export function generateRahalMotorcycleId() {
  return `RAHAL-MC-${randomBytes(16).toString("hex").toUpperCase()}`;
}

export class MotorcycleIdentityCollisionError extends Error {
  constructor() {
    super("Unable to assign a permanent motorcycle identity");
  }
}

type InsertArgs = {
  tx: any;
  tables: { motorcyclesTable: any; motorcycleIdentityReservationsTable: any; motorcycleOwnershipsTable?: any };
  values: Record<string, unknown>;
  identityGenerator?: () => string;
};

/**
 * Keeps the existing `motorcycles.id` as the private relationship/sync key.
 * The immutable RAHAL identity is generated only by this server helper.
 */
export async function insertMotorcycleWithIdentity({
  tx,
  tables,
  values,
  identityGenerator = generateRahalMotorcycleId,
}: InsertArgs) {
  const [existingBeforeReservation] = await tx.select().from(tables.motorcyclesTable)
    .where(eq(tables.motorcyclesTable.id, values.id as string))
    .limit(1);
  if (existingBeforeReservation) return { row: existingBeforeReservation, created: false };

  for (let attempt = 0; attempt < MAX_IDENTITY_ATTEMPTS; attempt += 1) {
    const rahalMotorcycleId = identityGenerator();
    if (!RAHAL_MOTORCYCLE_ID_PATTERN.test(rahalMotorcycleId)) {
      throw new Error("Motorcycle identity generator returned an invalid value");
    }
    const [reservation] = await tx.insert(tables.motorcycleIdentityReservationsTable)
      .values({ rahalMotorcycleId })
      .onConflictDoNothing()
      .returning();
    if (!reservation) continue;

    const [created] = await tx.insert(tables.motorcyclesTable)
      .values({ ...values, rahalMotorcycleId })
      .onConflictDoNothing()
      .returning();
    if (created) {
      if (tables.motorcycleOwnershipsTable) {
        await tx.insert(tables.motorcycleOwnershipsTable).values({
          id: randomUUID(), motorcycleId: created.id, ownerId: created.ownerId, status: "CURRENT",
        }).onConflictDoNothing();
      }
      return { row: created, created: true };
    }

    // A conflict on the existing private key is a retry; a missing private key
    // means the generated public identity collided and must be retried.
    const [existing] = await tx.select().from(tables.motorcyclesTable)
      .where(eq(tables.motorcyclesTable.id, values.id as string))
      .limit(1);
    if (existing) return { row: existing, created: false };
  }
  throw new MotorcycleIdentityCollisionError();
}