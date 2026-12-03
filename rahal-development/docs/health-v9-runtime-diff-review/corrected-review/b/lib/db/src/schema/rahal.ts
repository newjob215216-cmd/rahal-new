import { createInsertSchema } from "drizzle-zod";
import {
  boolean,
  customType,
  check,
  integer,
  jsonb,
  numeric,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  index,
  bigint,
  foreignKey,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { z } from "zod/v4";

/** Canonical catalog identity. UNKNOWN is explicit and never treated as a wildcard. */
export const motorcycleConfigurationsTable = pgTable("motorcycle_configurations", {
  id: text("id").primaryKey(),
  manufacturer: text("manufacturer").notNull(),
  model: text("model").notNull(),
  modelYear: integer("model_year").notNull(),
  /** Exact identity dimensions. UNKNOWN is a value, never a wildcard. */
  engineSize: text("engine_size").notNull().default("UNKNOWN"),
  variant: text("variant").notNull().default("UNKNOWN"),
  market: text("market").notNull().default("UNKNOWN"),
  language: text("language").notNull().default("UNKNOWN"),
  normalizedKey: text("normalized_key").notNull(),
  supported: boolean("supported").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  uniqueIndex("motorcycle_configurations_normalized_key_unique").on(table.normalizedKey),
  index("motorcycle_configurations_catalog_idx").on(table.manufacturer, table.model, table.modelYear),
  index("motorcycle_configurations_exact_lookup_idx").on(
    table.manufacturer, table.model, table.modelYear, table.engineSize,
    table.variant, table.market, table.language,
  ),
  check("motorcycle_configurations_year_check", sql`${table.modelYear} between 1885 and 2200`),
  check("motorcycle_configurations_identity_check", sql`length(trim(${table.manufacturer})) > 0 and length(trim(${table.model})) > 0 and length(trim(${table.engineSize})) > 0 and length(trim(${table.variant})) > 0 and length(trim(${table.market})) > 0 and length(trim(${table.language})) > 0`),
]);

export const usersTable = pgTable("rahal_users", {
  id: text("id").primaryKey(),
  email: text("email").notNull().unique(),
  displayName: text("display_name"),
  /** Optional public handle. `id` remains the immutable Clerk owner identity. */
  username: text("username"),
  usernameCanonical: text("username_canonical"),
  usernameLastChangedAt: timestamp("username_last_changed_at", { withTimezone: true }),
  usernameChangeWindowStartedAt: timestamp("username_change_window_started_at", { withTimezone: true }),
  usernameChangeWindowCount: integer("username_change_window_count").notNull().default(0),
  preferredLocale: text("preferred_locale").notNull().default("en"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  uniqueIndex("rahal_users_username_canonical_unique").on(table.usernameCanonical),
  check("rahal_users_username_pair_check", sql`${table.username} is null = ${table.usernameCanonical} is null`),
  check("rahal_users_username_change_count_check", sql`${table.usernameChangeWindowCount} >= 0`),
]);

/** Machine-readable catalog provenance.  Imported records are never presented
 * as manufacturer verified, even when the upstream is a government source. */
export const catalogSourcesTable = pgTable("catalog_sources", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  url: text("url").notNull(),
  retrievedAt: timestamp("retrieved_at", { withTimezone: true }).notNull(),
  limitations: text("limitations").notNull(),
  provider: text("provider").notNull().default("NHTSA"),
  sourceVersion: text("source_version"),
  contentChecksum: text("content_checksum"),
  licenseStatus: text("license_status").notNull().default("GOVERNMENT_DATA"),
  status: text("status").notNull().default("IMPORTED"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  uniqueIndex("catalog_sources_url_unique").on(table.url),
  uniqueIndex("catalog_sources_checksum_unique").on(table.contentChecksum),
  check("catalog_sources_status_check", sql`${table.status} in ('IMPORTED','MANUFACTURER_VERIFIED')`),
]);

/** Durable checkpoint for bounded, resumable catalog ingestion. */
export const catalogImportRunsTable = pgTable("catalog_import_runs", {
  id: text("id").primaryKey(),
  sourceId: text("source_id").notNull().references(() => catalogSourcesTable.id, { onDelete: "restrict" }),
  mode: text("mode").notNull().default("prioritized"),
  fromYear: integer("from_year").notNull(),
  toYear: integer("to_year").notNull(),
  status: text("status").notNull().default("RUNNING"),
  requestedTaskCount: integer("requested_task_count").notNull().default(0),
  insertedCount: integer("inserted_count").notNull().default(0),
  skippedCount: integer("skipped_count").notNull().default(0),
  failedTaskCount: integer("failed_task_count").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  finishedAt: timestamp("finished_at", { withTimezone: true }),
}, (table) => [
  index("catalog_import_runs_source_status_idx").on(table.sourceId, table.status),
  check("catalog_import_runs_year_range_check", sql`${table.fromYear} between 1885 and 2200 and ${table.toYear} between ${table.fromYear} and 2200`),
  check("catalog_import_runs_status_check", sql`${table.status} in ('RUNNING', 'COMPLETED', 'FAILED', 'PARTIAL')`),
]);

export const catalogImportTasksTable = pgTable("catalog_import_tasks", {
  id: text("id").primaryKey(),
  runId: text("run_id").notNull().references(() => catalogImportRunsTable.id, { onDelete: "cascade" }),
  makeId: integer("make_id").notNull(),
  makeName: text("make_name").notNull(),
  modelYear: integer("model_year").notNull(),
  status: text("status").notNull().default("PENDING"),
  attempts: integer("attempts").notNull().default(0),
  responseChecksum: text("response_checksum"),
  resultCount: integer("result_count").notNull().default(0),
  insertedCount: integer("inserted_count").notNull().default(0),
  skippedCount: integer("skipped_count").notNull().default(0),
  error: text("error"),
  startedAt: timestamp("started_at", { withTimezone: true }),
  finishedAt: timestamp("finished_at", { withTimezone: true }),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  uniqueIndex("catalog_import_tasks_run_make_year_unique").on(table.runId, table.makeId, table.modelYear),
  index("catalog_import_tasks_run_status_idx").on(table.runId, table.status),
  check("catalog_import_tasks_status_check", sql`${table.status} in ('PENDING', 'RUNNING', 'SUCCEEDED', 'FAILED')`),
  check("catalog_import_tasks_year_check", sql`${table.modelYear} between 1885 and 2200`),
]);

export const motorcycleConfigurationSourcesTable = pgTable("motorcycle_configuration_sources", {
  configurationId: text("configuration_id").notNull().references(() => motorcycleConfigurationsTable.id, { onDelete: "cascade" }),
  sourceId: text("source_id").notNull().references(() => catalogSourcesTable.id, { onDelete: "restrict" }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  uniqueIndex("motorcycle_configuration_sources_unique").on(table.configurationId, table.sourceId),
]);

export const motorcycleConfigurationSpecsTable = pgTable("motorcycle_configuration_specs", {
  configurationId: text("configuration_id").primaryKey().references(() => motorcycleConfigurationsTable.id, { onDelete: "cascade" }),
  specs: jsonb("specs").notNull().default({}),
  verificationStatus: text("verification_status").notNull().default("IMPORTED"),
  sourceId: text("source_id").references(() => catalogSourcesTable.id, { onDelete: "restrict" }),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  check("motorcycle_configuration_specs_status_check", sql`${table.verificationStatus} in ('IMPORTED','MANUFACTURER_VERIFIED','UNAVAILABLE')`),
]);

export const motorcycleConfigurationImagesTable = pgTable("motorcycle_configuration_images", {
  configurationId: text("configuration_id").primaryKey().references(() => motorcycleConfigurationsTable.id, { onDelete: "cascade" }),
  imageUrl: text("image_url"),
  licenseStatus: text("license_status").notNull().default("UNAVAILABLE"),
  sourceUrl: text("source_url"),
  sourceId: text("source_id").references(() => catalogSourcesTable.id, { onDelete: "restrict" }),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  check("motorcycle_configuration_images_license_check", sql`${table.licenseStatus} in ('LICENSED','UNAVAILABLE','UNKNOWN')`),
  check("motorcycle_configuration_images_url_check", sql`${table.imageUrl} is null or ${table.imageUrl} ~ '^https?://'`),
]);

export const motorcyclesTable = pgTable("motorcycles", {
  id: text("id").primaryKey(),
  ownerId: text("owner_id").notNull().references(() => usersTable.id),
  manufacturer: text("manufacturer").notNull(),
  model: text("model").notNull(),
  modelYear: integer("model_year").notNull(),
  configurationId: text("configuration_id").references(() => motorcycleConfigurationsTable.id, { onDelete: "set null" }),
  identityType: text("identity_type").notNull().default("LEGACY_FREEFORM"),
  engineSize: text("engine_size"),
  currentMileage: numeric("current_mileage", { precision: 10, scale: 3 }).notNull().default("0"),
  nickname: text("nickname"),
  color: text("color"),
  description: text("description"),
  plateNumber: text("plate_number"),
  vin: text("vin"),
  imageUrl: text("image_url"),
  /** Permanent, public-safe motorcycle identity. This is distinct from the internal sync key. */
  rahalMotorcycleId: text("rahal_motorcycle_id").notNull(),
  status: text("status").notNull().default("ready"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  /** Server-authoritative optimistic concurrency revision. */
  revision: integer("revision").notNull().default(1),
  /**
   * Billing never deletes or transfers a motorcycle.  This nullable value is
   * assigned by the Phase 14 capacity reconciler and makes the distinction
   * between permanent and subscription-only access durable.
   */
  garageAccessType: text("garage_access_type"),
  /** Durable tombstone; rows are retained so stale clients cannot resurrect them. */
  deletedAt: timestamp("deleted_at", { withTimezone: true }),
  /** User-deletion recovery deadline. Subscription state never changes this. */
  purgeAt: timestamp("purge_at", { withTimezone: true }),
}, (table) => [
  index("motorcycles_owner_idx").on(table.ownerId),
  uniqueIndex("motorcycles_rahal_motorcycle_id_unique").on(table.rahalMotorcycleId),
  check("motorcycles_rahal_motorcycle_id_format_check", sql`${table.rahalMotorcycleId} ~ '^RAHAL-MC-[A-F0-9]{32}$'`),
  check("motorcycles_garage_access_type_check", sql`${table.garageAccessType} is null or ${table.garageAccessType} in ('OWNED', 'SUBSCRIPTION_ONLY')`),
  check("motorcycles_identity_type_check", sql`${table.identityType} in ('CATALOG', 'LEGACY_FREEFORM')`),
]);

/**
 * Server-authoritative ownership ledger. Motorcycle identity remains stable
 * while the current owner row changes into an immutable historical row.
 */
export const motorcycleOwnershipsTable = pgTable("motorcycle_ownerships", {
  id: text("id").primaryKey(),
  motorcycleId: text("motorcycle_id").notNull().references(() => motorcyclesTable.id),
  ownerId: text("owner_id").notNull().references(() => usersTable.id),
  status: text("status").notNull().default("CURRENT"),
  startedAt: timestamp("started_at", { withTimezone: true }).notNull().defaultNow(),
  endedAt: timestamp("ended_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  uniqueIndex("motorcycle_ownerships_one_current_unique").on(table.motorcycleId).where(sql`${table.status} = 'CURRENT'`),
  uniqueIndex("motorcycle_ownerships_id_motorcycle_unique").on(table.id, table.motorcycleId),
  index("motorcycle_ownerships_owner_idx").on(table.ownerId, table.status),
  check("motorcycle_ownerships_status_check", sql`${table.status} in ('CURRENT', 'HISTORICAL')`),
  check("motorcycle_ownerships_dates_check", sql`${table.endedAt} is null or ${table.endedAt} >= ${table.startedAt}`),
]);

/** A one-time transfer authorization. Only its SHA-256 digest is persisted. */
export const motorcycleTransferCredentialsTable = pgTable("motorcycle_transfer_credentials", {
  id: text("id").primaryKey(),
  motorcycleId: text("motorcycle_id").notNull().references(() => motorcyclesTable.id),
  issuingOwnerId: text("issuing_owner_id").notNull().references(() => usersTable.id),
  credentialHash: text("credential_hash").notNull(),
  status: text("status").notNull().default("ACTIVE"),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  usedAt: timestamp("used_at", { withTimezone: true }),
  revokedAt: timestamp("revoked_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  uniqueIndex("motorcycle_transfer_credentials_hash_unique").on(table.credentialHash),
  uniqueIndex("motorcycle_transfer_credentials_one_active_unique").on(table.motorcycleId).where(sql`${table.status} = 'ACTIVE'`),
  index("motorcycle_transfer_credentials_motorcycle_idx").on(table.motorcycleId, table.status),
  check("motorcycle_transfer_credentials_status_check", sql`${table.status} in ('ACTIVE', 'USED', 'REVOKED', 'EXPIRED')`),
  check("motorcycle_transfer_credentials_dates_check", sql`${table.expiresAt} > ${table.createdAt}`),
]);

/**
 * Global, owner-independent reservation ledger. Rows are intentionally not
 * related to a user or motorcycle so a retired identity can never be reused.
 */
export const motorcycleIdentityReservationsTable = pgTable("motorcycle_identity_reservations", {
  rahalMotorcycleId: text("rahal_motorcycle_id").primaryKey(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  check("motorcycle_identity_reservations_format_check", sql`${table.rahalMotorcycleId} ~ '^RAHAL-MC-[A-F0-9]{32}$'`),
]);

/** Owner-scoped aliases let a legacy device key resolve to its canonical motorcycle. */
export const motorcycleLegacyIdMappingsTable = pgTable("motorcycle_legacy_id_mappings", {
  ownerId: text("owner_id").notNull().references(() => usersTable.id),
  legacyId: text("legacy_id").notNull(),
  motorcycleId: text("motorcycle_id").notNull().references(() => motorcyclesTable.id),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  uniqueIndex("motorcycle_legacy_id_mappings_owner_legacy_unique").on(table.ownerId, table.legacyId),
  index("motorcycle_legacy_id_mappings_motorcycle_idx").on(table.motorcycleId),
]);

export const syncOperationsTable = pgTable("sync_operations", {
  ownerId: text("owner_id").notNull().references(() => usersTable.id),
  operationId: text("operation_id").notNull(),
  requestHash: text("request_hash").notNull(),
  status: text("status").notNull().default("applied"),
  response: jsonb("response").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  uniqueIndex("sync_operations_owner_operation_unique").on(table.ownerId, table.operationId),
  index("sync_operations_owner_idx").on(table.ownerId, table.createdAt),
]);

export const syncChangesTable = pgTable("sync_changes", {
  cursor: bigint("cursor", { mode: "number" }).generatedAlwaysAsIdentity().primaryKey(),
  ownerId: text("owner_id").notNull().references(() => usersTable.id),
  entityType: text("entity_type").notNull(),
  entityId: text("entity_id").notNull(),
  operation: text("operation").notNull(),
  revision: integer("revision").notNull(),
  payload: jsonb("payload"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  index("sync_changes_owner_cursor_idx").on(table.ownerId, table.cursor),
  index("sync_changes_owner_entity_idx").on(table.ownerId, table.entityType, table.entityId),
]);

export const syncEntitiesTable = pgTable("sync_entities", {
  ownerId: text("owner_id").notNull().references(() => usersTable.id),
  entityType: text("entity_type").notNull(),
  entityId: text("entity_id").notNull(),
  revision: integer("revision").notNull().default(1),
  clearEpoch: integer("clear_epoch").notNull().default(0),
  deletedAt: timestamp("deleted_at", { withTimezone: true }),
  payload: jsonb("payload"),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  uniqueIndex("sync_entities_owner_type_id_unique").on(table.ownerId, table.entityType, table.entityId),
  index("sync_entities_owner_idx").on(table.ownerId, table.entityType),
]);

export const syncOwnerStateTable = pgTable("sync_owner_state", {
  ownerId: text("owner_id").primaryKey().references(() => usersTable.id),
  clearEpoch: integer("clear_epoch").notNull().default(0),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

/** One owner-independent profile for one exact catalog configuration. */
export const motorcycleKnowledgeProfilesTable = pgTable("motorcycle_knowledge_profiles", {
  id: text("id").primaryKey(),
  configurationId: text("configuration_id").notNull().references(() => motorcycleConfigurationsTable.id, { onDelete: "cascade" }),
  status: text("status").notNull().default("PENDING"),
  profileVersion: integer("profile_version").notNull().default(1),
  verifiedAt: timestamp("verified_at", { withTimezone: true }),
  facts: jsonb("facts").notNull().default({}),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  uniqueIndex("motorcycle_knowledge_profiles_configuration_unique").on(table.configurationId),
  check("motorcycle_knowledge_profiles_status_check", sql`${table.status} in ('PENDING', 'VERIFIED', 'STALE', 'NOT_YET_SUPPORTED')`),
]);

export const motorcycleKnowledgeProfileSourcesTable = pgTable("motorcycle_knowledge_profile_sources", {
  profileId: text("profile_id").notNull().references(() => motorcycleKnowledgeProfilesTable.id, { onDelete: "cascade" }),
  sourceId: text("source_id").notNull().references(() => motorcycleSourcesTable.id, { onDelete: "restrict" }),
  applicability: jsonb("applicability").notNull().default({}),
  isPrimary: boolean("is_primary").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  uniqueIndex("motorcycle_knowledge_profile_sources_unique").on(table.profileId, table.sourceId),
]);

export const motorcycleKnowledgeAggregatesTable = pgTable("motorcycle_knowledge_aggregates", {
  id: text("id").primaryKey(),
  configurationId: text("configuration_id").notNull().references(() => motorcycleConfigurationsTable.id, { onDelete: "cascade" }),
  aggregateType: text("aggregate_type").notNull(),
  sampleSize: integer("sample_size").notNull(),
  payload: jsonb("payload").notNull().default({}),
  suppressed: boolean("suppressed").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  index("motorcycle_knowledge_aggregates_configuration_idx").on(table.configurationId, table.aggregateType),
  check("motorcycle_knowledge_aggregates_sample_check", sql`${table.sampleSize} >= 0`),
  check("motorcycle_knowledge_aggregates_suppression_check", sql`${table.suppressed} = true or ${table.sampleSize} >= 5`),
]);

export const motorcycleSourcesTable = pgTable("motorcycle_sources", {
  id: text("id").primaryKey(),
  motorcycleId: text("motorcycle_id").references(() => motorcyclesTable.id),
  sourceType: text("source_type").notNull(),
  title: text("title").notNull(),
  url: text("url"),
  documentUrl: text("document_url"),
  /** Applicability is intentionally denormalized from the motorcycle identity for citation/filtering. */
  manufacturer: text("manufacturer").notNull(),
  model: text("model").notNull(),
  modelYear: integer("model_year"),
  engineSize: text("engine_size"),
  variant: text("variant"),
  market: text("market").notNull().default("UNKNOWN"),
  language: text("language").notNull().default("UNKNOWN"),
  documentIdentifier: text("document_identifier"),
  publicationDate: timestamp("publication_date", { withTimezone: true }),
  retrievedAt: timestamp("retrieved_at", { withTimezone: true }).notNull().defaultNow(),
  provenanceType: text("provenance_type").notNull().default("UNKNOWN"),
  legalUse: text("legal_use").notNull().default("UNKNOWN"),
  contentChecksum: text("content_checksum"),
  checksumAlgorithm: text("checksum_algorithm").notNull().default("SHA256"),
  status: text("status").notNull().default("ACTIVE"),
  verificationState: text("verification_state").notNull().default("UNVERIFIED"),
  isVerified: boolean("is_verified").notNull().default(false),
  verifiedAt: timestamp("verified_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  index("motorcycle_sources_applicability_idx").on(table.manufacturer, table.model, table.modelYear, table.market, table.variant),
  index("motorcycle_sources_status_idx").on(table.status, table.verificationState),
  uniqueIndex("motorcycle_sources_manufacturer_checksum_unique").on(table.manufacturer, table.contentChecksum),
  check("motorcycle_sources_model_year_check", sql`${table.modelYear} is null or ${table.modelYear} between 1885 and 2200`),
  check("motorcycle_sources_identity_text_check", sql`length(trim(${table.manufacturer})) > 0 and length(trim(${table.model})) > 0 and length(trim(${table.language})) > 0`),
  check("motorcycle_sources_url_check", sql`${table.url} is null or ${table.url} ~ '^https?://'`),
  check("motorcycle_sources_document_url_check", sql`${table.documentUrl} is null or ${table.documentUrl} ~ '^https?://'`),
  check("motorcycle_sources_url_provenance_check", sql`${table.provenanceType} <> 'URL_RETRIEVED' or ${table.url} is not null or ${table.documentUrl} is not null`),
  check("motorcycle_sources_checksum_check", sql`${table.contentChecksum} is null or ${table.contentChecksum} ~ '^[A-Fa-f0-9]{64}$'`),
  check("motorcycle_sources_source_status_check", sql`${table.status} in ('ACTIVE', 'SUPERSEDED', 'RETIRED')`),
  check("motorcycle_sources_source_type_check", sql`${table.sourceType} in ('OWNER_MANUAL', 'SERVICE_MANUAL', 'OFFICIAL_CATALOG', 'OFFICIAL_SPECIFICATION', 'OFFICIAL_SERVICE_DOCUMENT', 'OFFICIAL_WEB_PAGE', 'UNKNOWN')`),
  check("motorcycle_sources_provenance_type_check", sql`${table.provenanceType} in ('URL_RETRIEVED', 'MANUAL_UPLOAD', 'MANUFACTURER_PORTAL', 'LEGACY_IMPORT', 'UNKNOWN')`),
  check("motorcycle_sources_verification_state_check", sql`${table.verificationState} in ('UNVERIFIED', 'VERIFIED', 'OFFICIAL_SOURCE', 'MANUALLY_VERIFIED', 'SYSTEM_EXTRACTED')`),
  check("motorcycle_sources_verified_consistency_check", sql`${table.isVerified} = false or ${table.verificationState} in ('VERIFIED', 'OFFICIAL_SOURCE', 'MANUALLY_VERIFIED')`),
]);

export const manufacturerSourceVersionsTable = pgTable("manufacturer_source_versions", {
  id: text("id").primaryKey(),
  sourceId: text("source_id").notNull().references(() => motorcycleSourcesTable.id),
  /** Immutable metadata snapshot; never rely on the mutable source row for citations. */
  sourceType: text("source_type").notNull().default("UNKNOWN"),
  title: text("title").notNull().default("Untitled source"),
  url: text("url"),
  documentUrl: text("document_url"),
  manufacturer: text("manufacturer").notNull().default("UNKNOWN"),
  model: text("model").notNull().default("UNKNOWN"),
  modelYear: integer("model_year"),
  engineSize: text("engine_size").notNull().default("UNKNOWN"),
  variant: text("variant").notNull().default("UNKNOWN"),
  market: text("market").notNull().default("UNKNOWN"),
  language: text("language").notNull().default("UNKNOWN"),
  documentIdentifier: text("document_identifier"),
  provenanceType: text("provenance_type").notNull().default("UNKNOWN"),
  legalUse: text("legal_use").notNull().default("UNKNOWN"),
  sourceVersion: text("source_version"),
  versionNumber: integer("version_number").notNull(),
  contentChecksum: text("content_checksum").notNull(),
  checksumAlgorithm: text("checksum_algorithm").notNull().default("SHA256"),
  retrievedAt: timestamp("retrieved_at", { withTimezone: true }).notNull().defaultNow(),
  effectiveAt: timestamp("effective_at", { withTimezone: true }),
  supersededAt: timestamp("superseded_at", { withTimezone: true }),
  publicationDate: timestamp("publication_date", { withTimezone: true }),
  storageKey: text("storage_key"),
  contentSizeBytes: bigint("content_size_bytes", { mode: "number" }),
  status: text("status").notNull().default("ACTIVE"),
  verificationState: text("verification_state").notNull().default("UNVERIFIED"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  uniqueIndex("manufacturer_source_versions_source_number_unique").on(table.sourceId, table.versionNumber),
  uniqueIndex("manufacturer_source_versions_source_checksum_unique").on(table.sourceId, table.contentChecksum),
  index("manufacturer_source_versions_source_status_idx").on(table.sourceId, table.status),
  check("manufacturer_source_versions_number_check", sql`${table.versionNumber} > 0`),
  check("manufacturer_source_versions_checksum_check", sql`${table.contentChecksum} ~ '^[A-Fa-f0-9]{64}$'`),
  check("manufacturer_source_versions_checksum_algorithm_check", sql`${table.checksumAlgorithm} = 'SHA256'`),
  check("manufacturer_source_versions_content_size_check", sql`${table.contentSizeBytes} is null or ${table.contentSizeBytes} >= 0`),
  check("manufacturer_source_versions_status_check", sql`${table.status} in ('ACTIVE', 'SUPERSEDED', 'RETIRED')`),
  check("manufacturer_source_versions_verification_state_check", sql`${table.verificationState} in ('UNVERIFIED', 'VERIFIED', 'OFFICIAL_SOURCE', 'MANUALLY_VERIFIED', 'SYSTEM_EXTRACTED')`),
  check("manufacturer_source_versions_dates_check", sql`${table.supersededAt} is null or ${table.effectiveAt} is null or ${table.supersededAt} >= ${table.effectiveAt}`),
  check("manufacturer_source_versions_snapshot_year_check", sql`${table.modelYear} is null or ${table.modelYear} between 1885 and 2200`),
]);

export const manufacturerExtractedChunksTable = pgTable("manufacturer_extracted_chunks", {
  id: text("id").primaryKey(),
  sourceVersionId: text("source_version_id").notNull().references(() => manufacturerSourceVersionsTable.id),
  chunkIndex: integer("chunk_index").notNull(),
  text: text("text").notNull(),
  heading: text("heading"),
  pageNumber: integer("page_number"),
  startOffset: integer("start_offset"),
  endOffset: integer("end_offset"),
  verificationState: text("verification_state").notNull().default("SYSTEM_EXTRACTED"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  uniqueIndex("manufacturer_extracted_chunks_version_index_unique").on(table.sourceVersionId, table.chunkIndex),
  index("manufacturer_extracted_chunks_version_page_idx").on(table.sourceVersionId, table.pageNumber),
  check("manufacturer_extracted_chunks_index_check", sql`${table.chunkIndex} >= 0`),
  check("manufacturer_extracted_chunks_page_check", sql`${table.pageNumber} is null or ${table.pageNumber} > 0`),
  check("manufacturer_extracted_chunks_offsets_check", sql`${table.startOffset} is null or ${table.endOffset} is null or (${table.startOffset} >= 0 and ${table.endOffset} >= ${table.startOffset})`),
  check("manufacturer_extracted_chunks_verification_state_check", sql`${table.verificationState} in ('UNVERIFIED', 'VERIFIED', 'OFFICIAL_SOURCE', 'MANUALLY_VERIFIED', 'SYSTEM_EXTRACTED')`),
]);

export const manufacturerFactsTable = pgTable("manufacturer_facts", {
  id: text("id").primaryKey(),
  sourceId: text("source_id").notNull().references(() => motorcycleSourcesTable.id),
  sourceVersionId: text("source_version_id").notNull().references(() => manufacturerSourceVersionsTable.id),
  sourceChunkId: text("source_chunk_id").references(() => manufacturerExtractedChunksTable.id),
  factType: text("fact_type").notNull(),
  applicability: jsonb("applicability").notNull(),
  valueText: text("value_text"),
  valueNumeric: numeric("value_numeric", { precision: 20, scale: 8 }),
  valueJson: jsonb("value_json"),
  unit: text("unit"),
  sourceExcerpt: text("source_excerpt"),
  confidence: numeric("confidence", { precision: 5, scale: 4 }),
  verificationState: text("verification_state").notNull().default("UNVERIFIED"),
  evidenceLayer: text("evidence_layer").notNull().default("GENERAL"),
  /** Separated from verification: absence is represented explicitly, not as a guessed fact. */
  evidenceLevel: text("evidence_level").notNull().default("INSUFFICIENT_EVIDENCE"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  index("manufacturer_facts_applicability_idx").on(table.factType, table.sourceId),
  index("manufacturer_facts_source_version_idx").on(table.sourceVersionId),
  check("manufacturer_facts_value_check", sql`${table.valueText} is not null or ${table.valueNumeric} is not null or ${table.valueJson} is not null`),
  check("manufacturer_facts_applicability_object_check", sql`jsonb_typeof(${table.applicability}) = 'object' and ${table.applicability} ? 'manufacturer' and ${table.applicability} ? 'model' and ${table.applicability} ? 'modelYear' and ${table.applicability} ? 'engineSize' and ${table.applicability} ? 'variant' and ${table.applicability} ? 'market' and ${table.applicability} ? 'language'`),
  check("manufacturer_facts_confidence_check", sql`${table.confidence} is null or (${table.confidence} >= 0 and ${table.confidence} <= 1)`),
  check("manufacturer_facts_verification_state_check", sql`${table.verificationState} in ('UNVERIFIED', 'VERIFIED', 'OFFICIAL_SOURCE', 'MANUALLY_VERIFIED', 'SYSTEM_EXTRACTED')`),
  check("manufacturer_facts_evidence_layer_check", sql`${table.evidenceLayer} in ('MANUFACTURER_PRIMARY','MANUFACTURER_SECONDARY','DOCUMENTARY','WORKSHOP_VERIFIED','DERIVED','GENERAL','INSUFFICIENT_EVIDENCE')`),
  check("manufacturer_facts_evidence_level_check", sql`${table.evidenceLevel} in ('MANUFACTURER_PRIMARY','MANUFACTURER_SECONDARY','DOCUMENTARY','WORKSHOP_VERIFIED','DERIVED','GENERAL','INSUFFICIENT_EVIDENCE')`),
  check("manufacturer_facts_evidence_columns_match_check", sql`${table.evidenceLayer} = ${table.evidenceLevel}`),
]);

export const manufacturerFactConflictsTable = pgTable("manufacturer_fact_conflicts", {
  id: text("id").primaryKey(),
  factId: text("fact_id").notNull().references(() => manufacturerFactsTable.id),
  conflictingFactId: text("conflicting_fact_id").notNull().references(() => manufacturerFactsTable.id),
  conflictType: text("conflict_type").notNull().default("VALUE_DISAGREEMENT"),
  status: text("status").notNull().default("OPEN"),
  resolutionFactId: text("resolution_fact_id").references(() => manufacturerFactsTable.id),
  rationale: text("rationale"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  resolvedAt: timestamp("resolved_at", { withTimezone: true }),
}, (table) => [
  uniqueIndex("manufacturer_fact_conflicts_pair_unique").on(table.factId, table.conflictingFactId),
  index("manufacturer_fact_conflicts_status_idx").on(table.status),
  check("manufacturer_fact_conflicts_distinct_check", sql`${table.factId} <> ${table.conflictingFactId}`),
  check("manufacturer_fact_conflicts_type_check", sql`${table.conflictType} in ('VALUE_DISAGREEMENT', 'APPLICABILITY_DISAGREEMENT', 'VERSION_DISAGREEMENT')`),
  check("manufacturer_fact_conflicts_status_check", sql`${table.status} in ('OPEN', 'ACKNOWLEDGED', 'RESOLVED')`),
]);

export const aiConversationsTable = pgTable("ai_conversations", {
  id: text("id").primaryKey(),
  ownerId: text("owner_id").notNull().references(() => usersTable.id),
  motorcycleId: text("motorcycle_id").references(() => motorcyclesTable.id, { onDelete: "cascade" }),
  motorcycleContext: jsonb("motorcycle_context").notNull(),
  locale: text("locale").notNull().default("en"),
  title: text("title"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const aiMessagesTable = pgTable("ai_messages", {
  id: text("id").primaryKey(),
  conversationId: text("conversation_id").notNull().references(() => aiConversationsTable.id),
  role: text("role").notNull(),
  content: text("content").notNull(),
  confidence: text("confidence"),
  sources: jsonb("sources").$type<Array<{ title: string; url?: string }>>(),
  knowledgeStatus: text("knowledge_status"),
  evidence: jsonb("evidence"),
  conflicts: jsonb("conflicts"),
  groundingAuditId: text("grounding_audit_id").references(() => aiGroundingAuditsTable.id, { onDelete: "set null" }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

/**
 * A compact, privacy-preserving grounding receipt.  The receipt intentionally
 * stores identifiers and result metadata, not prompts, model output, secrets,
 * or private conversation text.  `retentionUntil` is the enforcement hook for
 * the documented operational retention policy.
 */
export const aiGroundingAuditsTable = pgTable("ai_grounding_audits", {
  id: text("id").primaryKey(),
  correlationId: text("correlation_id").notNull().unique(),
  ownerId: text("owner_id").references(() => usersTable.id, { onDelete: "set null" }),
  motorcycleId: text("motorcycle_id").references(() => motorcyclesTable.id, { onDelete: "set null" }),
  conversationId: text("conversation_id").references(() => aiConversationsTable.id, { onDelete: "set null" }),
  applicabilitySnapshot: jsonb("applicability_snapshot").notNull(),
  evidenceReferences: jsonb("evidence_references").notNull(),
  provider: text("provider").notNull(),
  model: text("model").notNull(),
  confidence: text("confidence").notNull(),
  knowledgeStatus: text("knowledge_status").notNull(),
  resultMetadata: jsonb("result_metadata").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  retentionUntil: timestamp("retention_until", { withTimezone: true }).notNull(),
}, (table) => [
  index("ai_grounding_audits_owner_created_idx").on(table.ownerId, table.createdAt),
  index("ai_grounding_audits_retention_idx").on(table.retentionUntil),
  index("ai_grounding_audits_motorcycle_created_idx").on(table.motorcycleId, table.createdAt),
  check("ai_grounding_audits_confidence_check", sql`${table.confidence} in ('HIGH', 'MEDIUM', 'LOW', 'INSUFFICIENT')`),
  check("ai_grounding_audits_status_check", sql`${table.knowledgeStatus} in ('MANUFACTURER_VERIFIED', 'MANUFACTURER_SUPPORTED', 'GENERAL_KNOWLEDGE', 'USER_REPORTED', 'MIXED_EVIDENCE', 'INSUFFICIENT_EVIDENCE')`),
  check("ai_grounding_audits_applicability_object_check", sql`jsonb_typeof(${table.applicabilitySnapshot}) = 'object' and ${table.applicabilitySnapshot} ? 'manufacturer' and ${table.applicabilitySnapshot} ? 'model' and ${table.applicabilitySnapshot} ? 'modelYear' and ${table.applicabilitySnapshot} ? 'engineSize' and ${table.applicabilitySnapshot} ? 'variant' and ${table.applicabilitySnapshot} ? 'market' and ${table.applicabilitySnapshot} ? 'language'`),
  check("ai_grounding_audits_evidence_array_check", sql`jsonb_typeof(${table.evidenceReferences}) = 'array'`),
  check("ai_grounding_audits_result_metadata_object_check", sql`jsonb_typeof(${table.resultMetadata}) = 'object'`),
  check("ai_grounding_audits_retention_check", sql`${table.retentionUntil} > ${table.createdAt}`),
]);

/**
 * Phase 15 server-authoritative AI credit ledger.  The account row is locked
 * while reservations are made; balances are never accepted from a client.
 * `reserved` is included in the same row so concurrent requests cannot spend
 * the same credit.
 */
export const aiCreditAccountsTable = pgTable("ai_credit_accounts", {
  retainedCeiling: integer("retained_ceiling").notNull().default(0),
  cycleAllowance: integer("cycle_allowance").notNull().default(0),
  id: text("id").primaryKey(),
  userId: text("user_id").notNull().references(() => usersTable.id, { onDelete: "cascade" }),
  plan: text("plan").notNull().default("FREE"),
  periodStartedAt: timestamp("period_started_at", { withTimezone: true }).notNull(),
  periodEndsAt: timestamp("period_ends_at", { withTimezone: true }).notNull(),
  allowance: integer("allowance").notNull().default(30),
  /** Maximum available balance for the current Silver/Gold presentation. */
  cap: integer("cap").notNull().default(40),
  grantTotal: integer("grant_total").notNull().default(30),
  balance: integer("balance").notNull().default(0),
  reserved: integer("reserved").notNull().default(0),
  welcomeGranted: boolean("welcome_granted").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  uniqueIndex("ai_credit_accounts_user_unique").on(table.userId),
  check("ai_credit_accounts_plan_check", sql`${table.plan} in ('FREE', 'PLUS')`),
  check("ai_credit_accounts_allowance_check", sql`${table.allowance} in (30, 130) or (${table.userId} = 'dev_local_tester' and ${table.allowance} = 500)`),
  check("ai_credit_accounts_cap_check", sql`${table.cap} in (40, 140) or (${table.userId} = 'dev_local_tester' and ${table.cap} = 500)`),
  check("ai_credit_accounts_plan_cap_check", sql`(${table.plan} = 'FREE' and ${table.cap} = 40) or (${table.plan} = 'PLUS' and ${table.cap} = 140) or (${table.userId} = 'dev_local_tester' and ${table.plan} = 'FREE' and ${table.cap} = 500)`),
  check("ai_credit_accounts_grant_total_check", sql`${table.grantTotal} >= 0`),
  check("ai_credit_retained_check", sql`${table.retainedCeiling} >= 0 and ${table.cycleAllowance} >= 0`),
  check("ai_credit_accounts_balance_check", sql`${table.balance} >= 0 and ${table.balance} + ${table.reserved} <= greatest(${table.cap}, ${table.retainedCeiling})`),
  check("ai_credit_accounts_reserved_check", sql`${table.reserved} >= 0`),
  check("ai_credit_accounts_period_check", sql`${table.periodEndsAt} > ${table.periodStartedAt}`),
]);

export const aiCreditCostsTable = pgTable("ai_credit_costs", {
  operation: text("operation").primaryKey(),
  cost: integer("cost").notNull(),
  enabled: boolean("enabled").notNull().default(true),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  check("ai_credit_costs_cost_check", sql`${table.cost} > 0 and ${table.cost} <= 100`),
]);

export const aiCreditOperationsTable = pgTable("ai_credit_operations", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull().references(() => usersTable.id, { onDelete: "cascade" }),
  requestId: text("request_id").notNull(),
  requestHash: text("request_hash").notNull().default(""),
  operation: text("operation").notNull(),
  cost: integer("cost").notNull(),
  status: text("status").notNull().default("RESERVED"),
  motorcycleId: text("motorcycle_id").references(() => motorcyclesTable.id, { onDelete: "set null" }),
  conversationId: text("conversation_id").references(() => aiConversationsTable.id, { onDelete: "set null" }),
  response: jsonb("response"),
  errorCode: text("error_code"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  committedAt: timestamp("committed_at", { withTimezone: true }),
  refundedAt: timestamp("refunded_at", { withTimezone: true }),
}, (table) => [
  uniqueIndex("ai_credit_operations_user_request_unique").on(table.userId, table.requestId),
  index("ai_credit_operations_user_created_idx").on(table.userId, table.createdAt),
  check("ai_credit_operations_cost_check", sql`${table.cost} > 0`),
  check("ai_credit_operations_status_check", sql`${table.status} in ('RESERVED', 'COMMITTED', 'REFUNDED')`),
]);

export const aiCreditLedgerTable = pgTable("ai_credit_ledger", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull().references(() => usersTable.id, { onDelete: "cascade" }),
  operationId: text("operation_id").references(() => aiCreditOperationsTable.id, { onDelete: "set null" }),
  entryType: text("entry_type").notNull(),
  amount: integer("amount").notNull(),
  balanceAfter: integer("balance_after").notNull(),
  metadata: jsonb("metadata").notNull().default({}),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  index("ai_credit_ledger_user_created_idx").on(table.userId, table.createdAt),
  check("ai_credit_ledger_entry_type_check", sql`${table.entryType} in ('PERIOD_GRANT', 'WELCOME_GRANT', 'RESERVE', 'COMMIT', 'REFUND')`),
  check("ai_credit_ledger_balance_check", sql`${table.balanceAfter} >= 0`),
]);

/**
 * Media requests contain only private object references and bounded
 * observations. Raw media remains in the existing owner-locked object store.
 */
export const aiMediaRequestsTable = pgTable("ai_media_requests", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull().references(() => usersTable.id, { onDelete: "cascade" }),
  motorcycleId: text("motorcycle_id").notNull().references(() => motorcyclesTable.id, { onDelete: "cascade" }),
  requestId: text("request_id").notNull(),
  mediaType: text("media_type").notNull(),
  requestHash: text("request_hash").notNull().default(""),
  objectPath: text("object_path"),
  status: text("status").notNull().default("UNAVAILABLE"),
  cleanupStatus: text("cleanup_status").notNull().default("NOT_REQUIRED"),
  cleanupAttempts: integer("cleanup_attempts").notNull().default(0),
  cleanupNextAt: timestamp("cleanup_next_at", { withTimezone: true }),
  cleanupLastAttemptAt: timestamp("cleanup_last_attempt_at", { withTimezone: true }),
  result: jsonb("result"),
  errorCode: text("error_code"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  completedAt: timestamp("completed_at", { withTimezone: true }),
}, (table) => [
  uniqueIndex("ai_media_requests_user_request_unique").on(table.userId, table.requestId),
  index("ai_media_requests_owner_motorcycle_idx").on(table.userId, table.motorcycleId, table.createdAt),
  check("ai_media_requests_type_check", sql`${table.mediaType} in ('IMAGE', 'DOCUMENT', 'SOUND', 'VOICE')`),
  check("ai_media_requests_status_check", sql`${table.status} in ('PENDING', 'COMPLETED', 'FAILED', 'UNAVAILABLE')`),
  check("ai_media_requests_cleanup_status_check", sql`${table.cleanupStatus} in ('NOT_REQUIRED', 'SCHEDULED', 'COMPLETED', 'FAILED')`),
]);

export const aiReceiptProposalsTable = pgTable("ai_receipt_proposals", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull().references(() => usersTable.id, { onDelete: "cascade" }),
  motorcycleId: text("motorcycle_id").notNull().references(() => motorcyclesTable.id, { onDelete: "cascade" }),
  requestId: text("request_id").notNull(),
  requestHash: text("request_hash").notNull(),
  objectPath: text("object_path").notNull(),
  expectedRevision: integer("expected_revision").notNull(),
  creditOperationId: text("credit_operation_id").references(() => aiCreditOperationsTable.id, { onDelete: "set null" }),
  status: text("status").notNull().default("PENDING"),
  ocrData: jsonb("ocr_data").notNull(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  uniqueIndex("ai_receipt_proposals_user_request_unique").on(table.userId, table.requestId),
  index("ai_receipt_proposals_owner_status_idx").on(table.userId, table.status, table.expiresAt),
  check("ai_receipt_proposals_status_check", sql`${table.status} in ('PROCESSING', 'PENDING', 'COMMITTED', 'CANCELLED', 'EXPIRED', 'FAILED')`),
]);

export const maintenanceSchedulesTable = pgTable("maintenance_schedules", {
  id: text("id").primaryKey(),
  motorcycleId: text("motorcycle_id").notNull().references(() => motorcyclesTable.id),
  name: text("name").notNull(),
  mileageInterval: integer("mileage_interval"),
  timeIntervalDays: integer("time_interval_days"),
  lastCompletedMileage: integer("last_completed_mileage"),
  lastCompletedAt: timestamp("last_completed_at", { withTimezone: true }),
  nextMileage: integer("next_mileage"),
  nextAt: timestamp("next_at", { withTimezone: true }),
  sourceId: text("source_id").references(() => motorcycleSourcesTable.id),
  reminderThresholds: jsonb("reminder_thresholds").$type<number[]>().notNull().default([500, 250, 125, 50]),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [index("maintenance_schedules_motorcycle_idx").on(table.motorcycleId)]);

/** Public-safe workshop identity. `id` is private and never leaves owner routes. */
export const workshopsTable = pgTable("workshops", {
  id: text("id").primaryKey(),
  publicId: text("public_id").notNull().unique(),
  name: text("name").notNull(),
  businessType: text("business_type"),
  description: text("description"),
  phone: text("phone"),
  email: text("email"),
  website: text("website"),
  address: text("address"),
  city: text("city"),
  country: text("country"),
  latitude: numeric("latitude", { precision: 9, scale: 6 }),
  longitude: numeric("longitude", { precision: 9, scale: 6 }),
  openingInfo: jsonb("opening_info"),
  supportedServices: jsonb("supported_services").$type<string[]>().notNull().default([]),
  supportedManufacturers: jsonb("supported_manufacturers").$type<string[]>().notNull().default([]),
  supportedModels: jsonb("supported_models").$type<string[]>().notNull().default([]),
  verificationStatus: text("verification_status").notNull().default("UNVERIFIED"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  check("workshops_public_id_format_check", sql`${table.publicId} ~ '^RAHAL-WS-[A-F0-9]{32}$'`),
  check("workshops_verification_status_check", sql`${table.verificationStatus} in ('UNVERIFIED', 'PENDING', 'VERIFIED')`),
  check("workshops_location_check", sql`(${table.latitude} is null and ${table.longitude} is null) or (${table.latitude} between -90 and 90 and ${table.longitude} between -180 and 180)`),
  index("workshops_public_location_idx").on(table.city, table.country),
]);

/** Small authority relation; no workshop dashboard or account model is implied. */
export const workshopAdminsTable = pgTable("workshop_admins", {
  workshopId: text("workshop_id").notNull().references(() => workshopsTable.id),
  userId: text("user_id").notNull().references(() => usersTable.id, { onDelete: "cascade" }),
  role: text("role").notNull().default("WORKSHOP_ADMIN"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  uniqueIndex("workshop_admins_workshop_user_unique").on(table.workshopId, table.userId),
  check("workshop_admins_role_check", sql`${table.role} in ('WORKSHOP_ADMIN', 'WORKSHOP_OWNER')`),
]);

/** Bearer QR material is random, rotatable and persisted hash-only. */
export const workshopQrCredentialsTable = pgTable("workshop_qr_credentials", {
  id: text("id").primaryKey(),
  workshopId: text("workshop_id").notNull().references(() => workshopsTable.id),
  credentialHash: text("credential_hash").notNull().unique(),
  status: text("status").notNull().default("ACTIVE"),
  createdBy: text("created_by").references(() => usersTable.id, { onDelete: "set null" }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  revokedAt: timestamp("revoked_at", { withTimezone: true }),
}, (table) => [
  index("workshop_qr_credentials_workshop_status_idx").on(table.workshopId, table.status),
  check("workshop_qr_credentials_status_check", sql`${table.status} in ('ACTIVE', 'REVOKED', 'ROTATED')`),
]);

export const maintenanceRecordsTable = pgTable("maintenance_records", {
  id: text("id").primaryKey(),
  motorcycleId: text("motorcycle_id").notNull().references(() => motorcyclesTable.id),
  scheduleId: text("schedule_id").references(() => maintenanceSchedulesTable.id),
  completedMileage: integer("completed_mileage").notNull(),
  completedAt: timestamp("completed_at", { withTimezone: true }).notNull(),
  providerName: text("provider_name"),
  verification: text("verification").notNull().default("owner_recorded"),
  partsUsed: jsonb("parts_used").$type<string[]>(),
  oilType: text("oil_type"),
  cost: numeric("cost", { precision: 10, scale: 2 }),
  notes: text("notes"),
  receiptUrl: text("receipt_url"),
  evidenceTier: text("evidence_tier").notNull().default("SELF_REPORTED"),
  receiptDate: timestamp("receipt_date", { withTimezone: true }),
  invoiceFingerprint: text("invoice_fingerprint"),
  ocrEvidence: jsonb("ocr_evidence"),
  /** Phase 7 immutable link to the normalized manufacturer fact used for this completion. */
  maintenanceRuleId: text("maintenance_rule_id").references(() => manufacturerFactsTable.id),
  maintenanceRuleKey: text("maintenance_rule_key"),
  maintenanceEventKey: text("maintenance_event_key"),
  performedWork: text("performed_work"),
  completionOperationId: text("completion_operation_id"),
  calculationMetadata: jsonb("calculation_metadata"),
  /** Phase 12 workshop evidence. Association is not verification. */
  workshopId: text("workshop_id").references(() => workshopsTable.id),
  provenance: text("provenance").notNull().default("UNKNOWN"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  index("maintenance_records_motorcycle_idx").on(table.motorcycleId),
  index("maintenance_records_rule_history_idx").on(table.motorcycleId, table.maintenanceRuleKey, table.completedAt, table.id),
  index("maintenance_records_schedule_event_idx").on(table.motorcycleId, table.maintenanceEventKey),
  uniqueIndex("maintenance_records_operation_unique").on(table.motorcycleId, table.completionOperationId),
  uniqueIndex("maintenance_records_invoice_fingerprint_unique").on(table.invoiceFingerprint),
  index("maintenance_records_workshop_idx").on(table.workshopId, table.completedAt),
  check("maintenance_records_provenance_check", sql`${table.provenance} in ('SELF_REPORTED', 'WORKSHOP_ASSOCIATED', 'DOCUMENT_VERIFIED', 'WORKSHOP_VERIFIED', 'MIXED_EVIDENCE', 'UNKNOWN')`),
  check("maintenance_records_evidence_tier_check", sql`${table.evidenceTier} in ('VERIFIED_OCR', 'SELF_REPORTED')`),
  check("maintenance_records_workshop_provenance_check", sql`${table.provenance} not in ('WORKSHOP_ASSOCIATED', 'WORKSHOP_VERIFIED') or ${table.workshopId} is not null`),
]);

// Ride event instants must not pass through pg/Drizzle's Date decoder: Date
// cannot retain PostgreSQL microseconds. SQL type/storage and historical rows
// are unchanged; millisecond JSON spelling stays compatible with existing hashes.
const rideInstant = customType<{ data: string | Date; driverData: string }>({
  dataType: () => "timestamp with time zone",
  toDriver: (value) => value instanceof Date ? value.toISOString() : value,
  fromDriver: (value) => {
    const iso = new Date(value).toISOString();
    const fraction = /\.(\d{4,6})(?:Z|[+-]\d\d(?::?\d\d)?)$/.exec(value)?.[1];
    const remainder = fraction?.padEnd(6, "0").slice(3);
    return remainder && remainder !== "000" ? iso.replace(/Z$/, `${remainder}Z`) : iso;
  },
});

export const ridesTable = pgTable("rides", {
  id: text("id").primaryKey(),
  motorcycleId: text("motorcycle_id").notNull().references(() => motorcyclesTable.id),
  startedAt: rideInstant("started_at").notNull(),
  endedAt: rideInstant("ended_at"),
  distanceKm: numeric("distance_km", { precision: 10, scale: 3 }),
  durationSeconds: integer("duration_seconds"),
  averageSpeedKmh: numeric("average_speed_kmh", { precision: 6, scale: 1 }),
  maxSpeedKmh: numeric("max_speed_kmh", { precision: 6, scale: 1 }),
  route: jsonb("route"),
  startLocation: jsonb("start_location"),
  endLocation: jsonb("end_location"),
  syncStatus: text("sync_status").notNull().default("synced"),
  /** Stable client generated key.  Prevents retried offline saves adding mileage twice. */
  clientRequestId: text("client_request_id"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  /** Ride-specific soft deletion; independent of the motorcycle trash window. */
  deletedAt: timestamp("deleted_at", { withTimezone: true }),
  purgeAt: timestamp("purge_at", { withTimezone: true }),
}, (table) => [
  index("rides_motorcycle_started_idx").on(table.motorcycleId, table.startedAt),
  index("rides_trash_motorcycle_idx").on(table.motorcycleId, table.purgeAt).where(sql`${table.deletedAt} is not null`),
  uniqueIndex("rides_motorcycle_client_request_unique").on(table.motorcycleId, table.clientRequestId),
  check("rides_deletion_retention_check", sql`(${table.deletedAt} is null and ${table.purgeAt} is null) or (${table.deletedAt} is not null and ${table.purgeAt} >= ${table.deletedAt})`),
]);

/** Immutable client event time used only to validate ordered offline
 * DELETE_SAVED/RESTORE_SAVED operations. It is not exposed as Ride data. */
export const rideDeletionEventsTable = pgTable("ride_deletion_events", {
  rideId: text("ride_id").primaryKey().references(() => ridesTable.id, { onDelete: "cascade" }),
  ownerId: text("owner_id").notNull(),
  recordedAt: timestamp("recorded_at", { withTimezone: true }).notNull(),
});

/** Server-owned lifecycle journal for in-progress rides.  This is deliberately
 * separate from rides: only SAVE creates an official history row. */
export const rideSessionsTable = pgTable("ride_sessions", {
  clientRideId: text("client_ride_id").primaryKey(),
  ownerId: text("owner_id").notNull(),
  motorcycleId: text("motorcycle_id").notNull().references(() => motorcyclesTable.id),
  state: text("state").notNull().default("IDLE"),
  startedAt: rideInstant("started_at").notNull(),
  stoppedAt: timestamp("stopped_at", { withTimezone: true }),
  discardAt: timestamp("discard_at", { withTimezone: true }),
  distanceKm: numeric("distance_km", { precision: 10, scale: 3 }).notNull().default("0"),
  durationSeconds: integer("duration_seconds").notNull().default(0),
  deviceMetadata: jsonb("device_metadata"),
  /** Visible in Ride Trash until purgeAt; remains soft-deleted afterwards. */
  deletedAt: timestamp("deleted_at", { withTimezone: true }),
  purgeAt: timestamp("purge_at", { withTimezone: true }),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  index("ride_sessions_owner_idx").on(table.ownerId, table.updatedAt),
  index("ride_sessions_discard_idx").on(table.discardAt),
  index("ride_sessions_owner_trash_idx").on(table.ownerId, table.purgeAt)
    .where(sql`${table.state} = 'DISCARDED' and ${table.deletedAt} is not null`),
  check("ride_sessions_deletion_retention_check", sql`(${table.deletedAt} is null and ${table.purgeAt} is null) or (${table.deletedAt} is not null and ${table.purgeAt} >= ${table.deletedAt})`),
]);

export const rideAttemptAuditTable = pgTable("ride_attempt_audit", {
  id: text("id").primaryKey(),
  clientRideId: text("client_ride_id").notNull(),
  ownerId: text("owner_id").notNull(),
  motorcycleId: text("motorcycle_id").notNull(),
  event: text("event").notNull(),
  startedAt: rideInstant("started_at").notNull(),
  discardedAt: timestamp("discarded_at", { withTimezone: true }),
  distanceKm: numeric("distance_km", { precision: 10, scale: 3 }).notNull(),
  durationSeconds: integer("duration_seconds").notNull(),
  reason: text("reason"),
  deviceMetadata: jsonb("device_metadata"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  index("ride_attempt_audit_owner_idx").on(table.ownerId, table.createdAt),
  uniqueIndex("ride_attempt_audit_client_event_unique").on(table.clientRideId, table.event),
]);

export const fuelLogsTable = pgTable("fuel_logs", {
  id: text("id").primaryKey(),
  motorcycleId: text("motorcycle_id").notNull().references(() => motorcyclesTable.id),
  liters: numeric("liters", { precision: 8, scale: 2 }).notNull(),
  price: numeric("price", { precision: 10, scale: 2 }).notNull(),
  mileage: integer("mileage").notNull(),
  fuelType: text("fuel_type").notNull(),
  recordedAt: timestamp("recorded_at", { withTimezone: true }).notNull(),
}, (table) => [index("fuel_logs_motorcycle_idx").on(table.motorcycleId)]);

export const expensesTable = pgTable("expenses", {
  id: text("id").primaryKey(),
  motorcycleId: text("motorcycle_id").notNull().references(() => motorcyclesTable.id),
  category: text("category").notNull(),
  amount: numeric("amount", { precision: 10, scale: 2 }).notNull(),
  mileage: integer("mileage"),
  description: text("description"),
  occurredAt: timestamp("occurred_at", { withTimezone: true }).notNull(),
}, (table) => [index("expenses_motorcycle_idx").on(table.motorcycleId)]);

export const partsTable = pgTable("parts", {
  id: text("id").primaryKey(),
  motorcycleId: text("motorcycle_id").notNull().references(() => motorcyclesTable.id),
  name: text("name").notNull(),
  brand: text("brand"),
  partNumber: text("part_number"),
  installedAt: timestamp("installed_at", { withTimezone: true }),
  installedMileage: integer("installed_mileage"),
  price: numeric("price", { precision: 10, scale: 2 }),
  photoUrl: text("photo_url"),
  notes: text("notes"),
}, (table) => [index("parts_motorcycle_idx").on(table.motorcycleId)]);

export const documentsTable = pgTable("motorcycle_documents", {
  id: text("id").primaryKey(),
  motorcycleId: text("motorcycle_id").notNull().references(() => motorcyclesTable.id),
  documentType: text("document_type").notNull(),
  name: text("name").notNull(),
  storageKey: text("storage_key").notNull(),
  mimeType: text("mime_type"),
  isPrivate: boolean("is_private").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [index("documents_motorcycle_idx").on(table.motorcycleId)]);

/**
 * The only Phase 8-owned source table. It intentionally contains only
 * owner-created DAMAGE, INCIDENT, and NOTE facts. All other timeline rows are
 * read directly from their authoritative source tables.
 *
 * Corrections are append-only: a new row points at the event it corrects.
 * The original row is retained and is hidden from the active timeline by the
 * query layer, never destructively edited.
 */
export const motorcycleHistoryEventsTable = pgTable("motorcycle_history_events", {
  id: text("id").primaryKey(),
  motorcycleId: text("motorcycle_id").notNull().references(() => motorcyclesTable.id),
  eventType: text("event_type").notNull(),
  eventAt: timestamp("event_at", { withTimezone: true }),
  mileage: integer("mileage"),
  title: text("title").notNull(),
  description: text("description").notNull(),
  severity: text("severity"),
  category: text("category"),
  attachmentObjectPaths: jsonb("attachment_object_paths").$type<string[]>().notNull().default([]),
  provenance: text("provenance").notNull().default("OWNER_REPORTED"),
  createdBy: text("created_by").notNull().references(() => usersTable.id),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  revision: integer("revision").notNull().default(1),
  operationId: text("operation_id").notNull(),
  operationHash: text("operation_hash").notNull(),
  correctionOf: text("correction_of"),
  tombstone: boolean("tombstone").notNull().default(false),
  correctionReason: text("correction_reason"),
  visibility: text("visibility").notNull().default("OWNER_VISIBLE"),
}, (table) => [
  uniqueIndex("motorcycle_history_events_operation_unique").on(table.motorcycleId, table.operationId),
  uniqueIndex("motorcycle_history_events_id_motorcycle_unique").on(table.id, table.motorcycleId),
  foreignKey({
    columns: [table.correctionOf, table.motorcycleId],
    foreignColumns: [table.id, table.motorcycleId],
    name: "motorcycle_history_events_correction_same_motorcycle_fk",
  }),
  index("motorcycle_history_events_timeline_idx").on(table.motorcycleId, table.eventAt, table.mileage, table.createdAt, table.id),
  index("motorcycle_history_events_correction_idx").on(table.correctionOf),
  check("motorcycle_history_events_type_check", sql`${table.eventType} in ('DAMAGE', 'INCIDENT', 'NOTE')`),
  check("motorcycle_history_events_provenance_check", sql`${table.provenance} in ('OWNER_REPORTED', 'WORKSHOP_VERIFIED', 'DOCUMENT_VERIFIED', 'SYSTEM_GENERATED', 'MIXED_EVIDENCE', 'UNKNOWN')`),
  check("motorcycle_history_events_mileage_check", sql`${table.mileage} is null or ${table.mileage} >= 0`),
  check("motorcycle_history_events_visibility_check", sql`${table.visibility} in ('PRIVATE', 'OWNER_VISIBLE')`),
  check("motorcycle_history_events_correction_check", sql`${table.correctionOf} is null or ${table.correctionOf} <> ${table.id}`),
  check("motorcycle_history_events_correction_reason_check", sql`${table.correctionOf} is null or length(trim(coalesce(${table.correctionReason}, ''))) > 0`),
  check("motorcycle_history_events_tombstone_reason_check", sql`${table.tombstone} = false or length(trim(coalesce(${table.correctionReason}, ''))) > 0`),
]);

/** A presigned URL alone is never authorization to attach an arbitrary object. */
export const uploadClaimsTable = pgTable("private_upload_claims", {
  id: text("id").primaryKey(),
  ownerId: text("owner_id").notNull().references(() => usersTable.id),
  motorcycleId: text("motorcycle_id").notNull().references(() => motorcyclesTable.id),
  objectPath: text("object_path").notNull().unique(),
  mimeType: text("mime_type").notNull(),
  declaredName: text("declared_name"),
  declaredSize: bigint("declared_size", { mode: "number" }),
  status: text("status").notNull().default("PENDING"),
  actualSize: bigint("actual_size", { mode: "number" }),
  detectedMimeType: text("detected_mime_type"),
  checksum: text("checksum"),
  providerGeneration: text("provider_generation"),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  completedAt: timestamp("completed_at", { withTimezone: true }),
  consumedAt: timestamp("consumed_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  index("upload_claim_owner_motorcycle_idx").on(table.ownerId, table.motorcycleId),
  check("upload_claim_status_check", sql`${table.status} in ('PENDING', 'COMPLETED', 'CONSUMED', 'EXPIRED', 'REJECTED')`),
  check("upload_claim_declared_size_check", sql`${table.declaredSize} is null or ${table.declaredSize} > 0`),
  check("upload_claim_actual_size_check", sql`${table.actualSize} is null or ${table.actualSize} > 0`),
  check("upload_claim_checksum_check", sql`${table.checksum} is null or ${table.checksum} ~ '^[A-Fa-f0-9]{64}$'`),
]);

export const motorcycleProfileChangeEventsTable = pgTable("motorcycle_profile_change_events", {
  id: text("id").primaryKey(),
  motorcycleId: text("motorcycle_id").notNull().references(() => motorcyclesTable.id),
  ownerId: text("owner_id").notNull().references(() => usersTable.id),
  actorId: text("actor_id").notNull().references(() => usersTable.id),
  fieldName: text("field_name").notNull(),
  beforeValue: text("before_value"),
  afterValue: text("after_value"),
  reason: text("reason"),
  revision: integer("revision").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  index("motorcycle_profile_change_events_motorcycle_idx").on(table.motorcycleId, table.createdAt),
  index("motorcycle_profile_change_events_owner_idx").on(table.ownerId, table.createdAt),
  check("motorcycle_profile_change_events_field_check", sql`${table.fieldName} in ('nickname', 'color', 'description', 'vin', 'plateNumber', 'photoAsset')`),
  check("motorcycle_profile_change_events_revision_check", sql`${table.revision} > 0`),
]);

export const motorcycleEvidenceTable = pgTable("motorcycle_evidence", {
  id: text("id").primaryKey(),
  motorcycleId: text("motorcycle_id").notNull().references(() => motorcyclesTable.id),
  ownerId: text("owner_id").notNull().references(() => usersTable.id),
  evidenceType: text("evidence_type").notNull(),
  title: text("title"),
  notes: text("notes"),
  source: text("source").notNull().default("UNKNOWN"),
  confidence: text("confidence").notNull().default("UNKNOWN"),
  originEventId: text("origin_event_id"),
  createdBy: text("created_by").notNull().references(() => usersTable.id),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  index("motorcycle_evidence_motorcycle_idx").on(table.motorcycleId, table.createdAt),
  index("motorcycle_evidence_owner_idx").on(table.ownerId, table.createdAt),
  check("motorcycle_evidence_type_check", sql`${table.evidenceType} in ('OWNER_REPORTED', 'SYSTEM_TRACKED', 'DOCUMENT_PROVIDED', 'WORKSHOP_VERIFIED', 'MANUFACTURER_VERIFIED', 'MIXED_EVIDENCE', 'UNKNOWN')`),
  check("motorcycle_evidence_confidence_check", sql`${table.confidence} in ('HIGH', 'MEDIUM', 'LOW', 'UNKNOWN')`),
]);

export const motorcycleMileageEventsTable = pgTable("motorcycle_mileage_events", {
  id: text("id").primaryKey(),
  motorcycleId: text("motorcycle_id").notNull().references(() => motorcyclesTable.id),
  ownerId: text("owner_id").notNull().references(() => usersTable.id),
  mileage: numeric("mileage", { precision: 12, scale: 1 }).notNull(),
  source: text("source").notNull(),
  provenance: text("provenance").notNull().default("UNKNOWN"),
  evidenceId: text("evidence_id").references(() => motorcycleEvidenceTable.id, { onDelete: "set null" }),
  originEventId: text("origin_event_id"),
  operationId: text("operation_id").notNull(),
  operationHash: text("operation_hash").notNull(),
  recordedAt: timestamp("recorded_at", { withTimezone: true }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  index("motorcycle_mileage_events_motorcycle_idx").on(table.motorcycleId, table.recordedAt),
  index("motorcycle_mileage_events_owner_idx").on(table.ownerId, table.createdAt),
  uniqueIndex("motorcycle_mileage_events_operation_unique").on(table.ownerId, table.operationId),
  check("motorcycle_mileage_events_nonnegative_check", sql`${table.mileage} >= 0`),
  check("motorcycle_mileage_events_source_check", sql`${table.source} in ('INITIAL_OWNER_REPORTED', 'SYSTEM_TRACKED', 'MANUAL_ENTRY', 'MAINTENANCE_RECORD', 'DOCUMENTED', 'WORKSHOP_CONFIRMED', 'CORRECTED', 'UNKNOWN')`),
  check("motorcycle_mileage_events_provenance_check", sql`${table.provenance} in ('OWNER_REPORTED', 'SYSTEM_TRACKED', 'DOCUMENT_PROVIDED', 'WORKSHOP_VERIFIED', 'MANUFACTURER_VERIFIED', 'MIXED_EVIDENCE', 'UNKNOWN', 'LEGACY')`),
]);

export const motorcycleMileageCorrectionsTable = pgTable("motorcycle_mileage_corrections", {
  id: text("id").primaryKey(),
  motorcycleId: text("motorcycle_id").notNull().references(() => motorcyclesTable.id),
  ownerId: text("owner_id").notNull().references(() => usersTable.id),
  previousMileage: numeric("previous_mileage", { precision: 12, scale: 1 }).notNull(),
  correctedMileage: numeric("corrected_mileage", { precision: 12, scale: 1 }).notNull(),
  reason: text("reason").notNull(),
  source: text("source").notNull().default("UNKNOWN"),
  evidenceId: text("evidence_id").references(() => motorcycleEvidenceTable.id, { onDelete: "set null" }),
  originEventId: text("origin_event_id"),
  operationId: text("operation_id").notNull(),
  operationHash: text("operation_hash").notNull(),
  revision: integer("revision").notNull().default(1),
  status: text("status").notNull().default("PENDING"),
  createdBy: text("created_by").notNull().references(() => usersTable.id),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  index("motorcycle_mileage_corrections_motorcycle_idx").on(table.motorcycleId, table.createdAt),
  uniqueIndex("motorcycle_mileage_corrections_operation_unique").on(table.ownerId, table.operationId),
  check("motorcycle_mileage_corrections_previous_nonnegative_check", sql`${table.previousMileage} >= 0`),
  check("motorcycle_mileage_corrections_corrected_nonnegative_check", sql`${table.correctedMileage} >= 0`),
  // Status transitions are intentionally deferred until an append-only
  // correction decision log exists; Phase 1 records remain PENDING.
  check("motorcycle_mileage_corrections_status_check", sql`${table.status} = 'PENDING'`),
]);

export const motorcycleEvidenceLinksTable = pgTable("motorcycle_evidence_links", {
  id: text("id").primaryKey(),
  evidenceId: text("evidence_id").notNull().references(() => motorcycleEvidenceTable.id, { onDelete: "cascade" }),
  motorcycleId: text("motorcycle_id").notNull().references(() => motorcyclesTable.id),
  ownerId: text("owner_id").notNull().references(() => usersTable.id),
  entityType: text("entity_type").notNull(),
  entityId: text("entity_id").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  uniqueIndex("motorcycle_evidence_links_unique").on(table.evidenceId, table.entityType, table.entityId),
  index("motorcycle_evidence_links_entity_idx").on(table.motorcycleId, table.entityType, table.entityId),
]);

const componentProfileParameterSchema = z.object({
  key: z.string().regex(/^[a-z][a-z0-9_.-]{0,99}$/),
  unit: z.string().min(1).max(40),
  input: z.object({
    type: z.enum(["number", "integer", "boolean", "string", "enum"]),
    required: z.boolean(),
    allowedValues: z.array(z.string().max(200)).max(100).optional(),
    minimum: z.number().optional(),
    maximum: z.number().optional(),
  }).strict(),
  baseline: z.json(),
  evidenceRequirements: z.array(z.object({
    evidenceType: z.string().min(1).max(100),
    required: z.boolean(),
    minimumConfidence: z.enum(["HIGH", "MEDIUM", "LOW", "UNKNOWN"]).optional(),
  }).strict()).max(32),
  uncertainty: z.object({
    kind: z.string().min(1).max(80),
    value: z.number().nonnegative().optional(),
    unit: z.string().max(40).optional(),
    notes: z.string().max(500).optional(),
  }).strict(),
  sourceRefs: z.array(z.object({
    sourceId: z.string().min(1).max(200),
    versionId: z.string().max(200).optional(),
    reference: z.string().max(500).optional(),
  }).strict()).max(32),
  overridePolicy: z.object({
    allowed: z.boolean(),
    maxOverrides: z.number().int().min(0).max(32),
    reasonRequired: z.boolean(),
  }).strict(),
}).strict().superRefine((parameter, context) => {
  if (parameter.input.type === "enum" && (!parameter.input.allowedValues || parameter.input.allowedValues.length === 0)) {
    context.addIssue({ code: "custom", message: "Enum component inputs require allowedValues" });
  }
  if (parameter.overridePolicy.allowed && parameter.overridePolicy.maxOverrides === 0) {
    context.addIssue({ code: "custom", message: "Allowed component overrides require a positive limit" });
  }
});

export const componentProfileDataSchema = z.object({
  schemaVersion: z.literal(1),
  parameters: z.array(componentProfileParameterSchema).max(64),
}).strict().superRefine((data, context) => {
  const keys = data.parameters.map((parameter) => parameter.key);
  if (new Set(keys).size !== keys.length) {
    context.addIssue({ code: "custom", message: "Component profile parameter keys must be unique" });
  }
});

export const componentParameterOverridesSchema = z.record(z.string(), z.json()).superRefine((value, context) => {
  if (Object.keys(value).length > 32 || JSON.stringify(value).length > 16_384) {
    context.addIssue({ code: "custom", message: "Component parameter overrides exceed the configured bounds" });
  }
});

/** Open-ended component vocabulary and immutable, numbered profile snapshots. */
export const componentTypesTable = pgTable("component_types", {
  id: text("id").primaryKey(),
  typeKey: text("type_key").notNull(),
  displayName: text("display_name").notNull(),
  description: text("description"),
  active: boolean("active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  uniqueIndex("motorcycle_component_types_key_unique").on(table.typeKey),
  check("motorcycle_component_types_key_check", sql`${table.typeKey} ~ '^[a-z][a-z0-9_.-]{0,99}$'`),
  check("motorcycle_component_types_name_check", sql`length(trim(${table.displayName})) > 0`),
]);

export const componentProfilesTable = pgTable("component_profiles", {
  id: text("id").primaryKey(),
  componentTypeId: text("component_type_id").notNull().references(() => componentTypesTable.id, { onDelete: "restrict" }),
  profileKey: text("profile_key").notNull(),
  versionNumber: integer("version_number").notNull(),
  profileData: jsonb("profile_data").$type<z.infer<typeof componentProfileDataSchema>>().notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  uniqueIndex("motorcycle_component_profiles_key_version_unique").on(table.componentTypeId, table.profileKey, table.versionNumber),
  uniqueIndex("motorcycle_component_profiles_type_id_unique").on(table.componentTypeId, table.id),
  index("motorcycle_component_profiles_key_idx").on(table.profileKey, table.versionNumber),
  check("motorcycle_component_profiles_key_check", sql`${table.profileKey} ~ '^[a-z][a-z0-9_.-]{0,99}$'`),
  check("motorcycle_component_profiles_version_check", sql`${table.versionNumber} > 0`),
  check("motorcycle_component_profiles_data_check", sql`rahal_component_profile_data_valid(${table.profileData})`),
]);

/** Factory assignments are keyed by the complete catalog configuration; no
 * UNKNOWN/wildcard or partial-identity matching is performed here. */
export const configurationComponentProfilesTable = pgTable("configuration_component_profiles", {
  id: text("id").primaryKey(),
  configurationId: text("configuration_id").notNull().references(() => motorcycleConfigurationsTable.id, { onDelete: "cascade" }),
  componentTypeId: text("component_type_id").notNull().references(() => componentTypesTable.id, { onDelete: "restrict" }),
  componentProfileId: text("component_profile_id").notNull(),
  slotKey: text("slot_key").notNull().default("default"),
  assignmentSource: text("assignment_source").notNull(),
  parameterOverride: jsonb("parameter_override").$type<z.infer<typeof componentParameterOverridesSchema>>().notNull().default({}),
  parameterOverrideReason: text("parameter_override_reason"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  foreignKey({
    columns: [table.componentTypeId, table.componentProfileId],
    foreignColumns: [componentProfilesTable.componentTypeId, componentProfilesTable.id],
    name: "configuration_component_profiles_profile_type_fk",
  }),
  uniqueIndex("configuration_component_profiles_unique").on(
    table.configurationId, table.componentTypeId, table.slotKey,
  ),
  index("configuration_component_profiles_profile_idx").on(table.componentProfileId),
  check("configuration_component_profiles_slot_check", sql`${table.slotKey} ~ '^[a-zA-Z0-9_.-]{1,100}$'`),
  check("configuration_component_profiles_source_check", sql`length(trim(${table.assignmentSource})) > 0`),
  check("configuration_component_profiles_override_check", sql`jsonb_typeof(${table.parameterOverride}) = 'object' and pg_column_size(${table.parameterOverride}) <= 16384`),
]);

/** A component installed on one motorcycle. Identity/configuration is fixed;
 * lifecycle changes belong in the append-only transition stream. */
export const motorcycleComponentsTable = pgTable("motorcycle_components", {
  id: text("id").primaryKey(),
  motorcycleId: text("motorcycle_id").notNull().references(() => motorcyclesTable.id, { onDelete: "restrict" }),
  ownerId: text("owner_id").notNull().references(() => usersTable.id, { onDelete: "restrict" }),
  ownershipEpoch: text("ownership_epoch").notNull(),
  configurationId: text("configuration_id").references(() => motorcycleConfigurationsTable.id, { onDelete: "restrict" }),
  componentTypeId: text("component_type_id").notNull().references(() => componentTypesTable.id, { onDelete: "restrict" }),
  componentProfileId: text("component_profile_id"),
  profileVersionSnapshot: integer("profile_version_snapshot"),
  slotKey: text("slot_key").notNull().default("default"),
  state: text("state").notNull().default("STAGED"),
  fitmentStatus: text("fitment_status").notNull().default("UNCONFIRMED"),
  provenance: text("provenance").notNull().default("OWNER_REPORTED"),
  source: text("source").notNull(),
  /** true=OEM, false=aftermarket, null=unknown/not recorded. */
  isOem: boolean("is_oem"),
  brand: text("brand"),
  partNumber: text("part_number"),
  maintenanceRecordId: text("maintenance_record_id").references(() => maintenanceRecordsTable.id, { onDelete: "restrict" }),
  parameterOverride: jsonb("parameter_override").$type<z.infer<typeof componentParameterOverridesSchema>>().notNull().default({}),
  parameterOverrideReason: text("parameter_override_reason"),
  serialNumber: text("serial_number"),
  assignmentParameterOverride: jsonb("assignment_parameter_override").$type<z.infer<typeof componentParameterOverridesSchema>>().notNull().default({}),
  assignmentParameterOverrideReason: text("assignment_parameter_override_reason"),
  installedAt: timestamp("installed_at", { withTimezone: true }),
  installedMileage: numeric("installed_mileage", { precision: 12, scale: 1 }),
  removedAt: timestamp("removed_at", { withTimezone: true }),
  removedMileage: numeric("removed_mileage", { precision: 12, scale: 1 }),
  revision: integer("revision").notNull().default(1),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  foreignKey({
    columns: [table.ownershipEpoch, table.motorcycleId],
    foreignColumns: [motorcycleOwnershipsTable.id, motorcycleOwnershipsTable.motorcycleId],
    name: "motorcycle_component_instances_ownership_epoch_fk",
  }),
  foreignKey({
    columns: [table.componentTypeId, table.componentProfileId],
    foreignColumns: [componentProfilesTable.componentTypeId, componentProfilesTable.id],
    name: "motorcycle_components_profile_type_fk",
  }),
  uniqueIndex("motorcycle_components_id_motorcycle_unique").on(table.id, table.motorcycleId),
  uniqueIndex("motorcycle_components_id_scope_unique").on(table.id, table.motorcycleId, table.ownerId),
  uniqueIndex("motorcycle_components_one_current_slot_unique").on(table.motorcycleId, table.slotKey).where(sql`${table.state} = 'CURRENT'`),
  index("motorcycle_component_instances_motorcycle_idx").on(table.motorcycleId, table.createdAt),
  index("motorcycle_component_instances_owner_idx").on(table.ownerId, table.createdAt),
  check("motorcycle_component_instances_slot_check", sql`${table.slotKey} ~ '^[a-zA-Z0-9_.-]{1,100}$'`),
  check("motorcycle_components_state_check", sql`${table.state} in ('STAGED', 'CURRENT', 'REMOVED')`),
  check("motorcycle_components_current_install_date_check", sql`${table.state} <> 'CURRENT' or ${table.installedAt} is not null`),
  check("motorcycle_components_fitment_status_check", sql`${table.fitmentStatus} in ('CONFIRMED', 'UNCONFIRMED', 'INCOMPATIBLE', 'NOT_APPLICABLE')`),
  check("motorcycle_components_provenance_check", sql`${table.provenance} in ('OWNER_REPORTED', 'SYSTEM_TRACKED', 'DOCUMENT_PROVIDED', 'WORKSHOP_VERIFIED', 'MANUFACTURER_VERIFIED', 'UNKNOWN')`),
  check("motorcycle_components_source_check", sql`length(trim(${table.source})) > 0`),
  check("motorcycle_components_profile_version_check", sql`(${table.componentProfileId} is null and ${table.profileVersionSnapshot} is null) or (${table.componentProfileId} is not null and ${table.profileVersionSnapshot} > 0)`),
  check("motorcycle_component_instances_mileage_check", sql`${table.installedMileage} is null or ${table.installedMileage} >= 0`),
  check("motorcycle_components_removed_mileage_check", sql`${table.removedMileage} is null or ${table.removedMileage} >= 0`),
  check("motorcycle_components_removed_state_check", sql`(${table.state} = 'REMOVED') = (${table.removedAt} is not null)`),
  check("motorcycle_components_date_order_check", sql`${table.removedAt} is null or ${table.installedAt} is null or ${table.removedAt} >= ${table.installedAt}`),
  check("motorcycle_components_mileage_order_check", sql`${table.removedMileage} is null or ${table.installedMileage} is null or ${table.removedMileage} >= ${table.installedMileage}`),
  check("motorcycle_components_revision_check", sql`${table.revision} > 0`),
  check("motorcycle_components_override_check", sql`jsonb_typeof(${table.parameterOverride}) = 'object' and pg_column_size(${table.parameterOverride}) <= 16384`),
  check("motorcycle_components_assignment_override_check", sql`jsonb_typeof(${table.assignmentParameterOverride}) = 'object' and pg_column_size(${table.assignmentParameterOverride}) <= 16384`),
  check("motorcycle_component_instances_profile_config_check", sql`${table.componentProfileId} is null or ${table.configurationId} is not null`),
]);

/** Append-only lifecycle journal. stateKey remains open-ended; operation is
 * the lifecycle protocol's CREATE/ACTIVATE/REMOVE/REPLACE vocabulary. */
export const componentTransitionsTable = pgTable("component_transitions", {
  id: text("id").primaryKey(),
  componentInstanceId: text("component_instance_id").notNull(),
  motorcycleId: text("motorcycle_id").notNull().references(() => motorcyclesTable.id, { onDelete: "restrict" }),
  ownerId: text("owner_id").references(() => usersTable.id, { onDelete: "set null" }),
  ownershipEpoch: text("ownership_epoch"),
  sequenceNumber: integer("sequence_number").notNull(),
  operation: text("operation").notNull(),
  stateKey: text("state_key").notNull(),
  relatedComponentId: text("related_component_id"),
  operationId: text("operation_id"),
  operationHash: text("operation_hash"),
  beforeRevision: integer("before_revision").notNull(),
  afterRevision: integer("after_revision").notNull(),
  beforeValues: jsonb("before_values").notNull(),
  afterValues: jsonb("after_values").notNull(),
  effectiveAt: timestamp("effective_at", { withTimezone: true }).notNull(),
  effectiveMileage: numeric("effective_mileage", { precision: 12, scale: 1 }),
  evidenceIds: jsonb("evidence_ids").notNull().default([]),
  details: jsonb("details").notNull().default({}),
  actorId: text("actor_id").references(() => usersTable.id, { onDelete: "set null" }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  foreignKey({
    columns: [table.componentInstanceId, table.motorcycleId],
    foreignColumns: [motorcycleComponentsTable.id, motorcycleComponentsTable.motorcycleId],
    name: "component_transitions_instance_scope_fk",
  }),
  foreignKey({
    columns: [table.ownershipEpoch, table.motorcycleId],
    foreignColumns: [motorcycleOwnershipsTable.id, motorcycleOwnershipsTable.motorcycleId],
    name: "component_transitions_ownership_epoch_fk",
  }),
  foreignKey({
    columns: [table.relatedComponentId, table.motorcycleId],
    foreignColumns: [motorcycleComponentsTable.id, motorcycleComponentsTable.motorcycleId],
    name: "component_transitions_related_component_fk",
  }),
  uniqueIndex("component_transitions_sequence_unique").on(table.componentInstanceId, table.sequenceNumber),
  uniqueIndex("component_transitions_operation_unique").on(table.motorcycleId, table.operationId),
  index("component_transitions_motorcycle_idx").on(table.motorcycleId, table.effectiveAt),
  check("component_transitions_sequence_check", sql`${table.sequenceNumber} > 0`),
  check("component_transitions_revision_check", sql`${table.beforeRevision} >= 0 and ${table.afterRevision} = ${table.beforeRevision} + 1`),
  check("component_transitions_operation_identity_check", sql`(${table.operationId} is null and ${table.operationHash} is null) or (length(trim(${table.operationId})) > 0 and ${table.operationHash} ~ '^[A-Fa-f0-9]{64}$')`),
  check("component_transitions_before_after_check", sql`jsonb_typeof(${table.beforeValues}) = 'object' and jsonb_typeof(${table.afterValues}) = 'object'`),
  check("component_transitions_evidence_ids_check", sql`jsonb_typeof(${table.evidenceIds}) = 'array'`),
  check("component_transitions_operation_check", sql`${table.operation} in ('CREATE', 'ACTIVATE', 'REMOVE', 'REPLACE')`),
  check("component_transitions_replace_check", sql`(${table.operation} = 'REPLACE') = (${table.relatedComponentId} is not null)`),
  check("component_transitions_related_distinct_check", sql`${table.relatedComponentId} is null or ${table.relatedComponentId} <> ${table.componentInstanceId}`),
  check("component_transitions_state_key_check", sql`${table.stateKey} ~ '^[a-z][a-z0-9_.-]{0,99}$'`),
  check("component_transitions_mileage_check", sql`${table.effectiveMileage} is null or ${table.effectiveMileage} >= 0`),
  check("component_transitions_details_check", sql`jsonb_typeof(${table.details}) = 'object'`),
]);

/** Scoped evidence references can be explicitly removed (e.g. on transfer)
 * without mutating the evidence record itself. */
export const componentEvidenceLinksTable = pgTable("component_evidence_links", {
  id: text("id").primaryKey(),
  componentInstanceId: text("component_instance_id").notNull(),
  evidenceId: text("evidence_id").notNull().references(() => motorcycleEvidenceTable.id, { onDelete: "restrict" }),
  motorcycleId: text("motorcycle_id").notNull().references(() => motorcyclesTable.id, { onDelete: "restrict" }),
  ownerId: text("owner_id").notNull().references(() => usersTable.id, { onDelete: "restrict" }),
  ownershipEpoch: text("ownership_epoch").notNull(),
  createdBy: text("created_by").notNull().references(() => usersTable.id, { onDelete: "restrict" }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  foreignKey({
    columns: [table.componentInstanceId, table.motorcycleId],
    foreignColumns: [motorcycleComponentsTable.id, motorcycleComponentsTable.motorcycleId],
    name: "component_evidence_links_instance_scope_fk",
  }),
  foreignKey({
    columns: [table.ownershipEpoch, table.motorcycleId],
    foreignColumns: [motorcycleOwnershipsTable.id, motorcycleOwnershipsTable.motorcycleId],
    name: "component_evidence_links_ownership_epoch_fk",
  }),
  uniqueIndex("component_evidence_links_unique").on(table.componentInstanceId, table.evidenceId),
  index("component_evidence_links_evidence_idx").on(table.evidenceId),
  index("component_evidence_links_scope_idx").on(table.motorcycleId, table.ownerId, table.componentInstanceId),
]);

export const motorcycleAssetsTable = pgTable("motorcycle_assets", {
  id: text("id").primaryKey(),
  ownerId: text("owner_id").notNull().references(() => usersTable.id),
  motorcycleId: text("motorcycle_id").notNull().references(() => motorcyclesTable.id),
  uploadClaimId: text("upload_claim_id").references(() => uploadClaimsTable.id, { onDelete: "set null" }),
  operationId: text("operation_id").notNull(),
  operationHash: text("operation_hash").notNull(),
  kind: text("kind").notNull(),
  objectPath: text("object_path").notNull().unique(),
  requestedMimeType: text("requested_mime_type"),
  detectedMimeType: text("detected_mime_type"),
  declaredSize: bigint("declared_size", { mode: "number" }),
  actualSize: bigint("actual_size", { mode: "number" }),
  checksum: text("checksum"),
  providerGeneration: text("provider_generation"),
  status: text("status").notNull().default("ACTIVE"),
  isPrimary: boolean("is_primary").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  replacedAt: timestamp("replaced_at", { withTimezone: true }),
  removedAt: timestamp("removed_at", { withTimezone: true }),
  retentionUntil: timestamp("retention_until", { withTimezone: true }),
}, (table) => [
  index("motorcycle_assets_owner_motorcycle_idx").on(table.ownerId, table.motorcycleId),
  index("motorcycle_assets_lifecycle_idx").on(table.status, table.retentionUntil),
  uniqueIndex("motorcycle_assets_operation_unique").on(table.ownerId, table.operationId),
  uniqueIndex("motorcycle_assets_one_primary_photo_unique").on(table.motorcycleId).where(sql`${table.kind} = 'PHOTO' and ${table.isPrimary} = true and ${table.status} = 'ACTIVE'`),
  check("motorcycle_assets_kind_check", sql`${table.kind} in ('PHOTO', 'DOCUMENT')`),
  check("motorcycle_assets_status_check", sql`${table.status} in ('PENDING', 'ACTIVE', 'REPLACED', 'REMOVED', 'REJECTED')`),
  check("motorcycle_assets_private_path_check", sql`${table.objectPath} ~ '^/objects/uploads/[A-Za-z0-9_-]+$'`),
  check("motorcycle_assets_size_check", sql`${table.declaredSize} is null or ${table.declaredSize} > 0`),
  check("motorcycle_assets_actual_size_check", sql`${table.actualSize} is null or ${table.actualSize} > 0`),
  check("motorcycle_assets_checksum_check", sql`${table.checksum} is null or ${table.checksum} ~ '^[A-Fa-f0-9]{64}$'`),
]);

/** Durable, owner-independent cleanup work for private storage objects. */
export const privateObjectCleanupJobsTable = pgTable("private_object_cleanup_jobs", {
  id: text("id").primaryKey(),
  objectPath: text("object_path").notNull().unique(),
  ownerScope: text("owner_scope"),
  objectType: text("object_type").notNull(),
  reason: text("reason").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  attempts: integer("attempts").notNull().default(0),
  nextRetryAt: timestamp("next_retry_at", { withTimezone: true }).notNull().defaultNow(),
  lastError: text("last_error"),
  completedAt: timestamp("completed_at", { withTimezone: true }),
  terminalAt: timestamp("terminal_at", { withTimezone: true }),
  leaseToken: text("lease_token"),
  leaseUntil: timestamp("lease_until", { withTimezone: true }),
  status: text("status").notNull().default("PENDING"),
}, (table) => [
  index("private_object_cleanup_jobs_status_next_retry_idx").on(table.status, table.nextRetryAt),
  check("private_object_cleanup_jobs_attempts_check", sql`${table.attempts} >= 0`),
  check("private_object_cleanup_jobs_status_check", sql`${table.status} in ('PENDING', 'PROCESSING', 'COMPLETED', 'TERMINAL')`),
  check("private_object_cleanup_jobs_processing_lease_check", sql`${table.status} <> 'PROCESSING' or (${table.leaseToken} is not null and ${table.leaseUntil} is not null)`),
]);

export const subscriptionsTable = pgTable("subscriptions", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull().references(() => usersTable.id),
  plan: text("plan").notNull().default("free"),
  status: text("status").notNull().default("active"),
  providerReference: text("provider_reference"),
  expiresAt: timestamp("expires_at", { withTimezone: true }),
});

export const garageSlotsTable = pgTable("garage_slots", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull().references(() => usersTable.id),
  purchasedAt: timestamp("purchased_at", { withTimezone: true }).notNull().defaultNow(),
  providerReference: text("provider_reference"),
});

/**
 * Phase 14 billing records.  These tables intentionally do not replace the
 * legacy `subscriptions`/`garage_slots` tables: the old tables are retained
 * for compatibility while all server-authoritative billing decisions use the
 * provider-neutral records below.
 */
export const billingSubscriptionsTable = pgTable("billing_subscriptions", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull().references(() => usersTable.id, { onDelete: "cascade" }),
  provider: text("provider").notNull(),
  providerSubscriptionId: text("provider_subscription_id").notNull(),
  productId: text("product_id").notNull(),
  status: text("status").notNull(),
  currentPeriodEndsAt: timestamp("current_period_ends_at", { withTimezone: true }),
  canceledAt: timestamp("canceled_at", { withTimezone: true }),
  providerEventTime: timestamp("provider_event_time", { withTimezone: true }).notNull(),
  providerEventVersion: bigint("provider_event_version", { mode: "number" }).notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  uniqueIndex("billing_subscriptions_provider_reference_unique").on(table.provider, table.providerSubscriptionId),
  index("billing_subscriptions_user_status_idx").on(table.userId, table.status),
  check("billing_subscriptions_status_check", sql`${table.status} in ('ACTIVE', 'GRACE_PERIOD', 'PAST_DUE', 'CANCELED', 'EXPIRED', 'REVOKED')`),
]);

export const billingEntitlementsTable = pgTable("billing_entitlements", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull().references(() => usersTable.id, { onDelete: "cascade" }),
  kind: text("kind").notNull(),
  sourceType: text("source_type").notNull(),
  sourceId: text("source_id").notNull(),
  quantity: integer("quantity").notNull().default(1),
  status: text("status").notNull().default("ACTIVE"),
  validUntil: timestamp("valid_until", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  uniqueIndex("billing_entitlements_user_source_kind_unique").on(table.userId, table.sourceType, table.sourceId, table.kind),
  index("billing_entitlements_user_kind_status_idx").on(table.userId, table.kind, table.status),
  check("billing_entitlements_kind_check", sql`${table.kind} in ('included_garage', 'purchased_garage_slots', 'plus_subscription', 'premium_ai')`),
  check("billing_entitlements_source_type_check", sql`${table.sourceType} in ('SYSTEM', 'SUBSCRIPTION', 'PURCHASE')`),
  check("billing_entitlements_status_check", sql`${table.status} in ('ACTIVE', 'REVOKED')`),
  check("billing_entitlements_quantity_check", sql`${table.quantity} > 0`),
  check("billing_entitlements_subscription_expiry_check", sql`${table.sourceType} <> 'SUBSCRIPTION' or ${table.validUntil} is not null`),
]);

export const billingPurchasesTable = pgTable("billing_purchases", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull().references(() => usersTable.id, { onDelete: "cascade" }),
  provider: text("provider").notNull(),
  providerEnvironment: text("provider_environment").notNull().default("PRODUCTION"),
  providerTransactionId: text("provider_transaction_id").notNull(),
  originalTransactionId: text("original_transaction_id"),
  productId: text("product_id").notNull(),
  purchaseType: text("purchase_type").notNull(),
  quantity: integer("quantity").notNull().default(1),
  status: text("status").notNull().default("ACTIVE"),
  purchasedAt: timestamp("purchased_at", { withTimezone: true }).notNull(),
  revokedAt: timestamp("revoked_at", { withTimezone: true }),
  providerEventTime: timestamp("provider_event_time", { withTimezone: true }).notNull(),
  providerEventVersion: bigint("provider_event_version", { mode: "number" }).notNull().default(0),
  safeMetadata: jsonb("safe_metadata"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  uniqueIndex("billing_purchases_provider_transaction_unique").on(table.provider, table.providerTransactionId),
  index("billing_purchases_user_status_idx").on(table.userId, table.status),
  check("billing_purchases_type_check", sql`${table.purchaseType} in ('GARAGE_SLOT', 'PLUS_SUBSCRIPTION')`),
  check("billing_purchases_status_check", sql`${table.status} in ('ACTIVE', 'REFUNDED', 'REVOKED')`),
  check("billing_purchases_quantity_check", sql`${table.quantity} > 0`),
]);

export const billingEventsTable = pgTable("billing_events", {
  id: text("id").primaryKey(),
  provider: text("provider").notNull(),
  providerEnvironment: text("provider_environment").notNull().default("PRODUCTION"),
  providerEventId: text("provider_event_id").notNull(),
  providerTransactionId: text("provider_transaction_id"),
  userId: text("user_id").references(() => usersTable.id, { onDelete: "set null" }),
  eventType: text("event_type").notNull(),
  providerEventTime: timestamp("provider_event_time", { withTimezone: true }).notNull(),
  providerEventVersion: bigint("provider_event_version", { mode: "number" }).notNull().default(0),
  payloadHash: text("payload_hash").notNull(),
  processingStatus: text("processing_status").notNull().default("PROCESSED"),
  attemptCount: integer("attempt_count").notNull().default(1),
  receivedAt: timestamp("received_at", { withTimezone: true }).notNull().defaultNow(),
  lastErrorCode: text("last_error_code"),
  processedAt: timestamp("processed_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  uniqueIndex("billing_events_provider_event_unique").on(table.provider, table.providerEventId),
  index("billing_events_transaction_time_idx").on(table.providerTransactionId, table.providerEventTime),
  index("billing_events_processing_idx").on(table.provider, table.processingStatus, table.receivedAt),
  check("billing_events_processing_status_check", sql`${table.processingStatus} in ('PROCESSED', 'REJECTED', 'FAILED')`),
]);

export const auditLogsTable = pgTable("audit_logs", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull().references(() => usersTable.id),
  motorcycleId: text("motorcycle_id").references(() => motorcyclesTable.id),
  action: text("action").notNull(),
  entityType: text("entity_type").notNull(),
  entityId: text("entity_id").notNull(),
  before: jsonb("before"),
  after: jsonb("after"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

/**
 * Platform administration is deliberately separate from the Clerk user
 * profile. There is no client writable path to this table: operators provision
 * rows through a controlled database migration/operation and the API only
 * reads active ADMIN rows.
 */
export const adminPrincipalsTable = pgTable("admin_principals", {
  userId: text("user_id").primaryKey().references(() => usersTable.id, { onDelete: "cascade" }),
  role: text("role").notNull().default("ADMIN"),
  active: boolean("active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  lastAuthenticatedAt: timestamp("last_authenticated_at", { withTimezone: true }),
}, (table) => [
  check("admin_principals_role_check", sql`${table.role} = 'ADMIN'`),
]);

/** Append-only, bounded, privacy-safe privileged access audit trail. */
export const adminAuditLogsTable = pgTable("admin_audit_logs", {
  id: text("id").primaryKey(),
  adminUserId: text("admin_user_id").notNull().references(() => usersTable.id, { onDelete: "restrict" }),
  action: text("action").notNull(),
  targetType: text("target_type"),
  targetId: text("target_id"),
  outcome: text("outcome").notNull().default("SUCCESS"),
  metadata: jsonb("metadata").notNull().default({}),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  index("admin_audit_logs_created_idx").on(table.createdAt, table.id),
  index("admin_audit_logs_action_idx").on(table.action, table.createdAt),
  check("admin_audit_logs_action_length_check", sql`length(${table.action}) between 1 and 80`),
  check("admin_audit_logs_target_type_length_check", sql`${table.targetType} is null or length(${table.targetType}) <= 80`),
  check("admin_audit_logs_target_id_length_check", sql`${table.targetId} is null or length(${table.targetId}) <= 200`),
  check("admin_audit_logs_outcome_check", sql`${table.outcome} in ('SUCCESS', 'FAILURE', 'DENIED')`),
  check("admin_audit_logs_metadata_object_check", sql`jsonb_typeof(${table.metadata}) = 'object'`),
  check("admin_audit_logs_metadata_size_check", sql`octet_length(${table.metadata}::text) <= 4096`),
]);

/**
 * Immutable server-authoritative Phase 9 results.  Source records remain in
 * their owning tables; these rows contain only the calculated projection and
 * safe provenance labels.  The database migration also installs immutable
 * triggers so historical results cannot be rewritten.
 */
export const healthSnapshotsTable = pgTable("health_snapshots", {
  id: text("id").primaryKey(),
  motorcycleId: text("motorcycle_id").notNull().references(() => motorcyclesTable.id),
  /** Immutable ownership epoch; current ownership row id, never exposed publicly. */
  ownershipEpoch: text("ownership_epoch").notNull(),
  ownershipStartedAt: timestamp("ownership_started_at", { withTimezone: true }).notNull(),
  calculationVersion: text("calculation_version").notNull(),
  inputFingerprint: text("input_fingerprint").notNull(),
  identityFormat: text("identity_format").notNull(),
  calculatedAt: timestamp("calculated_at", { withTimezone: true }).notNull(),
  overallScore: integer("overall_score"),
  overallStatus: text("overall_status").notNull(),
  evidenceCoverage: integer("evidence_coverage").notNull(),
  confidence: integer("confidence").notNull(),
  warnings: jsonb("warnings").$type<string[]>().notNull().default([]),
  positiveFactors: jsonb("positive_factors").$type<string[]>().notNull().default([]),
  negativeFactors: jsonb("negative_factors").$type<string[]>().notNull().default([]),
  missingEvidence: jsonb("missing_evidence").$type<string[]>().notNull().default([]),
  sourceReferences: jsonb("source_references").$type<string[]>().notNull().default([]),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  uniqueIndex("health_snapshots_legacy_input_unique").on(table.motorcycleId, table.calculationVersion, table.inputFingerprint).where(sql`${table.identityFormat} = 'LEGACY'`),
  uniqueIndex("health_snapshots_canonical_input_unique").on(table.motorcycleId, table.ownershipEpoch, table.calculationVersion, table.identityFormat, table.inputFingerprint).where(sql`${table.identityFormat} = 'health-v9-option-b-1'`),
  check("health_snapshots_identity_format_check", sql`${table.identityFormat} in ('LEGACY','health-v9-option-b-1')`),
  check("health_snapshots_canonical_identity_check", sql`${table.identityFormat} <> 'health-v9-option-b-1' or (${table.calculationVersion} = '9.0.0' and ${table.inputFingerprint} ~ '^[0-9a-f]{64}$')`),
  index("health_snapshots_motorcycle_calculated_idx").on(table.motorcycleId, table.calculatedAt),
  check("health_snapshots_score_check", sql`${table.overallScore} is null or (${table.overallScore} between 0 and 100)`),
  check("health_snapshots_coverage_check", sql`${table.evidenceCoverage} between 0 and 100`),
  check("health_snapshots_confidence_check", sql`${table.confidence} between 0 and 100`),
]);

export const healthCategoryResultsTable = pgTable("health_category_results", {
  id: text("id").primaryKey(),
  snapshotId: text("snapshot_id").notNull().references(() => healthSnapshotsTable.id),
  categoryId: text("category_id").notNull(),
  score: integer("score"),
  status: text("status").notNull(),
  confidence: integer("confidence").notNull(),
  evidenceCoverage: integer("evidence_coverage").notNull(),
  positiveFactors: jsonb("positive_factors").$type<string[]>().notNull().default([]),
  negativeFactors: jsonb("negative_factors").$type<string[]>().notNull().default([]),
  warnings: jsonb("warnings").$type<string[]>().notNull().default([]),
  missingEvidence: jsonb("missing_evidence").$type<string[]>().notNull().default([]),
  evidenceCount: integer("evidence_count").notNull().default(0),
}, (table) => [
  uniqueIndex("health_category_snapshot_category_unique").on(table.snapshotId, table.categoryId),
  index("health_category_snapshot_idx").on(table.snapshotId),
  check("health_category_score_check", sql`${table.score} is null or (${table.score} between 0 and 100)`),
  check("health_category_coverage_check", sql`${table.evidenceCoverage} between 0 and 100`),
  check("health_category_confidence_check", sql`${table.confidence} between 0 and 100`),
]);

/**
 * Passport shares are an access presentation over the authoritative motorcycle
 * records.  No passport content is stored here: the ownership epoch and
 * settings are the only durable state needed to re-compose a current view.
 * `tokenHash` is a SHA-256 digest; plaintext credentials are disclosed once
 * by the API and are never persisted.
 */
export const motorcyclePassportSharesTable = pgTable("motorcycle_passport_shares", {
  id: text("id").primaryKey(),
  motorcycleId: text("motorcycle_id").notNull().references(() => motorcyclesTable.id),
  ownershipEpoch: text("ownership_epoch").notNull().references(() => motorcycleOwnershipsTable.id),
  createdBy: text("created_by").notNull().references(() => usersTable.id),
  operationId: text("operation_id").notNull(),
  // Public locator only. This is deliberately separate from tokenHash: it is
  // safe to print in owner metadata and URLs, but is not a bearer secret.
  publicShareId: text("public_share_id").notNull().default(sql`'RPS-' || substr(md5(random()::text || clock_timestamp()::text), 1, 20)`),
  tokenHash: text("token_hash").notNull(),
  profile: text("profile").notNull().default("PASSPORT_BASIC"),
  maintenance: boolean("maintenance").notNull().default(true),
  parts: boolean("parts").notNull().default(false),
  expenses: boolean("expenses").notNull().default(false),
  documents: boolean("documents").notNull().default(false),
  damageIncidents: boolean("damage_incidents").notNull().default(false),
  health: boolean("health").notNull().default(false),
  ownershipHistory: boolean("ownership_history").notNull().default(false),
  photos: boolean("photos").notNull().default(false),
  selectedDocumentIds: jsonb("selected_document_ids").$type<string[]>().notNull().default([]),
  selectedPhotoPaths: jsonb("selected_photo_paths").$type<string[]>().notNull().default([]),
  expiresAt: timestamp("expires_at", { withTimezone: true }),
  expiresInDays: integer("expires_in_days"),
  revokedAt: timestamp("revoked_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  uniqueIndex("motorcycle_passport_shares_token_hash_unique").on(table.tokenHash),
  uniqueIndex("motorcycle_passport_shares_public_share_id_unique").on(table.publicShareId),
  uniqueIndex("motorcycle_passport_shares_operation_unique").on(table.createdBy, table.motorcycleId, table.operationId),
  index("motorcycle_passport_shares_motorcycle_idx").on(table.motorcycleId, table.createdAt),
  index("motorcycle_passport_shares_epoch_idx").on(table.motorcycleId, table.ownershipEpoch),
  foreignKey({
    columns: [table.ownershipEpoch, table.motorcycleId],
    foreignColumns: [motorcycleOwnershipsTable.id, motorcycleOwnershipsTable.motorcycleId],
    name: "motorcycle_passport_shares_epoch_motorcycle_fk",
  }),
  check("motorcycle_passport_shares_profile_check", sql`${table.profile} in ('PRIVATE', 'PASSPORT_BASIC', 'PASSPORT_FULL')`),
  check("motorcycle_passport_shares_expires_in_days_check", sql`${table.expiresInDays} is null or ${table.expiresInDays} between 1 and 365`),
  check("motorcycle_passport_shares_expiry_check", sql`${table.expiresAt} is null or ${table.expiresAt} > ${table.createdAt}`),
]);

/**
 * A Sale Page is a live presentation over the motorcycle and Passport source
 * tables.  It deliberately stores settings and seller-authored fields only:
 * no mileage, history, ownership, or health payload is copied here.
 */
export const motorcycleSaleListingsTable = pgTable("motorcycle_sale_listings", {
  id: text("id").primaryKey(),
  motorcycleId: text("motorcycle_id").notNull().references(() => motorcyclesTable.id),
  ownershipEpoch: text("ownership_epoch").notNull().references(() => motorcycleOwnershipsTable.id),
  createdBy: text("created_by").notNull().references(() => usersTable.id),
  createOperationId: text("create_operation_id").notNull(),
  publicCredentialHash: text("public_credential_hash").notNull(),
  status: text("status").notNull().default("DRAFT"),
  sellerDescription: text("seller_description"),
  sellerDisplayName: text("seller_display_name"),
  showSellerName: boolean("show_seller_name").notNull().default(false),
  contactEnabled: boolean("contact_enabled").notNull().default(false),
  contactMethod: text("contact_method").notNull().default("NONE"),
  contactValue: text("contact_value"),
  contactConsent: boolean("contact_consent").notNull().default(false),
  maintenance: boolean("maintenance").notNull().default(false),
  parts: boolean("parts").notNull().default(false),
  expenses: boolean("expenses").notNull().default(false),
  documents: boolean("documents").notNull().default(false),
  damageIncidents: boolean("damage_incidents").notNull().default(false),
  health: boolean("health").notNull().default(false),
  ownershipHistory: boolean("ownership_history").notNull().default(false),
  photos: boolean("photos").notNull().default(false),
  selectedDocumentIds: jsonb("selected_document_ids").$type<string[]>().notNull().default([]),
  selectedPhotoPaths: jsonb("selected_photo_paths").$type<string[]>().notNull().default([]),
  expiresAt: timestamp("expires_at", { withTimezone: true }),
  revision: integer("revision").notNull().default(1),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  uniqueIndex("motorcycle_sale_listings_public_credential_unique").on(table.publicCredentialHash),
  uniqueIndex("motorcycle_sale_listings_create_operation_unique").on(table.createdBy, table.motorcycleId, table.createOperationId),
  foreignKey({
    columns: [table.ownershipEpoch, table.motorcycleId],
    foreignColumns: [motorcycleOwnershipsTable.id, motorcycleOwnershipsTable.motorcycleId],
    name: "motorcycle_sale_listings_epoch_motorcycle_fk",
  }),
  index("motorcycle_sale_listings_motorcycle_idx").on(table.motorcycleId, table.createdAt),
  index("motorcycle_sale_listings_epoch_idx").on(table.motorcycleId, table.ownershipEpoch),
  check("motorcycle_sale_listings_status_check", sql`${table.status} in ('DRAFT', 'ACTIVE', 'SOLD', 'ARCHIVED')`),
  check("motorcycle_sale_listings_contact_method_check", sql`${table.contactMethod} in ('NONE', 'FORM', 'EMAIL', 'PHONE')`),
  check("motorcycle_sale_listings_contact_consent_check", sql`${table.contactConsent} = true or (${table.contactEnabled} = false and ${table.contactMethod} = 'NONE')`),
  check("motorcycle_sale_listings_expiry_check", sql`${table.expiresAt} is null or ${table.expiresAt} > ${table.createdAt}`),
]);

/** Durable idempotency receipts for every Sale Page mutation. */
export const motorcycleSaleListingOperationsTable = pgTable("motorcycle_sale_listing_operations", {
  id: text("id").primaryKey(),
  listingId: text("listing_id").notNull().references(() => motorcycleSaleListingsTable.id),
  ownerId: text("owner_id").notNull().references(() => usersTable.id),
  operationId: text("operation_id").notNull(),
  operationType: text("operation_type").notNull(),
  requestHash: text("request_hash").notNull(),
  response: jsonb("response").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  uniqueIndex("motorcycle_sale_listing_operations_owner_operation_unique").on(table.ownerId, table.operationId),
  index("motorcycle_sale_listing_operations_listing_idx").on(table.listingId, table.createdAt),
  check("motorcycle_sale_listing_operations_type_check", sql`${table.operationType} in ('CREATE', 'UPDATE', 'ACTIVATE', 'ARCHIVE', 'SOLD', 'PRIVACY')`),
]);

/** Authenticated rider requests are triage records, never canonical catalog identities. */
export const motorcycleCatalogRequestsTable = pgTable("motorcycle_catalog_requests", {
  id: text("id").primaryKey(),
  ownerId: text("owner_id").notNull().references(() => usersTable.id),
  requestId: text("request_id").notNull(),
  manufacturer: text("manufacturer").notNull(),
  model: text("model").notNull(),
  modelYear: integer("model_year").notNull(),
  engineSize: text("engine_size").notNull().default("UNKNOWN"),
  variant: text("variant").notNull().default("UNKNOWN"),
  market: text("market").notNull().default("UNKNOWN"),
  language: text("language").notNull().default("UNKNOWN"),
  notes: text("notes"),
  status: text("status").notNull().default("PENDING"),
  resolutionConfigurationId: text("resolution_configuration_id").references(() => motorcycleConfigurationsTable.id, { onDelete: "set null" }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  uniqueIndex("motorcycle_catalog_requests_owner_request_unique").on(table.ownerId, table.requestId),
  index("motorcycle_catalog_requests_owner_created_idx").on(table.ownerId, table.createdAt),
  index("motorcycle_catalog_requests_status_idx").on(table.status, table.createdAt),
  check("motorcycle_catalog_requests_year_check", sql`${table.modelYear} between 1885 and 2200`),
  check("motorcycle_catalog_requests_status_check", sql`${table.status} in ('PENDING', 'REVIEWING', 'RESOLVED', 'REJECTED')`),
  check("motorcycle_catalog_requests_identity_check", sql`length(trim(${table.manufacturer})) > 0 and length(trim(${table.model})) > 0 and length(trim(${table.engineSize})) > 0 and length(trim(${table.variant})) > 0 and length(trim(${table.market})) > 0 and length(trim(${table.language})) > 0`),
]);

export const insertUserSchema = createInsertSchema(usersTable);
export const insertMotorcycleSchema = createInsertSchema(motorcyclesTable);
export const insertMaintenanceScheduleSchema = createInsertSchema(maintenanceSchedulesTable);
export const insertMaintenanceRecordSchema = createInsertSchema(maintenanceRecordsTable);
export const insertRideSchema = createInsertSchema(ridesTable);
export const insertPrivateObjectCleanupJobSchema = createInsertSchema(privateObjectCleanupJobsTable);

export type User = typeof usersTable.$inferSelect;
export type Motorcycle = typeof motorcyclesTable.$inferSelect;
export type MaintenanceSchedule = typeof maintenanceSchedulesTable.$inferSelect;
export type MaintenanceRecord = typeof maintenanceRecordsTable.$inferSelect;
export type Ride = typeof ridesTable.$inferSelect;
export type MotorcycleSaleListing = typeof motorcycleSaleListingsTable.$inferSelect;
export type MotorcycleSaleListingOperation = typeof motorcycleSaleListingOperationsTable.$inferSelect;
export type MotorcycleCatalogRequest = typeof motorcycleCatalogRequestsTable.$inferSelect;
export type PrivateObjectCleanupJob = typeof privateObjectCleanupJobsTable.$inferSelect;
export type InsertPrivateObjectCleanupJob = z.infer<typeof insertPrivateObjectCleanupJobSchema>;
export type InsertMotorcycle = z.infer<typeof insertMotorcycleSchema>;

/** Curated, evidence-backed motorcycle roads; independent from user data. */
export const goldenRoadRegionsTable = pgTable("golden_road_regions", {
  code: text("code").primaryKey(),
  nameEn: text("name_en").notNull(),
  nameAr: text("name_ar").notNull(),
  nameTr: text("name_tr").notNull(),
  coverageStatus: text("coverage_status").notNull().default("NO_VERIFIED_GOLDEN_ROAD"),
});

export const goldenRoadsTable = pgTable("golden_roads", {
  id: text("id").primaryKey(),
  nameEn: text("name_en").notNull(), nameAr: text("name_ar").notNull(), nameTr: text("name_tr").notNull(),
  region: text("region").notNull().references(() => goldenRoadRegionsTable.code), city: text("city").notNull(), governorate: text("governorate").notNull(),
  category: text("category").notNull(), difficulty: text("difficulty").notNull(), roadType: text("road_type").notNull(),
  motorcycleAccess: boolean("motorcycle_access"),
  startPoint: jsonb("start_point"), endPoint: jsonb("end_point"), routeGeometry: jsonb("route_geometry"),
  routeLengthMeters: numeric("route_length_meters", { precision: 14, scale: 2 }),
  estimatedRideTimeSeconds: integer("estimated_ride_time_seconds"),
  safetyNotes: text("safety_notes").notNull().default(""), legalRestrictions: text("legal_restrictions").notNull().default(""),
  sourceUrls: jsonb("source_urls").notNull().default([]), sourceType: text("source_type").notNull(),
  evidenceLevel: text("evidence_level").notNull(), verificationStatus: text("verification_status").notNull().default("NEEDS_REVIEW"),
  geometryEvidenceUrl: text("geometry_evidence_url"),
  verifiedAt: timestamp("verified_at", { withTimezone: true }), verificationNotes: text("verification_notes").notNull().default(""),
  isPublished: boolean("is_published").notNull().default(false),
  motorcycleAccessProofUrls: jsonb("motorcycle_access_proof_urls").notNull().default([]),
  provenance: jsonb("provenance").notNull().default([]),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  index("golden_roads_region_city_idx").on(table.region, table.city),
  index("golden_roads_published_idx").on(table.isPublished, table.region),
  check("golden_roads_publish_requirements", sql`${table.isPublished} = false or (
    ${table.motorcycleAccess} = true and ${table.verificationStatus} = 'PUBLISHED' and ${table.verifiedAt} is not null
    and jsonb_array_length(${table.sourceUrls}) > 0 and jsonb_array_length(${table.motorcycleAccessProofUrls}) > 0
    and jsonb_array_length(${table.provenance}) > 0 and ${table.geometryEvidenceUrl} is not null and ${table.routeGeometry} is not null
    and ${table.startPoint} is not null and ${table.endPoint} is not null and ${table.routeLengthMeters} > 0
    and ${table.estimatedRideTimeSeconds} > 0)`),
  check("golden_roads_status_lifecycle_check", sql`${table.isPublished} = true and ${table.verificationStatus} = 'PUBLISHED' or ${table.isPublished} = false`),
]);
export type GoldenRoad = typeof goldenRoadsTable.$inferSelect;
