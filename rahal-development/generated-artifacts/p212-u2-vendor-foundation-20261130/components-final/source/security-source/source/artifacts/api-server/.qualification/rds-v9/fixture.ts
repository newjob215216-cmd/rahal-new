import manifest from "./manifest.json" with { type: "json" };

/** Documentary, in-memory foundations only. No pg, IO, SQL or cleanup imports. */
export const EXPECTED_RDS_TARGET = Object.freeze({
  endpoint: "rahal-health-v9-qualification.cxc4qqkg8k0l.us-east-2.rds.amazonaws.com",
  port: 5432,
  region: "us-east-2",
  engineVersion: "17.11",
} as const);

export type RdsTarget = Readonly<{
  endpoint: string;
  port: number;
  region: string;
  engineVersion: string;
}>;
export type ConnectionPurpose =
  | "setup" | "migrator" | "application" | "administrator" | "observer" | "maintenance";
export type AuthorizedRole = Readonly<{
  name: string;
  oid: number;
  purposes: readonly ConnectionPurpose[];
}>;
export type DatabaseIdentity = Readonly<{
  name: string;
  oid: number;
  ownerRoleName: string;
  ownerRoleOid: number;
}>;
export type CampaignRegistration = Readonly<{
  campaignId: string;
  target: RdsTarget;
  documentationReceiptSha256: string;
  trustedCaSha256: string;
  authorizedRoles: readonly AuthorizedRole[];
}>;
export type FixtureRegistration = Readonly<{
  fixtureId: string;
  caseId: string;
  target: RdsTarget;
  database: DatabaseIdentity;
  roleNames: readonly string[];
}>;
declare const fixtureBrand: unique symbol;
export type FixtureHandle = Readonly<{ [fixtureBrand]: true }>;
export type FixtureLifecycle = "registered-unverified" | "verified" | "retired";
export type FixtureDescription = Readonly<{
  campaignId: string;
  fixtureId: string;
  caseId: string;
  target: RdsTarget;
  database: DatabaseIdentity;
  authorizedRoles: readonly AuthorizedRole[];
  lifecycle: FixtureLifecycle;
  ownershipVerified: boolean;
  documentationReceiptSha256: string;
}>;
export type ConnectionAuthorityRequest = Readonly<{
  fixture: FixtureHandle;
  campaignId: string;
  caseId: string;
  target: RdsTarget;
  roleName: string;
  roleOid: number;
  purpose: ConnectionPurpose;
}>;
export type ConnectionBinding = Readonly<{
  campaignId: string;
  caseId: string;
  target: RdsTarget;
  database: DatabaseIdentity;
  role: AuthorizedRole;
  trustedCaSha256: string;
}>;

type StoredFixture = {
  registryIdentity: object;
  campaign: CampaignRegistration;
  registration: FixtureRegistration;
  roles: readonly AuthorizedRole[];
  lifecycle: FixtureLifecycle;
  ownershipVerified: boolean;
};
const handles = new WeakMap<FixtureHandle, StoredFixture>();
// Shared by every registry instance using this module in the current runtime.
// Keys bind the physical endpoint/port and database name or OID. Reservations
// survive logical retirement and registry GC; they are not distributed fencing.
const databaseNameReservations = new Map<string, FixtureHandle>();
const databaseOidReservations = new Map<string, FixtureHandle>();
const purposes = new Set<ConnectionPurpose>([
  "setup", "migrator", "application", "administrator", "observer", "maintenance",
]);
// Snapshot primitive policy values: later mutation of an imported JSON object
// cannot grant authority. A future phase needs reviewed code and policy changes.
const connectionPermission = manifest.permissions.connections === true;
const catalog = new Map<string, Readonly<{
  status: string; review: string; fixtureRegistration: boolean;
}>>();
for (const entry of manifest.cases) {
  for (const id of entry.caseIds) {
    if (catalog.has(id)) throw new Error("RDS_V9_DUPLICATE_MANIFEST_CASE");
    catalog.set(id, Object.freeze({
      status: entry.status,
      review: entry.review,
      fixtureRegistration: !("fixtureRegistration" in entry && entry.fixtureRegistration === false),
    }));
  }
}

function fail(): never { throw new Error("RDS_V9_AMBIGUOUS_OR_MISSING_AUTHORITY"); }
function identifier(value: string): void {
  if (typeof value !== "string" || !/^[A-Za-z0-9][A-Za-z0-9_.-]{0,95}$/.test(value)) fail();
}
function sqlName(value: string): void {
  // This only constrains identifier representation, never grants authorization.
  if (typeof value !== "string" || !/^[a-z][a-z0-9_]{0,62}$/.test(value)) fail();
}
function oid(value: number): void {
  if (!Number.isInteger(value) || value < 1 || value > 4_294_967_295) fail();
}
function digest(value: string): void {
  if (typeof value !== "string" || !/^[a-f0-9]{64}$/.test(value)) fail();
}
export function assertExactRdsTarget(target: RdsTarget): void {
  if (!target || target.endpoint !== EXPECTED_RDS_TARGET.endpoint ||
      target.port !== EXPECTED_RDS_TARGET.port ||
      target.region !== EXPECTED_RDS_TARGET.region ||
      target.engineVersion !== EXPECTED_RDS_TARGET.engineVersion) fail();
}
function stored(handle: FixtureHandle): StoredFixture {
  const record = handles.get(handle);
  if (!record) fail();
  return record;
}

/**
 * Registration records assertions supplied by a future trusted controller; it
 * does NOT authenticate an owner, verify live OIDs, reserve a database on RDS,
 * confer CREATE/DROP privileges, or grant execution permission.
 *
 * Only registry-issued opaque handles are accepted. Duplicate target-scoped
 * names/OIDs are rejected across registry instances, including retired fixtures.
 * These in-memory maps do not coordinate other workers/module copies. Cross-process
 * lifecycle fencing and authenticated live ownership verification are NOT
 * implemented in this phase.
 */
export class FixtureRegistry {
  readonly #identity = Object.freeze({});
  readonly #campaign: CampaignRegistration;
  readonly #fixtureIds = new Set<string>();

  constructor(campaign: CampaignRegistration) {
    identifier(campaign.campaignId);
    assertExactRdsTarget(campaign.target);
    digest(campaign.documentationReceiptSha256);
    digest(campaign.trustedCaSha256);
    if (!Array.isArray(campaign.authorizedRoles) ||
        campaign.authorizedRoles.length < 1 || campaign.authorizedRoles.length > 16) fail();
    const names = new Set<string>(), oids = new Set<number>();
    const roles = campaign.authorizedRoles.map(role => {
      sqlName(role.name); oid(role.oid);
      if (names.has(role.name) || oids.has(role.oid) ||
          !Array.isArray(role.purposes) || role.purposes.length < 1 ||
          role.purposes.some(purpose => !purposes.has(purpose)) ||
          new Set(role.purposes).size !== role.purposes.length) fail();
      names.add(role.name); oids.add(role.oid);
      return Object.freeze({ ...role, purposes: Object.freeze([...role.purposes]) });
    });
    this.#campaign = Object.freeze({
      ...campaign, target: EXPECTED_RDS_TARGET, authorizedRoles: Object.freeze(roles),
    });
  }

  register(registration: FixtureRegistration): FixtureHandle {
    identifier(registration.fixtureId);
    assertExactRdsTarget(registration.target);
    const selected = catalog.get(registration.caseId);
    if (!selected || selected.status !== "proposed" || !selected.fixtureRegistration) fail();
    const database = Object.freeze({ ...registration.database });
    sqlName(database.name); sqlName(database.ownerRoleName);
    oid(database.oid); oid(database.ownerRoleOid);
    const nameKey = JSON.stringify([
      EXPECTED_RDS_TARGET.endpoint, EXPECTED_RDS_TARGET.port, database.name,
    ]);
    const oidKey = JSON.stringify([
      EXPECTED_RDS_TARGET.endpoint, EXPECTED_RDS_TARGET.port, database.oid,
    ]);
    if (["postgres", "template0", "template1"].includes(database.name) ||
        this.#fixtureIds.size >= 256 || this.#fixtureIds.has(registration.fixtureId) ||
        databaseNameReservations.size >= 256 ||
        databaseNameReservations.has(nameKey) || databaseOidReservations.has(oidKey)) fail();
    const owner = this.#campaign.authorizedRoles.find(role =>
      role.name === database.ownerRoleName && role.oid === database.ownerRoleOid);
    if (!owner || !owner.purposes.some(purpose => purpose === "setup" || purpose === "administrator") ||
        !Array.isArray(registration.roleNames) || registration.roleNames.length < 1 ||
        new Set(registration.roleNames).size !== registration.roleNames.length) fail();
    const roles = registration.roleNames.map(name => {
      const role = this.#campaign.authorizedRoles.find(candidate => candidate.name === name);
      if (!role) fail();
      return role;
    });
    const record: StoredFixture = {
      registryIdentity: this.#identity,
      campaign: this.#campaign,
      registration: Object.freeze({
        ...registration, target: EXPECTED_RDS_TARGET,
        database,
        roleNames: Object.freeze([...registration.roleNames]),
      }),
      roles: Object.freeze(roles),
      lifecycle: "registered-unverified",
      ownershipVerified: false,
    };
    // Recheck after copying caller input: no getter/reentrant registration may
    // acquire this identity between the initial check and final publication.
    if (this.#fixtureIds.size >= 256 || this.#fixtureIds.has(record.registration.fixtureId) ||
        databaseNameReservations.size >= 256 ||
        databaseNameReservations.has(nameKey) || databaseOidReservations.has(oidKey)) fail();
    const handle = Object.freeze({}) as FixtureHandle;
    handles.set(handle, record);
    this.#fixtureIds.add(record.registration.fixtureId);
    databaseNameReservations.set(nameKey, handle);
    databaseOidReservations.set(oidKey, handle);
    return handle;
  }

  describe(handle: FixtureHandle): FixtureDescription {
    const record = this.#owned(handle);
    return Object.freeze({
      campaignId: this.#campaign.campaignId,
      fixtureId: record.registration.fixtureId,
      caseId: record.registration.caseId,
      target: EXPECTED_RDS_TARGET,
      database: record.registration.database,
      authorizedRoles: record.roles,
      lifecycle: record.lifecycle,
      ownershipVerified: record.ownershipVerified,
      documentationReceiptSha256: this.#campaign.documentationReceiptSha256,
    });
  }

  /** Logical retirement only. No close, terminate, DROP, FORCE or IO. */
  retire(handle: FixtureHandle): void {
    const record = this.#owned(handle);
    if (record.lifecycle !== "registered-unverified") fail();
    record.lifecycle = "retired";
  }

  #owned(handle: FixtureHandle): StoredFixture {
    const record = stored(handle);
    if (record.registryIdentity !== this.#identity) fail();
    return record;
  }
}

/**
 * Every Phase 1 registration fails this boundary. No API in this module can
 * mark ownership verified, issue execution approval or move a record to verified.
 * Matching names, OIDs or receipt-shaped strings alone are never authority.
 */
export function requireConnectionAuthority(request: ConnectionAuthorityRequest): ConnectionBinding {
  const record = stored(request.fixture);
  assertExactRdsTarget(request.target);
  const selected = catalog.get(request.caseId);
  const role = record.roles.find(candidate =>
    candidate.name === request.roleName && candidate.oid === request.roleOid);
  if (request.campaignId !== record.campaign.campaignId ||
      request.caseId !== record.registration.caseId || !role ||
      !purposes.has(request.purpose) || !role.purposes.includes(request.purpose) ||
      !connectionPermission || selected?.status !== "proposed" ||
      selected.review !== "reviewed-equivalent" ||
      record.lifecycle !== "verified" || !record.ownershipVerified) fail();
  return Object.freeze({
    campaignId: record.campaign.campaignId,
    caseId: record.registration.caseId,
    target: EXPECTED_RDS_TARGET,
    database: record.registration.database,
    role,
    trustedCaSha256: record.campaign.trustedCaSha256,
  });
}
