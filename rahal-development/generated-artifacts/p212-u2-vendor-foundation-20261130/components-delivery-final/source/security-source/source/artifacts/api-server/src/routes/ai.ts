import { aiCapabilities } from "../lib/aiCapabilities";
import { and, desc, eq, gt, isNull, or } from "drizzle-orm";
import { createHash } from "node:crypto";
import { Router, type IRouter, type Request, type Response } from "express";
import { authenticatedUserId } from "../lib/authenticatedUser";
import { buildGroundedPrompt, classifyGrounding, type AIProvider, type GroundedGenerationRequest } from "../lib/aiGrounding";
import { PostgresManufacturerKnowledgeRetriever, type ApplicabilityContext, type KnowledgeResult, type ManufacturerKnowledgeRetriever } from "../lib/manufacturerKnowledgeRetriever";
import { OpenAIProvider } from "../lib/openAiProvider";
import { GarageLockedError, lockGarageOwner, resolveAccessibleMotorcycle } from "../lib/garageAccess";
import { CreditError, commitCredits, creditState, creditStateFromAccount, increaseReservation, refundCredits, reserveCredits } from "../lib/aiCredits";
import { fetchOpenMeteoCurrent, resolveOpenMeteoLocation, validateLocationContext, weatherPromptContext, type LocationContext } from "../lib/openMeteo";
import { createAiTiming } from "../lib/aiTiming";
import { accountFetch, startAccountDispatch, assertDeletionWriteAllowed } from "../lib/accountDeletionState";

const router: IRouter = Router();
const locales = new Set(["en", "ar", "tr", "es", "fr", "de", "it", "pt", "zh", "ja", "ko", "ru"]);
const MAX_QUESTION = 4000;
const MAX_HISTORY = 20;
const MAX_CONTEXT_CHARS = 70_000;
const MAX_HEALTH_CONTEXT_CHARS = 16_000;
const MAX_BUNDLE_EVIDENCE = 24;
const MAX_BUNDLE_CONFLICTS = 4;
const MAX_PRIMARY_EVIDENCE = MAX_BUNDLE_EVIDENCE - MAX_BUNDLE_CONFLICTS * 2;
const MAX_REQUESTS_PER_MINUTE = 20;
const MAX_CONCURRENT = 2;
const requestTimes = new Map<string, number[]>();
const activeRequests = new Map<string, number>();
let providerFactory: () => AIProvider = () => new OpenAIProvider();
let retrieverFactory: (database: any) => ManufacturerKnowledgeRetriever = (database) => new PostgresManufacturerKnowledgeRetriever(database);
let auditWriterOverride: ((tx: any, tables: any, values: any) => Promise<void>) | undefined;

/** Stable, local-only conversation labels; prompts are never sent to another service. */
export function deriveConversationTitle(prompt: string): string {
  const words = prompt.normalize("NFKC")
    .replace(/[^\p{L}\p{N}\p{M}]+/gu, " ")
    .trim().split(/\s+/u).filter(Boolean).slice(0, 4);
  return words.join(" ").slice(0, 80);
}

/** Test seams for deterministic provider/retrieval timeout and error tests. */
export function setAiProviderFactoryForTests(factory: typeof providerFactory) { providerFactory = factory; }
export function setKnowledgeRetrieverFactoryForTests(factory: typeof retrieverFactory) { retrieverFactory = factory; }
export function resetAiSafetyStateForTests() { requestTimes.clear(); activeRequests.clear(); providerFactory = () => new OpenAIProvider(); retrieverFactory = (database) => new PostgresManufacturerKnowledgeRetriever(database); auditWriterOverride = undefined; }
export function setAiAuditWriterForTests(writer: typeof auditWriterOverride) { auditWriterOverride = writer; }

type Bike = {
  id: string;
  manufacturer: string;
  model: string;
  modelYear: number;
  engineSize: string;
  mileage: number;
  configuration?: { variant: string; market: string; language: string };
};

type ContextInput = { market?: unknown; language?: unknown; variant?: unknown };

class AiError extends Error {
  constructor(readonly status: number, readonly code: string, message: string) { super(message); }
}

function identity(req: Request, res: Response): string | null {
  const id = authenticatedUserId(req);
  if (!id) { res.status(401).json({ error: "Authentication required", code: "AUTHENTICATION_REQUIRED" }); return null; }
  return id;
}

function stringDimension(value: unknown): string {
  return typeof value === "string" && value.trim() ? value.trim().slice(0, 160) : "UNKNOWN";
}

function contextDimensions(value: unknown): { market: string; language: string; variant: string } {
  const input = (value && typeof value === "object" ? value : {}) as ContextInput;
  const supplied = [input.market, input.language, input.variant].map((part) => part != null);
  if (supplied.some(Boolean) && !supplied.every(Boolean)) {
    throw new AiError(400, "INVALID_APPLICABILITY_CONTEXT", "market, language, and variant must be supplied together");
  }
  return {
    market: supplied.every(Boolean) ? stringDimension(input.market) : "UNKNOWN",
    language: supplied.every(Boolean) ? stringDimension(input.language) : "UNKNOWN",
    variant: supplied.every(Boolean) ? stringDimension(input.variant) : "UNKNOWN",
  };
}

function release(userId: string) {
  const active = activeRequests.get(userId) ?? 0;
  if (active <= 1) activeRequests.delete(userId);
  else activeRequests.set(userId, active - 1);
}

function acquire(userId: string): () => void {
  const now = Date.now();
  const recent = (requestTimes.get(userId) ?? []).filter((timestamp) => now - timestamp < 60_000);
  if (recent.length >= MAX_REQUESTS_PER_MINUTE) throw new AiError(429, "AI_RATE_LIMITED", "AI request rate limit exceeded");
  const active = activeRequests.get(userId) ?? 0;
  if (active >= MAX_CONCURRENT) throw new AiError(429, "AI_CONCURRENCY_LIMITED", "Too many concurrent AI requests");
  recent.push(now);
  requestTimes.set(userId, recent);
  activeRequests.set(userId, active + 1);
  let released = false;
  return () => { if (!released) { released = true; release(userId); } };
}

async function withTimeout<T>(promise: Promise<T>, timeoutMs: number, code: string): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new AiError(504, code, "The AI retrieval operation timed out")), timeoutMs);
    promise.then((value) => { clearTimeout(timer); resolve(value); }, (error) => { clearTimeout(timer); reject(error); });
  });
}

function retrievalFailure(error: unknown): never {
  if (error instanceof AiError) throw error;
  throw new AiError(503, "RETRIEVAL_ERROR", "Manufacturer knowledge retrieval failed");
}

async function tables() {
  return import("@workspace/db") as Promise<any>;
}

async function ownedBike(ownerId: string, id: string): Promise<Bike> {
  const t = await tables();
  const row = await t.db.transaction(async (tx: any) => {
    await lockGarageOwner(tx, t, ownerId);
    return resolveAccessibleMotorcycle(tx, t, ownerId, id);
  });
  if (!row) throw new AiError(404, "MOTORCYCLE_NOT_FOUND", "Motorcycle not found");
  if (!row.configurationId) throw new AiError(409, "CONFIGURATION_UNRESOLVED", "Motorcycle configuration is unresolved");
  const configuration = (await t.db.select().from(t.motorcycleConfigurationsTable)
    .where(eq(t.motorcycleConfigurationsTable.id, row.configurationId)).limit(1))[0];
  if (!configuration) throw new AiError(409, "CONFIGURATION_UNAVAILABLE", "Saved motorcycle configuration is unavailable");
  return {
    id: row.id,
    manufacturer: configuration.manufacturer,
    model: configuration.model,
    modelYear: configuration.modelYear,
    engineSize: stringDimension(configuration.engineSize),
    mileage: Number(row.currentMileage ?? 0),
    configuration: { variant: configuration.variant, market: configuration.market, language: configuration.language },
  };
}

const generalBike: Bike = {
  id: "",
  manufacturer: "UNKNOWN",
  model: "UNKNOWN",
  modelYear: 0,
  engineSize: "UNKNOWN",
  mileage: 0,
};

function applicability(bike: Bike, dimensions: { market: string; language: string; variant: string }): ApplicabilityContext {
  return { manufacturer: bike.manufacturer, model: bike.model, modelYear: bike.modelYear, engineSize: bike.engineSize, currentMileage: bike.mileage, motorcycleId: bike.id, ...(bike.configuration ?? dimensions) };
}

async function userContext(ownerId: string, bikeId: string) {
  const t = await tables();
  const [schedules, records, rides, parts, documents, history, workshops, health, passport] = await Promise.all([
  t.db.select({
    id: t.maintenanceSchedulesTable.id,
    name: t.maintenanceSchedulesTable.name,
    nextMileage: t.maintenanceSchedulesTable.nextMileage,
    nextAt: t.maintenanceSchedulesTable.nextAt,
  }).from(t.maintenanceSchedulesTable).innerJoin(t.motorcyclesTable, eq(t.maintenanceSchedulesTable.motorcycleId, t.motorcyclesTable.id))
     .where(and(eq(t.maintenanceSchedulesTable.motorcycleId, bikeId), eq(t.motorcyclesTable.ownerId, ownerId))).limit(20),
  t.db.select({
    id: t.maintenanceRecordsTable.id,
    completedMileage: t.maintenanceRecordsTable.completedMileage,
    completedAt: t.maintenanceRecordsTable.completedAt,
    verification: t.maintenanceRecordsTable.verification,
     providerName: t.maintenanceRecordsTable.providerName,
     partsUsed: t.maintenanceRecordsTable.partsUsed,
     oilType: t.maintenanceRecordsTable.oilType,
     performedWork: t.maintenanceRecordsTable.performedWork,
     workshopId: t.maintenanceRecordsTable.workshopId,
     provenance: t.maintenanceRecordsTable.provenance,
     createdAt: t.maintenanceRecordsTable.createdAt,
  }).from(t.maintenanceRecordsTable).innerJoin(t.motorcyclesTable, eq(t.maintenanceRecordsTable.motorcycleId, t.motorcyclesTable.id))
    .where(and(eq(t.maintenanceRecordsTable.motorcycleId, bikeId), eq(t.motorcyclesTable.ownerId, ownerId)))
    .orderBy(desc(t.maintenanceRecordsTable.completedAt)).limit(20),
  t.db.select({
    startedAt: t.ridesTable.startedAt, endedAt: t.ridesTable.endedAt,
    distanceKm: t.ridesTable.distanceKm, durationSeconds: t.ridesTable.durationSeconds,
    averageSpeedKmh: t.ridesTable.averageSpeedKmh,
  }).from(t.ridesTable).innerJoin(t.motorcyclesTable, eq(t.ridesTable.motorcycleId, t.motorcyclesTable.id))
    .where(and(eq(t.ridesTable.motorcycleId, bikeId), eq(t.motorcyclesTable.ownerId, ownerId), isNull(t.ridesTable.deletedAt)))
    .orderBy(desc(t.ridesTable.startedAt)).limit(20),
  t.db.select({
    name: t.partsTable.name, brand: t.partsTable.brand, partNumber: t.partsTable.partNumber,
    installedAt: t.partsTable.installedAt, installedMileage: t.partsTable.installedMileage,
  }).from(t.partsTable).innerJoin(t.motorcyclesTable, eq(t.partsTable.motorcycleId, t.motorcyclesTable.id))
    .where(and(eq(t.partsTable.motorcycleId, bikeId), eq(t.motorcyclesTable.ownerId, ownerId))).limit(20),
  t.db.select({
    documentType: t.documentsTable.documentType, name: t.documentsTable.name,
     mimeType: t.documentsTable.mimeType, isPrivate: t.documentsTable.isPrivate,
     createdAt: t.documentsTable.createdAt,
  }).from(t.documentsTable).innerJoin(t.motorcyclesTable, eq(t.documentsTable.motorcycleId, t.motorcyclesTable.id))
     .where(and(eq(t.documentsTable.motorcycleId, bikeId), eq(t.motorcyclesTable.ownerId, ownerId),
       eq(t.documentsTable.isPrivate, false))).limit(20),
  t.db.select({
    eventType: t.motorcycleHistoryEventsTable.eventType, eventAt: t.motorcycleHistoryEventsTable.eventAt,
     mileage: t.motorcycleHistoryEventsTable.mileage, title: t.motorcycleHistoryEventsTable.title,
     severity: t.motorcycleHistoryEventsTable.severity,
    category: t.motorcycleHistoryEventsTable.category, provenance: t.motorcycleHistoryEventsTable.provenance,
  }).from(t.motorcycleHistoryEventsTable).innerJoin(t.motorcyclesTable, eq(t.motorcycleHistoryEventsTable.motorcycleId, t.motorcyclesTable.id))
    .where(and(eq(t.motorcycleHistoryEventsTable.motorcycleId, bikeId), eq(t.motorcyclesTable.ownerId, ownerId),
      eq(t.motorcycleHistoryEventsTable.visibility, "OWNER_VISIBLE"))).orderBy(desc(t.motorcycleHistoryEventsTable.createdAt)).limit(20),
  t.db.select({
    name: t.workshopsTable.name, businessType: t.workshopsTable.businessType,
    verificationStatus: t.workshopsTable.verificationStatus,
  }).from(t.maintenanceRecordsTable).innerJoin(t.motorcyclesTable, eq(t.maintenanceRecordsTable.motorcycleId, t.motorcyclesTable.id))
    .innerJoin(t.workshopsTable, eq(t.maintenanceRecordsTable.workshopId, t.workshopsTable.id))
    .where(and(eq(t.maintenanceRecordsTable.motorcycleId, bikeId), eq(t.motorcyclesTable.ownerId, ownerId))).limit(20),
  t.db.select({
    overallScore: t.healthSnapshotsTable.overallScore, overallStatus: t.healthSnapshotsTable.overallStatus,
    evidenceCoverage: t.healthSnapshotsTable.evidenceCoverage, confidence: t.healthSnapshotsTable.confidence,
    warnings: t.healthSnapshotsTable.warnings, positiveFactors: t.healthSnapshotsTable.positiveFactors,
    negativeFactors: t.healthSnapshotsTable.negativeFactors, missingEvidence: t.healthSnapshotsTable.missingEvidence,
    calculatedAt: t.healthSnapshotsTable.calculatedAt,
  }).from(t.healthSnapshotsTable).innerJoin(t.motorcyclesTable, eq(t.healthSnapshotsTable.motorcycleId, t.motorcyclesTable.id))
    .innerJoin(t.motorcycleOwnershipsTable, and(
      eq(t.motorcycleOwnershipsTable.motorcycleId, t.healthSnapshotsTable.motorcycleId),
      eq(t.motorcycleOwnershipsTable.ownerId, ownerId),
      eq(t.motorcycleOwnershipsTable.status, "CURRENT"),
      eq(t.healthSnapshotsTable.ownershipEpoch, t.motorcycleOwnershipsTable.id),
    ))
    .where(and(eq(t.healthSnapshotsTable.motorcycleId, bikeId), eq(t.motorcyclesTable.ownerId, ownerId)))
    .orderBy(desc(t.healthSnapshotsTable.calculatedAt)).limit(1),
  t.db.select({
    profile: t.motorcyclePassportSharesTable.profile, maintenance: t.motorcyclePassportSharesTable.maintenance,
    parts: t.motorcyclePassportSharesTable.parts, health: t.motorcyclePassportSharesTable.health,
    expiresAt: t.motorcyclePassportSharesTable.expiresAt,
  }).from(t.motorcyclePassportSharesTable).innerJoin(t.motorcyclesTable, eq(t.motorcyclePassportSharesTable.motorcycleId, t.motorcyclesTable.id))
    .where(and(eq(t.motorcyclePassportSharesTable.motorcycleId, bikeId),
      eq(t.motorcyclePassportSharesTable.createdBy, ownerId), eq(t.motorcyclesTable.ownerId, ownerId),
      isNull(t.motorcyclePassportSharesTable.revokedAt),
      or(isNull(t.motorcyclePassportSharesTable.expiresAt), gt(t.motorcyclePassportSharesTable.expiresAt, new Date())))).limit(10),
  ]);
  const opaque = (kind: string, value: string) => `context:${createHash("sha256").update(`${ownerId}:${bikeId}:${kind}:${value}`).digest("hex").slice(0, 24)}`;
  const contextual = (kind: string, legacyRef: string, value: Record<string, unknown>) => {
    const result = { contextRef: opaque(kind, legacyRef), ...value };
    // Legacy aliases are retained only in server memory for old deterministic
    // RAG fixtures. They are non-enumerable and therefore cannot reach a
    // provider, audit payload, or API response.
    Object.defineProperty(result, "legacyRef", { value: legacyRef, enumerable: false });
    return result;
  };
  return {
    schedules: schedules.map((row: any) => contextual("schedule", `maintenance_schedule:${row.id}`, { name: row.name, nextMileage: row.nextMileage, nextAt: row.nextAt })),
    // This is deliberately the transfer-safe maintenance projection. In
    // particular, maintenance_records.notes is previous-owner private data
    // and must never enter an AI provider request.
    records: records.map((row: any) => contextual("record", `maintenance_record:${row.id}`, row)),
    rides: rides.map((row: any) => contextual("ride", `ride:${row.startedAt}`, row)),
    parts: parts.map((row: any) => contextual("part", `part:${row.name}:${row.installedAt ?? ""}`, row)),
    documents: documents.map((row: any) => contextual("document", `document:${row.name}:${row.createdAt}`, row)),
    history: history.map((row: any) => contextual("history", `history:${row.eventAt}:${row.title}`, row)),
    workshops: workshops.map((row: any) => contextual("workshop", `workshop:${row.name}:${row.verificationStatus}`, row)),
    health: health.length ? contextual("health", `health_snapshot:${health[0].calculatedAt}`, health[0]) : contextual("health", "health_snapshot:none", { status: "INSUFFICIENT_EVIDENCE", evidenceCoverage: 0, confidence: 0 }),
    passport: passport.map((row: any) => contextual("passport", `passport:${row.profile}:${row.expiresAt}`, row)),
  };
}

function boundedUserContext(value: Record<string, any>) {
  const bounded: Record<string, any> = {};
  const boundValue = (input: unknown, depth = 0): unknown => {
    if (typeof input === "string") return redactContextText(input, depth > 1 ? 300 : 800);
    if (input === null || typeof input === "number" || typeof input === "boolean") return input;
    if (Array.isArray(input)) return input.slice(0, 5).map((item) => boundValue(item, depth + 1));
    if (typeof input === "object" && depth < 4) {
      return Object.fromEntries(Object.entries(input as Record<string, unknown>)
        .slice(0, 24).map(([key, item]) => [key, boundValue(item, depth + 1)]));
    }
    return undefined;
  };
  for (const [key, rows] of Object.entries(value)) {
    if (key === "health") {
      bounded[key] = boundValue(rows);
      if (JSON.stringify(bounded[key]).length > MAX_HEALTH_CONTEXT_CHARS) {
        throw new AiError(413, "AI_CONTEXT_TOO_LARGE", "The authorized health context is too large to process safely");
      }
      continue;
    }
    bounded[key] = Array.isArray(rows) ? rows.slice(0, 10).map((row) => {
      const safe = boundValue(row) as Record<string, any>;
      if (safe.name) safe.name = redactContextText(safe.name, 200);
      if (safe.notes) safe.notes = redactContextText(safe.notes);
      if (safe.title) safe.title = redactContextText(safe.title, 200);
      if (safe.partNumber) safe.partNumber = redactContextText(safe.partNumber, 120);
      if (row.legacyRef) Object.defineProperty(safe, "legacyRef", { value: row.legacyRef, enumerable: false });
      return safe;
    }) : [];
  }
  return bounded;
}

function userContextRefs(value: Record<string, any>): string[] {
  return Object.values(value).flatMap((rows: any) => Array.isArray(rows) ? rows : [rows])
    .map((row: any) => row?.contextRef).filter((ref): ref is string => typeof ref === "string");
}

function auditUserContextRefs(value: Record<string, any>): string[] {
  return Object.values(value).flatMap((rows: any) => Array.isArray(rows) ? rows : [rows])
    .map((row: any) => row?.legacyRef ?? row?.contextRef)
    .filter((ref): ref is string => typeof ref === "string");
}

function selectedUserContext(value: Record<string, any>, selected: Set<string>) {
  return Object.fromEntries(Object.entries(value).map(([key, rows]) => [
    key, Array.isArray(rows) ? rows.filter((row: any) => selected.has(row.contextRef)) :
      rows && selected.has(rows.contextRef) ? rows : undefined,
  ]));
}

function evidenceApplies(item: any, context: ApplicabilityContext) {
  const applicability = item.applicability as Record<string, unknown> | undefined;
  if (!applicability) return false;
  for (const key of ["manufacturer", "model", "modelYear", "engineSize", "variant", "market", "language"]) {
    const expected = context[key as keyof ApplicabilityContext];
    const actual = applicability[key];
    // UNKNOWN is an explicit identity value, never a wildcard. Missing
    // applicability is unsafe and must not enter the final AI evidence set.
    if (actual === undefined || actual === null) return false;
    if (String(actual) !== String(expected)) return false;
  }
  return true;
}

function contextRefAliases(value: Record<string, any>) {
  const aliases = new Map<string, string>();
  for (const rows of Object.values(value)) {
    for (const row of Array.isArray(rows) ? rows : [rows]) {
      if (row?.contextRef) aliases.set(row.contextRef, row.contextRef);
      if (row?.legacyRef && row.contextRef) aliases.set(row.legacyRef, row.contextRef);
    }
  }
  return aliases;
}

function boundedGenerationContext(input: {
  question: string;
  context: ApplicabilityContext;
  retrieval: KnowledgeResult;
  history: Array<{ role: "user" | "assistant"; content: string }>;
  userContext: Record<string, any>;
  locale: string;
}) {
  let user = boundedUserContext(input.userContext);
  const history = input.history.map((message) => ({ ...message, content: message.content.slice(0, 2000) }));
  const conflictRows = input.retrieval.conflicts.slice(0, MAX_BUNDLE_CONFLICTS);
  const conflictFactIds = new Set(conflictRows.flatMap((conflict) => [conflict.factId, conflict.conflictingFactId]));
  const primary = input.retrieval.evidence
    .filter((item) => !item.factId || !conflictFactIds.has(item.factId))
    .slice(0, MAX_PRIMARY_EVIDENCE);
  const byFact = new Map(input.retrieval.evidence.filter((item) => item.factId).map((item) => [item.factId, item]));
  const retainedConflicts: typeof conflictRows = [];
  for (const conflict of conflictRows) {
    const left = byFact.get(conflict.factId);
    const right = byFact.get(conflict.conflictingFactId);
    if (!left || !right || retainedConflicts.length * 2 + 2 > MAX_BUNDLE_EVIDENCE - primary.length) continue;
    retainedConflicts.push(conflict);
  }
  const composeEvidence = (primaryEvidence: typeof primary, conflicts: typeof retainedConflicts) => {
    const requiredFactIds = new Set(conflicts.flatMap((conflict) => [conflict.factId, conflict.conflictingFactId]));
    const endpoints = [...requiredFactIds].map((factId) => byFact.get(factId)).filter((item): item is typeof primary[number] => Boolean(item));
    return [...primaryEvidence, ...endpoints];
  };
  let primaryEvidence = primary;
  let evidence = composeEvidence(primaryEvidence, retainedConflicts);
  const payloadChars = (candidateEvidence: typeof evidence, candidateConflicts: typeof retainedConflicts, candidateHistory: typeof history) =>
    JSON.stringify(buildGroundedPrompt({
      question: input.question, context: input.context, evidence: candidateEvidence,
      conflicts: candidateConflicts, userContext: user, history: candidateHistory, locale: input.locale,
    }).dataPayload).length;
  let truncationReason: string | undefined;
  const userContextTrimOrder = ["history", "documents", "workshops", "parts", "rides", "records", "schedules", "passport"];
  while (payloadChars(evidence, retainedConflicts, history) > MAX_CONTEXT_CHARS) {
    const key = userContextTrimOrder.find((candidate) => Array.isArray(user[candidate]) && user[candidate].length > 0);
    if (!key) break;
    user = { ...user, [key]: user[key].slice(0, -1) };
    truncationReason = "USER_CONTEXT_TRUNCATED_FOR_CONTEXT_LIMIT";
  }
  while (retainedConflicts.length && payloadChars(evidence, retainedConflicts, history) > MAX_CONTEXT_CHARS) {
    retainedConflicts.pop();
    evidence = composeEvidence(primaryEvidence, retainedConflicts);
    truncationReason = "CONFLICT_BUNDLE_DROPPED_FOR_CONTEXT_LIMIT";
  }
  while (history.length && payloadChars(evidence, retainedConflicts, history) > MAX_CONTEXT_CHARS) {
    history.shift();
    truncationReason = "HISTORY_TRUNCATED_FOR_CONTEXT_LIMIT";
  }
  while (primaryEvidence.length && payloadChars(evidence, retainedConflicts, history) > MAX_CONTEXT_CHARS) {
    primaryEvidence = primaryEvidence.slice(0, -1);
    evidence = composeEvidence(primaryEvidence, retainedConflicts);
    truncationReason = "EVIDENCE_TRUNCATED_FOR_CONTEXT_LIMIT";
  }
  if (payloadChars(evidence, retainedConflicts, history) > MAX_CONTEXT_CHARS) {
    retainedConflicts.length = 0;
    evidence = composeEvidence(primaryEvidence, retainedConflicts);
    truncationReason = "CONFLICT_BUNDLE_DROPPED_FOR_CONTEXT_LIMIT";
  }
  if (payloadChars(evidence, retainedConflicts, history) > MAX_CONTEXT_CHARS) {
    throw new AiError(413, "AI_CONTEXT_TOO_LARGE", "The authorized AI context is too large to process safely");
  }
  return {
    evidence, conflicts: retainedConflicts, history, userContext: user,
    truncation: {
      reason: truncationReason,
      evidenceDropped: input.retrieval.evidence.length - evidence.length,
      conflictsDropped: input.retrieval.conflicts.length - retainedConflicts.length,
      serializedContextChars: payloadChars(evidence, retainedConflicts, history),
    },
  };
}

function operator(userId: string): boolean {
  return (process.env.RAHAL_KNOWLEDGE_OPERATOR_IDS ?? "").split(",").map((value) => value.trim()).includes(userId);
}

async function writeAudit(tx: any, t: any, values: {
  ownerId: string; bike?: Bike; conversationId?: string; context: ApplicabilityContext;
  auditId: string; evidence: string[]; provider: string; model: string; confidence: string; knowledgeStatus: string; metadata: Record<string, unknown>;
}) {
  const retention = new Date(Date.now() + 180 * 24 * 60 * 60 * 1000);
  try {
    await tx.insert(t.aiGroundingAuditsTable).values({
      id: values.auditId, correlationId: values.auditId, ownerId: values.ownerId,
      motorcycleId: values.bike?.id || null, conversationId: values.conversationId ?? null,
      applicabilitySnapshot: values.context, evidenceReferences: values.evidence,
      provider: values.provider, model: values.model, confidence: values.confidence,
      knowledgeStatus: values.knowledgeStatus, resultMetadata: values.metadata,
      retentionUntil: retention,
    });
  } catch {
    throw new AiError(503, "AUDIT_WRITE_FAILED", "Grounding audit receipt could not be persisted");
  }
}

function responseError(req: Request, res: Response, error: unknown, ownerId?: string) {
  if ((error as any)?.code === "ACCOUNT_DELETION_PENDING") {
    res.status(423).json({ code: "ACCOUNT_DELETION_PENDING", error: "Account deletion is pending" }); return;
  }
  if (error instanceof GarageLockedError) { res.status(423).json({ error: error.message, code: error.code }); return; }
  if (error instanceof AiError) {
    if (error.status === 429) res.setHeader("Retry-After", "60");
    res.status(error.status).json({ error: error.message, code: error.code });
    return;
  }
  if (error instanceof CreditError) { res.status(error.status).json({ error: error.message, code: error.code }); return; }
  req.log?.error({ error, ownerId }, "Grounded AI request failed");
  res.status(503).json({ error: "RAHAL AI is temporarily unavailable. Please retry.", code: "AI_PROVIDER_ERROR" });
}

function requestId(req: Request): string | null {
  const supplied = typeof req.body?.requestId === "string" ? req.body.requestId.trim() : "";
  return supplied || null;
}

function requestHash(ownerId: string, conversationId: string, content: string, locationContext?: LocationContext) {
  return createHash("sha256").update(JSON.stringify({ ownerId, conversationId, content, locationContext: locationContext ?? null })).digest("hex");
}

function needsLiveWeather(content: string) {
  return /(?:weather|forecast|rain|wind|temperature|rider spots|route|ride|طقس|الجو|أمطار|رياح|حرارة|طلعات|مشاوير|دراج|هوا|hava|yağmur|rüzgar|rota|sürüş)/iu.test(content);
}

function safetyGuidance(question: string, locale: string, answer = "") {
  const dangerous = /(brake failure|brakes? failed|no brakes|oil pressure|overheat|overheating|fuel leak|burning smell|loss of control|tire damage|severe engine noise|فشل الفرامل|تعطل الفرامل|ضغط الزيت|ارتفاع الحرارة|تسرب الوقود|رائحة احتراق|فقدان السيطرة|صوت المحرك الشديد|fren arız|fren tutm|yağ basıncı|aşırı ısın|yakıt sızınt|yanık kokusu|kontrol kaybı|şiddetli motor sesi)/iu.test(question);
  // Location/image intent alone does not trigger a warning, but an explicit
  // hazard in the same message must always retain the escalation.
  if (!dangerous || /^(\s*Safety:\s*stop riding|\s*السلامة:|\s*Güvenlik:)/iu.test(answer)) return "";
  if (locale === "ar") return "السلامة: توقف عن القيادة عندما يكون ذلك آمنًا، ولا تواصل الاختبار، واطلب مساعدة طريق أو ورشة مؤهلة. ";
  if (locale === "tr") return "Güvenlik: güvenli olur olmaz sürüşü durdurun, test etmeye devam etmeyin ve yetkili yol yardımı veya servisten destek alın. ";
  return "Safety: stop riding as soon as it is safe, do not continue testing the motorcycle, and seek qualified roadside or workshop assistance. ";
}

function redactProviderOutput(answer: string) {
  return answer
    .replace(/\/objects\/[A-Za-z0-9._~!$&'()*+,;=:@%/-]+/g, "[private object]")
    .replace(/\b[A-Fa-f0-9]{32,64}\b/g, "[internal reference]")
    .replace(/\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g, "[private contact]")
    .replace(/\b(owner|user|account|motorcycle)[_-]?(id|key)\s*[:=]\s*[A-Za-z0-9_-]+/gi, "[private reference]");
}

function redactContextText(value: unknown, max = 800) {
  return String(value ?? "")
    .slice(0, max)
    .replace(/\/objects\/[A-Za-z0-9._~!$&'()*+,;=:@%/-]+/g, "[private object]")
    .replace(/\b[A-Fa-f0-9]{32,64}\b/g, "[internal reference]")
    .replace(/\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g, "[private contact]");
}

function sanitizeProviderText(value: unknown, max = 4000) {
  return String(value ?? "")
    .slice(0, max)
    .replace(/\/(?:objects|uploads|storage)\/[A-Za-z0-9._~!$&'()*+,;=:@%/-]+/gi, "[private object]")
    .replace(/\b(?:https?:\/\/|www\.)[^\s<>"']+/gi, "[url]")
    .replace(/\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g, "[contact]")
    .replace(/\b(?:bearer|authorization|token|secret|password|credential|share(?:\s+code)?|access\s+key)\s*[:=]\s*[^\s,;]+/gi, "$1: [redacted]")
    .replace(/\b(?:owner|user|account|motorcycle|conversation|request|operation|share|transfer)[_-]?(?:id|key|token)\s*[:=]\s*[A-Za-z0-9_-]+/gi, "[private reference]")
    .replace(/\b[0-9a-f]{8}-[0-9a-f-]{27,}\b/gi, "[internal reference]")
    .replace(/\b(?:usr|user|owner|bike|motorcycle|conv|conversation|operation|request|account)[-_][A-Za-z0-9-]{3,}\b/gi, "[internal reference]")
    .replace(/\b(?:lat(?:itude)?|lon(?:gitude)?|latitude|longitude)\s*[:=]\s*-?\d+(?:\.\d+)?/gi, "[location]")
    .replace(/\b-?\d{1,3}\.\d{3,}\s*,\s*-?\d{1,3}\.\d{3,}\b/g, "[location]");
}

function asksManufacturerSpecificQuestion(question: string) {
  return /(manufacturer|manual|specification|specs|capacity|torque|oil|coolant|brake fluid|service interval|part number|model year|horsepower|tire pressure|chain slack|ما هي مواصفات|سعة الزيت|مواصفات|kapasite|tork|özellik)/iu.test(question);
}

function makesManufacturerSpecificClaim(answer: string) {
  return /(?:\b(?:oil|coolant|brake fluid|torque|capacity|service interval|tire pressure|chain slack|specification|specs?)\b[\s\S]{0,80}\b\d+(?:\.\d+)?\s*(?:l|lit(?:er|re)s?|ml|nm|psi|bar|kpa|km|miles?|mm|in(?:ch)?s?)?\b)|(?:\b\d+(?:\.\d+)?\s*(?:l|lit(?:er|re)s?|ml|nm|psi|bar|kpa|km|miles?|mm|in(?:ch)?s?)\b[\s\S]{0,80}\b(?:oil|coolant|torque|interval|pressure|specification|specs?)\b)/iu.test(answer);
}

function unsupportedExactClaim(answer: string, selected: any[]) {
  const claims = [...answer.matchAll(/\b\d+(?:\.\d+)?\s*(?:l|lit(?:er|re)s?|ml|nm|psi|bar|kpa|km|miles?|mm|in(?:ch)?s?)\b/giu)]
    .map((match) => match[0].replace(/\s+/g, " ").toLocaleLowerCase());
  if (!claims.length) return false;
  return claims.some((claim) => {
    const number = Number(claim.match(/\d+(?:\.\d+)?/)?.[0]);
    const unit = claim.replace(/[\d.\s]/g, "");
    return !selected.some((item) => {
      const evidenceNumber = Number(item.valueNumeric);
      const evidenceUnit = String(item.unit ?? "").replace(/\s+/g, "").toLocaleLowerCase();
      const excerpt = String(item.valueText ?? item.sourceExcerpt ?? item.text ?? "").toLocaleLowerCase();
      return Number.isFinite(evidenceNumber) && evidenceNumber === number &&
        (!unit || !evidenceUnit || evidenceUnit === unit || excerpt.includes(claim));
    });
  });
}

function removeUnsupportedExactSentences(answer: string, selected: any[]) {
  const sentences = answer.split(/(?<=[.!?。！？])\s+|\n+/).filter(Boolean);
  const safe = sentences.filter((sentence) => !unsupportedExactClaim(sentence, selected));
  return safe.join(" ").trim();
}

function asksHeatAndIdleQuestion(question: string) {
  return /(?:\b(?:runs?\s+hot|overheat(?:s|ing)?|overheating|hot\s+in\s+traffic|rough(?:ly)?\s+idle|idle(?:s|ing)?\s+rough|traffic\s+and\s+idle)\b|تسخن|يسخن|سخونة|حرارة زائدة|خمول(?:ها)? خشن|الخمول الخشن|تقطيع عند الوقوف|hararet|aşırı ısın|rölanti(?:de)?\s+(?:düzensiz|kaba)|trafikte)/iu.test(question);
}

function classLevelFallback(locale: string, question: string, bike?: Bike) {
  const locationQuestion = asksLocationQuestion(question);
  if (locationQuestion) {
    const weather = asksWeatherQuestion(question);
    const spots = asksRouteSpotQuestion(question);
    if (locale === "ar") return `إرشاد عام للموقع والرحلة (ليس معلومة خاصة بالشركة المصنعة):
${spots ? "لاقتراح أماكن وطلعات، اذكر المدينة أو المنطقة ونوع الطريق والمسافة المفضلة، وسأقترح أنواع مسارات ونقاط توقف مناسبة للدراجات." : weather ? "للتخطيط قبل الركوب، اذكر المدينة ووقت الانطلاق؛ تحقّق من المطر والرياح والرؤية وحالة الطريق قبل المغادرة." : "اذكر المنطقة والمدينة أو نقطة الانطلاق والوجهة، ويمكنك وصف نوع الطريق والطقس المفضل."} إذا لم يتوفر GPS فلن أفترض موقعك ولن أطلب حفظه؛ استخدم اسم مدينة أو منطقة يدويًا. لا أخلط بين إرشاد الطريق ومواصفات المحرك، ولا أضيف تحذيرًا ميكانيكيًا ما لم تذكر عطلًا فعليًا.
تأكد محليًا من الطقس والطرق والإغلاقات، وتوقف إذا أصبحت الرؤية أو حالة الطريق غير آمنة.
الطلب: ${question}`;
    if (locale === "tr") return `Konum ve sürüş için genel rehberlik (üreticiye özgü bir bilgi değildir):
${spots ? "Rota ve motosiklet noktaları için şehir/bölgeyi, yol türünü ve tercih edilen mesafeyi yazın; uygun sürüş ve mola türleri önerebilirim." : weather ? "Sürüş öncesi plan için şehri ve çıkış saatini yazın; yağmur, rüzgar, görüş ve yol durumunu kontrol edin." : "Bölgeyi ve şehri ya da başlangıç ve hedefi yazın; yol türü ve tercih edilen hava koşullarını da belirtebilirsiniz."} GPS yoksa konumunuzu varsaymam veya kaydetmem; şehir veya bölgeyi elle seçebilirsiniz. Rota sorusunu motor teknik arızası gibi yorumlamam.
Çıkmadan önce hava, yol ve kapanışları yerel olarak doğrulayın; görüş veya yol güvenli değilse sürüşü bırakın.
İstek: ${question}`;
    return `General location and ride guidance (not a manufacturer-specific claim):
${spots ? "For rider spots and routes, provide a city or region, preferred road type, and distance; I can suggest route styles, scenic stops, and ride-planning considerations." : weather ? "For pre-ride planning, provide the city and departure time; check rain, wind, visibility, and road conditions before leaving." : "Provide your region and city, or a start and destination, and optionally the road type and preferred weather."} If GPS is unavailable, I will not guess or save your location; you can name a city or region manually. I will not interpret a route question as an engine fault.
Check local weather, road conditions, and closures before departure, and do not ride when visibility or road safety is poor.
Request considered: ${question}`;
  }
  if (asksImageQuestion(question)) {
    if (locale === "ar") return `أستطيع مساعدتك في قراءة صورة مرتبطة بالدراجة أو معدات الركوب أو الطريق. صف ما تريد معرفته أو أرسل الصورة، وسأفصل بين ما يظهر بوضوح وما لا يمكن تأكيده من الصورة دون اختلاق تفاصيل. السؤال: ${question}`;
    if (locale === "tr") return `Motosiklet, ekipman veya yol ile ilgili bir fotoğrafı yorumlamaya yardımcı olabilirim. Ne öğrenmek istediğinizi yazın; fotoğrafta açıkça görülenlerle doğrulanamayan ayrıntıları ayırırım. Soru: ${question}`;
    return `I can help interpret a motorcycle, riding-gear, or road image. Tell me what you want to know and I will separate what is clearly visible from what cannot be confirmed from the image rather than inventing details. Question: ${question}`;
  }
  if (asksOffDomainQuestion(question)) {
    if (locale === "ar") return "أنا مساعد RAHAL المتخصص بالدراجات النارية والركوب والصيانة والطرق والطقس. لا أستطيع المساعدة في هذا الموضوع، لكن يمكنني مساعدتك في اختيار دراجة أو تجهيز رحلة أو فحص عطل.";
    if (locale === "tr") return "Ben RAHAL; motosiklet, sürüş, bakım, rotalar ve sürüş hava koşulları konusunda yardımcı olurum. Bu konuda yardımcı olamam; ancak motosiklet seçimi, gezi planı veya arıza kontrolünde yardımcı olabilirim.";
    return "I’m RAHAL, focused on motorcycles, riding, maintenance, routes, gear, and ride weather. I can’t help with that topic, but I can help choose a motorcycle, plan a ride, or troubleshoot a motorcycle concern.";
  }
  const bikeLabel = bike
    ? `${bike.manufacturer || "custom"} ${bike.model || "motorcycle"}${bike.modelYear ? ` (${bike.modelYear})` : ""}`
    : "this motorcycle";
  if (asksHeatAndIdleQuestion(question)) {
    if (locale === "ar") {
      return `إرشاد تشخيصي عام لفئة الدراجة (ليس مواصفة موثقة من الشركة المصنعة) لـ ${bikeLabel}:
1) أوقف الدراجة بأمان وتحقق أولًا من وجود تحذير حرارة فعلي أو بخار أو فقدان سائل أو رائحة غير طبيعية؛ لا تفتح غطاء الرديتر أو أي نظام تبريد ساخن.
2) بعد أن يبرد المحرك تمامًا، افحص مستوى سائل التبريد والتسرب حول الغطاء والخراطيم، إذا كانت الدراجة مبردة بالسائل.
3) افحص تشغيل المروحة وتدفق الهواء وانسداد زعانف الرديتر، ثم افحص مستوى الزيت وحالته وفق الدليل.
4) افحص البطارية والشحن ونقاط التأريض وأي لمبات أعطال.
5) افحص تسربات السحب أو الفاكيوم وفلتر الهواء والوقود القديم وتغذية الوقود وشمعات الإشعال ونظام الإشعال.
6) يجب أن يتم توازن جسم الخانق أو الكربراتير وضبطه لدى فني مؤهل. قارن هل العرض يظهر في الزحام فقط أم أيضًا أثناء السير بسرعة؛ هذا يميز مشكلة تدفق الهواء أو المروحة عن مشكلة حمل أو وقود.
السلامة: توقف عن القيادة واطلب مساعدة مؤهلة عند البخار أو فقدان سائل التبريد أو تحذير ضغط الزيت أو الطرق/الانفجار أو فقدان القدرة. لا تعتمد على أي رقم دون دليل هذه النسخة، وأرسل السوق والمحرك وصورة التحذير إن أمكن.
السؤال: ${question}`;
    }
    if (locale === "tr") {
      return `${bikeLabel} için genel sınıf teşhis rehberliği (üretici tarafından doğrulanmış bir teknik özellik değildir):
1) Güvenli şekilde durun; gerçek hararet uyarısı veya belirtisini, buharı, sıvı kaybını ve anormal kokuyu doğrulayın. Sıcak radyatör kapağını veya sıcak soğutma sistemini açmayın.
2) Motor tamamen soğuduktan sonra, motosiklet sıvı soğutmalıysa soğutma seviyesini, kapak çevresini ve hortumları sızıntı için kontrol edin.
3) Fanın çalışmasını, hava akışını ve radyatör kanatlarında tıkanıklık olup olmadığını kontrol edin; ardından kılavuza göre yağ seviyesi ve durumuna bakın.
4) Akü, şarj sistemi, şaseler/topraklamalar ve arıza lambalarını kontrol edin.
5) Emme/vakum kaçaklarını, hava filtresini, bayat yakıtı, yakıt beslemesini, bujileri ve ateşlemeyi kontrol edin.
6) Gaz kelebeği gövdesi veya karbüratör senkronu yalnızca yetkin bir servis tarafından yapılmalıdır. Belirti yalnızca trafikte mi, yoksa hızda da mı oluşuyor karşılaştırın; bu, hava akışı/fan sorunu ile yük/yakıt sorununu ayırmaya yardımcı olur.
Güvenlik: buhar, soğutma sıvısı kaybı, yağ basıncı uyarısı, vuruntu veya güç kaybında sürüşü bırakıp yardım alın. Kesin bir değer vermek için bu varyantın kılavuzu gerekir.
Soru: ${question}`;
    }
    return `General/class-level diagnostic guidance for ${bikeLabel} (not a manufacturer-verified specification):
1) Stop safely and first confirm whether there is a real overheat warning or sign, steam, fluid loss, or unusual smell. Do not open a hot radiator cap or hot cooling system.
2) After the engine is fully cold, check coolant level, leaks around the radiator-cap area, and hoses if the motorcycle is liquid-cooled.
3) Check fan operation, airflow, and radiator-fin obstruction; then check oil level and condition according to the manual.
4) Check the battery, charging system, grounds, and fault indicators.
5) Check intake/vacuum leaks, the air filter, stale fuel, fuel delivery, spark plugs, and ignition.
6) Throttle-body or carburetor balancing should be performed only by a qualified technician. Compare whether the symptom occurs only in traffic or also at speed; that helps separate airflow/fan issues from load or fuel issues.
Safety and escalation: stop riding and seek qualified help for steam, coolant loss, an oil-pressure warning, detonation/knocking, or power loss. Do not rely on an exact value without this variant’s manual.
Question considered: ${question}`;
  }
  if (locale === "ar") {
    return `إرشاد ميكانيكي عام لفئة الدراجة (وليس مواصفة موثقة من الشركة المصنعة) لـ ${bikeLabel}:
الافتراضات: لا تتوفر لدينا مواصفات الدليل أو السوق أو النسخة الدقيقة، لذلك لا تعتمد على أي رقم كقيمة خاصة بهذه الدراجة.
خطوات عملية: حدّد رقم الهيكل والسوق وحجم المحرك، ثم قارن دليل المالك أو ملصق الدراجة. افحص التسربات والموصلات والخراطيم وحالة البطارية والإطارات والفرامل، وسجّل الأعراض ووقت ظهورها قبل تغيير القطع. استخدم إجراءات التعبئة والفحص الواردة في الدليل، ولا تخلط سوائل أو أجزاء بمواصفات مختلفة.
السلامة: توقف عن القيادة عند فقدان الفرامل أو ضغط الزيت أو ارتفاع الحرارة أو تسرب الوقود أو فقدان السيطرة أو صوت ميكانيكي شديد، واطلب ورشة مؤهلة. أرسل سنة التصنيع الدقيقة والسوق وحجم المحرك ورقم النسخة أو صورة من الدليل لأضيّق الاحتمالات بأمان.
سؤالك: ${question}`;
  }
  if (locale === "tr") {
    return `${bikeLabel} için genel sınıf mekanik rehberliği (üretici tarafından doğrulanmış bir teknik özellik değildir):
Varsayımlar: Elimizde kesin servis kılavuzu, pazar veya varyant bilgisi yok; bu nedenle hiçbir sayıyı bu motosiklete özel değer olarak kullanmayın.
Uygulanabilir adımlar: Şasi/VIN, pazar, motor hacmi ve varyantı doğrulayın; kullanım kılavuzu veya motosiklet üzerindeki etiketi karşılaştırın. Sızıntıları, bağlantıları, hortumları, aküyü, lastikleri ve frenleri kontrol edin; parça değiştirmeden önce belirtiyi ve ne zaman ortaya çıktığını kaydedin. Sıvı dolumu ve seviye kontrolünde kılavuz prosedürünü izleyin.
Güvenlik: fren kaybı, yağ basıncı uyarısı, aşırı ısınma, yakıt sızıntısı, kontrol kaybı veya şiddetli mekanik ses varsa sürüşü bırakın ve yetkin bir servise başvurun. Kesin yıl, pazar, motor hacmi, varyant veya kılavuz sayfasını paylaşırsanız belirsizliği güvenle azaltabilirim.
Sorunuz: ${question}`;
  }
  return `General/class-level mechanical guidance for ${bikeLabel} (not a manufacturer-verified specification):
Assumptions: the exact service manual, market, and variant are unavailable, so do not treat any number as an exact value for this motorcycle.
Actionable checks: confirm the VIN, market, engine size, and variant, then compare the owner’s manual or motorcycle label. Inspect leaks, connectors, hoses, battery condition, tires, and brakes; record when the symptom occurs before replacing parts. Follow the manual’s fill and level-check procedure and never mix fluids or parts with incompatible specifications.
Safety and escalation: stop riding for brake loss, an oil-pressure warning, overheating, a fuel leak, loss of control, or severe mechanical noise, and use qualified roadside or workshop assistance. Share the exact year, market, engine size, variant, or a manual page/photo to narrow this safely.
Question considered: ${question}`;
}

function asksOwnerContextQuestion(question: string) {
  return /(my|our|this|your) (?:health|ride|rides|part|parts|maintenance|service|history|document|workshop|score|records?|mileage|miles|distance)|health score|my motorcycle|my bike|mileage|miles|distance|ride history|maintenance history|سجل|رحلتي|صحتي|دراجتي|bakımım|sürüşüm|sağlık puan|motosikletim/iu.test(question);
}

function asksGeneralKnowledgeQuestion(question: string) {
  return /^(?:how|what|why|when|can|is|should|do)\b/iu.test(question.trim()) ||
    /^(?:كيف|ما|لماذا|متى|هل|هل يمكن|كيف يمكن|nasıl|ne|neden|ne zaman|olur mu)\b/iu.test(question.trim());
}

function asksRouteSpotQuestion(question: string) {
  return /(?:\b(?:rider spots?|ride spots?|places to ride|routes?|route|hangouts?|scenic|lookouts?|nereye gid(?:elim|ilir)|gezilecek yer|motosiklet rot|sürüş rot|yakınlarda)\b|مشاوير|تمشية|طلعات?|طلعة|اماكن الفرة|أماكن الفرة|اماكن الفسحة|أماكن الفسحة|وين نروح|وين نطلع|أماكن ركوب|أماكن قريبة|مكان للركوب|مكان نتمشى|أشهر\s+(?:اماكن|أماكن)|مواقع\s+الركوب)/iu.test(question);
}

function asksWeatherQuestion(question: string) {
  return /(?:\b(?:weather|forecast|rain|wind|temperature|visibility|road conditions|hava|hava durumu|yağmur|rüzgar|sıcaklık|görüş)\b|طقس|الطقس|جو|الأمطار|مطر|رياح|درجة الحرارة|الرؤية|حالة الطريق)/iu.test(question);
}

function asksImageQuestion(question: string) {
  return /(?:\b(?:what do you see|what(?:'s| is) in (?:the|this) image|image|photo|picture|see in the photo|ne görüyorsun|fotoğrafta ne var|resimde ne var)\b|وش تشوف في الصورة|وش في الصورة|ماذا ترى في الصورة|ماذا في الصورة|وش\s+تشوف\s+بالصورة|شو\s+في\s+الصورة)/iu.test(question);
}

function asksOffDomainQuestion(question: string) {
  return /(?:\b(?:politics?|political|election|president|party|religion|religious|crypto|investment|investing|trading|trade|shares?|portfolio|dividend|ticker|stock market|homework|recipe|football|soccer|dating|weapon|weapons|fuck|shit|bitch|asshole)\b|\b(?:stock|stocks)\b\s+(?:price|market|buy|sell|trade|invest|shares?)|سياسة|سياسي|انتخابات|رئيس|حزب|دين|عملات|استثمار|واجب|وصفة طبخ|كرة القدم|مواعدة|سلاح|يا\s+غبي|تباً|شتيمة|küfür|siyaset|seçim|din|kripto|futbol|ödev)/iu.test(question);
}

function asksLocationQuestion(question: string) {
  return asksRouteSpotQuestion(question) || asksWeatherQuestion(question) ||
    /(?:\b(?:city|region|location|near me|nearby|yollar|şehir|bölge|konum|yakınım|rota)\b|مدينة|منطقة|موقع|وين|بالقرب)/iu.test(question);
}

router.get("/ai/credits", async (req, res) => {
  const ownerId = identity(req, res); if (!ownerId) return;
  try {
    const t = await tables();
    const state = await t.db.transaction(async (tx: any) => {
      await lockGarageOwner(tx, t, ownerId);
      return creditState(tx, t, ownerId);
    });
    res.json(state);
  } catch (error) { responseError(req, res, error, ownerId); }
});

router.get("/ai/credits/costs", async (req, res) => {
  const ownerId = identity(req, res); if (!ownerId) return;
  try {
    const t = await tables();
    const rows = await t.db.select().from(t.aiCreditCostsTable);
    const costs = Object.fromEntries(rows.map((row: any) => [row.operation, { cost: Number(row.cost), enabled: row.enabled }]));
    res.json({ costs });
  } catch (error) { responseError(req, res, error, ownerId); }
});

router.get("/ai/capabilities", (req, res) => {
  if (!identity(req, res)) return;
  res.json(aiCapabilities);
});

router.post("/ai/conversations", async (req, res) => {
  const ownerId = identity(req, res); if (!ownerId) return;
  try {
    const requested = req.body?.motorcycle;
    const contextual = Boolean(requested);
    if (contextual && (typeof requested !== "object" || typeof requested.id !== "string")) {
      throw new AiError(400, "INCOMPLETE_MOTORCYCLE_CONTEXT", "The selected motorcycle context is incomplete");
    }
    const bike = contextual ? await ownedBike(ownerId, requested.id) : undefined;
    const dimensions = contextual ? contextDimensions(requested) : { market: "UNKNOWN", language: "UNKNOWN", variant: "UNKNOWN" };
    const locale = typeof req.body?.locale === "string" && locales.has(req.body.locale) ? req.body.locale : "en";
    const t = await tables();
    const id = crypto.randomUUID();
    await t.db.transaction(async (tx: any) => {
      await lockGarageOwner(tx, t, ownerId);
      const currentBike = contextual ? await resolveAccessibleMotorcycle(tx, t, ownerId, requested.id) : null;
      if (contextual && !currentBike) throw new AiError(404, "MOTORCYCLE_NOT_FOUND", "Motorcycle not found");
      const account = await tx.select({ id: t.usersTable.id }).from(t.usersTable).where(eq(t.usersTable.id, ownerId)).limit(1);
      await assertDeletionWriteAllowed(tx, ownerId);
      if (!account.length) throw new AiError(409, "ACCOUNT_NOT_SYNCHRONIZED", "Account must be synchronized before starting AI chat");
      await tx.insert(t.aiConversationsTable).values({
        id, ownerId, motorcycleId: currentBike?.id ?? null,
        motorcycleContext: contextual
          ? { ...applicability(bike!, dimensions), mileage: currentBike!.currentMileage ?? bike!.mileage }
          : { manufacturer: "UNKNOWN", model: "UNKNOWN", modelYear: 0, engineSize: "UNKNOWN", currentMileage: 0, ...dimensions },
        locale,
        title: null,
      });
    });
    res.status(201).json({
      id,
      motorcycleId: bike?.id ?? null,
      mode: contextual ? "MOTORCYCLE" : "GENERAL",
      locale,
      title: null,
      motorcycleContext: contextual
        ? { ...applicability(bike!, dimensions), mileage: bike!.mileage }
        : { manufacturer: "UNKNOWN", model: "UNKNOWN", modelYear: 0, engineSize: "UNKNOWN", currentMileage: 0, ...dimensions },
      updatedAt: new Date().toISOString(),
    });
  } catch (error) { responseError(req, res, error, ownerId); }
});

/** Conversation history is always owner-scoped; local storage is only a
 * convenience cache and must not be used to discover another owner's chats. */
router.get("/ai/conversations", async (req, res) => {
  const ownerId = identity(req, res); if (!ownerId) return;
  try {
    const t = await tables();
    const rows = await t.db.transaction(async (tx: any) => {
      await lockGarageOwner(tx, t, ownerId);
      return tx.select({
        id: t.aiConversationsTable.id,
        motorcycleId: t.aiConversationsTable.motorcycleId,
        motorcycleContext: t.aiConversationsTable.motorcycleContext,
        locale: t.aiConversationsTable.locale,
        title: t.aiConversationsTable.title,
        createdAt: t.aiConversationsTable.createdAt,
        updatedAt: t.aiConversationsTable.updatedAt,
      }).from(t.aiConversationsTable)
        .where(eq(t.aiConversationsTable.ownerId, ownerId))
        .orderBy(desc(t.aiConversationsTable.updatedAt))
        .limit(100);
    });
    res.json(rows.map((row: any) => ({
      ...row,
      mode: row.motorcycleId ? "MOTORCYCLE" : "GENERAL",
    })));
  } catch (error) { responseError(req, res, error, ownerId); }
});

router.get("/ai/conversations/:id/messages", async (req, res) => {
  const ownerId = identity(req, res); if (!ownerId) return;
  try {
    const t = await tables();
    const messages = await t.db.transaction(async (tx: any) => {
      await lockGarageOwner(tx, t, ownerId);
      const conversation = (await tx.select().from(t.aiConversationsTable).where(and(eq(t.aiConversationsTable.id, req.params.id), eq(t.aiConversationsTable.ownerId, ownerId))).limit(1))[0];
      if (!conversation) throw new AiError(404, "CONVERSATION_NOT_FOUND", "Conversation not found");
      if (conversation.motorcycleId && !await resolveAccessibleMotorcycle(tx, t, ownerId, conversation.motorcycleId)) throw new AiError(404, "CONVERSATION_NOT_FOUND", "Conversation not found");
      return tx.select().from(t.aiMessagesTable).where(eq(t.aiMessagesTable.conversationId, req.params.id)).orderBy(t.aiMessagesTable.createdAt);
    });
    res.json(messages);
  } catch (error) { responseError(req, res, error, ownerId); }
});

router.delete("/ai/conversations/:id", async (req, res) => {
  const ownerId = identity(req, res); if (!ownerId) return;
  try {
    const t = await tables();
    await t.db.transaction(async (tx: any) => {
      await lockGarageOwner(tx, t, ownerId);
      const conversation = (await tx.select().from(t.aiConversationsTable).where(and(eq(t.aiConversationsTable.id, req.params.id), eq(t.aiConversationsTable.ownerId, ownerId))).limit(1))[0];
      if (!conversation) throw new AiError(404, "CONVERSATION_NOT_FOUND", "Conversation not found");
      if (conversation.motorcycleId && !await resolveAccessibleMotorcycle(tx, t, ownerId, conversation.motorcycleId)) throw new AiError(404, "CONVERSATION_NOT_FOUND", "Conversation not found");
      await tx.delete(t.aiMessagesTable).where(eq(t.aiMessagesTable.conversationId, req.params.id));
      await tx.delete(t.aiConversationsTable).where(eq(t.aiConversationsTable.id, req.params.id));
    });
    res.status(204).send();
  } catch (error) { responseError(req, res, error, ownerId); }
});

async function answerQuestion(req: Request, res: Response, ownerId: string, conversationId: string, content: string, requestId: string, rawLocationContext?: unknown) {
  const releaseRequest = acquire(ownerId);
  const timing = createAiTiming();
  const timingDiagnostics = process.env.NODE_ENV !== "production" || operator(ownerId);
  let creditOperationId: string | undefined;
  let tablesForRefund: any;
  try {
    if (!content) throw new AiError(400, "EMPTY_QUESTION", "A message is required");
    if (content.length > MAX_QUESTION) throw new AiError(413, "QUESTION_TOO_LARGE", "Question exceeds the 4000 character limit");
    timing.mark("context_load_start");
    const t = await tables();
    tablesForRefund = t;
    let locationContext: LocationContext | undefined;
    try {
      locationContext = validateLocationContext(rawLocationContext);
    } catch (error) {
      throw new AiError(400, "INVALID_LOCATION_CONTEXT", error instanceof Error ? error.message : "Location context is invalid");
    }
    const conversation = (await t.db.select().from(t.aiConversationsTable).where(and(eq(t.aiConversationsTable.id, conversationId), eq(t.aiConversationsTable.ownerId, ownerId))).limit(1))[0];
    if (!conversation) throw new AiError(404, "CONVERSATION_NOT_FOUND", "Conversation not found");
    const bike = conversation.motorcycleId ? await ownedBike(ownerId, conversation.motorcycleId) : undefined;
    const stored = conversation.motorcycleContext as Record<string, unknown>;
    const dimensions = contextDimensions(stored);
    const context = bike ? applicability(bike, dimensions) : { ...applicability(generalBike, dimensions), motorcycleId: undefined };
    const previous = await t.db.select({ role: t.aiMessagesTable.role, content: t.aiMessagesTable.content })
      .from(t.aiMessagesTable).where(eq(t.aiMessagesTable.conversationId, conversationId))
      .orderBy(desc(t.aiMessagesTable.createdAt)).limit(MAX_HISTORY);
    const reservation = await t.db.transaction(async (tx: any) => {
      await lockGarageOwner(tx, t, ownerId);
      return reserveCredits(tx, t, {
        userId: ownerId, requestId,
         requestHash: requestHash(ownerId, conversationId, content, locationContext),
        operation: "TEXT_SIMPLE",
        motorcycleId: bike?.id, conversationId,
      });
    });
    if (reservation.duplicate) {
      if (reservation.operation.status === "COMMITTED" && reservation.operation.response) {
        res.json(reservation.operation.response);
        return;
      }
      if (reservation.operation.status === "REFUNDED") throw new AiError(409, "AI_REQUEST_REPLAYED", "This request was already completed and refunded");
      throw new AiError(409, "AI_REQUEST_IN_PROGRESS", "This AI request is already in progress");
    }
    creditOperationId = reservation.operation.id;
    // Idempotency must win before any external weather request. A completed
    // replay, in-flight replay, or request-id/hash collision returns above;
    // only this newly reserved operation is allowed to fetch live context.
    const weatherLocation = locationContext && needsLiveWeather(content)
      ? await resolveOpenMeteoLocation(locationContext, conversation.locale, accountFetch(t, ownerId))
      : null;
    const liveWeather = weatherLocation
      ? await fetchOpenMeteoCurrent(weatherLocation, accountFetch(t, ownerId))
      : null;
    const providerQuestion = sanitizeProviderText(
      locationContext && needsLiveWeather(content)
        ? `${content}\n\n${weatherPromptContext(locationContext, liveWeather)}`
        : content,
    );
    await t.db.transaction(async (tx: any) => {
      await lockGarageOwner(tx, t, ownerId);
      const currentConversation = (await tx.select().from(t.aiConversationsTable).where(and(eq(t.aiConversationsTable.id, conversationId), eq(t.aiConversationsTable.ownerId, ownerId))).limit(1))[0];
      await assertDeletionWriteAllowed(tx, ownerId);
      if (!currentConversation) throw new AiError(404, "CONVERSATION_NOT_FOUND", "Conversation not found");
      if (currentConversation.motorcycleId && !await resolveAccessibleMotorcycle(tx, t, ownerId, currentConversation.motorcycleId)) {
        throw new AiError(404, "CONVERSATION_NOT_FOUND", "Conversation not found");
      }
       await tx.insert(t.aiMessagesTable).values({ id: crypto.randomUUID(), conversationId, role: "user", content });
    });
    let retrieval: KnowledgeResult;
    try {
      const retriever = retrieverFactory(t.db);
       retrieval = await withTimeout(retriever.retrieve({ question: providerQuestion, context }), Number(process.env.RAHAL_RETRIEVAL_TIMEOUT_MS ?? 5000), "RETRIEVAL_TIMEOUT");
    } catch (error) { retrievalFailure(error); }
    if (retrieval.evidence.length) {
      await t.db.transaction(async (tx: any) => {
        await lockGarageOwner(tx, t, ownerId);
        await increaseReservation(tx, t, ownerId, creditOperationId!, "TEXT_MANUFACTURER");
      });
    }
    const permittedUserContext = bike ? await userContext(ownerId, bike.id) : {};
     const history = previous.reverse().map((message: any) => ({ role: message.role === "assistant" ? "assistant" as const : "user" as const, content: sanitizeProviderText(message.content) }));
    const bounded = boundedGenerationContext({ question: providerQuestion, context, retrieval, history, userContext: permittedUserContext, locale: conversation.locale });
    timing.mark("context_loaded");
    let answer = classLevelFallback(conversation.locale, providerQuestion, bike);
    let selected = bounded.evidence.slice(0, 0);
    let selectedOwnerContext: Record<string, any> = {};
    let provider = "none";
    let model = "none";
    let fallbackUsed = true;
     // A successful retrieval with no manufacturer evidence is still a valid
     // context-only/general-knowledge request. The provider must be invoked so
     // it can use explicitly selected authorized records without inventing
     // manufacturer citations.
     // A contextual conversation is still a conversation: do not send
     // colloquial follow-ups through the mechanical fallback just because the
     // sentence does not begin with an English question word. The provider
     // receives bounded history and the explicit domain policy below.
     const invokeProvider = true;
     let providerAnswered = false;
     if (invokeProvider) {
       const providerInstance = providerFactory();
       provider = providerInstance.provider;
       model = providerInstance.model;
        let generated;
       try {
          timing.mark("provider_start");
         generated = await startAccountDispatch(t, ownerId, () => providerInstance.generateGroundedAnswer({
           question: providerQuestion, context, evidence: bounded.evidence, conflicts: bounded.conflicts,
           history: bounded.history, userContext: bounded.userContext, locale: conversation.locale,
         }, Number(process.env.RAHAL_AI_TIMEOUT_MS ?? 30_000),
           start => startAccountDispatch(t, ownerId, start)));
        } catch (error) {
          if ((error as any)?.code === "ACCOUNT_DELETION_PENDING") throw error;
          // A provider outage must not turn a safely answerable older/custom
          // motorcycle question into a dead-end refusal. Keep the request
          // charged as a completed general-guidance response, without
          // inventing evidence or pretending that fallback is manufacturer
          // data.
          provider = "deterministic-fallback";
          model = "class-guidance";
          generated = undefined;
        }
        // The current provider contract is non-streaming, so a true first-token
        // measurement is intentionally unavailable rather than being fabricated.
    timing.mark("response_complete");
        if (generated?.answer?.trim()) {
          providerAnswered = true;
          fallbackUsed = false;
          answer = redactProviderOutput(generated.answer);
          const selectedRefs = new Set(generated.evidenceRefs);
          const aliases = contextRefAliases(bounded.userContext);
          const selectedUserRefsInternal = new Set((generated.userContextRefs ?? [])
            .map((ref) => aliases.get(ref))
            .filter((ref): ref is string => Boolean(ref)));
          selectedOwnerContext = selectedUserContext(permittedUserContext, selectedUserRefsInternal);
          const conflictFacts = new Set(bounded.conflicts.flatMap((conflict) => [conflict.factId, conflict.conflictingFactId]));
          selected = bounded.evidence.filter((item) => evidenceApplies(item, context) && (
            selectedRefs.has(item.evidenceRef) || (item.factId != null && conflictFacts.has(item.factId))));
        }
     }
     // Keep only provider-selected, server-authorized owner/bike records in
     // status and audit metadata; mere availability is never user evidence.
      let hasSelectedUserContext = userContextRefs(selectedOwnerContext).length > 0;
       const unsupportedSelectedClaim = selected.length > 0 && providerAnswered &&
         asksManufacturerSpecificQuestion(providerQuestion) && makesManufacturerSpecificClaim(answer) &&
         unsupportedExactClaim(answer, selected);
       const hasUnsupportedManufacturerClaim = !selected.length &&
         (asksManufacturerSpecificQuestion(providerQuestion) || (providerAnswered && makesManufacturerSpecificClaim(answer)));
      const offDomain = asksOffDomainQuestion(providerQuestion);
       if (unsupportedSelectedClaim) {
         // Preserve verified citations and any safe conversational portion of a
         // mixed answer, while removing the sentence containing an exact
         // value that the selected evidence does not support.
         const safeAnswer = removeUnsupportedExactSentences(answer, selected);
         answer = safeAnswer || classLevelFallback(conversation.locale, providerQuestion, bike);
         if (!safeAnswer) fallbackUsed = true;
       } else if (hasUnsupportedManufacturerClaim || offDomain) {
        // A provider can sound authoritative even when retrieval returned no
        // applicable evidence. Never publish those manufacturer facts as
        // merely "insufficient"; replace the answer before persistence and
        // return no manufacturer citation or user-context endorsement. The
        // same boundary applies to politics, abuse, and unrelated requests:
        // the provider may be helpful, but it cannot expand RAHAL's domain.
         answer = classLevelFallback(conversation.locale, providerQuestion, bike);
         fallbackUsed = true;
        selectedOwnerContext = {};
        hasSelectedUserContext = false;
      }
     const classified = classifyGrounding(selected, bounded.conflicts, hasSelectedUserContext,
        (providerAnswered && !hasUnsupportedManufacturerClaim) || fallbackUsed);
    answer = safetyGuidance(content, conversation.locale, answer) + answer;
    const publicEvidence = selected.map(({ rank: _rank, ...item }) => item);
      const publicConflicts = hasUnsupportedManufacturerClaim || offDomain ? [] : bounded.conflicts;
      const response = { answer, confidence: classified.confidence, knowledgeStatus: classified.knowledgeStatus, evidenceLevel: classified.evidenceLevel, evidence: publicEvidence, conflicts: publicConflicts,
        executionOutcome: provider === "deterministic-fallback" ? "SUCCESSFUL_FALLBACK" : "PROVIDER_RESPONSE" };
     timing.mark("response_complete");
    const assistantId = crypto.randomUUID();
    const auditId = crypto.randomUUID();
    const availableManufacturerRefs = bounded.evidence.map((item) => item.evidenceRef);
    const selectedManufacturerRefs = publicEvidence.map((item: any) => item.evidenceRef);
    const availableUserRefs = userContextRefs(bounded.userContext);
     // Keep a legacy alias in the internal audit receipt for Phase 6
     // migration consumers; opaque refs remain the only values sent to the
     // provider and returned externally.
     const selectedUserRefs = auditUserContextRefs(selectedOwnerContext);
    try {
      const returnedResponse = await t.db.transaction(async (tx: any) => {
        await lockGarageOwner(tx, t, ownerId);
        const currentConversation = (await tx.select().from(t.aiConversationsTable).where(and(
          eq(t.aiConversationsTable.id, conversationId), eq(t.aiConversationsTable.ownerId, ownerId),
        )).limit(1))[0];
        await assertDeletionWriteAllowed(tx, ownerId);
        if (!currentConversation) throw new AiError(404, "CONVERSATION_NOT_FOUND", "Conversation not found");
        if (currentConversation.motorcycleId && !await resolveAccessibleMotorcycle(tx, t, ownerId, currentConversation.motorcycleId)) {
          throw new AiError(404, "CONVERSATION_NOT_FOUND", "Conversation not found");
        }
        await (auditWriterOverride ?? writeAudit)(tx, t, {
          ownerId, bike, conversationId, context, auditId, evidence: availableManufacturerRefs,
          provider, model, confidence: classified.confidence, knowledgeStatus: classified.knowledgeStatus,
          metadata: {
            ...(timingDiagnostics ? { aiTiming: timing.snapshot() } : {}),
            assistantMessageId: assistantId,
            normalizedIntent: retrieval.normalizedIntent,
            availableManufacturerEvidenceRefs: availableManufacturerRefs,
            selectedManufacturerEvidenceRefs: selectedManufacturerRefs,
            availableUserContextRefs: availableUserRefs,
            selectedUserContextRefs: selectedUserRefs,
            limits: { maxHistory: MAX_HISTORY, maxContextChars: MAX_CONTEXT_CHARS, maxEvidence: 24 },
            truncation: {
              historyReturned: bounded.history.length,
              evidenceReturned: bounded.evidence.length,
              userContextReturned: userContextRefs(bounded.userContext).length,
              ...bounded.truncation,
            },
            conflictCount: bounded.conflicts.length,
          },
        });
         await tx.insert(t.aiMessagesTable).values({
          id: assistantId, conversationId, role: "assistant", content: answer,
          confidence: classified.confidence,
          knowledgeStatus: classified.knowledgeStatus,
          evidence: publicEvidence,
          conflicts: publicConflicts,
          groundingAuditId: auditId,
          sources: publicEvidence.map((item: any) => ({ title: item.sourceTitle, ...(item.sourceUrl ? { url: item.sourceUrl } : {}) })),
        });
        if (!currentConversation.title) {
          const title = deriveConversationTitle(content);
          if (title) {
            await tx.update(t.aiConversationsTable)
              .set({ title, updatedAt: new Date() })
              .where(and(eq(t.aiConversationsTable.id, conversationId), eq(t.aiConversationsTable.ownerId, ownerId)));
          }
        }
        // Commit, the replay body, and its credit snapshot are one atomic
        // transaction. A failure after this point cannot return a 5xx with a
        // committed charge but no replay receipt.
        await commitCredits(tx, t, ownerId, creditOperationId!, response);
        const account = (await tx.select().from(t.aiCreditAccountsTable)
          .where(eq(t.aiCreditAccountsTable.userId, ownerId)).for("update"))[0];
        const completed = { ...response, credits: await creditStateFromAccount(tx, t, account) };
        await tx.update(t.aiCreditOperationsTable).set({ response: completed })
          .where(and(eq(t.aiCreditOperationsTable.id, creditOperationId!), eq(t.aiCreditOperationsTable.userId, ownerId)));
        return completed;
      });
      if (timingDiagnostics) req.log?.debug({ aiTiming: timing.snapshot() }, "AI timing diagnostics");
      res.json(returnedResponse);
    } catch (error) {
      if ((error as any)?.code === "ACCOUNT_DELETION_PENDING") throw error;
      if (error instanceof AiError || error instanceof GarageLockedError) throw error;
      throw new AiError(503, "AUDIT_WRITE_FAILED", "Grounding audit receipt could not be persisted");
    }
  } catch (error) {
    if (creditOperationId && tablesForRefund) {
      try {
        await tablesForRefund.db.transaction(async (tx: any) => {
          await lockGarageOwner(tx, tablesForRefund, ownerId);
          await refundCredits(tx, tablesForRefund, ownerId, creditOperationId!, error instanceof CreditError ? error.code : error instanceof AiError ? error.code : "AI_PROVIDER_ERROR");
        });
      } catch (refundError) {
        req.log?.error({ refundError, ownerId, creditOperationId }, "AI credit refund failed");
      }
    }
    throw error;
  } finally {
    releaseRequest();
  }
}

router.post("/ai/conversations/:id/messages", async (req, res) => {
  const ownerId = identity(req, res); if (!ownerId) return;
  const content = typeof req.body?.content === "string" ? req.body.content.trim() : "";
  const idempotency = requestId(req);
  if (!idempotency) { res.status(400).json({ error: "requestId is required", code: "IDEMPOTENCY_KEY_REQUIRED" }); return; }
  try { await answerQuestion(req, res, ownerId, req.params.id, content, idempotency, req.body?.locationContext); }
  catch (error) { responseError(req, res, error, ownerId); }
});

async function preview(req: Request, res: Response, ownerId: string) {
  const releasePreview = acquire(`operator:${ownerId}`);
  try {
  if (!operator(ownerId)) throw new AiError(403, "KNOWLEDGE_OPERATOR_REQUIRED", "Knowledge operator authorization required");
  const id = typeof req.body?.motorcycleId === "string" ? req.body.motorcycleId : "";
  const question = typeof req.body?.question === "string" ? req.body.question.trim() : "";
  if (!id || !question) throw new AiError(400, "INVALID_REQUEST", "motorcycleId and question are required");
  if (question.length > MAX_QUESTION) throw new AiError(413, "QUESTION_TOO_LARGE", "Question exceeds the 4000 character limit");
  const bike = await ownedBike(ownerId, id);
  const context = applicability(bike, contextDimensions(req.body));
  let result: Awaited<ReturnType<ManufacturerKnowledgeRetriever["retrieve"]>>;
  try {
    const retriever = retrieverFactory((await tables()).db);
    result = await withTimeout(retriever.retrieve({ question, context }), Number(process.env.RAHAL_RETRIEVAL_TIMEOUT_MS ?? 5000), "RETRIEVAL_TIMEOUT");
  } catch (error) { retrievalFailure(error); }
  res.json({ normalizedIntent: result.normalizedIntent, evidence: result.evidence, conflicts: result.conflicts });
  } finally {
    releasePreview();
  }
}

router.post("/ai/retrieval-preview", async (req, res) => {
  const ownerId = identity(req, res); if (!ownerId) return;
  try { await preview(req, res, ownerId); } catch (error) { responseError(req, res, error, ownerId); }
});

export default router;