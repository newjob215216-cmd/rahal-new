import type { PoolConfig } from "pg";
type Environment = Readonly<Record<string, string | undefined>>;
type ResolvedDatabaseConfig = PoolConfig & {
    sslnegotiation?: "postgres";
};
/** Pure configuration preparation: no environment reads, IO or pool creation. */
export declare function resolveDatabaseConfig(env: Environment): ResolvedDatabaseConfig;
export {};
//# sourceMappingURL=databaseConfig.d.ts.map