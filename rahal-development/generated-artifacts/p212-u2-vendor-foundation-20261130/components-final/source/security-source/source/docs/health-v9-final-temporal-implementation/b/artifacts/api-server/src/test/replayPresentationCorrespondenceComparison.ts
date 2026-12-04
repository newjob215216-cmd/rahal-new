import { isDeepStrictEqual } from "node:util";
import { establishCorrespondence, receiptKey, type LegEvidence } from "./replayPresentationCorrespondence";
import { OWNERSHIP_AUDIT_NAMESPACE, ProofLedger, parseTransferReceipt, type ProofContext } from "./replayPresentationProof";

const rowNamespaces: Record<string, string> = {
  motorcycle_ownerships: "epoch", health_snapshots: "snapshot", categories: "category",
  audit: OWNERSHIP_AUDIT_NAMESPACE,
};
function rowKey(p: ProofLedger, table: string, r: any, query: boolean) {
  if (table === "sync_operations") return receiptKey(p, r, query);
  if (table === "sync_changes") return JSON.stringify([r.owner_id, r.cursor]);
  if (table === "sync_entities") return JSON.stringify([r.owner_id, r.entity_type, r.entity_id]);
  if (table === "sync_owner_state") return r.owner_id;
  return p.canonical(rowNamespaces[table] ?? (table === "motorcycles" ? "motorcycle" : table), r.id, query);
}

export function compareStructuredReceipt(p: ProofLedger, a: any, b: any, path: string) {
  const x = parseTransferReceipt(a.operation_id), y = parseTransferReceipt(b.operation_id);
  if (!x || !y) { p.issue("CONFLICT", path, "Malformed/unsupported composite receipt"); return false; }
  if (x.namespace !== y.namespace || x.operationId !== y.operationId || a.owner_id !== b.owner_id ||
      !p.related("credential", x.credentialId, y.credentialId)) {
    p.issue("CONFLICT", path, "Receipt namespace/operation/owner/proven credential mismatch"); return false;
  }
  return p.bind("receipt", a.operation_id, b.operation_id,
    "Exact namespace, operation suffix and recipient plus prior proved credential allocation",
    [{ controlFullReceiptId: a.operation_id, queryFullReceiptId: b.operation_id,
      credentialControl: x.credentialId, credentialQuery: y.credentialId, recipient: a.owner_id }],
    { namespace: [x.namespace, y.namespace], operationId: [x.operationId, y.operationId], owner: [a.owner_id, b.owner_id] },
    { path: "embeddedCredentialUUID", originalControlValue: x.credentialId, originalQueryValue: y.credentialId });
}

function walk(p: ProofLedger, a: any, b: any, path: string, key = "", entity?: string,
  audit?: { path: string; action: string; type: string }) {
  if (a && b && !Array.isArray(a) && typeof a === "object" && typeof b === "object") {
    p.exact(`${path}.objectKeys`, Object.keys(a).sort(), Object.keys(b).sort());
    const recordEntity = a.motorcycle_id ?? a.entity_id ?? a.payload?.id ?? a.motorcycle?.id ?? entity ?? a.id;
    if (/\.state\.audit\[[^\]]+\]$/.test(path) && p.related(OWNERSHIP_AUDIT_NAMESPACE, a.id, b.id) &&
      a.action === b.action && a.entity_type === b.entity_type)
      audit = { path, action: a.action, type: a.entity_type };
    if (a.operation_id?.startsWith("ownership-transfer:") && b.operation_id?.startsWith("ownership-transfer:"))
      compareStructuredReceipt(p, a, b, path);
    for (const k of Object.keys(a)) {
      if (k === "request_hash" && a.operation_id?.startsWith("ownership-transfer:")) {
        const x = parseTransferReceipt(a.operation_id), y = parseTransferReceipt(b.operation_id);
        p.digest(`${path}.${k}`, a[k], b[k], [
          { path: "receiptBody.credentialId", control: x?.credentialId, query: y?.credentialId,
            relationProved: !!x && !!y && p.related("credential", x.credentialId, y.credentialId) },
          { path: "receiptBody.credential", source: "SHA-256 of independently allocated original credential secret",
            preimageCapture: "UNAVAILABLE: do not rebuild the internal historical serialized body" },
        ]);
      } else walk(p, a[k], b[k], `${path}.${k}`, k, recordEntity, audit);
    }
    return;
  }
  if (Array.isArray(a) && Array.isArray(b)) {
    const table = path.match(/\.state\.([a-z_]+)$/)?.[1];
    p.exact(`${path}.recordCount`, a.length, b.length);
    if (table) {
      const index = (rows: any[], query: boolean) => {
        const result = new Map<string, any[]>();
        for (const r of rows) {
          const identity = rowKey(p, table, r, query);
          result.set(identity, [...(result.get(identity) ?? []), r]);
        }
        return result;
      };
      const left = index(a, false), right = index(b, true);
      for (const [id, rows] of left) {
        const candidates = right.get(id) ?? [];
        const candidate = p.unique(table, candidates, id);
        if (rows.length !== 1) p.issue("AMBIGUOUS", path, "Duplicate primary key", id);
        if (candidate && rows.length === 1) walk(p, rows[0], candidate, `${path}[${id}]`, "", rows[0].motorcycle_id);
        else p.manifest.unmatchedRecords.push({ path, leg: "control", originalRecords: rows });
      }
      for (const [id, rows] of right) if (!left.has(id))
        p.manifest.unmatchedRecords.push({ path, leg: "query", originalRecords: rows });
    } else {
      // API arrays keep their original order; no semantic fallback or sorting.
      a.forEach((v, i) => walk(p, v, b[i], `${path}[${i}]`, key, entity));
    }
    return;
  }
  if (typeof a === "string" && typeof b === "string") {
    if (["request_hash", "input_fingerprint"].includes(key)) { p.digest(path, a, b); return; }
    // Only root identity/reference fields of an already-proved ownership audit.
    // No arbitrary UUID leaf, nested payload id, or unknown audit can alias here.
    const auditNS = audit && path === `${audit.path}.id` ? OWNERSHIP_AUDIT_NAMESPACE :
      audit && path === `${audit.path}.motorcycle_id` ? "motorcycle" :
      audit && path === `${audit.path}.entity_id` ?
        audit.action === "TRANSFER_CREDENTIAL_CREATED" && audit.type === "motorcycle_transfer_credential" ? "credential" :
          ["OWNERSHIP_TRANSFER_COMPLETED", "OWNERSHIP_ACCEPTED"].includes(audit.action) &&
            audit.type === "motorcycle" ? "motorcycle" : undefined : undefined;
    if (auditNS && p.related(auditNS, a, b)) return;
    const ns = key === "ownership_epoch" ? "epoch" : key === "snapshot_id" ? "snapshot" :
      key === "credentialId" ? "credential" : key === "operation_id" && a.startsWith("ownership-transfer:") ? "receipt" :
      key === "rahalMotorcycleId" || key === "rahal_motorcycle_id" ? `passport:${entity}` :
      key === "id" && path.includes(".state.health_snapshots[") ? "snapshot" :
      key === "id" && path.includes(".state.categories[") ? "category" :
      key === "id" && path.includes(".state.motorcycle_ownerships[") ? "epoch" : undefined;
    if (ns && p.related(ns, a, b)) return;
    if (/^(created_at|createdAt|updated_at|updatedAt)$/.test(key) &&
      /^\d{4}-\d\d-\d\dT.*Z$/.test(a) && /^\d{4}-\d\d-\d\dT.*Z$/.test(b)) {
      p.manifest.generatedMetadataObservations.push({ path, scope: p.context.scenario,
        originalControlValue: a, originalQueryValue: b,
        rule: "Existing explicit matched-record paired metadata allowance; NOT an identity alias" });
      return;
    }
  }
  p.exact(path, a, b);
}

function snapshotDTO(row: any, categories: any[], calculatedAt: any) {
  const bounded = (x: any, limit: number) => Array.isArray(x) ? x.filter(v => typeof v === "string").slice(0, limit) : [];
  return {
    motorcycleId: row.motorcycle_id, overallScore: row.overall_score === null ? null : Number(row.overall_score),
    overallStatus: row.overall_status, confidence: Number(row.confidence), evidenceCoverage: Number(row.evidence_coverage),
    calculatedAt, calculationVersion: row.calculation_version, warnings: bounded(row.warnings, 20),
    positiveFactors: bounded(row.positive_factors, 10), negativeFactors: bounded(row.negative_factors, 10),
    missingEvidence: bounded(row.missing_evidence, 20),
    categories: categories.map(c => ({ id: c.category_id, score: c.score === null ? null : Number(c.score),
      status: c.status, confidence: Number(c.confidence), evidenceCoverage: Number(c.evidence_coverage),
      positiveFactors: bounded(c.positive_factors, 10), negativeFactors: bounded(c.negative_factors, 10),
      warnings: bounded(c.warnings, 20), missingEvidence: bounded(c.missing_evidence, 20), evidenceCount: Number(c.evidence_count) })),
  };
}
function orderedHistory(p: ProofLedger, a: any, b: any, path: string) {
  const identify = (m: any, leg: string) => {
    if (m.history.status !== 200) return [];
    const owner = m.state.motorcycle_ownerships.filter((r: any) => r.owner_id === m.actor && r.status === "CURRENT");
    if (owner.length !== 1) { p.issue("AMBIGUOUS", path, "History requires one accessible current epoch"); return []; }
    const eligible = m.state.health_snapshots.filter((r: any) => r.ownership_epoch === owner[0].id);
    // Model the SPECIFIC existing SQL selection, never sort/rewrite API responses.
    const selected = [...eligible].sort((x: any, y: any) =>
      new Date(y.calculated_at).getTime() - new Date(x.calculated_at).getTime() ||
      (x.id < y.id ? 1 : x.id > y.id ? -1 : 0)).slice(0, 100);
    const dtos = m.history.body.snapshots;
    p.exact(`${path}.${leg}.selectedCount`, selected.length, dtos.length);
    const ids: string[] = [];
    for (let i = 0; i < dtos.length; i++) {
      const dto = dtos[i], row = selected[i];
      if (!row) continue;
      const categoryRows = m.state.categories.filter((c: any) => c.snapshot_id === row.id)
        .sort((x: any, y: any) => x.category_id < y.category_id ? -1 : x.category_id > y.category_id ? 1 : 0).slice(0, 10);
      // This models the proven DB-scalar-to-DTO decoder boundary, not cross-leg timestamp normalization.
      if (new Date(dto.calculatedAt).getTime() !== new Date(row.calculated_at).getTime()) {
        p.issue("ORDER_MISMATCH", path, "DTO calculation time does not match SQL-selected record");
      }
      const expected = snapshotDTO(row, categoryRows, dto.calculatedAt);
      if (!isDeepStrictEqual(expected, dto)) p.issue("ORDER_MISMATCH", path, "DTO not equal to full SQL-selected payload");
      ids.push(row.id);
    }
    return ids;
  };
  const beforeControl = p.manifest.outcomes.length, ia = identify(a, "control");
  const controlSelectionValid = beforeControl === p.manifest.outcomes.length;
  const beforeQuery = p.manifest.outcomes.length, ib = identify(b, "query");
  const querySelectionValid = beforeQuery === p.manifest.outcomes.length;
  const corresponding = ia.length === ib.length && ia.every((id, i) => p.related("snapshot", id, ib[i]));
  const identitiesProved = ia.length === ib.length && ia.every(id => ib.some(other => p.related("snapshot", id, other)));
  const literal = isDeepStrictEqual(a.history, b.history);
  const applicable = a.history.status === 200 && b.history.status === 200;
  const result = !applicable ? literal ? "NOT_APPLICABLE" : "EXACT_MISMATCH" :
    !literal || identitiesProved && !corresponding ? "ORDER_MISMATCH" :
    !identitiesProved ? "AMBIGUOUS" : "ORDER_AND_PAYLOAD_EQUAL";
  const proof = { path, endpoint: `/motorcycles/${a.state.motorcycles[0]?.id}/health/history`, actor: a.actor, limit: 100,
    originalControlSequence: a.history, originalQuerySequence: b.history,
    controlSnapshotIdentities: ia, querySnapshotIdentities: ib,
    selectionContract: "current epoch; calculated_at DESC,id DESC; limit 100; categories category_id ASC limit 10",
    crossLegIndexCorrespondenceCheck: corresponding, exactDTOCheck: literal,
    perLegProductionOrderCheck: { control: controlSelectionValid, query: querySelectionValid },
    perLegFilterAndTruncationCheck: { control: controlSelectionValid, query: querySelectionValid },
    identitiesProved, result };
  p.manifest.orderedResponseProofs.push(proof);
  if (result === "ORDER_MISMATCH") p.issue("ORDER_MISMATCH", path, "Ordered response contract not satisfied; content matching cannot repair order");
  if (result === "AMBIGUOUS") p.issue("AMBIGUOUS", path, "Snapshot identity proof incomplete; do not infer an order violation from missing correspondence");
  if (result === "EXACT_MISMATCH") p.issue("EXACT_MISMATCH", path, "History access/error responses differ");
}

function stages(p: ProofLedger, leg: LegEvidence) {
  const result = new Map<string, any>();
  let acceptance = "checkpoint", command = "none";
  for (const e of leg.events) {
    if (e.kind === "http" && /\/confirm$/.test(e.path)) acceptance = e.request.operationId;
    if (e.kind === "command") command = e.receipt.operation_id;
    if (e.kind !== "manifest") continue;
    const k = JSON.stringify([e.label, acceptance, command, e.manifest.state.motorcycles.map((r: any) => r.id)]);
    if (result.has(k)) p.issue("AMBIGUOUS", "stage", "Duplicate causal observation key", k);
    else result.set(k, e.manifest);
  }
  return result;
}

export function validateCorrespondence(context: ProofContext, events: any[], compared?: { control: any; query: any }) {
  const { ledger: p, control, query } = establishCorrespondence(context, events);
  const a = stages(p, control), b = stages(p, query);
  for (const [key, m] of a) {
    const other = b.get(key);
    if (!other) { p.issue("AMBIGUOUS", "stage", "Missing causal observation counterpart", key); continue; }
    orderedHistory(p, m, other, `$.observations[${key}].history`);
    walk(p, m, other, `$.observations[${key}]`);
  }
  for (const key of b.keys()) if (!a.has(key)) p.issue("AMBIGUOUS", "stage", "Extra query observation", key);
  // Do not replace/omit the original caller's returned phases/commands/responses.
  if (compared) walk(p, compared.control, compared.query, "$.returned");
  return p.finish();
}