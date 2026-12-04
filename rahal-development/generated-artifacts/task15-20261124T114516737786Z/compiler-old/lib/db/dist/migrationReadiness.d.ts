type Queryable = {
    query<T extends Record<string, unknown>>(text: string, values?: unknown[]): Promise<{
        rows: T[];
    }>;
};
export type MigrationManifest = {
    count: number;
    hashes: string[];
    head: string;
};
export declare function committedMigrationManifest(): Promise<MigrationManifest>;
export declare function migrationReady(queryable: Queryable): Promise<boolean>;
export {};
//# sourceMappingURL=migrationReadiness.d.ts.map