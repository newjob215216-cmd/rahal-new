// @ts-check
// Pure, development-only contract shared by the launcher and bundled diagnostic.
// No driver/parser imports: pg-connection-string can read certificate/key files.
const shadowedPostgresSettings = new Set(["PGHOST", "PGPORT", "PGDATABASE", "PGUSER", "PGPASSWORD"]);
const forbiddenNodeSettings = ["NODE_PG_FORCE_NATIVE", "NODE_EXTRA_CA_CERTS", "NODE_TLS_REJECT_UNAUTHORIZED"];

/** @param {string} value */
function numericPort(value) {
  // pg 8.22 uses parseInt, but accepting partial numbers would hide malformed input.
  if (!/^[0-9]{1,5}$/.test(value)) throw new Error();
  const port = Number(value);
  if (port < 1 || port > 65535) throw new Error();
  return port;
}

/**
 * Retains the legacy parameter-free profile and admits exactly one reviewed
 * TLS-off exception for local Replit Helium. Never use this for production.
 * @param {string[]} args
 * @param {Readonly<Record<string, string | undefined>>} environment
 */
export function validateIdentityConfiguration(args, environment) {
  try {
    if (args.length !== 6 || args[0] !== "--mode" || args[1] !== "postgres-identity" ||
      args[2] !== "--ack" || args[3] !== "read-only-no-workers" ||
      args[4] !== "--expect-database" || args[5] !== "heliumdb" ||
      environment.NODE_ENV !== "development" ||
      (environment.RAHAL_DB_TARGET !== undefined && environment.RAHAL_DB_TARGET !== "default")) {
      throw new Error();
    }
    const connection = environment.DATABASE_URL;
    if (typeof connection !== "string" || /[\u0000-\u0020\u007f]/.test(connection)) throw new Error();
    const url = new URL(connection);
    if (!["postgres:", "postgresql:"].includes(url.protocol) || url.hostname !== "helium" ||
      decodeURI(url.pathname.slice(1)) !== "heliumdb" || connection.includes("#") ||
      !url.username || !url.password) throw new Error();
    for (const part of [url.username, url.password]) {
      const decoded = decodeURIComponent(part);
      if (!decoded || /[\u0000-\u001f\u007f]/.test(decoded)) throw new Error();
    }
    const parameters = [...url.searchParams];
    if (parameters.length > 1 || (parameters.length === 1 &&
      (parameters[0][0] !== "sslmode" || parameters[0][1] !== "disable")) ||
      (parameters.length === 0 && connection.includes("?"))) throw new Error();

    // Installed pg precedence: parsed URL port, PGPORT, then defaults.port=5432.
    // Reject malformed or conflicting ambient ports even if the URL overrides them.
    const explicit = url.port ? numericPort(url.port) : undefined;
    const ambient = environment.PGPORT !== undefined ? numericPort(environment.PGPORT) : undefined;
    if ((explicit !== undefined && ambient !== undefined && explicit !== ambient) ||
      (explicit ?? ambient ?? 5432) !== 5432) throw new Error();
    for (const name of Object.keys(environment)) {
      if (name.startsWith("PG") && !shadowedPostgresSettings.has(name) &&
        environment[name] !== undefined) throw new Error();
    }
    if (forbiddenNodeSettings.some(name => environment[name] !== undefined)) throw new Error();

    // Do not normalize/reconstruct the credential-bearing URL or inherit execution
    // flags/provider credentials. Retain only a participating, validated PGPORT.
    /** @type {Record<string, string>} */
    const childEnvironment = { NODE_ENV: "development", DATABASE_URL: connection };
    if (explicit === undefined && environment.PGPORT !== undefined) childEnvironment.PGPORT = environment.PGPORT;
    if (environment.RAHAL_DB_TARGET !== undefined) childEnvironment.RAHAL_DB_TARGET = "default";
    return { expectedDatabase: /** @type {const} */ ("heliumdb"), childEnvironment };
  } catch {
    // URL and decode errors can contain credentials; never preserve their cause.
    throw new Error("CONFIGURATION_REJECTED");
  }
}
