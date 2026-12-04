import { resolveDatabaseConfig } from "./databaseConfig";
type Outcome = "PROBE_CONNECTED" | "PROBE_CONFIG_INVALID" | "PROBE_CLIENT_SETUP_FAILED" | "PROBE_CONNECT_FAILED" | "PROBE_CONNECT_TIMEOUT" | "PROBE_CLEANUP_FAILED" | "PROBE_CLEANUP_TIMEOUT" | "PROBE_PROCESS_TIMEOUT" | "PROBE_USAGE" | "PROBE_FAILED";
type Environment = Readonly<Record<string, string | undefined>>;
type Configuration = ReturnType<typeof resolveDatabaseConfig>;
interface ProbeClient {
    connect(): Promise<unknown>;
    end(): Promise<unknown>;
    on(event: "error", listener: () => void): unknown;
}
type ClientFactory = (configuration: Configuration) => ProbeClient;
/**
 * One connection, no SQL. Importing this module does not execute the probe.
 * A caller may supply a mock client; no shared pool or application is loaded.
 */
export declare function runQualificationConnectionProbe(environment: Environment, createClient?: ClientFactory): Promise<Outcome>;
export {};
//# sourceMappingURL=qualificationConnectionProbe.d.ts.map