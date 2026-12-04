import { createHash } from "node:crypto";
import { checkServerIdentity } from "node:tls";
import { types } from "node:util";
import { resolveDatabaseConfig } from "../../../../lib/db/src/databaseConfig";
import {
  EXPECTED_RDS_TARGET,
  requireConnectionAuthority,
  type ConnectionAuthorityRequest,
} from "./fixture";

type Environment = Readonly<Record<string, string | undefined>>;
type ResolvedConfig = ReturnType<typeof resolveDatabaseConfig>;
export type AuthorizedTransportConfig = Readonly<ResolvedConfig>;
const allowedKeys = new Set([
  "NODE_ENV", "RAHAL_DB_TARGET",
  "RAHAL_QUALIFICATION_DATABASE_URL", "RAHAL_QUALIFICATION_RDS_CA_PEM",
]);
const ordinaryPrototypeKeys = new Set([
  "constructor", "__defineGetter__", "__defineSetter__", "hasOwnProperty",
  "__lookupGetter__", "__lookupSetter__", "isPrototypeOf", "propertyIsEnumerable",
  "toString", "valueOf", "__proto__", "toLocaleString",
]);
function refuse(): never { throw new Error("RDS_V9_TRANSPORT_REFUSED"); }

/** Inspect descriptors only: never invoke input getters or Proxy traps. */
function snapshotEnvironment(input: Environment): Environment {
  if (!input || typeof input !== "object" || types.isProxy(input)) refuse();
  const prototype = Object.getPrototypeOf(input);
  // Permit ordinary dictionaries or null-prototype dictionaries, not custom
  // inherited configuration. Also reject unexpected Object.prototype pollution.
  if (prototype !== null &&
      (prototype !== Object.prototype || Reflect.ownKeys(prototype).some(key =>
        typeof key !== "string" || !ordinaryPrototypeKeys.has(key)))) refuse();
  const snapshot: Record<string, string | undefined> = Object.create(null);
  for (const key of Reflect.ownKeys(input)) {
    // Includes non-enumerable keys and symbols, unlike Object.keys().
    if (typeof key !== "string" || !allowedKeys.has(key)) refuse();
    const descriptor = Object.getOwnPropertyDescriptor(input, key);
    if (!descriptor || !("value" in descriptor) ||
        (descriptor.value !== undefined && typeof descriptor.value !== "string")) refuse();
    snapshot[key] = descriptor.value;
  }
  return Object.freeze(snapshot);
}

/**
 * Pure preparation only: no process.env access, client construction, IO or SQL.
 * Supply a minimal explicit input, NOT process.env. Any ambient key, including
 * PG*, DATABASE_URL, MIGRATION_DATABASE_URL or NODE_TLS_* overrides, is refused.
 *
 * The existing pure resolver is the sole TLS configuration builder. Phase 1
 * cannot issue connection authority, so even an apparently valid URL/CA cannot
 * obtain a usable configuration through this function in the current phase.
 */
export function prepareAuthorizedTransport(
  authority: ConnectionAuthorityRequest,
  environment: Environment,
): AuthorizedTransportConfig {
  // Before parsing credentials or CA, prove registry-backed execution authority.
  const binding = requireConnectionAuthority(authority);
  const snapshot = snapshotEnvironment(environment);
  if (snapshot.NODE_ENV !== "test" || snapshot.RAHAL_DB_TARGET !== "qualification") refuse();
  const value = snapshot.RAHAL_QUALIFICATION_DATABASE_URL;
  const ca = snapshot.RAHAL_QUALIFICATION_RDS_CA_PEM;
  if (!value || !ca) refuse();
  try {
    const url = new URL(value);
    // Require explicit 5432, exact endpoint and fixture/role. No query/fragment,
    // SSL URL parameters, fallback database or caller-supplied servername.
    if (!["postgres:", "postgresql:"].includes(url.protocol) ||
        url.hostname !== EXPECTED_RDS_TARGET.endpoint || url.port !== "5432" ||
        url.search || url.hash || value.includes("?") || value.includes("#") ||
        decodeURIComponent(url.pathname.slice(1)) !== binding.database.name ||
        decodeURIComponent(url.username) !== binding.role.name ||
        createHash("sha256").update(ca, "utf8").digest("hex") !== binding.trustedCaSha256) refuse();
  } catch {
    // Do not forward URL parser diagnostics, credential-bearing input or CA.
    refuse();
  }
  let configuration: ResolvedConfig;
  try {
    configuration = resolveDatabaseConfig({
      NODE_ENV: "test",
      RAHAL_DB_TARGET: "qualification",
      RAHAL_QUALIFICATION_DATABASE_URL: value,
      RAHAL_QUALIFICATION_RDS_CA_PEM: ca,
    });
  } catch {
    refuse();
  }
  const ssl = configuration.ssl;
  if (configuration.connectionString !== undefined ||
      configuration.host !== EXPECTED_RDS_TARGET.endpoint ||
      configuration.port !== 5432 || configuration.database !== binding.database.name ||
      configuration.user !== binding.role.name || !configuration.password ||
      configuration.sslnegotiation !== "postgres" ||
      !ssl || typeof ssl !== "object" || ssl.ca !== ca ||
      ssl.rejectUnauthorized !== true || ssl.minVersion !== "TLSv1.2" ||
      ssl.servername !== EXPECTED_RDS_TARGET.endpoint ||
      ssl.checkServerIdentity !== checkServerIdentity) refuse();
  // Freeze the resolver's output; never replace or reconstruct its TLS settings.
  Object.freeze(ssl);
  return Object.freeze(configuration);
}
