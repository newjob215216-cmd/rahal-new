import { createHash } from "node:crypto";
import { isDeepStrictEqual as equal } from "node:util";

/**
 * Saved-evidence diagnostic only. This module is not imported by the runner,
 * comparator, Health loader or production code, and never registers aliases.
 *
 * Approved source revisions are the acquisition-time hashes in the isolated
 * execution's before-hashes.json. A changed source requires fresh adjudication,
 * not an inference that today's producer explains yesterday's evidence.
 */
export const L4_BIRTH_SOURCE_HASHES: Readonly<Record<string, string>> = {
  "artifacts/api-server/src/routes/garage.ts": "a22f64d3fab9cb2f63b8fed1f9c5f9886244e4fcbebc10430268ac1ca7c271a4",
  "artifacts/api-server/src/lib/motorcycleIdentity.ts": "ea81eaf043248dc96d5f49b6d9f2c48cd4ddce1ae9734cf94970e69e17fcabc6",
  "lib/db/src/schema/rahal.ts": "e79ef15bbfb684085af168e7d2440a2cf7cdd120b2a049b37854d5035d0698eb",
  "lib/db/migrations/0004_slow_patriot.sql": "77de2f9796faac7deca11b0cc810997a5d98d183a02a97e8fdada023c91992af",
  "artifacts/api-server/src/test/replayPresentation.integration.test.ts": "0443b55d5bea28da95455822ff386a63da938ffea87adae66a7bcc206058dc2a",
  "artifacts/api-server/src/test/replayPresentationHarness.ts": "e4344802eebb0cb1efb8df945d6ed6d95dbf5c4eaf577cb633f79fa782705629",
  "artifacts/api-server/src/test/replayPresentationReset.ts": "775573e273e6161f3dc31e0d62445a52eccf11382d439a1400fbacfbeae13a68",
};

type Row = Record<string, any>;
type Event = Row;
type Leg = "control" | "query";
interface Issue { kind: "CONFLICT" | "AMBIGUOUS"; path: string; reason: string; }
interface Birth {
  leg: Leg;
  motorcycleId: string;
  epochId: string;
  startedAt: string;
  actor: string;
  request: Row;
  motorcycle: Row;
  epoch: Row;
  creationResponse: Row;
  creationEventIndex: number;
  observations: { label: string; eventIndex: number; motorcycle: Row; epoch: Row }[];
}
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const instant = (s: unknown): s is string =>
  typeof s === "string" && /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/.test(s) &&
  Number.isFinite(Date.parse(s));
const selectedSecondaryLabels = [
  "after-entitlement-expiry", "before-replay", "after-replay-absent",
  "after-replay-Q", "before-rejection", "after-rejection",
];
const responseColumns: Record<string, string> = {
  id: "id", ownerId: "owner_id", configurationId: "configuration_id",
  manufacturer: "manufacturer", model: "model", modelYear: "model_year",
  identityType: "identity_type", engineSize: "engine_size", currentMileage: "current_mileage",
  nickname: "nickname", color: "color", description: "description", plateNumber: "plate_number",
  vin: "vin", imageUrl: "image_url", rahalMotorcycleId: "rahal_motorcycle_id",
  status: "status", createdAt: "created_at", updatedAt: "updated_at", revision: "revision",
  garageAccessType: "garage_access_type", deletedAt: "deleted_at", purgeAt: "purge_at",
};

export function proveL4BirthCorrespondence(
  raw: Row,
  sourceText: Readonly<Record<string, string>>,
  artifact: { path: string; sha256: string },
) {
  const issues: Issue[] = [];
  const conflict = (path: string, reason: string) => issues.push({ kind: "CONFLICT", path, reason });
  const check = (ok: boolean, path: string, reason: string) => {
    if (!ok) conflict(path, reason);
    return ok;
  };
  function unique<T>(values: T[], path: string): T | undefined {
    if (values.length !== 1) {
      issues.push({ kind: "AMBIGUOUS", path, reason: `Expected one causal candidate, found ${values.length}` });
      return undefined;
    }
    return values[0];
  }
  const sourceDigests = Object.fromEntries(Object.keys(L4_BIRTH_SOURCE_HASHES).map(path =>
    [path, sourceText[path] == null ? null : createHash("sha256").update(sourceText[path]).digest("hex")]));
  const approvedSource = Object.entries(L4_BIRTH_SOURCE_HASHES)
    .every(([path, hash]) => check(sourceDigests[path] === hash, `source.${path}`, "Acquisition-time approved source unavailable or changed"));
  check(raw.id === "L4" && raw.executed === true && raw.result === "FAIL", "scope", "Only the preserved executed L4 FAIL is in scope");
  const events: Event[] = raw.evidence ?? [];
  const originalProof = unique(events.filter(e => e.kind === "correspondence-proof"), "originalProof")?.proof;
  const baselines = events.flatMap((e, i) => e.kind === "manifest" && e.label === "baseline" ? [i] : []);
  check(baselines.length === 2, "boundaries", "Two explicit baseline capture boundaries required");
  const controlEnd = events.findIndex((e, i) => i >= baselines[0] && i < baselines[1] &&
    e.kind === "manifest" && e.label === "final");
  check(controlEnd >= 0, "boundaries.control", "Explicit control final before query baseline required");
  const legEvents: Record<Leg, { event: Event; index: number }[]> = {
    control: events.flatMap((event, index) => index >= baselines[0] && index <= controlEnd ? [{ event, index }] : []),
    query: events.flatMap((event, index) => index >= baselines[1] ? [{ event, index }] : []),
  };
  const base = (leg: Leg) => unique(legEvents[leg].filter(x =>
    x.event.kind === "manifest" && x.event.label === "baseline"), `${leg}.baseline`)?.event.manifest;
  const cb = base("control"), qb = base("query");
  const primary = unique<Row>(cb?.state?.motorcycles ?? [], "checkpoint.motorcycle");
  const primaryEpoch = unique<Row>(cb?.state?.motorcycle_ownerships ?? [], "checkpoint.epoch");
  const sameCheckpoint = Boolean(primary && primaryEpoch && cb && qb &&
    equal(cb.state.motorcycles, qb.state.motorcycles) &&
    equal(cb.state.motorcycle_ownerships, qb.state.motorcycle_ownerships) &&
    primaryEpoch.motorcycle_id === primary.id && primaryEpoch.owner_id === primary.owner_id &&
    primaryEpoch.status === "CURRENT" && primaryEpoch.ended_at === null &&
    cb.actor === primary.owner_id && qb.actor === primary.owner_id);
  check(sameCheckpoint, "checkpoint.literalEquality", "Shared original motorcycle and ownership must remain literally equal");
  for (const leg of ["control", "query"] as const) {
    for (const { event } of legEvents[leg].filter(x => x.event.kind === "manifest")) {
      const ms = event.manifest.state;
      const original = (ms.motorcycles ?? []).filter((r: Row) => r.id === primary?.id);
      if (!original.length) continue;
      check(original.length === 1 && equal(original[0], primary), `${leg}.checkpoint.motorcycle`,
        "Original checkpoint motorcycle changed");
      const owners = (ms.motorcycle_ownerships ?? []).filter((r: Row) => r.motorcycle_id === primary?.id);
      check(owners.length === 1 && equal(owners[0], primaryEpoch), `${leg}.checkpoint.epoch`,
        "Original checkpoint epoch changed");
    }
  }

  function birth(leg: Leg): Birth | null {
    const before = issues.length, es = legEvents[leg];
    const creation = unique(es.filter(x => x.event.kind === "http" && x.event.method === "POST" &&
      x.event.path.split("?")[0] === "/motorcycles"), `${leg}.creation`);
    if (!creation || !primary || !primaryEpoch) return null;
    const e = creation.event, id = e.request?.id;
    check(e.path === "/motorcycles" && e.status === 201 && e.response?.id === id &&
      id === `${primary.id}-subscription` && e.actor === primary.owner_id,
    `${leg}.creation.intent`, "Fresh undecorated 201 registration must bind the exact supplied secondary ID and actor");
    check(typeof e.request?.configurationId === "string" &&
      !["startedAt", "started_at", "ownershipEpoch", "ownershipStartedAt"].some(k => k in (e.request ?? {})),
    `${leg}.creation.clock`, "Birth must not be supplied by request time or ownership authority fields");
    const stages = es.filter(x => x.event.kind === "manifest" &&
      (x.event.manifest.state.motorcycles ?? []).some((r: Row) => r.id === id));
    check(equal(stages.map(x => x.event.label), selectedSecondaryLabels), `${leg}.stages`,
      "All six explicit secondary stages must occur in lifecycle order");
    check(stages.every(x => x.index > creation.index), `${leg}.causality`, "Persisted birth observations must follow creation");
    if (!stages.length) return null;
    const motorcycles = stages.map(x => unique<Row>(
      x.event.manifest.state.motorcycles.filter((r: Row) => r.id === id), `${leg}.${x.event.label}.motorcycle`));
    // Identity rule: exact persisted motorcycle FK across ALL observations,
    // never UUID ordering, array position, owner/status or timestamp proximity.
    const byEpoch = new Map<string, Row>();
    for (const { event } of stages) for (const row of event.manifest.state.motorcycle_ownerships ?? []) {
      if (row.motorcycle_id !== id) {
        conflict(`${leg}.${event.label}.epochFK`, "Captured secondary ownership points to another motorcycle");
        continue;
      }
      if (byEpoch.has(row.id) && !equal(byEpoch.get(row.id), row))
        conflict(`${leg}.persistence`, "Ownership UUID/start/owner/status or other fields drifted within the leg");
      byEpoch.set(row.id, row);
    }
    const epoch = unique([...byEpoch.values()], `${leg}.epoch`);
    const motorcycle = motorcycles.find(r => r !== undefined);
    if (!epoch || !motorcycle) return null;
    check(uuid.test(epoch.id) && epoch.id !== primaryEpoch.id && epoch.owner_id === e.actor &&
      epoch.status === "CURRENT" && epoch.ended_at === null, `${leg}.epoch.authority`,
    "Unique fresh epoch must belong to this creator and motorcycle, CURRENT with no end");
    check(instant(epoch.started_at) && epoch.started_at === epoch.created_at &&
      epoch.started_at === epoch.updated_at && epoch.started_at === motorcycle.created_at &&
      epoch.started_at === e.response.createdAt, `${leg}.databaseBirth`,
    "Approved DEFAULT now() producer must agree exactly with this leg's transaction-generated creation records");
    for (const [dto, sql] of Object.entries(responseColumns))
      check(equal(e.response[dto], motorcycle[sql]), `${leg}.response.${dto}`, "Creation response differs from persisted motorcycle");
    check(["configurationId", "manufacturer", "model", "modelYear"].every(k =>
      equal(e.request[k], e.response[k])) &&
      Number.isFinite(e.request.currentMileage) && Number(motorcycle.current_mileage) === e.request.currentMileage &&
      motorcycle.garage_access_type === "SUBSCRIPTION_ONLY" && motorcycle.revision === 1 &&
      motorcycle.deleted_at === null, `${leg}.businessIntent`, "Persisted creation does not implement the supplied business intent");
    for (const { event } of stages) {
      const ms = event.manifest.state;
      check(ms.motorcycles.length === 1 && equal(ms.motorcycles[0], motorcycle),
        `${leg}.${event.label}.motorcyclePersistence`, "Secondary motorcycle changed or capture is not unique");
      check(ms.motorcycle_ownerships.length === 1 && equal(ms.motorcycle_ownerships[0], epoch),
        `${leg}.${event.label}.epochPersistence`, "Exact epoch record must persist at every captured secondary stage");
      check(instant(event.manifest.semanticTime) && instant(epoch.started_at) &&
        Date.parse(epoch.started_at) <= Date.parse(event.manifest.semanticTime),
      `${leg}.${event.label}.ordering`, "Ownership birth is after the captured semantic observation time");
      for (const table of ["sync_changes", "sync_entities"]) {
        const refs = ms[table].filter((r: Row) => r.entity_type === "motorcycle" && r.entity_id === id);
        check(refs.length === 1 && refs[0].owner_id === e.actor &&
          refs[0].payload?.id === id && refs[0].payload?.rahalMotorcycleId === motorcycle.rahal_motorcycle_id,
        `${leg}.${event.label}.${table}`, "Scoped public identity projection is not uniquely linked to its creation");
      }
    }
    if (issues.length !== before) return null;
    return {
      leg, motorcycleId: id, epochId: epoch.id, startedAt: epoch.started_at,
      actor: e.actor, request: e.request, motorcycle, epoch, creationResponse: e.response,
      creationEventIndex: creation.index,
      observations: stages.map(x => ({ label: x.event.label, eventIndex: x.index,
        motorcycle: x.event.manifest.state.motorcycles.find((r: Row) => r.id === id),
        epoch: x.event.manifest.state.motorcycle_ownerships.find((r: Row) => r.id === epoch.id) })),
    };
  }
  const control = birth("control"), query = birth("query");
  const recordedPair = (ns: string, c: unknown, q: unknown) => {
    const matches = (originalProof?.matchedRecordPairs ?? []).filter((r: Row) =>
      r.namespace === ns && r.control.rawRecordIdentity === c && r.query.rawRecordIdentity === q);
    return unique(matches, `existingRelation.${ns}`) != null;
  };
  if (control && query) {
    check(equal(control.request, query.request) && control.actor === query.actor,
      "crossLeg.intent", "Business intent and actor must be literally equal");
    check(control.epochId !== query.epochId, "crossLeg.disjointEpochs", "Cross-leg epoch borrowing is forbidden");
    recordedPair("motorcycle", control.motorcycleId, query.motorcycleId);
    recordedPair(`passport:${control.motorcycleId}`, control.motorcycle.rahal_motorcycle_id, query.motorcycle.rahal_motorcycle_id);
    const generatedBirthColumns = new Set(["rahal_motorcycle_id", "created_at", "updated_at"]);
    check(equal(Object.keys(control.motorcycle).sort(), Object.keys(query.motorcycle).sort()) &&
      Object.keys(control.motorcycle).every(k => generatedBirthColumns.has(k) ||
        equal(control.motorcycle[k], query.motorcycle[k])),
    "crossLeg.persistedBusiness", "All non-birth-generated motorcycle fields must remain literally equal");
  }
  if (primaryEpoch) recordedPair("epoch", primaryEpoch.id, primaryEpoch.id);
  const semanticCorrespondence = approvedSource && issues.length === 0 && control !== null && query !== null;
  const unmatched = originalProof?.unmatchedRecords ?? [];
  // Coverage annotations do not delete/rewrite observations in the native proof.
  const independentlyExplainedOwnershipObservations = semanticCorrespondence ? unmatched.flatMap((r: Row, index: number) => {
    const b = r.leg === "control" ? control : r.leg === "query" ? query : null;
    const epochEntry = r.namespace === "epoch" && r.originalIdentity === b?.epochId;
    const rowEntry = r.path?.endsWith(".state.motorcycle_ownerships") &&
      r.originalRecords?.length === 1 && equal(r.originalRecords[0], b?.epoch);
    return b && (epochEntry || rowEntry) ? [{ originalUnmatchedIndex: index, leg: r.leg,
      motorcycleId: b.motorcycleId, epochId: b.epochId, reason: "Scoped source-backed birth and exact captured persistence" }] : [];
  }) : [];
  return {
    header: { model: "L4-secondary-birth-diagnostic-1", scope: "SAVED_L4_SECONDARY_BIRTH_ONLY",
      gate: "NOT PASS", originalRawScenarioResult: raw.result, sourceArtifact: artifact, sourceCodeDigests: sourceDigests,
      sourceContract: "Approved creation transaction; PostgreSQL DEFAULT now(); JS Date freeze does not freeze PostgreSQL",
      productionComparatorIntegrated: false },
    semanticCorrespondence,
    literalEquality: { primaryCheckpoint: sameCheckpoint,
      secondaryPrivateIdEqual: control?.motorcycleId === query?.motorcycleId && control !== null,
      secondaryEpochUuidEqual: control?.epochId === query?.epochId && control !== null,
      literalStartEqual: control?.startedAt === query?.startedAt && control !== null,
      controlStart: control?.startedAt ?? null, queryStart: query?.startedAt ?? null },
    derivedIntegrity: { eachLegBirthIntegrity: { control: semanticCorrespondence, query: semanticCorrespondence },
      healthDigestIntegrity: "DERIVATION_UNPROVEN", fullL4DerivedIntegrityEstablished: false,
      nativeDigestObservationsUnchanged: originalProof?.digestProofs ?? [] },
    sharedCheckpoint: { motorcycle: primary, epoch: primaryEpoch },
    mappings: { control, query },
    health: { secondarySnapshotsAdmitted: false, fingerprintAliasesCreated: false,
      existingSnapshotAndCategoryPairs: (originalProof?.matchedRecordPairs ?? [])
        .filter((r: Row) => ["snapshot", "category"].includes(r.namespace)),
      exactFingerprintGuardChanged: false, parentFirstContractChanged: false },
    originalOracleObservations: { summary: originalProof?.summary,
      outcomes: originalProof?.outcomes ?? [], ambiguous: originalProof?.ambiguousCandidates ?? [],
      unmatched, independentlyExplainedOwnershipObservations },
    issues,
    remainingObligations: [
      "Diagnostic birth correspondence is not integrated into the live oracle and is not L4 PASS.",
      "Preserve every native DERIVATION_UNPROVEN observation; no missing preimages are reconstructed.",
      "Any secondary Health snapshot requires separate exact fingerprint/version/time/parent-first proof.",
      "Retained native ambiguities/unmatched entries are not removed by this diagnostic; ownership coverage annotations alone are scoped.",
      "Full authority-table and active-secondary Health coverage remains outside the saved captures.",
    ],
  };
}