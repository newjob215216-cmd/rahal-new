const LEGACY_KEYS = ["@rahal/garage", "@rahal/rides", "@rahal/maintenance-v1"];
export const migrationSnapshotKey = (userId) => `@rahal/migration-snapshot/v1/${userId}`;
export const legacyMigrationClaimKey = "@rahal/legacy-migration-claim/v1";
const legacyClaimChains = new Map();
function serializeLegacyClaim(work) {
    const key = legacyMigrationClaimKey;
    const previous = legacyClaimChains.get(key) ?? Promise.resolve();
    const next = previous.then(work, work);
    legacyClaimChains.set(key, next);
    const cleanup = () => { if (legacyClaimChains.get(key) === next)
        legacyClaimChains.delete(key); };
    void next.then(cleanup, cleanup);
    return next;
}
const array = (value) => Array.isArray(value) ? value : [];
const parse = (raw) => raw ? JSON.parse(raw) : undefined;
export async function ensureMigrationSnapshot(store, userId, now = new Date()) {
    return serializeLegacyClaim(async () => {
        const existing = await readMigrationSnapshot(store, userId);
        if (existing)
            return existing;
        const rawClaim = await store.getItem(legacyMigrationClaimKey);
        const claim = rawClaim ? JSON.parse(rawClaim) : null;
        if (claim && claim.ownerUserId !== userId)
            return null;
        if (claim?.status === "migrated")
            return null;
        // Persist ownership before reading/copying legacy data so a concurrent sign-in
        // cannot ever produce a second user snapshot.
        if (!claim)
            await store.setItem(legacyMigrationClaimKey, JSON.stringify({ ownerUserId: userId, status: "pending" }));
        const verified = JSON.parse((await store.getItem(legacyMigrationClaimKey)));
        if (verified.ownerUserId !== userId || verified.status === "migrated")
            return null;
        const [garageRaw, ridesRaw, maintenanceRaw] = await Promise.all(LEGACY_KEYS.map((key) => store.getItem(key)));
        const maintenance = (parse(maintenanceRaw) ?? {});
        const snapshot = {
            version: 1, userId, state: verified.status === "keep_for_now" ? "keep_for_now" : "pending", capturedAt: now.toISOString(),
            payload: { motorcycles: array(parse(garageRaw)), rides: array(parse(ridesRaw)), schedules: array(maintenance.schedules), records: array(maintenance.records) },
        };
        await store.setItem(migrationSnapshotKey(userId), JSON.stringify(snapshot));
        return snapshot;
    });
}
export async function readMigrationSnapshot(store, userId) {
    const claimRaw = await store.getItem(legacyMigrationClaimKey);
    const claim = claimRaw ? JSON.parse(claimRaw) : null;
    if (claim && claim.ownerUserId !== userId)
        return null;
    const raw = await store.getItem(migrationSnapshotKey(userId));
    return raw ? JSON.parse(raw) : null;
}
export async function keepMigrationSnapshot(store, userId) {
    return serializeLegacyClaim(async () => {
        const snapshot = await readMigrationSnapshot(store, userId);
        if (!snapshot || snapshot.state === "migrated")
            return snapshot;
        const claimRaw = await store.getItem(legacyMigrationClaimKey);
        const claim = claimRaw ? JSON.parse(claimRaw) : null;
        if (!claim || claim.ownerUserId !== userId)
            return null;
        const next = { ...snapshot, state: "keep_for_now" };
        await store.setItem(legacyMigrationClaimKey, JSON.stringify({ ...claim, status: "keep_for_now" }));
        await store.setItem(migrationSnapshotKey(userId), JSON.stringify(next));
        return next;
    });
}
export async function retireMigrationSnapshot(store, userId) {
    return serializeLegacyClaim(async () => {
        const snapshot = await readMigrationSnapshot(store, userId);
        const claimRaw = await store.getItem(legacyMigrationClaimKey);
        const claim = claimRaw ? JSON.parse(claimRaw) : null;
        if (!snapshot || !claim || claim.ownerUserId !== userId)
            return null;
        const next = { ...snapshot, state: "migrated" };
        delete next.payload;
        await store.setItem(migrationSnapshotKey(userId), JSON.stringify(next));
        await store.setItem(legacyMigrationClaimKey, JSON.stringify({ ...claim, status: "migrated" }));
        await Promise.all(LEGACY_KEYS.map((key) => store.removeItem ? store.removeItem(key) : store.setItem(key, "")));
        return next;
    });
}
export const migrationStageKey = (userId) => `@rahal/migration-stage/v1/${userId}`;
const localUri = (value) => typeof value === "string" && !value.startsWith("/objects/") ? value : null;
export function migrationAttachmentTasks(snapshot) {
    const tasks = [];
    for (const bike of (snapshot.payload?.motorcycles ?? [])) {
        const uri = localUri(bike.imageUri);
        if (uri)
            tasks.push({ key: `motorcycle:${bike.id}:image`, uri, motorcycleId: String(bike.id), target: "imageUrl" });
    }
    for (const record of (snapshot.payload?.records ?? [])) {
        const uri = localUri(record.receiptUri ?? record.receiptUrl);
        if (uri)
            tasks.push({ key: `record:${record.id}:receipt`, uri, motorcycleId: String(record.motorcycleId), target: "receiptUrl" });
    }
    return tasks;
}
// These are migration commands, not cached presentation rows. Keep the fields
// consumed by /account/migrate (including legacy aliases and ride validation
// inputs); never send display verification flags or response-only authority.
const migrationFields = {
    motorcycles: ["id", "rahalMotorcycleId", "manufacturer", "model", "year", "engineSize", "mileage", "nickname", "imageUrl"],
    rides: ["id", "motorcycleId", "startedAt", "endedAt", "distanceKm", "durationSeconds", "averageSpeedKmh", "maxSpeedKmh", "route", "startLocation", "endLocation", "clientRequestId"],
    schedules: ["id", "motorcycleId", "name", "mileageInterval", "timeIntervalDays", "nextMileage", "lastCompletedMileage", "lastCompletedAt", "nextAt", "reminderThresholds"],
    records: ["id", "motorcycleId", "scheduleId", "completedMileage", "completedAt", "providerName", "workshop", "partsUsed", "parts", "oilType", "cost", "notes", "receiptUrl"],
};
function migrationCommand(item, collection) {
    if (!item || typeof item !== "object" || Array.isArray(item))
        throw new Error(`Invalid legacy ${collection} item`);
    const row = item;
    return Object.fromEntries(migrationFields[collection].filter((key) => Object.hasOwn(row, key)).map((key) => [key, row[key]]));
}
export function buildStagedMigration(snapshot, paths, now = new Date()) {
    const payload = JSON.parse(JSON.stringify(snapshot.payload ?? { motorcycles: [], rides: [], schedules: [], records: [] }));
    // The endpoint has never imported these optional collections. Do not report
    // success/retire a snapshot that contains data it cannot migrate.
    if (payload.parts?.length || payload.documents?.length)
        throw new Error("Legacy parts and documents cannot be migrated by this endpoint");
    const tasks = migrationAttachmentTasks(snapshot);
    for (const bike of payload.motorcycles) {
        const entry = paths[`motorcycle:${bike.id}:image`];
        const path = entry && new Date(entry.expiresAt) > now ? entry.objectPath : undefined;
        const existing = typeof bike.imageUri === "string" && bike.imageUri.startsWith("/objects/") ? bike.imageUri : undefined;
        delete bike.imageUri;
        if (path ?? existing)
            bike.imageUrl = path ?? existing;
    }
    for (const record of payload.records) {
        const entry = paths[`record:${record.id}:receipt`];
        const path = entry && new Date(entry.expiresAt) > now ? entry.objectPath : undefined;
        if (localUri(record.receiptUri ?? record.receiptUrl)) {
            delete record.receiptUri;
            delete record.receiptUrl;
            if (path)
                record.receiptUrl = path;
        }
        else if (typeof record.receiptUri === "string" && record.receiptUri.startsWith("/objects/")) {
            record.receiptUrl = record.receiptUri;
        }
    }
    const valid = (key) => paths[key] && new Date(paths[key].expiresAt) > now;
    const command = {
        motorcycles: payload.motorcycles.map((item) => migrationCommand(item, "motorcycles")),
        rides: payload.rides.map((item) => migrationCommand(item, "rides")),
        schedules: payload.schedules.map((item) => migrationCommand(item, "schedules")),
        records: payload.records.map((item) => migrationCommand(item, "records")),
    };
    return { payload: command, pending: tasks.filter((task) => !valid(task.key)), ready: tasks.every((task) => Boolean(valid(task.key))) };
}
export async function readMigrationStage(store, userId) {
    const raw = await store.getItem(migrationStageKey(userId));
    return raw ? JSON.parse(raw) : {};
}
export async function saveMigrationStagePath(store, userId, key, entry) {
    const current = await readMigrationStage(store, userId);
    const next = { ...current, [key]: entry };
    await store.setItem(migrationStageKey(userId), JSON.stringify(next));
    return next;
}
export async function clearMigrationStage(store, userId) {
    await store.setItem(migrationStageKey(userId), JSON.stringify({}));
}
export const canRetireStagedMigration = (staged, migrated) => staged.ready && migrated;
export const historyOutboxKey = (userId) => `@rahal/history-outbox/${userId}`;
export const historyOutboxVersionKey = (userId) => `@rahal/history-outbox-version/${userId}`;
export const scopedHistoryStateKey = (userId) => `@rahal/history-state/v1/${userId}`;
export const historySyncCursorKey = (userId) => `@rahal/history-cursor/v1/${userId}`;
const queueChains = new Map();
const drainChains = new Map();
/** Serialize every mutation of an account's journal, including callers that
 * need to compose enqueue/replay/cleanup operations. */
const accountChains = new Map();
export function withHistoryAccountLock(userId, work) {
    const previous = accountChains.get(userId) ?? Promise.resolve();
    const next = previous.then(work, work);
    accountChains.set(userId, next);
    const cleanup = () => { if (accountChains.get(userId) === next)
        accountChains.delete(userId); };
    void next.then(cleanup, cleanup);
    return next;
}
/** Safe transaction boundary for a complete account reconciliation. */
export const withHistoryAccountTransaction = withHistoryAccountLock;
function serializeQueue(userId, work) {
    const previous = queueChains.get(userId) ?? Promise.resolve();
    const next = previous.then(work, work);
    queueChains.set(userId, next);
    const cleanup = () => { if (queueChains.get(userId) === next)
        queueChains.delete(userId); };
    void next.then(cleanup, cleanup);
    return next;
}
const identity = (operation) => operation.operationId ?? `${operation.kind}:${operation.id}`;
function canonical(value) {
    if (value === null || typeof value !== "object")
        return JSON.stringify(value);
    if (Array.isArray(value))
        return `[${value.map(canonical).join(",")}]`;
    return `{${Object.keys(value).sort().map((key) => `${JSON.stringify(key)}:${canonical(value[key])}`).join(",")}}`;
}
const requestFingerprint = (operation) => canonical({
    kind: operation.kind, id: operation.id, value: operation.value,
    expectedRevision: operation.expectedRevision, clearEpoch: operation.clearEpoch,
});
const newOperationId = () => {
    const uuid = globalThis.crypto?.randomUUID;
    return typeof uuid === "function" ? uuid.call(globalThis.crypto) : `${Date.now()}-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`;
};
export async function appendHistoryOperation(store, userId, operation) {
    return serializeQueue(userId, async () => {
        const key = historyOutboxKey(userId);
        const raw = await store.getItem(key);
        let entries;
        try {
            const decoded = raw ? JSON.parse(raw) : [];
            if (!Array.isArray(decoded))
                throw new Error("outbox is not an array");
            entries = decoded;
        }
        catch (error) {
            throw new Error(`History outbox is corrupted for account ${userId}; pending work was not changed (${error instanceof Error ? error.message : "invalid JSON"})`);
        }
        const versionRaw = await store.getItem(historyOutboxVersionKey(userId));
        const nextVersion = Number(versionRaw ?? 0) + 1;
        await store.setItem(historyOutboxVersionKey(userId), String(nextVersion));
        // The outbox is a one-entry journal per logical entity mutation. A caller
        // that does not carry an operationId is replacing the pending mutation for
        // that entity (for example, a staged attachment update), not creating a
        // second write. Preserve the original receipt ID so an in-flight retry
        // remains idempotent; genuinely new entities receive a fresh ID.
        const prior = entries.find((item) => item.kind === operation.kind && item.id === operation.id);
        const sameRequest = prior && requestFingerprint(prior) === requestFingerprint(operation);
        const versioned = {
            ...operation,
            operationId: sameRequest ? prior.operationId : (operation.operationId && !prior ? operation.operationId : newOperationId()),
            revision: nextVersion,
        };
        const next = entries.filter((item) => !(item.kind === operation.kind && item.id === operation.id));
        next.push(versioned);
        await store.setItem(key, JSON.stringify(next));
        return next;
    });
}
export function readHistoryOutbox(store, userId) {
    return serializeQueue(userId, async () => {
        const raw = await store.getItem(historyOutboxKey(userId));
        try {
            const decoded = raw ? JSON.parse(raw) : [];
            if (!Array.isArray(decoded))
                throw new Error("outbox is not an array");
            return decoded;
        }
        catch (error) {
            throw new Error(`History outbox is corrupted for account ${userId}; repair storage before retrying (${error instanceof Error ? error.message : "invalid JSON"})`);
        }
    });
}
export function acknowledgeHistoryOperation(store, userId, confirmed, canAcknowledge = () => true) {
    return serializeQueue(userId, async () => {
        const key = historyOutboxKey(userId);
        const raw = await store.getItem(key);
        const entries = raw ? JSON.parse(raw) : [];
        if (!await canAcknowledge())
            return entries;
        const next = entries.filter((item) => identity(item) !== identity(confirmed) || (item.revision ?? 0) !== (confirmed.revision ?? 0));
        await store.setItem(key, JSON.stringify(next));
        return next;
    });
}
export function permanentHistoryError(error) {
    const status = Number(error?.status);
    if (!Number.isFinite(status) || status < 400 || status >= 500)
        return null;
    return { code: `HTTP_${status}`, error: error instanceof Error ? error.message : `Request rejected (${status})` };
}
export function historySyncError(operations) {
    return operations.find((operation) => operation.blocked)?.blocked?.error ?? null;
}
export function blockHistoryOperation(store, userId, operation, error) {
    const blocked = permanentHistoryError(error);
    return blocked ? appendHistoryOperation(store, userId, { ...operation, blocked }) : Promise.resolve(null);
}
export async function drainHistoryOutbox(store, userId, send, isCurrentIdentity = () => true) {
    const previous = drainChains.get(userId) ?? Promise.resolve();
    const run = previous.then(() => drainHistoryOutboxNow(store, userId, send, isCurrentIdentity), () => drainHistoryOutboxNow(store, userId, send, isCurrentIdentity));
    drainChains.set(userId, run);
    const cleanup = () => { if (drainChains.get(userId) === run)
        drainChains.delete(userId); };
    void run.then(cleanup, cleanup);
    return run;
}
async function drainHistoryOutboxNow(store, userId, send, isCurrentIdentity) {
    const rank = {
        motorcycle: 0, "maintenance-schedule": 1, ride: 2, "maintenance-record": 3,
    };
    const entries = (await readHistoryOutbox(store, userId)).sort((a, b) => rank[a.kind] - rank[b.kind]);
    for (const operation of entries) {
        if (!await isCurrentIdentity())
            break;
        if (operation.blocked)
            continue;
        try {
            const sentOperation = await send(operation) ?? operation;
            if (!await isCurrentIdentity())
                break;
            await acknowledgeHistoryOperation(store, userId, sentOperation, isCurrentIdentity);
        }
        catch (error) {
            // Retain every operation. Permanent client/validation rejections are
            // explicitly blocked until the user edits/replaces their local data.
            await blockHistoryOperation(store, userId, operation, error);
        }
    }
    return readHistoryOutbox(store, userId);
}
export function recoverPendingRides(remoteBikes, remoteRides, pending) {
    const remoteIds = new Set(remoteRides.map((ride) => ride.id));
    const pendingRides = pending.filter((item) => item.kind === "ride").map((item) => item.value);
    const missing = pendingRides.filter((ride) => !remoteIds.has(ride.id));
    const mileageFor = (bike) => pending.filter((item) => item.kind === "ride" && item.value.motorcycleId === bike.id)
        .reduce((mileage, item) => {
        const ride = item.value;
        const before = Number(ride.mileageBefore);
        const after = Number.isFinite(Number(ride.mileageAfter))
            ? Number(ride.mileageAfter)
            : Math.round((before + Number(ride.distanceKm || 0)) * 10) / 10;
        if (Number.isFinite(before))
            return mileage === before || mileage < after ? after : mileage;
        return remoteIds.has(ride.id) ? mileage : mileage + Number(ride.distanceKm || 0);
    }, bike.mileage);
    return {
        rides: [...remoteRides, ...missing],
        motorcycles: remoteBikes.map((bike) => ({
            ...bike,
            mileage: mileageFor(bike),
        })),
    };
}
export function reconcilePendingRidesWithRemote(remoteBikes, remoteRides, pending) {
    const remoteIds = new Set(remoteRides.flatMap((ride) => {
        const clientId = ride.clientRequestId;
        return clientId ? [ride.id, clientId] : [ride.id];
    }));
    const missing = pending
        .filter((item) => {
        if (item.kind !== "ride")
            return false;
        const ride = item.value;
        return !remoteIds.has(ride.clientRequestId ?? ride.id ?? item.id);
    })
        .map((item) => item.value);
    return {
        rides: [...remoteRides, ...missing],
        motorcycles: remoteBikes.map((bike) => ({
            ...bike,
            mileage: bike.mileage + missing
                .filter((ride) => ride.motorcycleId === bike.id)
                .reduce((sum, ride) => sum + Number(ride.distanceKm || 0), 0),
        })),
    };
}
export async function readScopedHistoryState(store, userId, garageKey, ridesKey) {
    const combined = await store.getItem(scopedHistoryStateKey(userId));
    if (combined)
        return JSON.parse(combined);
    const [garage, rides] = await Promise.all([store.getItem(garageKey), store.getItem(ridesKey)]);
    return {
        motorcycles: garage ? JSON.parse(garage) : [],
        rides: rides ? JSON.parse(rides) : [],
    };
}
export async function writeScopedHistoryState(store, userId, state) {
    const raw = await store.getItem(scopedHistoryStateKey(userId));
    const cursor = raw ? JSON.parse(raw)?.cursor : undefined;
    return store.setItem(scopedHistoryStateKey(userId), JSON.stringify(cursor === undefined ? state : { ...state, cursor }));
}
export async function readHistorySyncCursor(store, userId) {
    const combined = await store.getItem(scopedHistoryStateKey(userId));
    if (combined) {
        const committed = JSON.parse(combined)?.cursor;
        if (Number.isSafeInteger(committed) && committed >= 0)
            return committed;
    }
    const raw = await store.getItem(historySyncCursorKey(userId));
    if (!raw)
        return 0;
    const cursor = JSON.parse(raw)?.cursor;
    return Number.isSafeInteger(cursor) && cursor >= 0 ? cursor : 0;
}
export function writeHistorySyncCursor(store, userId, cursor) {
    if (!Number.isSafeInteger(cursor) || cursor < 0)
        throw new Error("Invalid sync cursor");
    return store.setItem(historySyncCursorKey(userId), JSON.stringify({ cursor }));
}
export function writeScopedHistoryCommit(store, userId, state, cursor) {
    if (!Number.isSafeInteger(cursor) || cursor < 0)
        throw new Error("Invalid sync cursor");
    return store.setItem(scopedHistoryStateKey(userId), JSON.stringify({ ...state, cursor }));
}
export function maintenanceCompletionOperations(schedule, record) {
    return [
        { kind: "maintenance-schedule", id: schedule.id, value: schedule, expectedRevision: schedule.revision > 1 ? schedule.revision - 1 : undefined },
        { kind: "maintenance-record", id: record.id, value: record },
    ];
}
export const mapRemoteMotorcycleFields = (bike, imageUri) => ({
    id: bike.id, manufacturer: bike.manufacturer, model: bike.model,
    rahalMotorcycleId: bike.rahalMotorcycleId,
    year: String(bike.modelYear), engineSize: bike.engineSize ?? "",
    mileage: Number(bike.currentMileage ?? 0), nickname: bike.nickname ?? "",
    status: "Ready to ride", imageUri,
    revision: Number.isFinite(Number(bike.revision)) ? Number(bike.revision) : undefined,
});
export const mapMaintenanceRecordFields = (item) => ({
    ...item, workshop: item.providerName, parts: item.partsUsed, receiptUri: item.receiptUrl,
});
