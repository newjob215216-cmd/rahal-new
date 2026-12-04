import { isDeepStrictEqual as equal } from "node:util";
import { OWNERSHIP_AUDIT_NAMESPACE as ns, ProofLedger } from "./replayPresentationProof";
import type { LegEvidence } from "./replayPresentationCorrespondence";

const actions = ["TRANSFER_CREDENTIAL_CREATED", "OWNERSHIP_TRANSFER_COMPLETED", "OWNERSHIP_ACCEPTED"];
const columns = ["id", "user_id", "motorcycle_id", "action", "entity_type", "entity_id", "before", "after", "created_at"];
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
interface Observed { row: any; references: number[]; immutable: boolean }
interface Parent {
  issue: any; accept: any; motorcycle: string; passport: string;
  prior: any; current: any; issueReceipt: any; acceptReceipt: any;
}

/** Native IDs are used only for immutable reuse *within* one leg. No capture
 * object is mutated, reordered, or deduplicated by semantic payload. */
function collect(p: ProofLedger, leg: LegEvidence): Observed[] {
  const result = new Map<string, Observed>();
  leg.events.forEach((e, index) => {
    if (e.kind !== "manifest") return;
    for (const row of e.manifest.state.audit ?? []) {
      const prior = result.get(row.id);
      if (prior) {
        if (prior.references.includes(index) || !equal(prior.row, row)) {
          prior.immutable = false;
          p.issue("CONFLICT", ns, "Audit physical record duplicated in a capture or mutated within a leg", { id: row.id, index });
        }
        prior.references.push(index);
      } else result.set(row.id, { row, references: [index], immutable: true });
    }
  });
  return [...result.values()];
}

function parents(p: ProofLedger, leg: LegEvidence): Parent[] {
  const result: Parent[] = [];
  const one = (rows: any[], reason: string) => p.unique(ns, rows, reason);
  for (const issue of leg.events.filter(e => e.kind === "http" && e.method === "POST" &&
    /^\/motorcycles\/[^/]+\/transfer-credentials$/.test(e.path))) {
    const motorcycle = issue.path.match(/^\/motorcycles\/([^/]+)\/transfer-credentials$/)![1];
    const accept = one(leg.events.filter(e => e.kind === "http" && e.method === "POST" &&
      e.path === `/ownership/transfers/${issue.response?.credentialId}/confirm`), "Actual credential confirmation");
    if (!accept) continue;
    const at = leg.events.indexOf(accept);
    const before = leg.events.slice(0, at).filter(e => e.kind === "manifest").at(-1)?.manifest.state;
    const after = leg.events.slice(at + 1).find(e => e.kind === "manifest")?.manifest.state;
    if (!before || !after) { p.issue("AMBIGUOUS", ns, "Missing parent transition captures"); continue; }
    const prior = one(before.motorcycle_ownerships.filter((r: any) =>
      r.motorcycle_id === motorcycle && r.status === "CURRENT"), "Predecessor");
    const current = one(after.motorcycle_ownerships.filter((r: any) =>
      r.motorcycle_id === motorcycle && r.status === "CURRENT"), "Successor");
    const retired = one(after.motorcycle_ownerships.filter((r: any) => r.id === prior?.id), "Retired predecessor");
    const oldBike = one(before.motorcycles.filter((r: any) => r.id === motorcycle), "Before motorcycle");
    const newBike = one(after.motorcycles.filter((r: any) => r.id === motorcycle), "After motorcycle");
    const issueReceipt = one(after.sync_operations.filter((r: any) => r.owner_id === issue.actor &&
      r.operation_id === `transfer-credential:${motorcycle}:${issue.request?.operationId}`), "Issuance receipt");
    const acceptReceipt = one(after.sync_operations.filter((r: any) => r.owner_id === accept.actor &&
      r.operation_id === `ownership-transfer:${issue.response?.credentialId}:${accept.request?.operationId}`), "Acceptance receipt");
    if (!prior || !current || !retired || !oldBike || !newBike || !issueReceipt || !acceptReceipt) continue;
    const passport = oldBike.rahal_motorcycle_id;
    if (leg.events.indexOf(issue) >= at || !issue.actor || !accept.actor ||
      typeof issue.request?.operationId !== "string" || typeof accept.request?.operationId !== "string" ||
      issue.status !== 201 || issue.response.status !== "ACTIVE" ||
      accept.status !== 200 || accept.response.status !== "COMPLETED" ||
      accept.response.credentialId !== issue.response.credentialId ||
      issue.response.motorcycle?.id !== motorcycle || accept.response.motorcycle?.id !== motorcycle ||
      issue.response.motorcycle?.rahalMotorcycleId !== passport ||
      accept.response.motorcycle?.rahalMotorcycleId !== passport || newBike.rahal_motorcycle_id !== passport ||
      oldBike.owner_id !== issue.actor || prior.owner_id !== issue.actor ||
      newBike.owner_id !== accept.actor || current.owner_id !== accept.actor ||
      current.id === prior.id || retired.status !== "HISTORICAL" ||
      retired.ended_at !== current.started_at || current.ended_at !== null ||
      newBike.revision !== accept.response.revision || oldBike.revision + 1 !== newBike.revision ||
      issueReceipt.status !== "applied" || acceptReceipt.status !== "applied" ||
      issueReceipt.response.credentialId !== issue.response.credentialId ||
      issueReceipt.response.status !== "ACTIVE" || issueReceipt.response.expiresAt !== issue.response.expiresAt ||
      issueReceipt.response.motorcycle?.id !== motorcycle ||
      issueReceipt.response.motorcycle?.rahalMotorcycleId !== passport ||
      !equal(acceptReceipt.response, accept.response)) {
      p.issue("CONFLICT", ns, "Audit parent event/receipt/ownership membership invalid"); continue;
    }
    result.push({ issue, accept, motorcycle, passport, prior, current, issueReceipt, acceptReceipt });
  }
  return result;
}

function belongs(row: any, parent: Parent) {
  if (!uuid.test(row.id) || !equal(Object.keys(row).sort(), [...columns].sort()) ||
    typeof row.created_at !== "string" || !Number.isFinite(Date.parse(row.created_at)) ||
    row.motorcycle_id !== parent.motorcycle) return false;
  const { issue, accept, motorcycle, passport } = parent;
  if (row.action === actions[0]) return row.user_id === issue.actor &&
    row.entity_type === "motorcycle_transfer_credential" && row.entity_id === issue.response.credentialId &&
    row.before === null && equal(row.after, {
      status: "ACTIVE", expiresAt: issue.response.expiresAt, rahalMotorcycleId: passport,
    });
  if (row.entity_type !== "motorcycle" || row.entity_id !== motorcycle) return false;
  if (row.action === actions[1]) return row.user_id === issue.actor &&
    equal(row.before, { ownerId: issue.actor, rahalMotorcycleId: passport }) &&
    equal(row.after, { ownerId: accept.actor, rahalMotorcycleId: passport, credentialId: issue.response.credentialId });
  return row.action === actions[2] && row.user_id === accept.actor && row.before === null &&
    equal(row.after, { rahalMotorcycleId: passport, credentialId: issue.response.credentialId });
}

/** Evidence-first child relations, only after independently proved parents.
 * No scenario/fixture label, UUID position, or timestamp equality is a key. */
export function establishOwnershipAudits(p: ProofLedger, a: LegEvidence, b: LegEvidence) {
  const left = collect(p, a), right = collect(p, b);
  if (!left.length && !right.length && ![a, b].some(leg => leg.events.some(e =>
    e.kind === "http" && e.method === "POST" && /^\/motorcycles\/[^/]+\/transfer-credentials$/.test(e.path)))) return;
  const pa = parents(p, a), pb = parents(p, b);
  const usedLeft = new Set<Observed>(), usedRight = new Set<Observed>();
  for (const x of pa) {
    const y = p.unique(ns, pb.filter(z =>
      p.related("credential", x.issue.response.credentialId, z.issue.response.credentialId) &&
      p.related("motorcycle", x.motorcycle, z.motorcycle) &&
      p.related("epoch", x.prior.id, z.prior.id) && p.related("epoch", x.current.id, z.current.id) &&
      p.related("acceptance-event", x.accept.request.operationId, z.accept.request.operationId) &&
      x.issue.actor === z.issue.actor && x.accept.actor === z.accept.actor &&
      equal(x.issue.request, z.issue.request) && x.accept.request.operationId === z.accept.request.operationId),
    "Already-proven unique credential/ownership/epoch parent");
    if (!y) continue;
    const reverse = p.unique(ns, pa.filter(z =>
      p.related("credential", z.issue.response.credentialId, y.issue.response.credentialId) &&
      p.related("epoch", z.prior.id, y.prior.id) && p.related("epoch", z.current.id, y.current.id)),
    "Reverse parent uniqueness");
    if (reverse !== x) continue;
    for (const action of actions) {
      const cx = left.filter(z => z.immutable && z.row.action === action && belongs(z.row, x));
      const cy = right.filter(z => z.immutable && z.row.action === action && belongs(z.row, y));
      // Both searches happen before any child binding or consumption.
      const rx = p.unique(ns, cx, { direction: "reverse", action, operation: x.accept.request.operationId });
      const ry = p.unique(ns, cy, { direction: "forward", action, operation: y.accept.request.operationId });
      if (!rx || !ry) continue;
      if (usedLeft.has(rx) || usedRight.has(ry)) {
        p.issue("CONFLICT", ns, "Audit child assigned to multiple causal parents"); continue;
      }
      const c = rx.row, q = ry.row;
      const evidence = [{ producer: "ownership route → recordAuditEvent native randomUUID",
        issuanceOperation: x.issue.request.operationId, acceptanceOperation: x.accept.request.operationId,
        credentialControl: x.issue.response.credentialId, credentialQuery: y.issue.response.credentialId,
        predecessorControl: x.prior.id, predecessorQuery: y.prior.id,
        successorControl: x.current.id, successorQuery: y.current.id,
        issuer: x.issue.actor, recipient: x.accept.actor, forwardCandidates: cy.length, reverseCandidates: cx.length,
        controlObservations: rx.references, queryObservations: ry.references,
        controlCreatedAt: c.created_at, queryCreatedAt: q.created_at }];
      if (p.bind(ns, c.id, q.id, "Typed audit child of unique proved issuance/acceptance and ownership transition", evidence,
        { action: [c.action, q.action], actor: [c.user_id, q.user_id], entityType: [c.entity_type, q.entity_type],
          keySet: [Object.keys(c).sort(), Object.keys(q).sort()],
          publicMotorcycle: [x.passport, y.passport],
          expiry: [x.issue.response.expiresAt, y.issue.response.expiresAt],
          completeProducerMembership: [belongs(c, x) && belongs(q, y), true] })) {
        usedLeft.add(rx); usedRight.add(ry);
        const pair = p.manifest.matchedRecordPairs.find(z => z.namespace === ns && z.control.rawRecordIdentity === c.id);
        pair.generatedFieldsAllowedToDiffer[0].literalEqualityResult = c.id === q.id;
        pair.reusedObservationReferences = [...rx.references.slice(1).map(i => `control.events[${i}]`),
          ...ry.references.slice(1).map(i => `query.events[${i}]`)];
        p.manifest.generatedMetadataObservations.push({ path: `${ns}.${c.id}.created_at`,
          originalControlValue: c.created_at, originalQueryValue: q.created_at,
          rule: "Original generated DB times retained; not an identity key or normalized equality" });
      }
    }
  }
  for (const [rows, used, leg] of [[left, usedLeft, "control"], [right, usedRight, "query"]] as const)
    for (const record of rows) if (!used.has(record)) {
      p.issue("CONFLICT", ns, "Unknown, conflicting, duplicate or unanchored audit record", record.row);
      p.manifest.unmatchedRecords.push({ namespace: ns, leg, originalRecords: [record.row] });
    }
}