/**
 * D10 internal compatibility contract. No production import, wire shape, policy,
 * persistence or released-client claim. Fixture issuance is trusted test setup.
 */
import { z } from "zod";
import { assertResearchData, researchInstant } from "./healthResearchLeakage";
import { canonicalManifest, type ReplayState } from "./healthManifestClosure";

export const FUTURE = "FUTURE_CANDIDATE_INTERNAL_ONLY";
export const V9 = "9.0.0";
const id = z.string().regex(/^[A-Za-z0-9_./-]{1,96}$/);
const semanticSet = z.array(id).min(1).max(32)
  .refine(values => new Set(values).size === values.length, "Duplicate semantic entry");
const time = z.string().max(40).transform(researchInstant);
const scopeSchema = z.object({ account: id, motorcycle: id, epoch: id }).strict();
const versionSchema = z.object({
  calculation: id, schema: id, projection: id, semantics: id, target: id, domain: id,
  configuration: id, profile: id,
}).strict();
const configSchema = z.object({
  id, version: id, variant: id.nullable(), market: id.nullable(), language: id.nullable(),
  engine: id.nullable(), generation: id.nullable(), severeUse: z.boolean(),
  authority: z.enum(["SAVED_EXACT", "V9_HISTORICAL_CONTEXT_UNAVAILABLE"]),
}).strict();
const historicalSchema = z.object({
  asOf: time, mileage: z.string().regex(/^(0|[1-9]\d{0,8})(\.\d{1,3})?$/),
  mileageAuthority: id, authorityVersion: id, anchor: id,
  correction: z.enum(["NONE", "CORRECTED", "UNKNOWN"]), manufacturerVersion: id,
}).strict();
const replaySchema = z.enum(["STORED_RESULT", "REPLAYABLE", "REPLAYABLE_WITH_REDACTION", "UNAVAILABLE_TO_REPLAY"]);
const rowSchema = z.object({
  row: id, scope: scopeSchema, versions: versionSchema, configuration: configSchema,
  historical: historicalSchema, meaning: z.enum(["SERVICE_HISTORY_PROXY", "UNVALIDATED_CANDIDATE"]),
  replay: replaySchema, availability: z.enum(["AVAILABLE", "DELETED", "UNAVAILABLE", "REDACTED"]),
  categories: semanticSet, enumValues: semanticSet,
  nullable: z.boolean(), manifestIdentity: z.string().max(1000000).nullable(),
}).strict();
export type CompatibilityRow = z.input<typeof rowSchema>;
export type VersionIdentity = z.input<typeof versionSchema>;
export const readers = Object.freeze([
  "HEALTH", "CATEGORIES", "EXPLANATION", "RECALCULATE", "HISTORY", "PASSPORT", "SALE", "AI",
  "HEALTH_CONTEXT", "DURABLE_CACHE", "TREND", "OLD_V9_CACHE", "FUTURE_CACHE",
  "OPENAPI", "GENERATED_TS", "GENERATED_CLIENT", "GENERATED_ZOD", "MOBILE_MODEL", "PUBLIC_JSON", "PUBLIC_HTML",
] as const);
const readerSchema = z.enum(readers);
const clientSchema = z.enum(["LEGACY_V9", "FUTURE_SIMULATION", "UNKNOWN"]);
const requestSchema = z.object({
  scope: scopeSchema, reader: readerSchema, client: clientSchema,
  selector: id.nullable(), versions: versionSchema, configuration: configSchema,
  historical: historicalSchema, purpose: z.enum(["DISPLAY", "REPLAY"]),
}).strict();
export type CompatibilityRequest = z.input<typeof requestSchema>;
const grantSchema = z.object({
  scope: scopeSchema, readers: z.array(readerSchema).min(1).max(20),
  calculations: z.array(id).min(1).max(4), purposes: z.array(z.enum(["DISPLAY", "REPLAY"])).min(1).max(2),
  expiresAt: time,
}).strict();
const shapeSchema = z.object({
  calculation: id, schema: id, projection: id, semantics: id,
  categories: semanticSet, enumValues: semanticSet,
  nullable: z.boolean(), replayPresent: z.boolean(),
}).strict();
export type AdapterShape = z.input<typeof shapeSchema>;
function parse<T extends z.ZodTypeAny>(schema: T, raw: unknown): z.output<T> {
  assertResearchData(raw); return schema.parse(raw);
}
function fail(reason: string): never { throw new Error(`D10_${reason}`); }
function stable(v: unknown): string {
  if (!v || typeof v !== "object") return JSON.stringify(v);
  if (Array.isArray(v)) return `[${v.map(stable).join(",")}]`;
  return `{${Object.keys(v).sort().map(k => `${JSON.stringify(k)}:${stable((v as Record<string, unknown>)[k])}`).join(",")}}`;
}
function freeze<T>(v: T): T {
  if (v && typeof v === "object") { Object.values(v).forEach(freeze); Object.freeze(v); }
  return v;
}
const equal = (a: unknown, b: unknown) => stable(a) === stable(b);
const unique = (a: string[]) => [...new Set(a)].sort();
function modeledMeaning(calculation: string) {
  return calculation === V9 ? "SERVICE_HISTORY_PROXY" : calculation === FUTURE ? "UNVALIDATED_CANDIDATE" : null;
}
function knownConfiguration(c: z.output<typeof configSchema>) {
  return c.authority === "SAVED_EXACT" &&
    [c.variant, c.market, c.language, c.engine, c.generation].every(v => v !== null);
}
/** Only a model of proposed reader boundaries; current readers are NOT rewired. */
export function readerContract(raw: unknown) {
  const reader = parse(readerSchema, raw);
  return freeze({ reader, currentProductionV9Only: true, futureProductionCapable: false,
    syntheticFutureCapable: reader !== "OLD_V9_CACHE", requireVersionVisibility: true,
    acceptedSyntheticVersions: reader === "OLD_V9_CACHE" ? [V9] : reader === "FUTURE_CACHE" ? [FUTURE] : [V9, FUTURE],
    requireConfiguration: true, requireEpoch: true, requireReplayState: true,
    unknownVersion: "DENY", unavailableVersion: "UNAVAILABLE", approved: false });
}
export function productionCompatibilityBoundary() {
  return freeze({ authorized: false, productionSelector: false, productionWireContract: false,
    status: "D10_PRODUCTION_COMPATIBILITY_OPEN",
    requirements: ["API_REVIEW_REQUIRED", "EXTERNAL_DATA_REQUIRED", "PRIVACY_SECURITY_REVIEW_REQUIRED",
      "D09_PRODUCTION_POLICY_OPEN"] });
}
/** Conservative synthetic shape comparison, not a claim about a shipped parser. */
export function adapterCompatibility(rawRow: unknown, rawLayers: unknown) {
  const row = parse(rowSchema, rawRow), layers = parse(z.array(shapeSchema).length(5), rawLayers);
  const expected = { calculation: row.versions.calculation, schema: row.versions.schema,
    projection: row.versions.projection, semantics: row.versions.semantics,
    categories: unique(row.categories), enumValues: unique(row.enumValues),
    nullable: row.nullable, replayPresent: true };
  return layers.every(l => equal({ ...l, categories: unique(l.categories), enumValues: unique(l.enumValues) }, expected))
    ? "SYNTHETIC_SHAPES_MATCH" : "CLIENT_SCHEMA_MISMATCH";
}
/** Request dimensions cannot establish saved authority. V9 production is untouched. */
export function configurationCompatibility(rawSaved: unknown, rawRequest: unknown) {
  const saved = parse(configSchema, rawSaved);
  const requested = parse(configSchema.partial(), rawRequest);
  if (!knownConfiguration(saved)) return "CONFIGURATION_UNKNOWN";
  const triple = ["variant", "market", "language"] as const;
  const n = triple.filter(k => Object.hasOwn(requested, k)).length;
  if (n !== 0 && n !== 3) return "PARTIAL_REQUEST";
  return Object.keys(requested).every(k => equal(requested[k as keyof typeof requested], saved[k as keyof typeof saved]))
    ? "SAVED_CONFIGURATION_MATCH" : "CONFIGURATION_MISMATCH";
}
/** All handles are unforgeable local WeakMap identities, never bearer wire data.
 * Register/issue are trusted synthetic setup, not auth/provider/policy services. */
export function createCompatibilitySimulation() {
  if (process.env.NODE_ENV !== "test") fail("TEST_ONLY");
  const rows = new WeakMap<object, z.output<typeof rowSchema>>();
  const grants = new WeakMap<object, z.output<typeof grantSchema>>();
  const revoked = new WeakSet<object>(), unavailable = new WeakSet<object>();
  const caches = new WeakMap<object, { row: object; identity: string; cachedAt: string; expiresAt: string; generation: number }>();
  const identities = new Set<string>();
  let registrations = 0;
  function budget() { if (++registrations > 8192) fail("SIMULATION_BUDGET"); }
  function issue(raw: unknown) {
    const grant = parse(grantSchema, raw); budget();
    const handle = Object.freeze({ kind: "D10_SYNTHETIC_GRANT" }); grants.set(handle, freeze(grant)); return handle;
  }
  function register(raw: unknown, rawManifest?: unknown) {
    const row = parse(rowSchema, raw); budget();
    if (modeledMeaning(row.versions.calculation) !== row.meaning) fail("SEMANTIC_VERSION");
    if (row.configuration.version !== row.versions.configuration) fail("CONFIGURATION_VERSION");
    if (row.availability === "REDACTED" && row.replay === "REPLAYABLE") fail("REDACTION_STATE");
    if (row.versions.calculation === FUTURE) {
      if (!knownConfiguration(row.configuration)) fail("CONFIGURATION_UNKNOWN");
      const m = canonicalManifest(rawManifest);
      if (row.manifestIdentity !== m.canonical || m.manifest.calculation.version !== FUTURE ||
        !equal(m.manifest.scope, { owner: row.scope.account, motorcycle: row.scope.motorcycle, epoch: row.scope.epoch }) ||
        m.manifest.asOf !== row.historical.asOf || m.manifest.configuration.id !== row.configuration.id ||
        m.manifest.configuration.version !== row.versions.configuration ||
        m.manifest.profile.version !== row.versions.profile || m.manifest.catalog.version !== row.historical.manufacturerVersion ||
        m.manifest.odometer.value !== row.historical.mileage ||
        m.manifest.odometer.authorityDecision !== row.historical.mileageAuthority ||
        m.manifest.odometer.authorityVersion !== row.historical.authorityVersion ||
        m.manifest.odometer.anchor !== row.historical.anchor ||
        m.manifest.target !== row.versions.target || m.manifest.domain !== row.versions.domain) fail("MANIFEST_BINDING");
      if (["REPLAYABLE", "REPLAYABLE_WITH_REDACTION"].includes(row.replay) &&
        (m.manifest.fields.some(f => ["UNAVAILABLE", "NOT_RETAINED", "POLICY_REQUIRED"].includes(f.disposition)) ||
        m.manifest.sources.some(s => s.calculationRequired && s.availability !== "AVAILABLE")))
        fail("UNAVAILABLE_REPLAY_INPUT");
      if (m.manifest.sources.some(s => s.calculationRequired && ["DELETED", "UNAVAILABLE", "UNKNOWN"].includes(s.availability)) &&
        row.availability !== "UNAVAILABLE") fail("SOURCE_AVAILABILITY_LABEL");
    } else if (row.manifestIdentity !== null || row.replay !== "STORED_RESULT") fail("V9_NOT_REPLAY_MANIFEST");
    const identity = stable([row.scope, row.row, row.versions.calculation]);
    if (identities.has(identity)) fail("DUPLICATE_ROW"); identities.add(identity);
    row.categories = unique(row.categories); row.enumValues = unique(row.enumValues);
    const handle = Object.freeze({ kind: "D10_SYNTHETIC_ROW" }); rows.set(handle, freeze(row)); return handle;
  }
  function invalidate(handle: object, raw: unknown) {
    if (!rows.has(handle)) fail("UNKNOWN_HANDLE");
    const reason = parse(z.enum(["PURGED", "TRANSFERRED", "SOURCE_DELETED"]), raw);
    if (reason === "SOURCE_DELETED") unavailable.add(handle); else revoked.add(handle);
  }
  function admitted(grantHandle: object, req: z.output<typeof requestSchema>, now: string) {
    const g = grants.get(grantHandle);
    return g && now < g.expiresAt && equal(req.scope, g.scope) &&
      g.readers.includes(req.reader) && g.purposes.includes(req.purpose) &&
      g.calculations.includes(req.versions.calculation);
  }
  const outcome = (state: string) => freeze({ state, simulationOnly: true, productionAuthorized: false });
  function inspect(handle: object, grantHandle: object, rawRequest: unknown, rawNow: unknown) {
    const r = rows.get(handle), g = grants.get(grantHandle);
    if (!r || !g) return outcome("DENIED");
    const q = parse(requestSchema, rawRequest), now = parse(time, rawNow);
    if (!admitted(grantHandle, q, now) || !equal(r.scope, q.scope) || revoked.has(handle))
      return outcome("DENIED");
    if (q.selector === null) return outcome(q.client === "LEGACY_V9" ? "LEGACY_CONTRACT_REVIEW_REQUIRED" : "VERSION_REQUIRED");
    if (![V9, FUTURE].includes(q.selector)) return outcome("UNSUPPORTED_VERSION");
    if (q.client === "UNKNOWN") return outcome("CLIENT_UNKNOWN");
    if ((q.client === "LEGACY_V9" || q.reader === "OLD_V9_CACHE") && q.selector !== V9)
      return outcome("CLIENT_SCHEMA_MISMATCH");
    if (q.reader === "FUTURE_CACHE" && q.selector !== FUTURE) return outcome("CLIENT_SCHEMA_MISMATCH");
    if (q.selector !== q.versions.calculation || q.selector !== r.versions.calculation) return outcome("VERSION_MISMATCH");
    if (!equal(q.versions, r.versions)) return outcome("INCOMPATIBLE_PROJECTION_OR_SEMANTICS");
    if (!equal(q.configuration, r.configuration)) return outcome("CONFIGURATION_MISMATCH");
    if (!equal(q.historical, r.historical) || now < r.historical.asOf) return outcome("HISTORICAL_CONTEXT_MISMATCH");
    if (r.availability === "DELETED") return outcome("UNAVAILABLE_HISTORICAL_VERSION");
    const replay: ReplayState = unavailable.has(handle) ? "UNAVAILABLE_TO_REPLAY" : r.replay;
    if (q.purpose === "REPLAY" && (!["REPLAYABLE", "REPLAYABLE_WITH_REDACTION"].includes(replay) ||
      !["AVAILABLE", "REDACTED"].includes(r.availability))) return outcome("REPLAY_UNAVAILABLE");
    return freeze({ ...outcome("COMPATIBLE_SYNTHETIC_ONLY"), calculation: r.versions.calculation,
      schema: r.versions.schema, projection: r.versions.projection, meaning: r.meaning,
      epoch: r.scope.epoch, configurationApplicability: r.configuration.authority,
      replay, availability: unavailable.has(handle) ? "UNAVAILABLE" : r.availability, physicalCondition: "NOT_ESTABLISHED" });
  }
  /** Exact request identity then newest *within* that identity; never global latest. */
  function select(handles: object[], grant: object, request: unknown, now: unknown) {
    assertResearchData(handles);
    if (!Array.isArray(handles) || handles.length > 2048) fail("ROW_BUDGET");
    const candidates = handles.filter(h => inspect(h, grant, request, now).state === "COMPATIBLE_SYNTHETIC_ONLY");
    // A request does not carry every D09 pin. Row-id ordering must not choose
    // between contradictory evidence/parameter bundles hidden behind equal pins.
    const meanings = new Set(candidates.map(h => stable({ ...rows.get(h)!, row: "" })));
    if (meanings.size > 1) return null;
    candidates.sort((a, b) => {
      const x = rows.get(a)!, y = rows.get(b)!;
      return x.historical.asOf > y.historical.asOf ? -1 : x.historical.asOf < y.historical.asOf ? 1 :
        x.row < y.row ? -1 : x.row > y.row ? 1 : 0;
    });
    return candidates[0] ?? null;
  }
  function cacheIdentity(q: z.output<typeof requestSchema>) {
    return stable([q.scope, q.versions, q.configuration, q.historical, q.reader, q.client, q.purpose, q.selector]);
  }
  function storeCache(handle: object, grant: object, request: unknown, rawNow: unknown, rawExpiry: unknown, rawGeneration: unknown) {
    if (inspect(handle, grant, request, rawNow).state !== "COMPATIBLE_SYNTHETIC_ONLY") fail("CACHE_SCOPE");
    const q = parse(requestSchema, request), now = parse(time, rawNow), expiresAt = parse(time, rawExpiry);
    const generation = parse(z.number().int().nonnegative().safe(), rawGeneration);
    if (expiresAt <= now) fail("CACHE_TIME"); budget();
    const token = Object.freeze({ kind: "D10_SYNTHETIC_CACHE" });
    caches.set(token, { row: handle, identity: cacheIdentity(q), cachedAt: now, expiresAt, generation }); return token;
  }
  function readCache(token: object, grant: object, request: unknown, rawNow: unknown, rawGeneration: unknown, rawSync: unknown) {
    const c = caches.get(token);
    if (!c) return outcome("CACHE_DENIED");
    const q = parse(requestSchema, request), now = parse(time, rawNow);
    const generation = parse(z.number().int().nonnegative().safe(), rawGeneration);
    const sync = parse(z.enum(["COMPLETE", "FAILED_REFRESH", "PARTIAL", "INTERRUPTED", "ROLLBACK"]), rawSync);
    if (sync !== "COMPLETE" || c.generation !== generation || c.identity !== cacheIdentity(q) ||
      now < c.cachedAt || now >= c.expiresAt) return outcome("CACHE_STALE_OR_INCOMPATIBLE");
    return inspect(c.row, grant, q, now);
  }
  function history(handles: object[], grantHandle: object, rawScope: unknown, rawNow: unknown) {
    assertResearchData(handles);
    if (!Array.isArray(handles) || handles.length > 2048) fail("ROW_BUDGET");
    const scope = parse(scopeSchema, rawScope), now = parse(time, rawNow), g = grants.get(grantHandle);
    if (!g || !equal(scope, g.scope) || now >= g.expiresAt || !g.readers.includes("HISTORY") || !g.purposes.includes("DISPLAY"))
      return freeze({ state: "DENIED", rows: [] });
    const admittedRows = [...new Set(handles)].filter(h => !revoked.has(h)).map(h => rows.get(h)).filter((r): r is z.output<typeof rowSchema> =>
      !!r && equal(r.scope, scope) && g.calculations.includes(r.versions.calculation) &&
      r.availability !== "DELETED" && r.historical.asOf <= now);
    // No connecting segments at all without an approved comparison model.
    const sorted = admittedRows.sort((a, b) => {
      const x = stable([a.historical.asOf, a.versions.calculation, a.row]);
      const y = stable([b.historical.asOf, b.versions.calculation, b.row]);
      return x < y ? -1 : x > y ? 1 : 0;
    });
    return freeze({ state: "LABELED_ROWS_ONLY", rows: sorted.map(r => ({
      row: r.row,
      calculation: r.versions.calculation, meaning: r.meaning, epoch: r.scope.epoch,
      configuration: r.versions.configuration, profile: r.versions.profile, at: r.historical.asOf,
      versions: r.versions, configurationContext: r.configuration, historical: r.historical,
      availability: handles.some(h => rows.get(h) === r && unavailable.has(h)) ? "UNAVAILABLE" : r.availability,
      replay: handles.some(h => rows.get(h) === r && unavailable.has(h)) ? "UNAVAILABLE_TO_REPLAY" : r.replay,
      comparable: false, continuousTrend: false,
    })) });
  }
  function project(handle: object, grant: object, request: unknown, now: unknown, rawLabel: unknown) {
    const result = inspect(handle, grant, request, now);
    if (result.state !== "COMPATIBLE_SYNTHETIC_ONLY") return outcome("PROJECTION_DENIED");
    const label = parse(z.object({ calculation: id, meaning: id, projection: id,
      categories: semanticSet, claim: z.literal("NO_PHYSICAL_CONDITION_CLAIM") }).strict(), rawLabel);
    const row = rows.get(handle)!;
    if (label.calculation !== row.versions.calculation || label.meaning !== row.meaning ||
      label.projection !== row.versions.projection || !equal(unique(label.categories), row.categories))
      return outcome("CROSS_VERSION_PROJECTION_DENIED");
    // No manifest, private reference, score or snapshot identifier leaves this model.
    return result;
  }
  function compareForAI(handles: object[], grant: object, requests: unknown[], now: unknown) {
    assertResearchData(handles); assertResearchData(requests);
    if (handles.length !== requests.length || handles.length < 1 || handles.length > 32) fail("AI_BUDGET");
    const q = requests.map(r => parse(requestSchema, r));
    if (q.some(r => r.reader !== "AI") || handles.some((h, i) =>
      inspect(h, grant, q[i], now).state !== "COMPATIBLE_SYNTHETIC_ONLY")) return "AI_CONTEXT_DENIED";
    // Exact pinned context equality required; even a match grants no numerical/physical claim.
    return q.every((r, i) => equal(r, q[0]) && handles[i] === handles[0])
      ? "READ_ONLY_IDENTICAL_CONTEXT" : "INCOMPARABLE_CONTEXTS";
  }
  return Object.freeze({ issue, register, invalidate, inspect, select, storeCache, readCache, history, project, compareForAI });
}
