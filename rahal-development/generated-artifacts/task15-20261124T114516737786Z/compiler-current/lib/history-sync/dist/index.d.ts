export type PersistenceStore = {
    getItem(key: string): Promise<string | null>;
    setItem(key: string, value: string): Promise<void>;
    removeItem?(key: string): Promise<void>;
};
export type MigrationState = "pending" | "keep_for_now" | "migrated";
export type LegacyHistory = {
    motorcycles: unknown[];
    rides: unknown[];
    schedules: unknown[];
    records: unknown[];
    parts?: unknown[];
    documents?: unknown[];
};
export type MigrationSnapshot = {
    version: 1;
    userId: string;
    state: MigrationState;
    capturedAt: string;
    payload?: LegacyHistory;
};
export declare const migrationSnapshotKey: (userId: string) => string;
export declare const legacyMigrationClaimKey = "@rahal/legacy-migration-claim/v1";
export declare function ensureMigrationSnapshot(store: PersistenceStore, userId: string, now?: Date): Promise<MigrationSnapshot | null>;
export declare function readMigrationSnapshot(store: PersistenceStore, userId: string): Promise<MigrationSnapshot | null>;
export declare function keepMigrationSnapshot(store: PersistenceStore, userId: string): Promise<MigrationSnapshot | null>;
export declare function retireMigrationSnapshot(store: PersistenceStore, userId: string): Promise<MigrationSnapshot | null>;
export declare const migrationStageKey: (userId: string) => string;
export type MigrationStageEntry = {
    objectPath: string;
    expiresAt: string;
};
export type MigrationAttachmentTask = {
    key: string;
    uri: string;
    motorcycleId: string;
    target: "imageUrl" | "receiptUrl";
};
export declare function migrationAttachmentTasks(snapshot: MigrationSnapshot): MigrationAttachmentTask[];
export declare function buildStagedMigration(snapshot: MigrationSnapshot, paths: Record<string, MigrationStageEntry>, now?: Date): {
    payload: LegacyHistory;
    pending: MigrationAttachmentTask[];
    ready: boolean;
};
export declare function readMigrationStage(store: PersistenceStore, userId: string): Promise<Record<string, MigrationStageEntry>>;
export declare function saveMigrationStagePath(store: PersistenceStore, userId: string, key: string, entry: MigrationStageEntry): Promise<{
    [x: string]: MigrationStageEntry;
}>;
export declare function clearMigrationStage(store: PersistenceStore, userId: string): Promise<void>;
export declare const canRetireStagedMigration: (staged: {
    ready: boolean;
}, migrated: boolean) => boolean;
export type HistoryOperation = {
    kind: "motorcycle" | "ride" | "maintenance-schedule" | "maintenance-record";
    id: string;
    value: unknown;
    revision?: number;
    expectedRevision?: number;
    operationId?: string;
    clearEpoch?: number;
    blocked?: {
        code: string;
        error: string;
    };
};
export declare const historyOutboxKey: (userId: string) => string;
export declare const historyOutboxVersionKey: (userId: string) => string;
export declare const scopedHistoryStateKey: (userId: string) => string;
export declare const historySyncCursorKey: (userId: string) => string;
export declare function withHistoryAccountLock<T>(userId: string, work: () => Promise<T>): Promise<T>;
/** Safe transaction boundary for a complete account reconciliation. */
export declare const withHistoryAccountTransaction: typeof withHistoryAccountLock;
export declare function appendHistoryOperation(store: PersistenceStore, userId: string, operation: HistoryOperation): Promise<HistoryOperation[]>;
export declare function readHistoryOutbox(store: PersistenceStore, userId: string): Promise<HistoryOperation[]>;
export declare function acknowledgeHistoryOperation(store: PersistenceStore, userId: string, confirmed: HistoryOperation, canAcknowledge?: () => boolean | Promise<boolean>): Promise<HistoryOperation[]>;
export declare function permanentHistoryError(error: unknown): {
    code: string;
    error: string;
} | null;
export declare function historySyncError(operations: HistoryOperation[]): string | null;
export declare function blockHistoryOperation(store: PersistenceStore, userId: string, operation: HistoryOperation, error: unknown): Promise<HistoryOperation[]> | Promise<null>;
export declare function drainHistoryOutbox(store: PersistenceStore, userId: string, send: (operation: HistoryOperation) => Promise<void | HistoryOperation>, isCurrentIdentity?: () => boolean | Promise<boolean>): Promise<HistoryOperation[]>;
export declare function recoverPendingRides<TBike extends {
    id: string;
    mileage: number;
}, TRide extends {
    id: string;
    motorcycleId: string;
    distanceKm: number;
}>(remoteBikes: TBike[], remoteRides: TRide[], pending: HistoryOperation[]): {
    rides: TRide[];
    motorcycles: (TBike & {
        mileage: number;
    })[];
};
export declare function reconcilePendingRidesWithRemote<TBike extends {
    id: string;
    mileage: number;
}, TRide extends {
    id: string;
    motorcycleId: string;
    distanceKm: number;
}>(remoteBikes: TBike[], remoteRides: TRide[], pending: HistoryOperation[]): {
    rides: TRide[];
    motorcycles: (TBike & {
        mileage: number;
    })[];
};
export declare function readScopedHistoryState<TBike, TRide>(store: PersistenceStore, userId: string, garageKey: string, ridesKey: string): Promise<{
    motorcycles: TBike[];
    rides: TRide[];
}>;
export declare function writeScopedHistoryState<TBike, TRide>(store: PersistenceStore, userId: string, state: {
    motorcycles: TBike[];
    rides: TRide[];
}): Promise<void>;
export declare function readHistorySyncCursor(store: PersistenceStore, userId: string): Promise<any>;
export declare function writeHistorySyncCursor(store: PersistenceStore, userId: string, cursor: number): Promise<void>;
export declare function writeScopedHistoryCommit<TBike, TRide>(store: PersistenceStore, userId: string, state: {
    motorcycles: TBike[];
    rides: TRide[];
}, cursor: number): Promise<void>;
export declare function maintenanceCompletionOperations(schedule: any, record: any): HistoryOperation[];
export declare const mapRemoteMotorcycleFields: (bike: any, imageUri?: string) => {
    id: any;
    manufacturer: any;
    model: any;
    rahalMotorcycleId: any;
    year: string;
    engineSize: any;
    mileage: number;
    nickname: any;
    status: "Ready to ride";
    imageUri: string | undefined;
    revision: number | undefined;
};
export declare const mapMaintenanceRecordFields: (item: any) => any;
