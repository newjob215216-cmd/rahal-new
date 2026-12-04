/**
 * Internal semantic overlay referencing existing immutable numbered profiles.
 * NOT a replacement for strict persisted profile_data schemaVersion:1.
 * Review mappings only; no production family bindings or physical methods.
 */
import { createHash } from "node:crypto";
import { z } from "zod";
import { freezeResearch, physicalDomains } from "./candidateSemanticModels";
import { serializeResearch } from "./candidateModelFramework";
import { domainDefinitions } from "./healthTargetDefinitions";
import { measurementTypes } from "./healthReferenceContract";
import {
  absenceSchema, assertProfileData, profileReference as ref, profileUnitSchema, profileVersion,
} from "./componentProfilePrimitives";

const known = ref.refine((v) => v !== "UNKNOWN", "EXACT_DIMENSION_UNKNOWN");
const fact = z.union([known, absenceSchema]);
const tuple = z.object({
  manufacturer: known, model: known, modelYear: z.string().regex(/^\d{4}$/),
  engineSize: known, market: known, variant: known, language: known,
}).strict();
const applicability = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("exact"), configurationId: ref, revision: fact, dimensions: tuple }).strict(),
  z.object({ kind: z.literal("family"), familyId: ref }).strict(),
  z.object({ kind: z.literal("partial"), dimensions: tuple.partial().refine((v) => Object.keys(v).length > 0) }).strict(),
  z.object({ kind: z.literal("unknown") }).strict(),
  z.object({ kind: z.literal("unsupported") }).strict(),
]);
const identity = z.object({
  profileId: ref, componentTypeId: ref, profileKey: ref, versionNumber: profileVersion,
}).strict();
// Deliberately no registered physical procedure. These are requirements, not approval.
const method = z.object({
  state: z.literal("UNAVAILABLE"),
  methodId: z.object({ state: z.literal("UNAVAILABLE") }).strict(),
  version: z.object({ state: z.literal("UNAVAILABLE") }).strict(),
  propertyId: ref, expectedUnit: profileUnitSchema,
  measurementType: z.enum(measurementTypes), sourceClass: z.enum(measurementTypes),
  inputForm: z.literal("NO_PHYSICAL_INPUT_ADMITTED"),
  applicability,
  evidenceRequirement: z.literal("SCOPED_AUTHENTICATED_EVIDENCE_REQUIRED_NOT_ESTABLISHED"),
  authority: z.literal("NOT_ESTABLISHED"),
  limitations: z.literal("NO_APPROVED_PHYSICAL_PROCEDURE"),
  uncertainty: z.object({ state: z.literal("UNKNOWN") }).strict(),
  timestampSemantics: z.literal("OBSERVED_AND_EFFECTIVE_TIMES_REQUIRED_NOT_ESTABLISHED"),
}).strict();
const schema = z.object({
  contractVersion: z.literal("component-profile-semantics/1"),
  identity,
  familyId: ref, domainId: z.enum(physicalDomains), domainVersion: z.literal("domain/1"),
  subdomain: absenceSchema,
  property: z.object({
    propertyId: ref, kind: z.enum(["physical", "observable", "documentary"]),
    measurable: z.boolean(), unit: profileUnitSchema, method,
    measurementType: z.enum(measurementTypes), sourceClass: z.enum(measurementTypes),
    observation: z.enum(["CLAIM_ONLY", "EXTRACTION_ONLY", "DEVICE_OBSERVATION_ONLY", "DOCUMENTATION_ONLY"]),
    value: absenceSchema,
  }).strict(),
  applicability,
  configurationDependency: z.literal("EXPLICIT_SCOPE_NO_SOURCE_VERSION_SUBSTITUTION"),
  lifecycleRelevance: z.literal("DEFINITION_NOT_INSTANCE_OR_INSTALLATION"),
  capabilities: z.object({
    IS: z.literal("DESCRIBED"), OBSERVED: z.enum(["DESCRIBED", "UNAVAILABLE"]),
    MEASURED: z.literal("UNAVAILABLE"), DOCUMENTED: z.enum(["DESCRIBED", "UNAVAILABLE"]),
    VERIFIED: z.literal("NOT_ESTABLISHED"), AUTHENTICATED: z.literal("NOT_ESTABLISHED"),
    USABLE_HEALTH: z.literal(false),
  }).strict(),
  authority: z.literal("NOT_ESTABLISHED"),
  status: z.literal("UNAPPROVED_REVIEW_ONLY"),
}).strict();
export type ComponentProfile = z.infer<typeof schema>;
export type ProfileApplicability = z.infer<typeof applicability>;

export function parseProfile(value: unknown): ComponentProfile {
  assertProfileData(value);
  const p = schema.parse(value);
  if (!domainDefinitions.some((d) => d.domainId === p.domainId && d.includedComponentFamilies.includes(p.familyId))) {
    throw new Error("FAMILY_DOMAIN_MISMATCH");
  }
  if (p.applicability.kind === "family" && p.applicability.familyId !== p.familyId) throw new Error("FAMILY_SCOPE_MISMATCH");
  const a = p.property;
  if (a.sourceClass !== a.measurementType || a.method.sourceClass !== a.sourceClass ||
      a.method.measurementType !== a.measurementType) throw new Error("SOURCE_METHOD_MISMATCH");
  const observation = a.measurementType === "ai_ocr_extraction" ? "EXTRACTION_ONLY"
    : a.measurementType === "telemetry_device" ? "DEVICE_OBSERVATION_ONLY"
      : a.measurementType === "documented_service" ? "DOCUMENTATION_ONLY" : "CLAIM_ONLY";
  if (a.observation !== observation) throw new Error("OBSERVATION_PROMOTION");
  if (a.method.propertyId !== a.propertyId || serializeResearch(a.unit) !== serializeResearch(a.method.expectedUnit) ||
      serializeResearch(a.method.applicability) !== serializeResearch(p.applicability)) throw new Error("METHOD_SCOPE_MISMATCH");
  if (a.measurable) throw new Error("APPROVED_UNIT_AND_METHOD_REQUIRED");
  return freezeResearch(p);
}
export function canonicalProfile(value: unknown) {
  const profile = parseProfile(value);
  const serialization = serializeResearch(profile);
  const contentHash = `sha256:component-profile-semantics/1:${createHash("sha256").update(serialization, "utf8").digest("hex")}`;
  return freezeResearch({ profile, serialization, contentHash });
}
export function deserializeProfile(value: string) {
  if (typeof value !== "string" || value.length > 65536) throw new Error("PROFILE_SERIALIZATION_BUDGET");
  const result = canonicalProfile(JSON.parse(value));
  // Only canonical interchange is accepted, including rejection of duplicate JSON keys.
  if (result.serialization !== value) throw new Error("NONCANONICAL_PROFILE_SERIALIZATION");
  return result;
}

/** Exact syntax compatibility is never authenticated physical fitment. */
export function profileCompatibility(value: unknown, context: unknown) {
  const p = parseProfile(value);
  assertProfileData(context);
  const c = applicability.parse(context);
  if (p.applicability.kind === "unsupported" || c.kind === "unsupported") return "UNSUPPORTED";
  if (p.applicability.kind !== c.kind) return "SCOPE_MISMATCH";
  if (c.kind === "unknown") return "UNKNOWN";
  if (c.kind === "partial") return "PARTIAL_ONLY";
  if (c.kind === "family") return p.applicability.kind === "family" && p.applicability.familyId === c.familyId
    ? "FAMILY_ONLY" : "SCOPE_MISMATCH";
  if (p.applicability.kind !== "exact") return "SCOPE_MISMATCH";
  if (typeof c.revision !== "string" || typeof p.applicability.revision !== "string") return "REVISION_UNAVAILABLE";
  return serializeResearch(c) === serializeResearch(p.applicability) ? "EXACT_STRUCTURAL_ONLY" : "SCOPE_MISMATCH";
}

const pinSchema = identity.extend({ contentHash: z.string().regex(/^sha256:component-profile-semantics\/1:[a-f0-9]{64}$/) }).strict();
export type ProfilePin = z.infer<typeof pinSchema>;
export function profilePin(value: unknown): ProfilePin {
  const c = canonicalProfile(value);
  return Object.freeze({ ...c.profile.identity, contentHash: c.contentHash });
}
/** Immutable internal collection of overlays, not a new DB/catalog or latest-version lookup. */
export function createProfileRegistry(values: readonly unknown[]) {
  assertProfileData(values);
  if (values.length > 1000) throw new Error("PROFILE_REGISTRY_BUDGET");
  const records = values.map(canonicalProfile);
  const ids = new Set<string>();
  const canonicalIds = new Set<string>();
  for (const c of records) {
    const i = c.profile.identity;
    const key = serializeResearch([i.componentTypeId, i.profileKey, i.versionNumber]);
    if (ids.has(i.profileId) || canonicalIds.has(key)) throw new Error("DUPLICATE_PROFILE_IDENTITY");
    ids.add(i.profileId); canonicalIds.add(key);
  }
  return Object.freeze({
    resolve(value: unknown): ComponentProfile | { state: "UNAVAILABLE" } {
      assertProfileData(value);
      const pin = pinSchema.parse(value);
      const found = records.find((r) => r.profile.identity.profileId === pin.profileId &&
        r.profile.identity.versionNumber === pin.versionNumber &&
        r.profile.identity.componentTypeId === pin.componentTypeId &&
        r.profile.identity.profileKey === pin.profileKey && r.contentHash === pin.contentHash);
      return found ? found.profile : { state: "UNAVAILABLE" };
    },
  });
}