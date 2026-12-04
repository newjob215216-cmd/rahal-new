import { isDeepStrictEqual as equal } from "node:util";
import { ProofLedger } from "./replayPresentationProof";
import type { LegEvidence } from "./replayPresentationCorrespondence";

// TEST ONLY. No fingerprint normalization, preimage reconstruction, dependent
// allocation binding, or changes to the exact comparison/digest contract.
const columns = ["id", "motorcycle_id", "owner_id", "status", "started_at",
  "ended_at", "created_at", "updated_at"];
const semantics = ["motorcycle_id", "owner_id", "status", "started_at", "ended_at"];
type Row = Record<string, any>;
interface Capture { index: number; state: any }
interface Edge {
  prior: Row; successor: Row; retired: Row; bike: string;
  issuer: string; recipient: string; credential: string;
  issuance: string; acceptance: string; beforeRevision: number; afterRevision: number;
  before: Capture; after: Capture; issueIndex: number; acceptIndex: number;
  receiptReferences: string[]; auditReferences: string[];
}
interface Graph { root: Row; final: Row[]; captures: Capture[]; edges: Edge[] }
export interface L3EpochResult {
  semanticCorrespondence: { complete: boolean; forwardUnique: boolean; reverseUnique: boolean;
    pairs: { control: string; query: string; role: string }[] };
  literalEquality: { control: string; query: string; equal: boolean }[];
  derivedIntegrity: { status: "PROVEN_CAUSAL_LIFECYCLE" | "UNPROVEN";
    cryptographicIntegrity: "NOT_CLAIMED"; dependentRecords: "SEPARATE_OBLIGATIONS" };
}
class InvalidGraph extends Error {}
function requireFact(ok: boolean, reason: string): asserts ok {
  if (!ok) throw new InvalidGraph(reason);
}
function only<T>(xs: T[], reason: string): T {
  requireFact(xs.length === 1, `${reason}: expected exactly one candidate, found ${xs.length}`);
  return xs.find(() => true)!;
}
const select = (row: Row) => Object.fromEntries(semantics.map(k => [k, row[k]]));
function sameRows(a: Row[], b: Row[]) {
  return a.length === b.length && a.every(x => equal(x, only(b.filter(y => y.id === x.id), "row membership")));
}

function graph(leg: LegEvidence): Graph {
  const entries = leg.events.map((event, index) => ({ event, index }));
  const captures: Capture[] = entries.filter(x => x.event.kind === "manifest")
    .map(x => ({ index: x.index, state: x.event.manifest.state }));
  // Labels delimit the saved checkpoint capture only. They never identify or
  // pair an epoch. Event indices bracket actual transactions, not UUID rows.
  const baseline = only(entries.filter(x => x.event.kind === "manifest" &&
    x.event.label === "baseline"), "checkpoint capture");
  requireFact(captures.length > 0 && captures.every(c => c.index >= baseline.index),
    "Unexpected pre-checkpoint ownership capture");
  for (const c of captures) {
    const rows: Row[] = c.state.motorcycle_ownerships;
    requireFact(Array.isArray(rows) && Array.isArray(c.state.motorcycles) &&
      Array.isArray(c.state.sync_operations) && Array.isArray(c.state.audit), "Missing captured ownership tables/receipts/audits");
    requireFact(c.state.motorcycles.length === 1, "L3 requires exactly one scoped motorcycle");
    const bike = only<Row>(c.state.motorcycles, "scoped motorcycle");
    requireFact(new Set(rows.map(r => r.id)).size === rows.length, "Duplicate physical epoch candidate");
    for (const r of rows) {
      requireFact(equal(Object.keys(r).sort(), [...columns].sort()), "Unknown/missing persisted epoch column");
      requireFact(typeof r.id === "string" && r.id.length > 0 &&
        r.motorcycle_id === bike.id && typeof r.owner_id === "string", "Wrong motorcycle/epoch scope");
      requireFact(["CURRENT", "HISTORICAL"].includes(r.status), "Wrong lifecycle status");
      requireFact(Number.isFinite(Date.parse(r.started_at)) &&
        Number.isFinite(Date.parse(r.created_at)) && Number.isFinite(Date.parse(r.updated_at)),
      "Invalid exact captured timestamp");
      requireFact(r.status === "CURRENT" ? r.ended_at === null :
        typeof r.ended_at === "string" && Number.isFinite(Date.parse(r.ended_at)) &&
        Date.parse(r.started_at) <= Date.parse(r.ended_at), "Wrong lifecycle interval/null boundary");
    }
    const current = only(rows.filter(r => r.status === "CURRENT"), "current-epoch cardinality");
    requireFact(current.owner_id === bike.owner_id && Number.isInteger(bike.revision),
      "Current ownership/motorcycle owner or revision disagree");
  }
  const root = only<Row>(baseline.event.manifest.state.motorcycle_ownerships, "shared checkpoint root");
  requireFact(root.status === "CURRENT", "Checkpoint root is not current");
  const accepts = entries.filter(x => x.event.kind === "http" && x.event.method === "POST" &&
    /^\/ownership\/transfers\/[^/]+\/confirm$/.test(x.event.path));
  requireFact(accepts.length === 2, "Missing/duplicate A-B-A transition evidence");
  const edges: Edge[] = accepts.map(ac => {
    const event = ac.event;
    const issue = only(entries.filter(x => x.event.kind === "http" && x.event.method === "POST" &&
      /^\/motorcycles\/[^/]+\/transfer-credentials$/.test(x.event.path) &&
      x.event.response?.credentialId === event.response?.credentialId), "credential issuance");
    requireFact(issue.index < ac.index && issue.event.status === 201 && event.status === 200 &&
      issue.event.response.status === "ACTIVE" && event.response.status === "COMPLETED",
    "Unsuccessful/wrong ownership transition");
    const before = captures.filter(c => c.index < issue.index).at(-1);
    const after = captures.find(c => c.index > ac.index);
    requireFact(!!before && !!after, "Missing predecessor/successor capture");
    requireFact(accepts.filter(x => x.index > before.index && x.index < after.index).length === 1,
      "Ambiguous transition bracket");
    const bike = event.response.motorcycle.id;
    requireFact(issue.event.path === `/motorcycles/${bike}/transfer-credentials` &&
      event.path === `/ownership/transfers/${issue.event.response.credentialId}/confirm` &&
      issue.event.response.motorcycle.id === bike, "Wrong motorcycle/credential transition membership");
    const prior = only<Row>(before.state.motorcycle_ownerships.filter((r: Row) =>
      r.motorcycle_id === bike && r.status === "CURRENT"), "predecessor");
    const successor = only<Row>(after.state.motorcycle_ownerships.filter((r: Row) =>
      r.motorcycle_id === bike && r.status === "CURRENT"), "successor");
    const retired = only<Row>(after.state.motorcycle_ownerships.filter((r: Row) => r.id === prior.id), "retired predecessor");
    const oldBike = only<Row>(before.state.motorcycles.filter((r: Row) => r.id === bike), "old motorcycle");
    const newBike = only<Row>(after.state.motorcycles.filter((r: Row) => r.id === bike), "new motorcycle");
    requireFact(prior.owner_id === issue.event.actor && oldBike.owner_id === issue.event.actor &&
      issue.event.actor !== event.actor && successor.owner_id === event.actor &&
      newBike.owner_id === event.actor, "Wrong issuer/recipient owner");
    requireFact(!before.state.motorcycle_ownerships.some((r: Row) => r.id === successor.id) &&
      after.state.motorcycle_ownerships.length === before.state.motorcycle_ownerships.length + 1,
    "Successor is not a fresh physical allocation");
    requireFact(equal(retired, { ...prior, status: "HISTORICAL",
      ended_at: successor.started_at, updated_at: successor.started_at }),
    "Wrong exact predecessor retirement/status/interval");
    for (const r of before.state.motorcycle_ownerships.filter((r: Row) => r.id !== prior.id))
      requireFact(equal(r, only<Row>(after.state.motorcycle_ownerships.filter((x: Row) => x.id === r.id),
        "untouched historical epoch")), "Historical epoch changed during unrelated transfer");
    requireFact(newBike.revision === oldBike.revision + 1 &&
      newBike.revision === event.response.revision &&
      oldBike.rahal_motorcycle_id === newBike.rahal_motorcycle_id &&
      event.response.motorcycle.rahalMotorcycleId === newBike.rahal_motorcycle_id &&
      issue.event.response.motorcycle.rahalMotorcycleId === oldBike.rahal_motorcycle_id,
    "Wrong exact revision/public identity transition");
    const issuance = issue.event.request.operationId, acceptance = event.request.operationId;
    requireFact(typeof issuance === "string" && issuance.length > 0 &&
      typeof acceptance === "string" && acceptance.length > 0, "Missing actual operation");
    const ik = `transfer-credential:${bike}:${issuance}`;
    const ak = `ownership-transfer:${issue.event.response.credentialId}:${acceptance}`;
    const membership = (state: any, owner: string, operation: string) =>
      state.sync_operations.filter((r: Row) => r.owner_id === owner && r.operation_id === operation);
    requireFact(membership(before.state, issue.event.actor, ik).length === 0 &&
      membership(before.state, event.actor, ak).length === 0, "Acceptance/issuance is not freshly applied");
    const ir = only<Row>(membership(after.state, issue.event.actor, ik), "issuance receipt");
    const ar = only<Row>(membership(after.state, event.actor, ak), "acceptance receipt");
    // Production deliberately persists a secretless issuance response.
    const { credential: _secret, credentialAvailable: _available, ...publicIssue } = issue.event.response;
    requireFact(ir.status === "applied" && ar.status === "applied" &&
      equal(ir.response, publicIssue) && equal(ar.response, event.response), "Wrong exact receipt membership/payload");
    const audits: Row[] = after.state.audit.filter((r: Row) =>
      r.entity_id === issue.event.response.credentialId || r.after?.credentialId === issue.event.response.credentialId);
    requireFact(audits.length === 3 && new Set(audits.map(r => r.id)).size === 3, "Missing/duplicate transition audits");
    for (const action of ["TRANSFER_CREDENTIAL_CREATED", "OWNERSHIP_TRANSFER_COMPLETED", "OWNERSHIP_ACCEPTED"]) {
      const r = only(audits.filter(x => x.action === action), "actual transition audit role");
      const created = action === "TRANSFER_CREDENTIAL_CREATED", completed = action === "OWNERSHIP_TRANSFER_COMPLETED";
      requireFact(r.motorcycle_id === bike && r.user_id === (action === "OWNERSHIP_ACCEPTED" ? event.actor : issue.event.actor) &&
        r.entity_type === (created ? "motorcycle_transfer_credential" : "motorcycle") &&
        r.entity_id === (created ? issue.event.response.credentialId : bike) &&
        equal(r.before, completed ? { ownerId: issue.event.actor, rahalMotorcycleId: oldBike.rahal_motorcycle_id } : null) &&
        equal(r.after, created ? { status: "ACTIVE", expiresAt: issue.event.response.expiresAt,
          rahalMotorcycleId: oldBike.rahal_motorcycle_id } : completed ?
          { ownerId: event.actor, credentialId: issue.event.response.credentialId, rahalMotorcycleId: oldBike.rahal_motorcycle_id } :
          { credentialId: issue.event.response.credentialId, rahalMotorcycleId: oldBike.rahal_motorcycle_id }),
      "Wrong exact transfer audit membership/payload");
    }
    return { prior, successor, retired, bike, issuer: issue.event.actor, recipient: event.actor,
      credential: issue.event.response.credentialId, issuance, acceptance, beforeRevision: oldBike.revision,
      afterRevision: newBike.revision, before, after, issueIndex: issue.index, acceptIndex: ac.index,
      receiptReferences: [ik, ak], auditReferences: audits.map(r => r.id) };
  });
  // Event order brackets transactions; causal predecessor lookup identifies edges.
  let previous: Capture | undefined;
  for (const capture of captures) {
    if (previous) {
      const incoming = edges.filter(e => e.after.index === capture.index);
      if (incoming.length) requireFact(only(incoming, "captured incoming transition").before.index === previous.index,
        "Unexplained transition capture/predecessor");
      else requireFact(sameRows(previous.state.motorcycle_ownerships, capture.state.motorcycle_ownerships) &&
        equal(previous.state.motorcycles, capture.state.motorcycles), "Unexplained ownership/motorcycle mutation");
    }
    previous = capture;
  }
  const away = only(edges.filter(e => e.prior.id === root.id), "root outgoing transition");
  const returned = only(edges.filter(e => e.prior.id === away.successor.id), "B outgoing transition");
  requireFact(returned.recipient === root.owner_id && returned.issuer === away.recipient &&
    away.issuer === root.owner_id && returned.afterRevision === away.afterRevision + 1 &&
    new Set([root.id, away.successor.id, returned.successor.id]).size === 3,
  "Not an exact fresh A-B-A lifecycle");
  const final = only(captures.filter(c => !captures.some(other => other.index > c.index)), "terminal capture");
  requireFact(final.state.motorcycle_ownerships.length === 3, "Incomplete/unexpected epoch coverage");
  return { root, edges, captures, final: final.state.motorcycle_ownerships };
}

/** Scoped ownership proof only; Health/snapshot/category/audit bindings stay separate. */
export function establishL3OwnershipEpochs(p: ProofLedger, control: LegEvidence, query: LegEvidence): L3EpochResult {
  if (p.context.scenario !== "L3") throw new Error("L3-only extension must not run for another scope");
  p.manifest.header.modelIdentifier += "+l3-ownership-epoch-1";
  const result: L3EpochResult = {
    semanticCorrespondence: { complete: false, forwardUnique: false, reverseUnique: false, pairs: [] },
    literalEquality: [], derivedIntegrity: { status: "UNPROVEN", cryptographicIntegrity: "NOT_CLAIMED",
      dependentRecords: "SEPARATE_OBLIGATIONS" },
  };
  try {
    const a = graph(control), b = graph(query), staged: { x: Row; y: Row; role: string; evidence: any[]; fields: any }[] = [];
    requireFact(p.related("motorcycle", a.root.motorcycle_id, b.root.motorcycle_id),
      "Motorcycle relation unproved");
    // Shared restored physical checkpoint is an exact anchor, not owner matching.
    const roots = [b.root].filter(r => r.id === a.root.id && equal(r, a.root));
    const root = only(roots, "forward checkpoint candidate");
    only([a.root].filter(r => r.id === root.id && equal(r, root)), "reverse checkpoint candidate");
    staged.push({ x: a.root, y: root, role: "checkpoint-root", evidence: [{ restoredCheckpoint: true }],
      fields: { exactRestoredRecord: [a.root, root] } });
    const forward = new Map([[a.root.id, root.id]]), reverse = new Map([[root.id, a.root.id]]);
    let predecessor = a.root.id;
    while (a.edges.some(e => e.prior.id === predecessor)) {
      const x = only(a.edges.filter(e => e.prior.id === predecessor), "control outgoing edge");
      const matches = (c: Edge, q: Edge) => forward.get(c.prior.id) === q.prior.id &&
        p.related("motorcycle", c.bike, q.bike) && p.related("credential", c.credential, q.credential) &&
        p.related("acceptance-event", c.acceptance, q.acceptance) &&
        c.issuance === q.issuance && c.acceptance === q.acceptance && c.issuer === q.issuer && c.recipient === q.recipient;
      const y = only(b.edges.filter(q => matches(x, q)), "forward transition candidate");
      only(a.edges.filter(c => matches(c, y)), "reverse transition candidate");
      requireFact(!forward.has(x.successor.id) && !reverse.has(y.successor.id), "Non-bijective epoch reuse");
      requireFact(equal(select(x.successor), select(y.successor)) && equal(select(x.retired), select(y.retired)) &&
        x.beforeRevision === y.beforeRevision && x.afterRevision === y.afterRevision, "Exact lifecycle fields differ");
      forward.set(x.successor.id, y.successor.id); reverse.set(y.successor.id, x.successor.id);
      const role = x.prior.id === a.root.id ? "first-acceptance-successor" : "return-acceptance-successor";
      staged.push({ x: x.successor, y: y.successor, role,
        evidence: [{ predecessorControl: x.prior.id, predecessorQuery: y.prior.id,
          credentialControl: x.credential, credentialQuery: y.credential, issuance: x.issuance, acceptance: x.acceptance,
          controlCaptureBracket: [x.before.index, x.after.index], queryCaptureBracket: [y.before.index, y.after.index],
          controlReceiptReferences: x.receiptReferences, queryReceiptReferences: y.receiptReferences,
          controlAuditReferences: x.auditReferences, queryAuditReferences: y.auditReferences }],
        fields: { successor: [select(x.successor), select(y.successor)], retirement: [select(x.retired), select(y.retired)],
          issuer: [x.issuer, y.issuer], recipient: [x.recipient, y.recipient], issuance: [x.issuance, y.issuance],
          acceptance: [x.acceptance, y.acceptance], beforeRevision: [x.beforeRevision, y.beforeRevision],
          afterRevision: [x.afterRevision, y.afterRevision], currentCardinality: [1, 1] } });
      predecessor = x.successor.id;
    }
    requireFact(staged.length === 3 && forward.size === a.final.length && reverse.size === b.final.length,
      "Incomplete forward/reverse coverage");
    // Validate all terminal semantics and existing bijections BEFORE any binding.
    for (const s of staged) {
      const x = only(a.final.filter(r => r.id === s.x.id), "final control membership");
      const y = only(b.final.filter(r => r.id === s.y.id), "final query membership");
      requireFact(equal(select(x), select(y)), "Exact final ownership fields differ");
      s.fields.finalSemantics = [select(x), select(y)];
      requireFact(!p.manifest.matchedRecordPairs.some(pair => pair.namespace === "epoch" &&
        ((pair.control.rawRecordIdentity === s.x.id && pair.query.rawRecordIdentity !== s.y.id) ||
         (pair.query.rawRecordIdentity === s.y.id && pair.control.rawRecordIdentity !== s.x.id))),
      "Non-bijective existing epoch relation");
    }
    for (const s of staged) {
      requireFact(p.bind("epoch", s.x.id, s.y.id, "Complete receipt-backed causal L3 lifecycle, unique in both directions",
        s.evidence, s.fields), "Scoped ledger rejected epoch relation");
      const pair = only(p.manifest.matchedRecordPairs.filter(r => r.namespace === "epoch" &&
        r.control.rawRecordIdentity === s.x.id && r.query.rawRecordIdentity === s.y.id), "committed epoch relation");
      pair.semanticCorrespondence = { complete: true, role: s.role, forwardCandidates: 1, reverseCandidates: 1 };
      pair.literalEquality = { controlUUID: s.x.id, queryUUID: s.y.id, equal: s.x.id === s.y.id };
      pair.derivedIntegrity = { status: "PROVEN_CAUSAL_LIFECYCLE", cryptographicIntegrity: "NOT_CLAIMED",
        dependentRecords: "SEPARATE_OBLIGATIONS" };
      pair.physicalObservations = { control: a.captures.map(c => ({
        captureIndex: c.index, row: c.state.motorcycle_ownerships.find((r: Row) => r.id === s.x.id) ?? null })),
      query: b.captures.map(c => ({
        captureIndex: c.index, row: c.state.motorcycle_ownerships.find((r: Row) => r.id === s.y.id) ?? null })) };
      result.semanticCorrespondence.pairs.push({ control: s.x.id, query: s.y.id, role: s.role });
      result.literalEquality.push({ control: s.x.id, query: s.y.id, equal: s.x.id === s.y.id });
    }
    result.semanticCorrespondence.complete = result.semanticCorrespondence.forwardUnique =
      result.semanticCorrespondence.reverseUnique = true;
    result.derivedIntegrity.status = "PROVEN_CAUSAL_LIFECYCLE";
  } catch (error) {
    if (!(error instanceof InvalidGraph)) throw error;
    p.issue("CONFLICT", "l3.ownershipEpoch", error.message);
  }
  return result;
}