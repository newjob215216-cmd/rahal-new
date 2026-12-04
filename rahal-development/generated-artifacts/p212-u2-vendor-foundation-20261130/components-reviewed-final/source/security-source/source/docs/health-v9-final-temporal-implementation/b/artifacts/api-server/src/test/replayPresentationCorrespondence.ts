import { isDeepStrictEqual } from "node:util";
import { createHash } from "node:crypto";
import { ProofLedger, type ProofContext, parseTransferReceipt } from "./replayPresentationProof";
import { establishOwnershipAudits } from "./replayPresentationOwnershipAudit";
import { establishL3OwnershipEpochs } from "./replayPresentationL3OwnershipEpoch";

export interface LegEvidence { events: any[]; manifests: any[]; }
interface OwnershipRow {
  id: string; motorcycle_id: string; owner_id: string; status: string;
  started_at: string; ended_at: string | null;
}
export function splitEvidence(events: any[]): { control: LegEvidence; query: LegEvidence } {
  const baselines = events.map((e, i) => e.kind === "manifest" && e.label === "baseline" ? i : -1).filter(i => i >= 0);
  if (baselines.length !== 2) throw new Error("Two explicit baseline capture boundaries required");
  const [first, second] = baselines;
  const final = events.findIndex((e, i) => i >= first && i < second && e.kind === "manifest" && e.label === "final");
  if (final < 0) throw new Error("Explicit control final boundary required");
  const shared = events.slice(0, first).filter(e => e.kind === "http" && e.path === "/motorcycles" && e.method === "POST");
  const leg = (es: any[]) => ({ events: es, manifests: es.filter(e => e.kind === "manifest") });
  return { control: leg(events.slice(0, final + 1)), query: leg([...shared, ...events.slice(final + 1)]) };
}
const latest = (leg: LegEvidence, table: string) => {
  const rows = new Map<string, any>();
  for (const e of leg.manifests) for (const row of e.manifest.state[table] ?? []) rows.set(row.id, row);
  return [...rows.values()];
};
const http = (leg: LegEvidence, test: (e: any) => boolean) => leg.events.filter(e => e.kind === "http" && test(e));

function commands(p: ProofLedger, a: LegEvidence, b: LegEvidence) {
  const group = (l: LegEvidence) => {
    const result = new Map<string, any[]>();
    for (const e of l.events.filter(e => e.kind === "command")) {
      const key = JSON.stringify([e.actor, e.receipt.operation_id]);
      result.set(key, [...(result.get(key) ?? []), e]);
    }
    return result;
  };
  const ga = group(a), gb = group(b);
  for (const [key, ea] of ga) {
    const eb = gb.get(key);
    if (!eb || ea.length !== eb.length) { p.issue("AMBIGUOUS", "command", "Unmatched operation/replay evidence count", key); continue; }
    const ownConsistency = (es: any[]) => es.every(e => e.serialized === es[0].serialized &&
      e.receipt.operation_id === JSON.parse(e.serialized).operationId &&
      e.actor === e.receipt.owner_id && e.hash === e.receipt.request_hash &&
      e.response.status === 200 && isDeepStrictEqual(e.response, es[0].response) &&
      isDeepStrictEqual(e.receipt, es[0].receipt));
    p.bind("command", ea[0].receipt.operation_id, eb[0].receipt.operation_id,
      "Exact captured actor/body/operation and byte-identical within-leg receipt replay",
      [{ actor: ea[0].actor, operationId: ea[0].receipt.operation_id, replayObservations: ea.length }],
      { controlReplayConsistency: [ownConsistency(ea), true], queryReplayConsistency: [ownConsistency(eb), true],
        serializedBusinessBody: [ea[0].serialized, eb[0].serialized], requestHash: [ea[0].hash, eb[0].hash] });
  }
  for (const key of gb.keys()) if (!ga.has(key)) p.issue("AMBIGUOUS", "command", "Extra query operation", key);
  for (const [leg, name] of [[a, "control"], [b, "query"]] as const) {
    let replayBaseline: any, rejectionBaseline: any;
    for (const e of leg.manifests) {
      if (e.label === "before-replay") replayBaseline = e.manifest;
      if (e.label === "before-rejection") rejectionBaseline = e.manifest;
      if (e.label.startsWith("after-replay")) p.exact(`withinLeg.${name}.${e.label}.stateUnchanged`,
        isDeepStrictEqual(replayBaseline, e.manifest), true);
      if (e.label === "after-rejection") p.exact(`withinLeg.${name}.rejection.stateUnchanged`,
        isDeepStrictEqual(rejectionBaseline, e.manifest), true);
    }
  }
}

function motorcycles(p: ProofLedger, a: LegEvidence, b: LegEvidence) {
  for (const row of latest(a, "motorcycles")) {
    const other = p.unique("motorcycle", latest(b, "motorcycles").filter(x => x.id === row.id), row.id);
    if (!other) continue;
    const ca = p.unique("creation", http(a, e => e.path === "/motorcycles" && e.method === "POST" && e.request?.id === row.id), row.id);
    const cb = p.unique("creation", http(b, e => e.path === "/motorcycles" && e.method === "POST" && e.request?.id === other.id), other.id);
    if (!ca || !cb) continue;
    if (!p.bind("motorcycle", row.id, other.id, "Unique actual creation event and persisted private key",
      [{ control: ca.path, query: cb.path, request: ca.request, actor: ca.actor }],
      { intent: [ca.request, cb.request], actor: [ca.actor, cb.actor], status: [ca.status, cb.status],
        success: [ca.status, 201], responseId: [ca.response.id, row.id], queryResponseId: [cb.response.id, other.id] })) continue;
    const valid = (leg: LegEvidence, creation: any, id: string, passport: string) => {
      let ok = /^RAHAL-MC-[A-F0-9]{32}$/.test(passport);
      if (!ok) p.issue("CONFLICT", "passport", "Invalid public identity format");
      const values: string[] = [creation.response.rahalMotorcycleId];
      for (const e of leg.manifests) {
        values.push(...(e.manifest.state.motorcycles ?? []).filter((r: any) => r.id === id).map((r: any) => r.rahal_motorcycle_id));
        for (const table of ["sync_changes", "sync_entities"])
          values.push(...(e.manifest.state[table] ?? []).filter((r: any) => r.entity_id === id).map((r: any) => r.payload?.rahalMotorcycleId));
      }
      if (!values.includes(passport) || values.some(v => v !== passport)) {
        p.issue("CONFLICT", `passport.${id}`, "Creation/row/sync public identity is not immutable and consistent"); ok = false;
      }
      const duplicates = latest(leg, "motorcycles").filter(x => x.rahal_motorcycle_id === passport);
      if (duplicates.length !== 1) { p.issue("CONFLICT", "passport", "Public identity reused across motorcycles"); ok = false; }
      return ok;
    };
    const av = valid(a, ca, row.id, row.rahal_motorcycle_id), bv = valid(b, cb, other.id, other.rahal_motorcycle_id);
    if (av && bv) p.bind(`passport:${row.id}`, row.rahal_motorcycle_id, other.rahal_motorcycle_id,
      "Unique server allocation linked to response, persisted motorcycle and all captured sync projections",
      [{ creationResponse: true, persistedRow: true, syncConsistency: true,
        reservationCapture: "UNAVAILABLE: no claim of reservation verification" }],
      { motorcycle: [row.id, other.id], request: [ca.request, cb.request], owner: [ca.actor, cb.actor] });
  }
}

function credentials(p: ProofLedger, a: LegEvidence, b: LegEvidence) {
  const issues = (l: LegEvidence) => http(l, e => /^\/motorcycles\/[^/]+\/transfer-credentials$/.test(e.path) && e.method === "POST");
  for (const ca of issues(a)) {
    const cb = p.unique("credential", issues(b).filter(e => e.path === ca.path && e.actor === ca.actor &&
      e.request.operationId === ca.request.operationId), { path: ca.path, operationId: ca.request.operationId });
    if (!cb) continue;
    const acceptance = (l: LegEvidence, c: any) => p.unique("acceptance",
      http(l, e => e.path === `/ownership/transfers/${c.response.credentialId}/confirm` && e.method === "POST"), c.response.credentialId);
    const aa = acceptance(a, ca), ab = acceptance(b, cb);
    if (!aa || !ab) continue;
    const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    if (![ca.response.credentialId, cb.response.credentialId].every(x => uuid.test(x))) {
      p.issue("CONFLICT", "credential", "Generated credential UUID has invalid format"); continue;
    }
    const bike = ca.path.match(/^\/motorcycles\/([^/]+)\/transfer-credentials$/)![1];
    if (!p.related("motorcycle", bike, bike)) { p.issue("CONFLICT", "credential", "Issuance motorcycle relation unproved"); continue; }
    const established = p.bind("credential", ca.response.credentialId, cb.response.credentialId,
      "Unique issuance and actual confirmation event", [{ path: ca.path, operationId: ca.request.operationId,
        issuer: ca.actor, recipient: aa.actor, acceptanceOperation: aa.request.operationId }],
      { issuanceIntent: [ca.request, cb.request], issuer: [ca.actor, cb.actor], issuanceSuccess: [ca.status, 201],
        queryIssuanceSuccess: [cb.status, 201], motorcycle: [ca.response.motorcycle.id, cb.response.motorcycle.id],
        issuanceMembership: [ca.response.motorcycle.id, bike], queryIssuanceMembership: [cb.response.motorcycle.id, bike],
        acceptanceMembership: [aa.response.motorcycle.id, bike], queryAcceptanceMembership: [ab.response.motorcycle.id, bike],
        // Publish only consistency booleans, never generated credential secrets.
        controlSecretMatches: [typeof ca.response.credential === "string" && ca.response.credential === aa.request.credential, true],
        querySecretMatches: [typeof cb.response.credential === "string" && cb.response.credential === ab.request.credential, true],
        expiresAt: [ca.response.expiresAt, cb.response.expiresAt], issuanceStatus: [ca.response.status, cb.response.status],
        recipient: [aa.actor, ab.actor], confirmationOperation: [aa.request.operationId, ab.request.operationId],
        confirmationSuccess: [aa.status, 200], queryConfirmationSuccess: [ab.status, 200],
        outcome: [aa.response.status, ab.response.status], controlCompleted: [aa.response.status, "COMPLETED"],
        queryCompleted: [ab.response.status, "COMPLETED"], revision: [aa.response.revision, ab.response.revision],
        controlCredentialReference: [aa.response.credentialId, ca.response.credentialId],
        queryCredentialReference: [ab.response.credentialId, cb.response.credentialId] });
    if (established) p.bind("acceptance-event", aa.request.operationId, ab.request.operationId,
      "Actual completed acceptance linked to proven unique credential issuance",
      [{ credentialControl: ca.response.credentialId, credentialQuery: cb.response.credentialId }],
      { operationId: [aa.request.operationId, ab.request.operationId], recipient: [aa.actor, ab.actor] });
  }
}

function epochs(p: ProofLedger, a: LegEvidence, b: LegEvidence) {
  if (p.context.scenario === "L3") {
    establishL3OwnershipEpochs(p, a, b);
    return;
  }
  const allA = latest(a, "motorcycle_ownerships"), allB = latest(b, "motorcycle_ownerships");
  // The checkpoint anchors original epochs, not owner/status-only matching.
  const ba = a.manifests.find(x => x.label === "baseline").manifest.state;
  const bb = b.manifests.find(x => x.label === "baseline").manifest.state;
  for (const x of ba.motorcycle_ownerships) {
    const y = p.unique<OwnershipRow>("epoch", bb.motorcycle_ownerships.filter((r: any) => r.id === x.id && r.motorcycle_id === x.motorcycle_id), x.id);
    if (y) p.bind("epoch", x.id, y.id, "Exact shared checkpoint record",
      [{ checkpointId: x.id, motorcycle: x.motorcycle_id }],
      { originalRecord: [x, y] });
  }
  const transitions = (l: LegEvidence) => http(l, e => /^\/ownership\/transfers\/[^/]+\/confirm$/.test(e.path) && e.method === "POST");
  for (const aa of transitions(a)) {
    const ab = p.unique("epoch-event", transitions(b).filter(e => e.actor === aa.actor &&
      e.request.operationId === aa.request.operationId && p.related("credential", aa.response.credentialId, e.response.credentialId)), aa.request.operationId);
    if (!ab) continue;
    function transition(leg: LegEvidence, event: any) {
      const index = leg.events.indexOf(event);
      const before = leg.events.slice(0, index).filter(e => e.kind === "manifest").at(-1)?.manifest.state;
      const after = leg.events.slice(index + 1).find(e => e.kind === "manifest")?.manifest.state;
      if (!before || !after) { p.issue("AMBIGUOUS", "epoch", "Missing transition before/after state"); return; }
      const bike = event.response.motorcycle.id;
      const prior = p.unique<OwnershipRow>("epoch-predecessor", before.motorcycle_ownerships.filter((r: any) => r.motorcycle_id === bike && r.status === "CURRENT"), bike);
      const current = p.unique<OwnershipRow>("epoch-successor", after.motorcycle_ownerships.filter((r: any) => r.motorcycle_id === bike && r.status === "CURRENT"), bike);
      const retired = after.motorcycle_ownerships.find((r: any) => r.id === prior?.id);
      if (!prior || !current || !retired) return;
      const beforeBike = before.motorcycles.find((r: any) => r.id === bike), afterBike = after.motorcycles.find((r: any) => r.id === bike);
      if (current.id === prior.id || current.owner_id !== event.actor || retired.status !== "HISTORICAL" ||
        retired.ended_at !== current.started_at || current.ended_at !== null ||
        afterBike?.owner_id !== event.actor || afterBike?.revision !== event.response.revision ||
        beforeBike?.revision + 1 !== afterBike?.revision ||
        !p.related("motorcycle", bike, bike)) {
        p.issue("CONFLICT", "epoch", "Invalid causal predecessor/freshness/owner/interval/revision transition"); return;
      }
      return { prior, current, retired, beforeRevision: beforeBike.revision, afterRevision: afterBike.revision };
    }
    const x = transition(a, aa), y = transition(b, ab);
    if (!x || !y) continue;
    if (!p.related("epoch", x.prior.id, y.prior.id)) {
      p.issue("CONFLICT", "epoch", "Predecessor relation is not proven"); continue;
    }
    p.bind("epoch", x.current.id, y.current.id, "Unique acceptance event with proved causal predecessor",
      [{ operationId: aa.request.operationId, predecessorControl: x.prior.id, predecessorQuery: y.prior.id,
        recipient: aa.actor, credentialControl: aa.response.credentialId, credentialQuery: ab.response.credentialId }],
      { owner: [x.current.owner_id, y.current.owner_id], status: [x.current.status, y.current.status],
        start: [x.current.started_at, y.current.started_at], end: [x.current.ended_at, y.current.ended_at],
        beforeRevision: [x.beforeRevision, y.beforeRevision], afterRevision: [x.afterRevision, y.afterRevision] });
  }
  // A post-checkpoint creation has its own original epoch. Establish it by the
  // actual allocation event, never by owner/status alone or array position.
  for (const ca of http(a, e => e.path === "/motorcycles" && e.method === "POST")) {
    const bike = ca.response.id;
    if (ba.motorcycles.some((r: any) => r.id === bike)) continue;
    const cb = p.unique("creation-epoch", http(b, e => e.path === "/motorcycles" && e.method === "POST" &&
      e.response.id === bike && e.actor === ca.actor), bike);
    if (!cb || !p.related("motorcycle", bike, bike)) continue;
    const x = p.unique("creation-epoch", allA.filter(r => r.motorcycle_id === bike), bike);
    const y = p.unique("creation-epoch", allB.filter(r => r.motorcycle_id === bike), bike);
    if (x && y) p.bind("epoch", x.id, y.id, "Unique post-checkpoint creation event and original epoch",
      [{ request: ca.request, actor: ca.actor, responseId: bike }],
      { owner: [x.owner_id, y.owner_id], actor: [x.owner_id, ca.actor], queryActor: [y.owner_id, cb.actor],
        status: [x.status, y.status], start: [x.started_at, y.started_at], end: [x.ended_at, y.ended_at] });
  }
  for (const x of allA) {
    const y = allB.find(r => p.related("epoch", x.id, r.id));
    if (!y) { p.manifest.unmatchedRecords.push({ namespace: "epoch", leg: "control", originalIdentity: x.id }); continue; }
    for (const k of ["motorcycle_id", "owner_id", "status", "started_at", "ended_at"]) p.exact(`epoch.${x.id}.${k}`, x[k], y[k]);
  }
}

function snapshots(p: ProofLedger, a: LegEvidence, b: LegEvidence) {
  const collect = (leg: LegEvidence, table: string) => {
    const result = new Map<string, { row: any; role: string; observations: string[] }>();
    let lastEvent = "checkpoint";
    for (const e of leg.events) {
      if (e.kind === "command") lastEvent = e.receipt.operation_id;
      if (e.kind === "http" && /\/confirm$/.test(e.path)) lastEvent = e.request.operationId;
      if (e.kind !== "manifest") continue;
      for (const row of e.manifest.state[table] ?? []) {
        const prior = result.get(row.id);
        if (prior && !isDeepStrictEqual(prior.row, row)) p.issue("CONFLICT", table, "Historical row mutated within a leg");
        if (prior) prior.observations.push(`${e.label}:${lastEvent}`);
        else result.set(row.id, { row, role: lastEvent, observations: [`${e.label}:${lastEvent}`] });
      }
    }
    return [...result.values()];
  };
  const sa = collect(a, "health_snapshots"), sb = collect(b, "health_snapshots");
  for (const x of sa) {
    const y = p.unique("snapshot", sb.filter(z => z.row.motorcycle_id === x.row.motorcycle_id &&
      p.related("epoch", x.row.ownership_epoch, z.row.ownership_epoch) && z.role === x.role &&
      z.row.ownership_started_at === x.row.ownership_started_at && z.row.calculation_version === x.row.calculation_version &&
      z.row.calculated_at === x.row.calculated_at), { role: x.role, id: x.row.id });
    if (!y) { p.manifest.unmatchedRecords.push({ namespace: "snapshot", originalIdentity: x.row.id, leg: "control" }); continue; }
    if (x.role !== "checkpoint" && !p.related("command", x.role, y.role) &&
      !p.related("acceptance-event", x.role, y.role)) {
      p.issue("CONFLICT", "snapshot", "Materialization role has no proved command/acceptance event"); continue;
    }
    const path = `snapshot.${x.row.motorcycle_id}.${x.role}.input_fingerprint`;
    p.digest(path, x.row.input_fingerprint, y.row.input_fingerprint, x.row.ownership_epoch === y.row.ownership_epoch ? [] :
      [{ path: "ownership.epoch", control: x.row.ownership_epoch, query: y.row.ownership_epoch, relation: "epoch" }]);
    if (x.row.input_fingerprint !== y.row.input_fingerprint) {
      p.manifest.unmatchedRecords.push({ namespace: "snapshot", control: x.row.id, query: y.row.id, reason: "Exact fingerprint mismatch" }); continue;
    }
    if (!p.related("motorcycle", x.row.motorcycle_id, y.row.motorcycle_id)) {
      p.issue("CONFLICT", "snapshot", "Motorcycle relation unproved"); continue;
    }
    const originalEpochA = latest(a, "motorcycle_ownerships").find(r => r.id === x.row.ownership_epoch);
    const originalEpochB = latest(b, "motorcycle_ownerships").find(r => r.id === y.row.ownership_epoch);
    if (!originalEpochA || !originalEpochB ||
      !p.exact(`${path}.controlEpochStart`, x.row.ownership_started_at, originalEpochA.started_at) ||
      !p.exact(`${path}.queryEpochStart`, y.row.ownership_started_at, originalEpochB.started_at)) {
      p.issue("CONFLICT", path, "Snapshot original ownership start is not proven"); continue;
    }
    const fields: any = {};
    for (const k of Object.keys(x.row)) if (!["id", "ownership_epoch", "created_at"].includes(k)) fields[k] = [x.row[k], y.row[k]];
    fields.keySet = [Object.keys(x.row).sort(), Object.keys(y.row).sort()];
    fields.observations = [x.observations, y.observations];
    const bound = p.bind("snapshot", x.row.id, y.row.id, "Exact fingerprint/time/version plus causal materialization and epoch",
      [{ controlRole: x.role, queryRole: y.role, observations: x.observations,
        sourceBoundary: "captured actual command/acceptance and immutable persisted row" }], fields);
    if (bound) {
      const pair = p.manifest.matchedRecordPairs.find(r => r.namespace === "snapshot" && r.control.rawRecordIdentity === x.row.id);
      pair.reusedObservationReferences = x.observations.slice(1);
    }
  }
  const ca = collect(a, "categories"), cb = collect(b, "categories");
  for (const x of ca) {
    const y = p.unique("category", cb.filter(z => p.related("snapshot", x.row.snapshot_id, z.row.snapshot_id) &&
      z.row.category_id === x.row.category_id), { snapshot: x.row.snapshot_id, category: x.row.category_id });
    if (!y) { p.manifest.unmatchedRecords.push({ namespace: "category", originalIdentity: x.row.id, leg: "control" }); continue; }
    const fields: any = {};
    for (const k of Object.keys(x.row)) if (!["id", "snapshot_id"].includes(k)) fields[k] = [x.row[k], y.row[k]];
    fields.keySet = [Object.keys(x.row).sort(), Object.keys(y.row).sort()];
    p.bind("category", x.row.id, y.row.id, "Proved physical snapshot relation and exact category ID",
      [{ controlSnapshot: x.row.snapshot_id, querySnapshot: y.row.snapshot_id, categoryId: x.row.category_id }], fields);
  }
}

export function establishCorrespondence(context: ProofContext, events: any[]) {
  const p = new ProofLedger({ ...context, sourceEvidence: context.sourceEvidence ?? [{
    path: "inline-original-event-capture", sha256: createHash("sha256").update(JSON.stringify(events)).digest("hex"),
  }] }), legs = splitEvidence(events);
  p.manifest.header.captureCompleteness = "Two baseline boundaries and explicit control final; original internal digest preimages require separate captures";
  motorcycles(p, legs.control, legs.query); commands(p, legs.control, legs.query); credentials(p, legs.control, legs.query);
  epochs(p, legs.control, legs.query);
  establishOwnershipAudits(p, legs.control, legs.query);
  snapshots(p, legs.control, legs.query);
  return { ledger: p, ...legs };
}

export function receiptKey(p: ProofLedger, row: any, query: boolean) {
  const parsed = parseTransferReceipt(row.operation_id);
  if (!parsed) {
    if (row.operation_id.startsWith("ownership-transfer:")) p.issue("CONFLICT", "receipt", "Malformed structured receipt ID");
    return JSON.stringify([row.owner_id, row.operation_id]);
  }
  return JSON.stringify([row.owner_id, parsed.namespace, p.canonical("credential", parsed.credentialId, query), parsed.operationId]);
}