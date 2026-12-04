import { X509Certificate } from "node:crypto";
import { checkServerIdentity } from "node:tls";
import type { PoolConfig } from "pg";

type Environment = Readonly<Record<string, string | undefined>>;
// pg 8.22 supports this option; the installed pg declarations predate it.
type ResolvedDatabaseConfig = PoolConfig & { sslnegotiation?: "postgres" };

/** Pure configuration preparation: no environment reads, IO or pool creation. */
export function resolveDatabaseConfig(env: Environment): ResolvedDatabaseConfig {
  const target = env.RAHAL_DB_TARGET;
  if (target === undefined || target === "default") {
    if (!env.DATABASE_URL) {
      throw new Error("DATABASE_URL must be set. Did you forget to provision a database?");
    }
    return { connectionString: env.DATABASE_URL };
  }
  if (target !== "qualification") throw new Error("Invalid RAHAL_DB_TARGET");

  const value = env.RAHAL_QUALIFICATION_DATABASE_URL;
  const ca = env.RAHAL_QUALIFICATION_RDS_CA_PEM;
  if (!value?.trim()) throw new Error("RAHAL_QUALIFICATION_DATABASE_URL is required");
  if (!ca?.trim()) throw new Error("RAHAL_QUALIFICATION_RDS_CA_PEM is required");

  // Explicit SSL options must not compete with other trust/negotiation settings.
  if ((env.PGSSLMODE !== undefined && env.PGSSLMODE !== "verify-full") ||
      (env.PGSSLNEGOTIATION !== undefined && env.PGSSLNEGOTIATION !== "postgres") ||
      (env.NODE_TLS_REJECT_UNAUTHORIZED !== undefined && env.NODE_TLS_REJECT_UNAUTHORIZED !== "1") ||
      ["PGSSLROOTCERT", "PGSSLCERT", "PGSSLKEY"].some(key => env[key] !== undefined)) {
    throw new Error("Conflicting qualification TLS configuration");
  }

  let host: string, user: string, password: string, database: string;
  try {
    // Do not allow URL normalization to silently discard spaces/control bytes.
    if (/[\u0000-\u0020\u007f]/.test(value)) throw new Error();
    const url = new URL(value);
    if (!["postgres:", "postgresql:"].includes(url.protocol) ||
        url.search || url.hash || value.includes("?") || value.includes("#") ||
        (url.port && url.port !== "5432") || !/^\/[^/]+$/.test(url.pathname)) {
      throw new Error();
    }
    host = url.hostname.toLowerCase();
    if (!host.endsWith(".us-east-2.rds.amazonaws.com") || host.length > 253 ||
        !host.split(".").every(label => /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(label))) {
      throw new Error();
    }
    user = decodeURIComponent(url.username);
    password = decodeURIComponent(url.password);
    database = decodeURIComponent(url.pathname.slice(1));
    if ([user, password, database].some(part => !part || /[\u0000-\u001f\u007f]/.test(part)) ||
        database.includes("/")) throw new Error();
  } catch {
    // URL/decode errors may carry the full credential-bearing input.
    throw new Error("Invalid RAHAL_QUALIFICATION_DATABASE_URL");
  }

  try {
    const certificates = ca.match(/-----BEGIN CERTIFICATE-----[A-Za-z0-9+/=\r\n]+-----END CERTIFICATE-----/g);
    if (!certificates?.length || ca.replace(
      /-----BEGIN CERTIFICATE-----[A-Za-z0-9+/=\r\n]+-----END CERTIFICATE-----/g, "",
    ).trim() || certificates.some(pem => !new X509Certificate(pem).ca)) {
      throw new Error();
    }
  } catch {
    // Never forward certificate-parser diagnostics or CA contents.
    throw new Error("Invalid RAHAL_QUALIFICATION_RDS_CA_PEM");
  }

  // Deliberately omit connectionString: pg URL parameters can override ssl.
  // All identity fields are explicit, preventing ambient PG* fallback.
  return {
    host, port: 5432, database, user, password,
    sslnegotiation: "postgres",
    ssl: {
      ca, rejectUnauthorized: true, minVersion: "TLSv1.2",
      servername: host, checkServerIdentity,
    },
  };
}
