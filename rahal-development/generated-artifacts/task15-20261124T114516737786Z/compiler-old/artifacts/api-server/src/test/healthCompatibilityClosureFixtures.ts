/** D10 synthetic-only fixtures. No real client, private data or provider access. */
import { canonicalManifest } from "../lib/healthManifestClosure";
import { createCompatibilitySimulation, FUTURE, V9, readers, type CompatibilityRow,
  type CompatibilityRequest, type AdapterShape } from "../lib/healthCompatibilityClosure";
import { fixture as d09Fixture, now, later } from "./healthManifestClosureFixtures";
export { now, later };
export function rowFixture(calculation: typeof FUTURE | typeof V9 = FUTURE, rowId = "row") {
  const d09 = d09Fixture(), manifest = structuredClone(d09.manifest);
  manifest.calculation.version = calculation;
  const row: CompatibilityRow = {
    row: rowId, scope: { account: manifest.scope.owner, motorcycle: manifest.scope.motorcycle, epoch: manifest.scope.epoch },
    versions: { calculation, schema: `${calculation}/schema`, projection: `${calculation}/projection`,
      semantics: `${calculation}/semantics`, target: manifest.target, domain: manifest.domain,
      configuration: manifest.configuration.version, profile: manifest.profile.version },
    configuration: { id: manifest.configuration.id, version: manifest.configuration.version, variant: "variant",
      market: "market", language: "language", engine: "engine", generation: "generation",
      severeUse: false, authority: "SAVED_EXACT" },
    historical: { asOf: now, mileage: manifest.odometer.value, mileageAuthority: manifest.odometer.authorityDecision,
      authorityVersion: manifest.odometer.authorityVersion, anchor: manifest.odometer.anchor,
      correction: "NONE", manufacturerVersion: manifest.catalog.version },
    meaning: calculation === V9 ? "SERVICE_HISTORY_PROXY" : "UNVALIDATED_CANDIDATE",
    replay: calculation === V9 ? "STORED_RESULT" : "REPLAYABLE", availability: "AVAILABLE",
    categories: calculation === V9 ? ["service_proxy"] : ["candidate_only"],
    enumValues: ["UNKNOWN"], nullable: false,
    manifestIdentity: calculation === V9 ? null : canonicalManifest(manifest).canonical,
  };
  return { row, manifest };
}
export function requestFor(row: CompatibilityRow, reader: CompatibilityRequest["reader"] = "HEALTH"): CompatibilityRequest {
  return structuredClone({ scope: row.scope, reader, client: "FUTURE_SIMULATION",
    selector: row.versions.calculation, versions: row.versions, configuration: row.configuration,
    historical: row.historical, purpose: "DISPLAY" });
}
export function setup(calculation: typeof FUTURE | typeof V9 = FUTURE) {
  const simulation = createCompatibilitySimulation(), data = rowFixture(calculation);
  const grant = simulation.issue({ scope: data.row.scope, readers: [...readers], calculations: [V9, FUTURE],
    purposes: ["DISPLAY", "REPLAY"], expiresAt: later });
  const handle = simulation.register(data.row, data.manifest);
  const request = requestFor(data.row);
  return { ...data, simulation, grant, handle, request,
    run: () => simulation.inspect(handle, grant, request, now) };
}
export function layersFor(row: CompatibilityRow): AdapterShape[] {
  return Array.from({ length: 5 }, () => ({
    calculation: row.versions.calculation, schema: row.versions.schema, projection: row.versions.projection,
    semantics: row.versions.semantics, categories: [...row.categories], enumValues: [...row.enumValues],
    nullable: row.nullable, replayPresent: true,
  }));
}
export const scenarios = [
  "V9 newest and older candidate", "candidate newer Passport cannot switch", "V9 candidate V9 mixed history",
  "explicit wrong selector", "omitted legacy selector", "stale parser version", "synthetic old parser new payload",
  "variant mismatch", "market mismatch", "language mismatch", "unknown dimensions", "request triple mismatch",
  "severe-use divergence", "equal fingerprint not original context", "cache V9 to candidate", "cache candidate to V9",
  "account switch", "motorcycle switch pending refresh", "ownership transfer cached epoch", "offline deleted bike",
  "Passport newest candidate", "JSON and HTML labels", "Sale not inspection", "AI retains version meaning",
  "AI cached Passport incomparable context", "history latest versus V9 current", "explanation category mismatch",
  "categories missing version", "guessed snapshot wrong owner", "wrong epoch", "wrong replay version profile",
  "deleted replay source", "purged candidate", "purged V9", "mixed public composition", "five layer schema mismatch",
  "tampered selector cache key", "equal timestamps", "profile revision same bike", "manufacturer revision",
] as const;
