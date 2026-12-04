import { assertExact, insist, unique } from "./assertions";

export interface Epoch { id: string; subject: string; owner: string; current: boolean }
export interface Subject { id: string; currentEpoch: string; deleted: boolean }
export interface EvidenceGrant {
  id: string; subject: string; originEpoch: string; recordedOwner: string;
  /** Explicit predeclared fixture grants; never inferred from application output/provenance. */
  readableEpochs: string[];
}
export interface Ledger {
  actors: { id: string; deleted: boolean }[];
  subjects: Subject[]; epochs: Epoch[]; evidence: EvidenceGrant[];
}
export function validateLedger(ledger: Ledger): void {
  unique(ledger.actors.map(row => row.id), "ACTOR_IDS");
  unique(ledger.subjects.map(row => row.id), "SUBJECT_IDS");
  unique(ledger.epochs.map(row => row.id), "EPOCH_IDS");
  unique(ledger.evidence.map(row => row.id), "EVIDENCE_IDS");
  for (const epoch of ledger.epochs) {
    insist(ledger.subjects.some(row => row.id === epoch.subject), "EPOCH_SUBJECT");
    insist(ledger.actors.some(row => row.id === epoch.owner), "EPOCH_OWNER");
  }
  for (const subject of ledger.subjects) {
    const current = ledger.epochs.filter(row => row.subject === subject.id && row.current);
    insist(current.length === 1 && current[0].id === subject.currentEpoch, "CURRENT_EPOCH");
  }
  for (const record of ledger.evidence) {
    const origin = ledger.epochs.find(row => row.id === record.originEpoch);
    insist(origin?.subject === record.subject && origin.owner === record.recordedOwner, "EVIDENCE_ORIGIN");
    unique(record.readableEpochs, "EVIDENCE_GRANTS");
    insist(record.readableEpochs.every(id => ledger.epochs.some(row =>
      row.id === id && row.subject === record.subject)), "EVIDENCE_SUBJECT");
  }
}
export function mayRead(ledger: Ledger, actor: string | null, subjectId: string, epochId?: string): boolean {
  validateLedger(ledger);
  const subject = ledger.subjects.find(row => row.id === subjectId);
  const epoch = ledger.epochs.find(row => row.id === subject?.currentEpoch);
  return !!actor && ledger.actors.some(row => row.id === actor && !row.deleted) &&
    !!subject && !subject.deleted && epoch?.owner === actor &&
    (epochId === undefined || epoch.id === epochId);
}
export function mayReadEvidence(ledger: Ledger, actor: string | null, recordId: string): boolean {
  const record = ledger.evidence.find(row => row.id === recordId);
  if (!record || !mayRead(ledger, actor, record.subject)) return false;
  const current = ledger.subjects.find(row => row.id === record.subject)!.currentEpoch;
  return record.readableEpochs.includes(current);
}
export function transfer(ledger: Ledger, actor: string, subjectId: string, recipient: string, newEpoch: string): Ledger {
  insist(mayRead(ledger, actor, subjectId), "FORBIDDEN_TRANSFER");
  insist(recipient !== actor && ledger.actors.some(row => row.id === recipient && !row.deleted), "TRANSFER_RECIPIENT");
  insist(newEpoch && !ledger.epochs.some(row => row.id === newEpoch), "EPOCH_REUSE");
  const next = structuredClone(ledger);
  const subject = next.subjects.find(row => row.id === subjectId)!;
  next.epochs.find(row => row.id === subject.currentEpoch)!.current = false;
  subject.currentEpoch = newEpoch;
  next.epochs.push({ id: newEpoch, subject: subjectId, owner: recipient, current: true });
  validateLedger(next);
  return next;
}
export type Write = "append-snapshot" | "update-snapshot" | "delete-snapshot" | "update-category" | "delete-category";
export function mayWrite(ledger: Ledger, actor: string | null, subject: string, epoch: string,
  writer: "client" | "server-health", operation: Write): boolean {
  // Ordinary Health operations only. Permanent authorized purge is deliberately outside this model.
  return operation === "append-snapshot" && writer === "server-health" && mayRead(ledger, actor, subject, epoch);
}
export function assertState(expected: Ledger, observed: Ledger): void {
  validateLedger(expected);
  validateLedger(observed);
  assertExact(expected, observed, "STATE_MISMATCH");
}