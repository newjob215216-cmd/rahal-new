import * as schema from "./schema";
export declare const pool: import("pg").Pool;
export declare const poolIdleErrorDiagnostics: Readonly<{
    readonly observedPoolErrors: number;
    readonly diagnosticWriteFailures: number;
    readonly suppressedReentrantDiagnosticAttempts: number;
}>;
export declare const db: import("drizzle-orm/node-postgres").NodePgDatabase<typeof schema> & {
    $client: import("pg").Pool;
};
export declare const runD1Transaction: <T>(work: (tx: import("./transactionDisposition").D1TransactionQueries<typeof schema>) => Promise<T>) => Promise<T>;
export declare const runHealthTransaction: <T>(work: (tx: import("./healthTransactionDisposition").HealthTransactionQueries<typeof schema>) => Promise<T>) => Promise<import("./healthTransactionDisposition").HealthTransactionResult<T>>;
export type { HealthTransactionResult } from "./healthTransactionDisposition";
export * from "./schema";
export * from "./migrationReadiness";
//# sourceMappingURL=index.d.ts.map