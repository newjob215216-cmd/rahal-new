import type { SQL } from "drizzle-orm";
export type PrototypeQueries = {execute(query: SQL): PromiseLike<{rows: any[]}>};
export type PrototypePublication = {
  ownerId: string; motorcycleId: string; epoch: string; epochStartedAt: unknown;
  snapshotId: string; fingerprint: string; asOf: Date; authorizationAt: Date; result: any;
  epochStartedAtNative?: string;
};
export interface HealthPrototypeBoundary {
  acquire(tx: PrototypeQueries, motorcycleId: string): Promise<void>;
  publish(tx: PrototypeQueries, publication: PrototypePublication): Promise<void>;
  purge(tx: PrototypeQueries, frame: {
    ownerId: string; motorcycleId: string; reason: "EXPLICIT" | "EXPIRED"; asOf: Date;
  }): Promise<void>;
}
/** No production configuration or automatic activation. Local fixture injection
 * is explicit, test-only, and absent from the normal shared database export. */
export function localHealthBoundary(db: any): HealthPrototypeBoundary | undefined {
  const boundary = db.healthPrototypeBoundary;
  if (boundary && process.env.NODE_ENV !== "test") throw Error("Local Health boundary cannot activate here");
  return boundary;
}
