import { Router, type Request, type Response } from "express";
import { randomUUID } from "node:crypto";
import { and, eq, inArray, isNull } from "drizzle-orm";
import { sql } from "drizzle-orm";
import { z } from "zod/v4";
import { safeParseUntrustedInput } from "../lib/untrustedValidation";
import { authenticatedUserId } from "../lib/authenticatedUser";
import { GarageLockedError, lockGarageOwner, resolveAccessibleMotorcycle } from "../lib/garageAccess";
import { recordAuditEvent, requestHash } from "../lib/syncPrimitives";
import { componentTruthResponse, configurationTruth, rejectOwnerTruthUpgrade, withConfigurationTruth } from "../lib/configurationTruth";
import { evidenceAuthority, hasForbiddenEvidenceAuthorityInput } from "../lib/evidenceAuthority";
import { rejectOdometerAuthorityInput } from "../lib/odometerAuthority";

const router = Router();
router.use("/motorcycles/:motorcycleId/components", rejectOwnerTruthUpgrade);
const MAX_JSON_BYTES = 16_384;
const componentStates = ["STAGED", "CURRENT", "REMOVED"] as const;
const fitmentStatuses = ["CONFIRMED", "UNCONFIRMED", "INCOMPATIBLE", "NOT_APPLICABLE"] as const;
const fitmentProvenance = ["OWNER_REPORTED", "SYSTEM_TRACKED", "DOCUMENT_PROVIDED", "WORKSHOP_VERIFIED", "MANUFACTURER_VERIFIED", "UNKNOWN"] as const;

function identity(req: Request, res: Response): string | null {
  const ownerId = authenticatedUserId(req);
  if (!ownerId) {
    res.status(401).json({ error: "Authentication required", code: "AUTHENTICATION_REQUIRED" });
    return null;
  }
  return ownerId;
}

const boundedText = (max: number) => z.string().trim().min(1).max(max);
const optionalText = (max: number) => boundedText(max).nullable().optional();
const jsonObject = z.record(z.string(), z.unknown()).refine((value) => {
  try { return Buffer.byteLength(JSON.stringify(value), "utf8") <= MAX_JSON_BYTES; } catch { return false; }
}, "Object is too large or invalid");
const operationId = boundedText(128).regex(/^[A-Za-z0-9][A-Za-z0-9._:-]*$/);
const dateInput = z.iso.datetime({ offset: true });
const mileageInput = z.number().finite().min(0).max(999_999_999.9).refine((value) => Number.isInteger(value * 10), "Mileage supports at most one decimal place");

const componentFields = {
  componentTypeId: boundedText(128),
  componentProfileId: boundedText(128).nullable().optional(),
  slotKey: z.string().trim().min(1).max(100).regex(/^[a-zA-Z0-9_.-]+$/).default("default"),
  brand: optionalText(120),
  partNumber: optionalText(120),
  oemClassification: z.enum(["OEM", "AFTERMARKET", "UNKNOWN"]).default("UNKNOWN"),
  fitmentStatus: z.enum(fitmentStatuses).default("UNCONFIRMED"),
  fitmentProvenance: z.enum(fitmentProvenance).default("UNKNOWN"),
  source: boundedText(120),
  maintenanceRecordId: boundedText(128).nullable().optional(),
  parameterOverrides: jsonObject.default({}),
  parameterOverrideReason: optionalText(500),
  serialNumber: optionalText(120),
  evidenceIds: z.array(boundedText(128)).max(20).default([]),
};
const createSchema = z.object({
  operationId,
  component: z.object(componentFields).strict(),
}).strict();
const lifecycleSchema = z.object({
  operationId,
  expectedRevision: z.number().int().min(1).max(Number.MAX_SAFE_INTEGER).optional(),
  effectiveAt: dateInput.optional(),
  mileage: mileageInput.nullable().optional(),
  maintenanceRecordId: boundedText(128).nullable().optional(),
  evidenceIds: z.array(boundedText(128)).max(20).default([]),
}).strict();
const replaceSchema = z.object({
  operationId,
  expectedRevision: z.number().int().min(1).max(Number.MAX_SAFE_INTEGER).optional(),
  effectiveAt: dateInput.optional(),
  mileage: mileageInput.nullable().optional(),
  maintenanceRecordId: boundedText(128).nullable().optional(),
  evidenceIds: z.array(boundedText(128)).max(20).default([]),
  component: z.object(componentFields).strict(),
}).strict();

class ComponentError extends Error {
  constructor(public code: string, message: string, public status = 409) { super(message); }
}

function assertOwnerFitmentProvenance(provenance: typeof fitmentProvenance[number]) {
  // These commands establish ownership only, not independent attestation.
  // Keep historical/read vocabulary intact; there is no verifier write workflow.
  if (provenance === "WORKSHOP_VERIFIED" || provenance === "MANUFACTURER_VERIFIED") {
    throw new ComponentError("COMPONENT_VERIFICATION_FORBIDDEN",
      "Owner component writes cannot assert workshop or manufacturer verification", 403);
  }
}

function parseBody<T>(schema: z.ZodType<T>, body: unknown, res: Response): T | null {
  if (hasForbiddenEvidenceAuthorityInput(body)) {
    res.status(403).json({ error: "Owner commands cannot assign evidence authority", code: "EVIDENCE_AUTHORITY_FORBIDDEN" });
    return null;
  }
  if (rejectOdometerAuthorityInput(body, res)) return null;
  const result = safeParseUntrustedInput(schema, body);
  if (!result.success) {
    res.status(400).json({ error: "Component request is invalid", code: "INVALID_COMPONENT_REQUEST", details: result.error.issues.map(({ path, message }) => ({ path, message })) });
    return null;
  }
  return result.data;
}

function resolveEffectiveAt(value?: string): Date {
  const at = value ? new Date(value) : new Date();
  if (!Number.isFinite(at.getTime()) || at.getTime() > Date.now()) {
    throw new ComponentError("INVALID_COMPONENT_DATE", "Component dates cannot be in the future", 400);
  }
  return at;
}

function getError(res: Response, error: unknown) {
  if (error instanceof GarageLockedError) {
    res.status(error.status).json({ error: error.message, code: error.code });
    return;
  }
  if (error instanceof ComponentError) {
    res.status(error.status).json({ error: error.message, code: error.code });
    return;
  }
  if (typeof error === "object" && error !== null &&
    ((error as any).code === "23505" || (error as any).cause?.code === "23505")) {
    res.status(409).json({ error: "Component operation conflicts with an existing lifecycle record", code: "COMPONENT_CONFLICT" });
    return;
  }
  res.status(503).json({ error: "Component service unavailable", code: "COMPONENTS_UNAVAILABLE" });
}

async function ownedBikeForRead(db: any, t: any, ownerId: string, motorcycleId: string) {
  return db.transaction(async (tx: any) => {
    await lockGarageOwner(tx, t, ownerId);
    const bike = await resolveAccessibleMotorcycle(tx, t, ownerId, motorcycleId);
    if (!bike) return null;
    const epoch = (await tx.execute(sql`
      select id from motorcycle_ownerships
      where motorcycle_id=${motorcycleId} and owner_id=${ownerId} and status='CURRENT'
      order by started_at desc limit 1
    `)).rows[0];
    if (!epoch) return null;
    return { bike, epochId: epoch.id };
  });
}

async function lockOwnedBike(tx: any, t: any, ownerId: string, motorcycleId: string) {
  await lockGarageOwner(tx, t, ownerId, true);
  const accessible = await resolveAccessibleMotorcycle(tx, t, ownerId, motorcycleId);
  if (!accessible) throw new ComponentError("MOTORCYCLE_NOT_FOUND", "Motorcycle not found", 404);
  const bike = (await tx.select().from(t.motorcyclesTable).where(and(
    eq(t.motorcyclesTable.id, motorcycleId),
    eq(t.motorcyclesTable.ownerId, ownerId),
    isNull(t.motorcyclesTable.deletedAt),
  )).for("update").limit(1))[0];
  if (!bike) throw new ComponentError("MOTORCYCLE_NOT_FOUND", "Motorcycle not found", 404);
  const epoch = (await tx.execute(sql`
    select id from motorcycle_ownerships
    where motorcycle_id=${motorcycleId} and owner_id=${ownerId} and status='CURRENT'
    order by started_at desc limit 1 for update
  `)).rows[0];
  if (!epoch) throw new ComponentError("MOTORCYCLE_NOT_FOUND", "Motorcycle not found", 404);
  return { bike, epochId: String(epoch.id) };
}

async function validateEvidence(tx: any, t: any, motorcycleId: string, ownerId: string, ids: string[]) {
  const unique = [...new Set(ids)];
  if (!unique.length) return unique;
  const rows = await tx.select({ id: t.motorcycleEvidenceTable.id })
    .from(t.motorcycleEvidenceTable)
    .where(and(
      inArray(t.motorcycleEvidenceTable.id, unique),
      eq(t.motorcycleEvidenceTable.motorcycleId, motorcycleId),
      eq(t.motorcycleEvidenceTable.ownerId, ownerId),
    ));
  if (rows.length !== unique.length) throw new ComponentError("INVALID_COMPONENT_EVIDENCE", "Evidence must belong to this motorcycle and current owner", 400);
  return unique;
}

async function validateMaintenance(tx: any, motorcycleId: string, recordId: string | null | undefined) {
  if (!recordId) return null;
  const row = (await tx.execute(sql`
    select id from maintenance_records where id=${recordId} and motorcycle_id=${motorcycleId} limit 1
  `)).rows[0];
  if (!row) throw new ComponentError("INVALID_MAINTENANCE_RECORD", "Maintenance record must belong to this motorcycle", 400);
  return String(row.id);
}

async function resolveCatalogAssignment(tx: any, configurationId: string | null, component: z.infer<typeof createSchema>["component"]) {
  const type = (await tx.execute(sql`select id from component_types where id=${component.componentTypeId} and active=true limit 1`)).rows[0];
  if (!type) throw new ComponentError("COMPONENT_TYPE_NOT_FOUND", "Component type is unavailable", 400);
  if (!component.componentProfileId) {
    if ((component.parameterOverrides && Object.keys(component.parameterOverrides).length) || component.parameterOverrideReason) {
      throw new ComponentError("PROFILE_REQUIRED_FOR_OVERRIDES", "Parameter overrides require an assigned component profile", 400);
    }
    return { profileVersion: null, parameterOverrides: {}, parameterOverrideReason: null,
      assignmentOverrides: {}, assignmentOverrideReason: null };
  }
  if (!configurationId) throw new ComponentError("PROFILE_CONFIGURATION_REQUIRED", "A motorcycle configuration is required for this profile", 409);
  const assignment = (await tx.execute(sql`
    select p.version_number,a.parameter_override,a.parameter_override_reason
    from configuration_component_profiles a
    join component_profiles p on p.id=a.component_profile_id and p.component_type_id=a.component_type_id
    where a.configuration_id=${configurationId}
      and a.component_type_id=${component.componentTypeId}
      and a.component_profile_id=${component.componentProfileId}
      and a.slot_key=${component.slotKey}
    limit 1
  `)).rows[0];
  if (!assignment) throw new ComponentError("PROFILE_NOT_ASSIGNED", "Component profile is not assigned to this exact motorcycle configuration and slot", 400);
  const assignmentOverrides = typeof assignment.parameter_override === "object" && assignment.parameter_override ? assignment.parameter_override : {};
  const assignmentReason = assignment.parameter_override_reason ?? null;
  const instanceOverrides = component.parameterOverrides ?? {};
  const instanceReason = component.parameterOverrideReason ?? null;
  const overridesValid = (await tx.execute(sql`
    select rahal_component_layered_overrides_valid(
      ${component.componentProfileId},
      ${JSON.stringify(assignmentOverrides)}::jsonb, ${assignmentReason},
      ${JSON.stringify(instanceOverrides)}::jsonb, ${instanceReason}
    ) as valid
  `)).rows[0]?.valid;
  if (!overridesValid) throw new ComponentError("INVALID_PARAMETER_OVERRIDES", "Parameter overrides do not comply with the assigned profile", 400);
  return { profileVersion: Number(assignment.version_number), parameterOverrides: instanceOverrides,
    parameterOverrideReason: instanceReason, assignmentOverrides, assignmentOverrideReason: assignmentReason };
}

async function claimOperation(tx: any, t: any, ownerId: string, motorcycleId: string, opId: string, hash: string) {
  const receiptId = `component:${motorcycleId}:${opId}`;
  const claimed = await tx.insert(t.syncOperationsTable).values({
    ownerId, operationId: receiptId, requestHash: hash, response: {},
  }).onConflictDoNothing({ target: [t.syncOperationsTable.ownerId, t.syncOperationsTable.operationId] }).returning();
  if (claimed[0]) return { receiptId, replay: false as const };
  const previous = (await tx.select().from(t.syncOperationsTable).where(and(
    eq(t.syncOperationsTable.ownerId, ownerId), eq(t.syncOperationsTable.operationId, receiptId),
  )).limit(1))[0];
  if (!previous || previous.requestHash !== hash) throw new ComponentError("IDEMPOTENCY_HASH_MISMATCH", "Operation ID was already used with different details", 409);
  return { receiptId, replay: true as const, response: { ...(previous.response as any), idempotent: true } };
}

async function storeReceipt(tx: any, t: any, ownerId: string, receiptId: string, response: unknown) {
  await tx.update(t.syncOperationsTable).set({ response }).where(and(
    eq(t.syncOperationsTable.ownerId, ownerId), eq(t.syncOperationsTable.operationId, receiptId),
  ));
}

async function componentSnapshot(tx: any, componentId: string, motorcycleId: string) {
  const row = (await tx.execute(sql`
    select rahal_component_instance_snapshot(c) as snapshot,revision
    from motorcycle_components c where c.id=${componentId} and c.motorcycle_id=${motorcycleId} limit 1
  `)).rows[0];
  if (!row) throw new ComponentError("COMPONENT_NOT_FOUND", "Component not found", 404);
  return { snapshot: row.snapshot as Record<string, unknown>, revision: Number(row.revision) };
}

async function insertTransition(tx: any, args: {
  componentId: string; motorcycleId: string; ownerId: string; epochId: string;
  operation: "CREATE" | "ACTIVATE" | "REMOVE" | "REPLACE"; relatedComponentId?: string | null;
  operationId: string; operationHash: string; beforeValues: Record<string, unknown>; afterValues: Record<string, unknown>;
  beforeRevision: number; afterRevision: number;
  effectiveAt: Date; mileage?: number | null; evidenceIds: string[]; maintenanceRecordId?: string | null;
  internalReplacementTransition?: boolean;
}) {
  const sequence = Number((await tx.execute(sql`
    select coalesce(max(sequence_number),0)+1 as next
    from component_transitions where component_instance_id=${args.componentId}
  `)).rows[0].next);
  const id = randomUUID();
  await tx.execute(sql`
    insert into component_transitions
      (id,component_instance_id,motorcycle_id,owner_id,ownership_epoch,sequence_number,operation,related_component_id,
       operation_id,operation_hash,before_revision,after_revision,before_values,after_values,state_key,
       effective_at,effective_mileage,evidence_ids,details,actor_id)
    values (${id},${args.componentId},${args.motorcycleId},${args.ownerId},${args.epochId},${sequence},
      ${args.operation},${args.relatedComponentId ?? null},${args.operationId},${args.operationHash},
      ${args.beforeRevision},${args.afterRevision},${JSON.stringify(args.beforeValues)}::jsonb,${JSON.stringify(args.afterValues)}::jsonb,
      ${`component.${args.operation.toLowerCase()}`},${args.effectiveAt},${args.mileage ?? null},
       ${JSON.stringify(args.evidenceIds)}::jsonb,${JSON.stringify({
         maintenanceRecordId: args.maintenanceRecordId ?? null,
         ...(args.internalReplacementTransition ? { internalReplacementTransition: true } : {}),
       })}::jsonb,${args.ownerId})
  `);
  return id;
}

async function insertEvidenceLinks(tx: any, args: {
  ids: string[]; componentId: string; motorcycleId: string; ownerId: string; epochId: string;
}) {
  for (const evidenceId of args.ids) {
    await tx.execute(sql`
      insert into component_evidence_links
        (id,component_instance_id,evidence_id,motorcycle_id,owner_id,ownership_epoch,created_by)
      values (${randomUUID()},${args.componentId},${evidenceId},${args.motorcycleId},${args.ownerId},${args.epochId},${args.ownerId})
      on conflict (component_instance_id,evidence_id) do nothing
    `);
  }
}

async function transitionComponent(tx: any, args: {
  id: string; ownerId: string; motorcycleId: string; epochId: string; fromState: string;
  toState: string; operation: "ACTIVATE" | "REMOVE" | "REPLACE"; operationId: string; operationHash: string;
  relatedComponentId?: string | null; evidenceIds: string[]; effectiveAt: Date; mileage?: number | null;
  maintenanceRecordId?: string | null; expectedRevision?: number; internalReplacementTransition?: boolean;
}) {
  const before = (await tx.execute(sql`
    select * from motorcycle_components
    where id=${args.id} and motorcycle_id=${args.motorcycleId} and owner_id=${args.ownerId}
      and ownership_epoch=${args.epochId} and state=${args.fromState}
    for update
  `)).rows[0];
  if (!before) throw new ComponentError("COMPONENT_STATE_CONFLICT", "Component is not in the required lifecycle state", 409);
  if (args.expectedRevision !== undefined && Number(before.revision) !== args.expectedRevision) {
    throw new ComponentError("COMPONENT_REVISION_CONFLICT", "Component revision is stale", 409);
  }
  const removed = args.toState === "REMOVED";
  if (removed && before.installed_at && args.effectiveAt < new Date(before.installed_at)) {
    throw new ComponentError("INVALID_COMPONENT_DATE", "Removal cannot predate component installation", 400);
  }
  if (removed && args.mileage != null && before.installed_mileage != null && args.mileage < Number(before.installed_mileage)) {
    throw new ComponentError("INVALID_COMPONENT_MILEAGE", "Removal mileage cannot be lower than installation mileage", 400);
  }
  const prior = await componentSnapshot(tx, args.id, args.motorcycleId);
  const proposed = (await tx.execute(sql`
    select rahal_component_instance_snapshot(c) || jsonb_build_object(
      'state',${args.toState}::text,'revision',${prior.revision + 1}::integer,
      'maintenanceRecordId',coalesce(${args.maintenanceRecordId ?? null}::text,c.maintenance_record_id),
      'installedAt',case when ${args.toState}::text='CURRENT' then ${args.effectiveAt}::timestamptz else c.installed_at end,
      'installedMileage',case when ${args.toState}::text='CURRENT' then ${args.mileage ?? null}::numeric else c.installed_mileage end,
      'removedAt',case when ${removed}::boolean then ${args.effectiveAt}::timestamptz else c.removed_at end,
      'removedMileage',case when ${removed}::boolean then ${args.mileage ?? null}::numeric else c.removed_mileage end
    ) as snapshot
    from motorcycle_components c where c.id=${args.id} and c.motorcycle_id=${args.motorcycleId}
  `)).rows[0];
  const afterValues = proposed.snapshot as Record<string, unknown>;
  await insertTransition(tx, { componentId: args.id, motorcycleId: args.motorcycleId, ownerId: args.ownerId,
    epochId: args.epochId, operation: args.operation, relatedComponentId: args.relatedComponentId,
    operationId: args.operationId, operationHash: args.operationHash, beforeValues: prior.snapshot,
    afterValues, beforeRevision: prior.revision, afterRevision: prior.revision + 1,
    effectiveAt: args.effectiveAt, mileage: args.mileage, evidenceIds: args.evidenceIds,
    maintenanceRecordId: args.maintenanceRecordId, internalReplacementTransition: args.internalReplacementTransition });
  const result = await tx.execute(sql`
    update motorcycle_components
    set state=${args.toState}::text, revision=revision+1,
        installed_at=case when ${args.toState}::text='CURRENT' then ${args.effectiveAt}::timestamptz else installed_at end,
        installed_mileage=case when ${args.toState}::text='CURRENT' then ${args.mileage ?? null}::numeric else installed_mileage end,
        removed_at=case when ${removed}::boolean then ${args.effectiveAt}::timestamptz else removed_at end,
        removed_mileage=case when ${removed}::boolean then ${args.mileage ?? null}::numeric else removed_mileage end,
        maintenance_record_id=coalesce(${args.maintenanceRecordId ?? null}::text,maintenance_record_id)
    where id=${args.id} and motorcycle_id=${args.motorcycleId} and owner_id=${args.ownerId}
      and ownership_epoch=${args.epochId} and state=${args.fromState}
    returning *
  `);
  if (!result.rows[0]) throw new ComponentError("COMPONENT_STATE_CONFLICT", "Component state changed during the operation", 409);
  return { before, after: result.rows[0], beforeValues: prior.snapshot, afterValues, beforeRevision: prior.revision, afterRevision: prior.revision + 1 };
}

router.get("/motorcycles/:motorcycleId/components", async (req, res) => {
  const ownerId = identity(req, res); if (!ownerId) return;
  try {
    const t: any = await import("@workspace/db");
    const owned = await ownedBikeForRead(t.db, t, ownerId, req.params.motorcycleId);
    if (!owned) { res.status(404).json({ error: "Motorcycle not found", code: "MOTORCYCLE_NOT_FOUND" }); return; }
    const rows = (await t.db.execute(sql`
      select * from motorcycle_components
      where motorcycle_id=${req.params.motorcycleId} and owner_id=${ownerId} and ownership_epoch=${owned.epochId}
      order by created_at desc,id
    `)).rows;
    res.json({ motorcycleId: req.params.motorcycleId, components: rows.map((row: any) => withConfigurationTruth(row, true)), states: componentStates });
  } catch (error) { getError(res, error); }
});

router.get("/motorcycles/:motorcycleId/components/catalog", async (req, res) => {
  const ownerId = identity(req, res); if (!ownerId) return;
  try {
    const t: any = await import("@workspace/db");
    const owned = await ownedBikeForRead(t.db, t, ownerId, req.params.motorcycleId);
    if (!owned) { res.status(404).json({ error: "Motorcycle not found", code: "MOTORCYCLE_NOT_FOUND" }); return; }
    if (!owned.bike.configurationId) { res.json({ motorcycleId: req.params.motorcycleId, configurationId: null, configurationTruth: configurationTruth(owned.bike), assignments: [] }); return; }
    const assignments = (await t.db.execute(sql`
      select a.component_type_id,a.component_profile_id,a.slot_key,a.assignment_source,a.parameter_override,a.parameter_override_reason,
        p.profile_key,p.version_number,p.profile_data,t.type_key,t.display_name
      from configuration_component_profiles a
      join component_profiles p on p.id=a.component_profile_id and p.component_type_id=a.component_type_id
      join component_types t on t.id=a.component_type_id
      where a.configuration_id=${owned.bike.configurationId} and t.active=true
      order by a.component_type_id,a.slot_key
    `)).rows;
    res.json({ motorcycleId: req.params.motorcycleId, configurationId: owned.bike.configurationId, configurationTruth: configurationTruth(owned.bike), assignments });
  } catch (error) { getError(res, error); }
});

router.get("/motorcycles/:motorcycleId/components/:componentId", async (req, res) => {
  const ownerId = identity(req, res); if (!ownerId) return;
  try {
    const t: any = await import("@workspace/db");
    const owned = await ownedBikeForRead(t.db, t, ownerId, req.params.motorcycleId);
    if (!owned) { res.status(404).json({ error: "Component not found", code: "COMPONENT_NOT_FOUND" }); return; }
    const component = (await t.db.execute(sql`
      select * from motorcycle_components where id=${req.params.componentId}
        and motorcycle_id=${req.params.motorcycleId} and owner_id=${ownerId} and ownership_epoch=${owned.epochId} limit 1
    `)).rows[0];
    if (!component) { res.status(404).json({ error: "Component not found", code: "COMPONENT_NOT_FOUND" }); return; }
    const transitionRows = (await t.db.execute(sql`
      select id,operation,state_key,related_component_id,sequence_number,before_revision,after_revision,
        before_values,after_values,effective_at,effective_mileage,created_at
      from component_transitions where component_instance_id=${component.id}
        and motorcycle_id=${req.params.motorcycleId}
      order by sequence_number
    `)).rows;
    const lifecycleSnapshot = (value: any) => ({
      state: value?.state ?? null,
      revision: value?.revision ?? null,
      installedAt: value?.installedAt ?? null,
      installedMileage: value?.installedMileage ?? null,
      removedAt: value?.removedAt ?? null,
      removedMileage: value?.removedMileage ?? null,
    });
    const transitions = transitionRows.map((row: any) => ({
      id: row.id,
      operation: row.operation,
      stateKey: row.state_key,
      relatedComponentId: row.related_component_id,
      sequenceNumber: row.sequence_number,
      beforeRevision: row.before_revision,
      afterRevision: row.after_revision,
      beforeState: lifecycleSnapshot(row.before_values),
      afterState: lifecycleSnapshot(row.after_values),
      effectiveAt: row.effective_at,
      effectiveMileage: row.effective_mileage,
      createdAt: row.created_at,
    }));
    const {
      owner_id: _ownerId,
      ownership_epoch: _ownershipEpoch,
      parameter_override_reason: _privateOverrideReason,
      assignment_parameter_override_reason: _privateAssignmentReason,
      ...safeComponent
    } = component;
    // Only current-epoch links may expose evidence provenance. Transfer deletes
    // these links; never reconstruct them from retained transition snapshots.
    const links = (await t.db.execute(sql`
      select e.id,e.source,e.evidence_type,l.component_instance_id,l.motorcycle_id,l.owner_id,l.ownership_epoch
      from component_evidence_links l join motorcycle_evidence e on e.id=l.evidence_id
      where l.component_instance_id=${component.id} and l.motorcycle_id=${req.params.motorcycleId}
        and l.owner_id=${ownerId} and l.ownership_epoch=${owned.epochId}
        and e.owner_id=${ownerId} and e.motorcycle_id=${req.params.motorcycleId}
      order by l.created_at,l.id
    `)).rows;
    const evidenceLinks = links.map((row: any) => ({
      evidenceId: row.id,
      evidenceAuthority: evidenceAuthority({ ...row, componentInstanceId: component.id }, "component"),
    }));
    res.json({ ...withConfigurationTruth(safeComponent, true), transitions, evidenceLinks });
  } catch (error) { getError(res, error); }
});

router.post("/motorcycles/:motorcycleId/components", async (req, res) => {
  const ownerId = identity(req, res); if (!ownerId) return;
  const input = parseBody<z.infer<typeof createSchema>>(createSchema, req.body, res); if (!input) return;
  try {
    const t: any = await import("@workspace/db");
    const result = await t.db.transaction(async (tx: any) => {
      const { bike, epochId } = await lockOwnedBike(tx, t, ownerId, req.params.motorcycleId);
      const hash = requestHash({ action: "component.create", ownerId, motorcycleId: bike.id, request: input });
      assertOwnerFitmentProvenance(input.component.fitmentProvenance);
      const claim = await claimOperation(tx, t, ownerId, bike.id, input.operationId, hash);
      if (claim.replay) return { status: 200, response: claim.response };
      const evidenceIds = await validateEvidence(tx, t, bike.id, ownerId, input.component.evidenceIds);
      const maintenanceRecordId = await validateMaintenance(tx, bike.id, input.component.maintenanceRecordId);
      const catalog = await resolveCatalogAssignment(tx, bike.configurationId, input.component);
      const id = randomUUID();
      const comp = input.component;
      const inserted = (await tx.execute(sql`
        insert into motorcycle_components
          (id,motorcycle_id,owner_id,ownership_epoch,configuration_id,component_type_id,component_profile_id,
           profile_version_snapshot,slot_key,state,brand,part_number,is_oem,fitment_status,provenance,
           source,maintenance_record_id,parameter_override,parameter_override_reason,serial_number,
           assignment_parameter_override,assignment_parameter_override_reason)
        values (${id},${bike.id},${ownerId},${epochId},${bike.configurationId},${comp.componentTypeId},
          ${comp.componentProfileId ?? null},${catalog.profileVersion},${comp.slotKey},'STAGED',${comp.brand ?? null},
           ${comp.partNumber ?? null},${comp.oemClassification === "UNKNOWN" ? null : comp.oemClassification === "OEM"},${comp.fitmentStatus},${comp.fitmentProvenance},
           ${comp.source},${maintenanceRecordId},${JSON.stringify(catalog.parameterOverrides)}::jsonb,${catalog.parameterOverrideReason},${comp.serialNumber ?? null},
           ${JSON.stringify(catalog.assignmentOverrides)}::jsonb,${catalog.assignmentOverrideReason})
        returning *
      `)).rows[0];
      const at = new Date();
      const componentState = await componentSnapshot(tx, id, bike.id);
      await insertTransition(tx, { componentId: id, motorcycleId: bike.id, ownerId, epochId, operation: "CREATE",
        operationId: `${ownerId}:${input.operationId}`, operationHash: hash, beforeValues: {}, afterValues: componentState.snapshot,
        beforeRevision: 0, afterRevision: 1, effectiveAt: at, evidenceIds, maintenanceRecordId });
      await insertEvidenceLinks(tx, { ids: evidenceIds, componentId: id, motorcycleId: bike.id, ownerId, epochId });
      await recordAuditEvent(tx, t, { userId: ownerId, motorcycleId: bike.id, action: "COMPONENT_STAGED",
        entityType: "motorcycle_component", entityId: id, after: inserted });
      const response = { ...inserted, idempotent: false };
      await storeReceipt(tx, t, ownerId, claim.receiptId, response);
      return { status: 201, response };
    });
    res.status(result.status).json(componentTruthResponse(result.response));
  } catch (error) { getError(res, error); }
});

router.post("/motorcycles/:motorcycleId/components/:componentId/activate", async (req, res) => {
  const ownerId = identity(req, res); if (!ownerId) return;
  const input = parseBody<z.infer<typeof lifecycleSchema>>(lifecycleSchema, req.body, res); if (!input) return;
  try {
    const t: any = await import("@workspace/db");
    const result = await t.db.transaction(async (tx: any) => {
      const { bike, epochId } = await lockOwnedBike(tx, t, ownerId, req.params.motorcycleId);
      const hash = requestHash({ action: "component.activate", ownerId, motorcycleId: bike.id, componentId: req.params.componentId, request: input });
      const claim = await claimOperation(tx, t, ownerId, bike.id, input.operationId, hash);
      if (claim.replay) return { status: 200, response: claim.response };
      const effectiveAt = resolveEffectiveAt(input.effectiveAt);
      const mileage = input.mileage ?? null;
      if (mileage != null && mileage > Number(bike.currentMileage)) throw new ComponentError("INVALID_COMPONENT_MILEAGE", "Reported mileage cannot exceed the motorcycle's current mileage", 400);
      const evidenceIds = await validateEvidence(tx, t, bike.id, ownerId, input.evidenceIds);
      const maintenanceRecordId = await validateMaintenance(tx, bike.id, input.maintenanceRecordId);
      const { before, after } = await transitionComponent(tx, { id: req.params.componentId, ownerId, motorcycleId: bike.id,
        epochId, fromState: "STAGED", toState: "CURRENT", operation: "ACTIVATE", operationId: `${ownerId}:${input.operationId}`,
        operationHash: hash, evidenceIds, effectiveAt, mileage, maintenanceRecordId, expectedRevision: input.expectedRevision });
      await insertEvidenceLinks(tx, { ids: evidenceIds, componentId: before.id, motorcycleId: bike.id, ownerId, epochId });
      await recordAuditEvent(tx, t, { userId: ownerId, motorcycleId: bike.id, action: "COMPONENT_ACTIVATED",
        entityType: "motorcycle_component", entityId: before.id, before, after });
      const response = { ...after, idempotent: false };
      await storeReceipt(tx, t, ownerId, claim.receiptId, response);
      return { status: 200, response };
    });
    res.status(result.status).json(componentTruthResponse(result.response));
  } catch (error) { getError(res, error); }
});

router.post("/motorcycles/:motorcycleId/components/:componentId/remove", async (req, res) => {
  const ownerId = identity(req, res); if (!ownerId) return;
  const input = parseBody<z.infer<typeof lifecycleSchema>>(lifecycleSchema, req.body, res); if (!input) return;
  try {
    const t: any = await import("@workspace/db");
    const result = await t.db.transaction(async (tx: any) => {
      const { bike, epochId } = await lockOwnedBike(tx, t, ownerId, req.params.motorcycleId);
      const hash = requestHash({ action: "component.remove", ownerId, motorcycleId: bike.id, componentId: req.params.componentId, request: input });
      const claim = await claimOperation(tx, t, ownerId, bike.id, input.operationId, hash);
      if (claim.replay) return { status: 200, response: claim.response };
      const effectiveAt = resolveEffectiveAt(input.effectiveAt);
      const mileage = input.mileage ?? null;
      if (mileage != null && mileage > Number(bike.currentMileage)) throw new ComponentError("INVALID_COMPONENT_MILEAGE", "Reported mileage cannot exceed the motorcycle's current mileage", 400);
      const evidenceIds = await validateEvidence(tx, t, bike.id, ownerId, input.evidenceIds);
      const maintenanceRecordId = await validateMaintenance(tx, bike.id, input.maintenanceRecordId);
      const found = (await tx.execute(sql`
        select state from motorcycle_components where id=${req.params.componentId}
        and motorcycle_id=${bike.id} and owner_id=${ownerId} and ownership_epoch=${epochId} and state='CURRENT'
      `)).rows[0];
      if (!found) throw new ComponentError("COMPONENT_NOT_FOUND", "Component not found", 404);
      const { before, after } = await transitionComponent(tx, { id: req.params.componentId, ownerId, motorcycleId: bike.id,
        epochId, fromState: String(found.state), toState: "REMOVED", operation: "REMOVE", operationId: `${ownerId}:${input.operationId}`,
        operationHash: hash, evidenceIds, effectiveAt, mileage, maintenanceRecordId, expectedRevision: input.expectedRevision });
      await insertEvidenceLinks(tx, { ids: evidenceIds, componentId: before.id, motorcycleId: bike.id, ownerId, epochId });
      await recordAuditEvent(tx, t, { userId: ownerId, motorcycleId: bike.id, action: "COMPONENT_REMOVED",
        entityType: "motorcycle_component", entityId: before.id, before, after });
      const response = { ...after, idempotent: false };
      await storeReceipt(tx, t, ownerId, claim.receiptId, response);
      return { status: 200, response };
    });
    res.status(result.status).json(componentTruthResponse(result.response));
  } catch (error) { getError(res, error); }
});

router.post("/motorcycles/:motorcycleId/components/:componentId/replace", async (req, res) => {
  const ownerId = identity(req, res); if (!ownerId) return;
  const input = parseBody<z.infer<typeof replaceSchema>>(replaceSchema, req.body, res); if (!input) return;
  try {
    const t: any = await import("@workspace/db");
    const result = await t.db.transaction(async (tx: any) => {
      const { bike, epochId } = await lockOwnedBike(tx, t, ownerId, req.params.motorcycleId);
      const hash = requestHash({ action: "component.replace", ownerId, motorcycleId: bike.id, componentId: req.params.componentId, request: input });
      assertOwnerFitmentProvenance(input.component.fitmentProvenance);
      const claim = await claimOperation(tx, t, ownerId, bike.id, input.operationId, hash);
      if (claim.replay) return { status: 200, response: claim.response };
      const effectiveAt = resolveEffectiveAt(input.effectiveAt);
      const mileage = input.mileage ?? null;
      if (mileage != null && mileage > Number(bike.currentMileage)) throw new ComponentError("INVALID_COMPONENT_MILEAGE", "Reported mileage cannot exceed the motorcycle's current mileage", 400);
      const evidenceIds = await validateEvidence(tx, t, bike.id, ownerId, [...input.evidenceIds, ...input.component.evidenceIds]);
      const maintenanceRecordId = await validateMaintenance(tx, bike.id, input.maintenanceRecordId ?? input.component.maintenanceRecordId);
      const { profileVersion, parameterOverrides, parameterOverrideReason, assignmentOverrides, assignmentOverrideReason } = await resolveCatalogAssignment(tx, bike.configurationId, input.component);
      const old = (await tx.execute(sql`
        select * from motorcycle_components where id=${req.params.componentId} and motorcycle_id=${bike.id}
          and owner_id=${ownerId} and ownership_epoch=${epochId} and state='CURRENT' for update
      `)).rows[0];
      if (!old) throw new ComponentError("COMPONENT_NOT_FOUND", "Current component not found", 404);
      if (input.expectedRevision !== undefined && Number(old.revision) !== input.expectedRevision) {
        throw new ComponentError("COMPONENT_REVISION_CONFLICT", "Component revision is stale", 409);
      }
      const component = input.component;
      if (component.slotKey !== old.slot_key) throw new ComponentError("COMPONENT_SLOT_MISMATCH", "A replacement must use the same component slot", 400);
      if (old.installed_at && effectiveAt < new Date(old.installed_at)) throw new ComponentError("INVALID_COMPONENT_DATE", "Replacement cannot predate component installation", 400);
      if (mileage != null && old.installed_mileage != null && mileage < Number(old.installed_mileage)) throw new ComponentError("INVALID_COMPONENT_MILEAGE", "Replacement mileage cannot be lower than installation mileage", 400);
      const nextId = randomUUID();
      await tx.execute(sql`
        insert into motorcycle_components
          (id,motorcycle_id,owner_id,ownership_epoch,configuration_id,component_type_id,component_profile_id,
           profile_version_snapshot,slot_key,state,brand,part_number,is_oem,fitment_status,provenance,
            source,maintenance_record_id,parameter_override,parameter_override_reason,serial_number,
            assignment_parameter_override,assignment_parameter_override_reason)
        values (${nextId},${bike.id},${ownerId},${epochId},${bike.configurationId},${component.componentTypeId},
          ${component.componentProfileId ?? null},${profileVersion},${component.slotKey},'STAGED',${component.brand ?? null},
          ${component.partNumber ?? null},${component.oemClassification === "UNKNOWN" ? null : component.oemClassification === "OEM"},${component.fitmentStatus},${component.fitmentProvenance},
           ${component.source},${maintenanceRecordId},${JSON.stringify(parameterOverrides)}::jsonb,${parameterOverrideReason},${component.serialNumber ?? null},
           ${JSON.stringify(assignmentOverrides)}::jsonb,${assignmentOverrideReason})
      `);
      const stagedSnapshot = await componentSnapshot(tx, nextId, bike.id);
      await insertTransition(tx, { componentId: nextId, motorcycleId: bike.id, ownerId, epochId, operation: "CREATE",
        operationId: `${ownerId}:${input.operationId}:replacement:create:${nextId}`, operationHash: hash,
        beforeValues: {}, afterValues: stagedSnapshot.snapshot, beforeRevision: 0, afterRevision: 1,
        effectiveAt, evidenceIds: [], maintenanceRecordId, internalReplacementTransition: true });
      const oldTransition = await transitionComponent(tx, { id: old.id, ownerId, motorcycleId: bike.id, epochId,
        fromState: "CURRENT", toState: "REMOVED", operation: "REPLACE", operationId: `${ownerId}:${input.operationId}`,
        operationHash: hash, relatedComponentId: nextId, evidenceIds, effectiveAt, mileage, maintenanceRecordId,
        expectedRevision: input.expectedRevision });
      const newTransition = await transitionComponent(tx, { id: nextId, ownerId, motorcycleId: bike.id, epochId,
        fromState: "STAGED", toState: "CURRENT", operation: "ACTIVATE",
        operationId: `${ownerId}:${input.operationId}:replacement:activate:${nextId}`, operationHash: hash,
        evidenceIds: [], effectiveAt, mileage, maintenanceRecordId, expectedRevision: 1,
        internalReplacementTransition: true });
      await insertEvidenceLinks(tx, { ids: evidenceIds, componentId: nextId, motorcycleId: bike.id, ownerId, epochId });
      await recordAuditEvent(tx, t, { userId: ownerId, motorcycleId: bike.id, action: "COMPONENT_REPLACED",
        entityType: "motorcycle_component", entityId: old.id, before: old, after: { removed: oldTransition.after, replacement: newTransition.after } });
      const response = { removedComponent: oldTransition.after, component: newTransition.after, idempotent: false };
      await storeReceipt(tx, t, ownerId, claim.receiptId, response);
      return { status: 200, response };
    });
    res.status(result.status).json(componentTruthResponse(result.response));
  } catch (error) { getError(res, error); }
});

export default router;