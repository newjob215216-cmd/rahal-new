import AsyncStorage from "@react-native-async-storage/async-storage";
import { customFetch } from "@workspace/api-client-react";
import { appendHistoryOperation, drainHistoryOutbox, readHistoryOutbox, withHistoryAccountLock, type HistoryOperation, type PersistenceStore } from "@workspace/history-sync";
import { getSyncUserId } from "./syncIdentity";
import { uploadPrivateMotorcycleFile } from "./privateUpload";
import { uploadPlatform, prepareNativeUploadSource } from "./privateUploadRuntime";
import { serializeRideOperation } from "./rideOutbox";

export async function enqueueHistoryOperationUnsafe(userId: string, operation: HistoryOperation) {
    const epoch = Number(await AsyncStorage.getItem(`@rahal/clear-epoch/${userId}`) ?? 0) || 0;
    const enriched = { ...operation, clearEpoch: (operation as any).clearEpoch ?? epoch } as any;
    return appendHistoryOperation(AsyncStorage, userId, enriched);
}

export const enqueueHistoryOperation = async (userId: string, operation: HistoryOperation) =>
  withHistoryAccountLock(userId, () => enqueueHistoryOperationUnsafe(userId, operation));

export const pendingHistoryOperations = (userId: string) => readHistoryOutbox(AsyncStorage, userId);

export type HistorySyncTransport = typeof customFetch;

// Outbox values are cached presentation rows, not server commands. Keep routing
// identifiers for legacy receipt compatibility, but never forward read-only
// verification/provenance projections. Do not rotate the durable operation ID.
const scheduleCommandFields = ["id", "motorcycleId", "name", "mileageInterval", "timeIntervalDays",
  "lastCompletedMileage", "lastCompletedAt", "nextMileage", "nextAt", "sourceId", "reminderThresholds"] as const;
const recordCommandFields = ["id", "motorcycleId", "scheduleId", "completedMileage", "completedAt",
  "providerName", "partsUsed", "oilType", "cost", "notes", "receiptUrl"] as const;
function commandFields(value: Record<string, unknown>, fields: readonly string[]) {
  return Object.fromEntries(fields.filter((key) => Object.hasOwn(value, key)).map((key) => [key, value[key]]));
}

async function applyMotorcycleRevisionUnsafe(userId: string, motorcycleId: string, revision: number | undefined) {
  if (!Number.isSafeInteger(revision) || Number(revision) < 1) return;
  const stateKey = `@rahal/history-state/v1/${userId}`;
  const stateRaw = await AsyncStorage.getItem(stateKey);
  if (!stateRaw) return;
  try {
    const state = JSON.parse(stateRaw);
    if (!Array.isArray(state.motorcycles)) return;
    state.motorcycles = state.motorcycles.map((bike: any) =>
      bike.id === motorcycleId ? { ...bike, revision } : bike);
    await AsyncStorage.setItem(stateKey, JSON.stringify(state));
  } catch {
    // The durable outbox remains retryable if an optional cache is corrupt.
  }
}

/**
 * The production transport remains customFetch. The optional transport is
 * deliberately an injection seam for the native ride journal tests; it is not
 * a second networking layer.
 */
export async function sendHistoryOperation(
  userId: string,
  operation: HistoryOperation,
  transport: HistorySyncTransport = customFetch,
) {
  if (getSyncUserId() !== userId) throw new Error("Sync identity changed");
  const value = operation.value as any;
  if (operation.kind === "motorcycle") {
    const uploadImage = async (imageUri: string) => {
      const prepared = uploadPlatform !== "web"
        ? await prepareNativeUploadSource(imageUri, value.imageSize)
        : null;
      const sourceUri = prepared?.uri ?? imageUri;
      try {
        if (prepared) {
          if (!["image/jpeg", "image/png", "image/webp"].includes(value.imageMimeType)) {
            throw new Error("Motorcycle photo is blocked: unsupported image MIME type");
          }
          return await uploadPrivateMotorcycleFile({
            motorcycleId: value.id, name: value.imageName || imageUri.split("/").pop() || "motorcycle.jpg",
            mimeType: value.imageMimeType, size: prepared.size, nativeFileUri: sourceUri,
          });
        }
      let response: Response;
      try {
        response = await fetch(sourceUri);
      } catch {
        throw new Error("Motorcycle photo is blocked: local image is inaccessible");
      }
      if (!response.ok) throw new Error("Motorcycle photo is blocked: local image is inaccessible");
      let blob: Blob;
      try {
        blob = await response.blob();
      } catch {
        throw new Error("Motorcycle photo is blocked: local image is inaccessible");
      }
      const mimeType = value.imageMimeType ?? blob.type;
      if (!["image/jpeg", "image/png", "image/webp"].includes(mimeType)) {
        throw new Error("Motorcycle photo is blocked: unsupported image MIME type");
      }
      return await uploadPrivateMotorcycleFile({
        motorcycleId: value.id, name: value.imageName || imageUri.split("/").pop() || "motorcycle.jpg",
        mimeType: mimeType as "image/jpeg" | "image/png" | "image/webp",
        bytes: blob,
      });
      } finally {
        await prepared?.cleanup();
      }
    };
    const hasPendingImage = Boolean(value.imageUri);
    const claimId = value.imageClaimId ?? value.claimId;
    const objectPath = value.imageObjectPath ?? value.objectPath;
    const stagedClaim = typeof claimId === "string" && typeof objectPath === "string";
    // A staged attachment is already past the base mutation.  In particular,
    // never replay the stale expectedRevision through generic sync.
    if (stagedClaim) {
      try {
        const attached = await transport<{ revision: number }>(`/api/motorcycles/${encodeURIComponent(value.id)}/photo`, {
          method: "POST", responseType: "json", body: JSON.stringify({
            operationId: value.imageOperationId ?? operation.operationId,
            claimId,
            expectedRevision: value.imageExpectedRevision ?? operation.expectedRevision,
          }),
        });
        await applyMotorcycleRevisionUnsafe(userId, value.id, attached.revision);
        return { ...operation, value: { ...value, revision: attached.revision } };
      } catch (error: any) {
        // A lost response must replay the old request first (above). Only an
        // explicit expired/invalid claim may start a new upload; other 409s
        // (notably revision conflicts) must remain visible to the outbox.
        const expired = typeof value.imageClaimExpiresAt === "string" &&
          new Date(value.imageClaimExpiresAt).getTime() <= Date.now();
        const invalidClaim = error?.code === "UPLOAD_CLAIM_INVALID" ||
          error?.body?.code === "UPLOAD_CLAIM_INVALID" ||
          error?.data?.code === "UPLOAD_CLAIM_INVALID";
        if (!expired || !invalidClaim || value.imageReuploadAttempted) throw error;
        if (!value.imageUri) throw new Error("Motorcycle photo is blocked: local image is inaccessible");
        const ticket = await uploadImage(value.imageUri);
        const imageOperationId = (globalThis as any).crypto?.randomUUID?.() ??
          `${Date.now()}-${Math.random().toString(36).slice(2)}`;
        const entries = await enqueueHistoryOperationUnsafe(userId, {
          ...operation, operationId: imageOperationId,
          expectedRevision: value.imageExpectedRevision ?? operation.expectedRevision,
          value: {
            ...value, imageClaimId: ticket.claimId, imageObjectPath: ticket.objectPath,
            imageClaimExpiresAt: ticket.expiresAt, imageExpectedRevision: value.imageExpectedRevision ?? operation.expectedRevision,
            imageOperationId, claimId: ticket.claimId, objectPath: ticket.objectPath,
            imageReuploadAttempted: true,
          },
        });
        const replacement = entries.find((item) => item.kind === operation.kind && item.id === operation.id)!;
        return sendHistoryOperation(userId, replacement, transport);
      }
    }
    const mutation = await transport<{ revision: number }>("/api/sync/mutate", {
      method: "POST", responseType: "json", body: JSON.stringify({
      operationId: (operation as any).operationId,
      entityId: value.id,
      entityType: "motorcycle",
      operation: value.deletedAt ? "delete" : "upsert",
      expectedRevision: (operation as HistoryOperation & { expectedRevision?: number }).expectedRevision,
      clearEpoch: (operation as any).clearEpoch ?? 0,
      data: {
        manufacturer: value.manufacturer, model: value.model,
        modelYear: Number(value.year), engineSize: value.engineSize,
        configurationId: value.configurationId,
        variant: value.variant,
        market: value.market,
        currentMileage: value.mileage, nickname: value.nickname,
        // Images use the claim + photo endpoint, never generic sync.
        imageUrl: undefined,
      },
      }),
    });
    if (hasPendingImage) {
        const ticket = await uploadImage(value.imageUri);
        const imageOperationId = (globalThis as any).crypto?.randomUUID?.() ??
          `${Date.now()}-${Math.random().toString(36).slice(2)}`;
        const entries = await enqueueHistoryOperationUnsafe(userId, {
          ...operation,
          expectedRevision: mutation.revision,
          operationId: imageOperationId,
          value: {
            ...value, imageUrl: undefined,
            imageClaimId: ticket.claimId, imageObjectPath: ticket.objectPath,
            imageClaimExpiresAt: ticket.expiresAt, imageExpectedRevision: mutation.revision, imageOperationId,
            claimId: ticket.claimId, objectPath: ticket.objectPath,
            imageReuploadAttempted: false,
          },
        });
        operation = entries.find((item) => item.kind === operation.kind && item.id === operation.id)!;
        return sendHistoryOperation(userId, operation, transport);
    }
    // Keep the server revision on the acknowledged value and cache it before
    // acknowledging. This makes consecutive offline mileage writes carry the
    // server's revision rather than a stale React closure revision.
    await applyMotorcycleRevisionUnsafe(userId, value.id, mutation.revision);
    return { ...operation, value: { ...value, revision: mutation.revision } };
  }
  if (operation.kind === "ride") {
    const request = serializeRideOperation(operation);
    const result = await transport<{ motorcycleRevision?: number }>(request.url, request.options);
    await applyMotorcycleRevisionUnsafe(userId, value.motorcycleId, result.motorcycleRevision);
    return;
  }
  if (operation.kind === "maintenance-schedule") {
    await transport("/api/sync/mutate", { method: "POST", responseType: "json", body: JSON.stringify({
      operationId: (operation as any).operationId, entityType: "maintenance-schedule", entityId: value.id,
      motorcycleId: value.motorcycleId, clearEpoch: (operation as any).clearEpoch ?? 0,
      expectedRevision: (operation as any).expectedRevision, data: commandFields(value, scheduleCommandFields),
    })});
    return;
  }
  if (value.receiptUri && (!value.receiptUrl?.startsWith("/objects/") || new Date(value.receiptClaimExpiresAt ?? 0) <= new Date())) {
    const response = await fetch(value.receiptUri);
    if (!response.ok) throw new Error("Could not read maintenance receipt");
    const blob = await response.blob();
    const ticket = await uploadPrivateMotorcycleFile({
      motorcycleId: value.motorcycleId, name: value.receiptUri.split("/").pop() || "receipt",
      mimeType: (["image/jpeg", "image/png", "image/webp", "application/pdf"].includes(blob.type) ? blob.type : "application/pdf") as any,
      bytes: blob,
    });
    const entries = await enqueueHistoryOperationUnsafe(userId, { ...operation, value: { ...value, receiptUrl: ticket.objectPath, receiptClaimExpiresAt: ticket.expiresAt } });
    operation = entries.find((item) => item.kind === operation.kind && item.id === operation.id)!;
    value.receiptUrl = ticket.objectPath;
    value.receiptClaimExpiresAt = ticket.expiresAt;
  }
  if (getSyncUserId() !== userId) throw new Error("Sync identity changed");
  const remote = commandFields(value, recordCommandFields);
  // Local records use these aliases; server response rows use canonical names.
  if (remote.providerName === undefined && typeof value.workshop === "string") remote.providerName = value.workshop;
  if (remote.partsUsed === undefined && Array.isArray(value.parts)) remote.partsUsed = value.parts;
  // The only writable verification value is the existing owner-recorded label.
  if (value.verification === "owner_recorded") remote.verification = value.verification;
  await transport("/api/sync/mutate", { method: "POST", responseType: "json", body: JSON.stringify({
    operationId: (operation as any).operationId, entityType: "maintenance-record", entityId: value.id,
    motorcycleId: value.motorcycleId, clearEpoch: (operation as any).clearEpoch ?? 0,
    expectedRevision: (operation as any).expectedRevision, data: remote,
  })}).catch(async (error) => {
    if (value.receiptUri && (error as any)?.status === 400) {
      await enqueueHistoryOperationUnsafe(userId, { ...operation, value: { ...value, receiptUrl: undefined, receiptClaimExpiresAt: undefined } });
    }
    throw error;
  });
  return operation;
}

export function replayHistoryOutbox(
  userId: string,
  options: { store?: PersistenceStore; transport?: HistorySyncTransport } = {},
) {
  const store = options.store ?? AsyncStorage;
  const transport = options.transport ?? customFetch;
  return withHistoryAccountLock(userId, () => drainHistoryOutbox(
    store, userId, (operation) => sendHistoryOperation(userId, operation, transport),
    () => getSyncUserId() === userId,
  ));
}
/** Must only be called from an existing account transaction. */
export function replayHistoryOutboxUnsafe(
  userId: string,
  options: { store?: PersistenceStore; transport?: HistorySyncTransport } = {},
) {
  const store = options.store ?? AsyncStorage;
  const transport = options.transport ?? customFetch;
  return drainHistoryOutbox(store, userId, (operation) => sendHistoryOperation(userId, operation, transport), () => getSyncUserId() === userId);
}

export async function pullHistoryChangesUnsafe(userId: string) {
  if (getSyncUserId() !== userId) throw new Error("Sync identity changed");
  const committed = await AsyncStorage.getItem(`@rahal/history-state/v1/${userId}`);
  let cursor = 0;
  try {
    const decoded = JSON.parse(committed ?? "{}");
    if (decoded.cursor != null && (!Number.isSafeInteger(Number(decoded.cursor)) || Number(decoded.cursor) < 0)) {
      throw new Error("cursor must be a non-negative integer");
    }
    cursor = Number(decoded.cursor ?? 0);
  } catch (error) {
    throw new Error(`History cursor is corrupted for account ${userId}; refresh state before syncing (${error instanceof Error ? error.message : "invalid JSON"})`);
  }
  const changes: any[] = [];
  let next = cursor;
  let clearEpoch = Number(await AsyncStorage.getItem(`@rahal/clear-epoch/${userId}`) ?? 0) || 0;
  const maxPages = 50;
  for (let page = 0; page < maxPages; page++) {
    const response = await customFetch<{ cursor: number; clearEpoch?: number; changes: any[] }>(`/api/sync/pull?cursor=${next}`, { responseType: "json" });
    if (!Number.isSafeInteger(response.cursor) || response.cursor < next || !Array.isArray(response.changes)) {
      throw new Error("History sync returned an invalid cursor/page; no local cursor was advanced");
    }
    changes.push(...response.changes);
    clearEpoch = Math.max(clearEpoch, Number(response.clearEpoch ?? 0));
    if (response.cursor <= next || response.changes.length === 0) break;
    next = response.cursor;
    if (page === maxPages - 1) throw new Error("History sync pull exceeded the safe page limit; retry later");
  }
  return { cursor: next, clearEpoch, changes };
}

export function commitHistoryPullUnsafe<TBike, TRide>(userId: string, state: { motorcycles: TBike[]; rides: TRide[] }, cursor: number) {
  if (!Number.isSafeInteger(cursor) || cursor < 0) throw new Error("Cannot commit an invalid history cursor");
  return AsyncStorage.setItem(`@rahal/history-state/v1/${userId}`, JSON.stringify({ ...state, cursor }));
}

export async function quarantineHistoryOperations(userId: string) {
  return withHistoryAccountLock(userId, () => quarantineHistoryOperationsUnsafe(userId));
}
export async function quarantineHistoryOperationsUnsafe(userId: string) {
  const pending = await pendingHistoryOperations(userId);
  if (!pending.length) return;
  await AsyncStorage.setItem(`@rahal/history-quarantine/${userId}/${Date.now()}`, JSON.stringify(pending));
  await AsyncStorage.setItem(`@rahal/history-outbox/${userId}`, "[]");
}

function operationMotorcycleId(operation: HistoryOperation) {
  if (operation.kind === "motorcycle") return operation.id;
  const value = operation.value as { motorcycleId?: string };
  return value?.motorcycleId;
}

/** Removes stale writes for motorcycles that another owner accepted. */
export async function quarantineTransferredHistoryOperations(userId: string, motorcycleIds: Set<string>) {
  return withHistoryAccountLock(userId, () => quarantineTransferredHistoryOperationsUnsafe(userId, motorcycleIds));
}

export async function quarantineTransferredHistoryOperationsUnsafe(userId: string, motorcycleIds: Set<string>) {
    if (!motorcycleIds.size) return;
    const pending = await pendingHistoryOperations(userId);
    const stale = pending.filter((operation) => motorcycleIds.has(operationMotorcycleId(operation) ?? ""));
    if (!stale.length) return;
    const retained = pending.filter((operation) => !motorcycleIds.has(operationMotorcycleId(operation) ?? ""));
    await AsyncStorage.setItem(`@rahal/history-quarantine/${userId}/${Date.now()}`, JSON.stringify(stale));
    await AsyncStorage.setItem(`@rahal/history-outbox/${userId}`, JSON.stringify(retained));
}

export async function clearSynchronizedHistoryUnsafe(userId: string) {
    if (getSyncUserId() !== userId) throw new Error("Sync identity changed; pending work was retained");
    const key = `@rahal/clear-garage-operation/${userId}`;
    const operationId = (await AsyncStorage.getItem(key)) ?? ((globalThis as any).crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`);
    await AsyncStorage.setItem(key, operationId);
    const result = await customFetch<{ clearEpoch?: number }>("/api/sync/clear", { method: "POST", responseType: "json", body: JSON.stringify({ operationId }) });
    if (getSyncUserId() !== userId) throw new Error("Sync identity changed; pending work was retained");
    if (result?.clearEpoch !== undefined) await AsyncStorage.setItem(`@rahal/clear-epoch/${userId}`, String(result.clearEpoch));
    await AsyncStorage.removeItem(key);
    await quarantineHistoryOperationsUnsafe(userId);
    return result;
}
export const clearSynchronizedHistory = (userId: string) => withHistoryAccountLock(userId, () => clearSynchronizedHistoryUnsafe(userId));

/** Safe wrappers for callers that do not already hold the account lock. */
export const pullHistoryChanges = (userId: string) => withHistoryAccountLock(userId, () => pullHistoryChangesUnsafe(userId));
export const commitHistoryPull = <TBike, TRide>(userId: string, state: { motorcycles: TBike[]; rides: TRide[] }, cursor: number) =>
  withHistoryAccountLock(userId, () => commitHistoryPullUnsafe(userId, state, cursor));