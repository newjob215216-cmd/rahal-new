export const SUPPORTED_MARKETS = new Set([
  "GLOBAL", "US", "CA", "CANADA", "EU", "EUROPE", "UK", "TR", "TÜRKIYE",
  "TURKEY", "SA", "SAUDI_ARABIA", "GCC", "MIDDLE_EAST", "ASIA", "AU",
  "AUSTRALIA", "UNKNOWN",
]);

type AnyRow = Record<string, any>;

export type CatalogQualityInput = {
  configurations?: AnyRow[];
  configurationSources?: AnyRow[];
  specs?: AnyRow[];
  images?: AnyRow[];
  catalogSources?: AnyRow[];
  knowledgeProfiles?: AnyRow[];
  profileSources?: AnyRow[];
  manufacturerSources?: AnyRow[];
  conflicts?: AnyRow[];
  importRuns?: AnyRow[];
  importTasks?: AnyRow[];
  registrationFailures?: AnyRow[];
};

const key = (value: unknown) => String(value ?? "").trim().toLocaleLowerCase();
const countAliasDuplicates = (rows: AnyRow[], fields: string[]) => {
  const groups = new Map<string, Set<string>>();
  for (const row of rows) {
    const raw = fields.map((field) => String(id(row, field) ?? "").trim()).join("|");
    const normalized = fields.map((field) => key(id(row, field))).join("|");
    if (!normalized.replaceAll("|", "")) continue;
    const values = groups.get(normalized) ?? new Set<string>();
    values.add(raw);
    groups.set(normalized, values);
  }
  return [...groups.values()].filter((values) => values.size > 1).length;
};
const countExactDuplicates = (values: string[]) =>
  [...new Set(values.filter(Boolean))].filter((value) => values.filter((v) => v === value).length > 1).length;
const id = (row: AnyRow, name: string) => row[name] ?? row[name.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`)];

/**
 * Pure catalog audit used by both the CLI report and tests. It reports defects
 * rather than repairing rows, so an audit can never silently change evidence.
 */
export function validateCatalogQuality(input: CatalogQualityInput, now = new Date().getUTCFullYear()) {
  const configurations = input.configurations ?? [];
  const sourceIds = new Set((input.catalogSources ?? []).map((row) => String(id(row, "id"))));
  const configurationIds = new Set(configurations.map((row) => String(id(row, "id"))));
  const sourceLinks = input.configurationSources ?? [];
  const linksByConfiguration = new Set(sourceLinks.map((row) => `${id(row, "configurationId")}|${id(row, "sourceId")}`));
  const duplicateManufacturers = countAliasDuplicates(configurations, ["manufacturer"]);
  const duplicateModels = countAliasDuplicates(configurations, ["manufacturer", "model"]);
  const duplicateConfigurations = countExactDuplicates(configurations.map((row) => key(id(row, "normalizedKey"))));
  const invalidYears = configurations.filter((row) => {
    const year = Number(id(row, "modelYear"));
    return !Number.isInteger(year) || year < 1885 || year > now + 1;
  }).length;
  const invalidMarkets = configurations.filter((row) => !SUPPORTED_MARKETS.has(String(id(row, "market") || "UNKNOWN").trim().toUpperCase())).length;
  // UNKNOWN is an explicit valid identity value for sources such as vPIC that
  // do not establish trim. Only blank variants are malformed.
  const missingVariants = configurations.filter((row) => !String(id(row, "variant") ?? "").trim()).length;
  const missingSourceMappings = configurations.filter((row) =>
    !sourceLinks.some((link) => String(id(link, "configurationId")) === String(id(row, "id")) &&
      sourceIds.has(String(id(link, "sourceId"))))).length;
  const badSourceMappings = sourceLinks.filter((row) =>
    !configurationIds.has(String(id(row, "configurationId"))) || !sourceIds.has(String(id(row, "sourceId")))).length;
  const specs = input.specs ?? [];
  const images = input.images ?? [];
  const missingSpecMappings = configurations.filter((row) => {
    const spec = specs.find((candidate) => String(id(candidate, "configurationId")) === String(id(row, "id")));
    return !spec || (id(spec, "sourceId") != null && !sourceIds.has(String(id(spec, "sourceId"))));
  }).length;
  const missingImageMappings = configurations.filter((row) => {
    const image = images.find((candidate) => String(id(candidate, "configurationId")) === String(id(row, "id")));
    return !image || (id(image, "sourceId") != null && !sourceIds.has(String(id(image, "sourceId"))));
  }).length;
  const profiles = input.knowledgeProfiles ?? [];
  const profileIds = new Set(profiles.map((row) => String(id(row, "id"))));
  const profileSources = input.profileSources ?? [];
  // Catalog coverage does not require a knowledge profile. A VERIFIED profile,
  // however, must resolve to a catalog identity and carry source provenance.
  const missingProfileMappings = profiles.filter((profile) => {
    if (id(profile, "status") !== "VERIFIED") return false;
    return !configurationIds.has(String(id(profile, "configurationId"))) ||
      !profileSources.some((link) => profileIds.has(String(id(link, "profileId"))) &&
        String(id(link, "profileId")) === String(id(profile, "id")));
  }).length;
  const unknownMarkets = configurations.filter((row) => key(id(row, "market")) === "unknown" || !id(row, "market")).length;
  const unsupported = configurations.filter((row) => id(row, "supported") === false).length;
  const supportedConfigurations = configurations.filter((row) => id(row, "supported") !== false);
  const distribution = {
    manufacturers: [...new Set(supportedConfigurations.map((row) => String(id(row, "manufacturer") ?? "").trim()).filter(Boolean))].sort(),
    models: [...new Set(supportedConfigurations.map((row) => `${id(row, "manufacturer")}|${id(row, "model")}`))].sort(),
    years: [...new Set(supportedConfigurations.map((row) => Number(id(row, "modelYear"))).filter(Number.isInteger))].sort((a, b) => a - b),
    configurationsByManufacturer: Object.fromEntries(
      [...new Set(supportedConfigurations.map((row) => String(id(row, "manufacturer") ?? "").trim()).filter(Boolean))].sort()
        .map((manufacturer) => [manufacturer, supportedConfigurations.filter((row) => id(row, "manufacturer") === manufacturer).length]),
    ),
  };
  const registrationFailures = input.registrationFailures ?? [];

  const importRuns = input.importRuns ?? [];
  const importTasks = input.importTasks ?? [];
  const vpicTasks = importTasks.filter((row) => String(id(row, "runId") ?? "").length > 0);
  const failedTasks = vpicTasks.filter((row) => id(row, "status") === "FAILED").length;
  const coverageGaps = [
    unknownMarkets ? `${unknownMarkets} configurations have UNKNOWN market` : null,
    configurations.filter((row) => key(id(row, "variant")) === "unknown").length
      ? "Imported configurations have UNKNOWN variant and require manufacturer evidence for enrichment" : null,
    configurations.length && specs.filter((row) => id(row, "verificationStatus") === "MANUFACTURER_VERIFIED").length === 0
      ? "No manufacturer-verified specifications are present" : null,
    configurations.length && images.filter((row) => id(row, "licenseStatus") === "LICENSED").length === 0
      ? "No licensed catalog images are present" : null,
  ].filter((gap): gap is string => Boolean(gap));
  return {
    coverage: {
      manufacturers: new Set(configurations.map((row) => key(id(row, "manufacturer"))).filter(Boolean)).size,
      models: new Set(configurations.map((row) => `${key(id(row, "manufacturer"))}|${key(id(row, "model"))}`).filter(Boolean)).size,
      modelYears: configurations.length ? new Set(configurations.map((row) => `${key(id(row, "manufacturer"))}|${key(id(row, "model"))}|${id(row, "modelYear")}`)).size : 0,
      exactConfigurations: new Set(configurations.map((row) => key(id(row, "normalizedKey"))).filter(Boolean)).size,
      markets: new Set(configurations.map((row) => key(id(row, "market"))).filter(Boolean)).size,
      verifiedSpecifications: specs.filter((row) => id(row, "verificationStatus") === "MANUFACTURER_VERIFIED").length,
      manufacturerKnowledgeProfiles: profiles.filter((row) => id(row, "status") === "VERIFIED").length,
      officialManuals: (input.manufacturerSources ?? []).filter((row) => id(row, "sourceType") === "OWNER_MANUAL" || id(row, "sourceType") === "SERVICE_MANUAL").length,
      officialSources: (input.manufacturerSources ?? []).filter((row) => id(row, "verificationState") === "OFFICIAL_SOURCE" || id(row, "provenanceType") === "MANUFACTURER_PORTAL").length,
      verifiedImages: images.filter((row) => id(row, "licenseStatus") === "LICENSED").length,
      conflictingRecords: (input.conflicts ?? []).filter((row) => id(row, "status") !== "RESOLVED").length,
      unsupportedRecords: unsupported,
      unknownMarketRecords: unknownMarkets,
    },
    checks: {
      duplicateManufacturers,
      duplicateModels,
      duplicateExactConfigurations: duplicateConfigurations,
      invalidYears,
      invalidMarkets,
      missingVariants,
      missingSourceMappings,
      invalidSourceMappings: badSourceMappings,
      missingSpecificationMappings: missingSpecMappings,
      missingImageMappings: missingImageMappings,
      missingKnowledgeProfileMappings: missingProfileMappings,
    },
    valid: [duplicateManufacturers, duplicateModels, duplicateConfigurations, invalidYears, invalidMarkets,
      missingVariants, missingSourceMappings, badSourceMappings, missingSpecMappings, missingImageMappings,
      missingProfileMappings, registrationFailures.length].every((count) => count === 0),
    status: [duplicateManufacturers, duplicateModels, duplicateConfigurations, invalidYears, invalidMarkets,
      missingVariants, missingSourceMappings, badSourceMappings, missingSpecMappings, missingImageMappings,
      missingProfileMappings, registrationFailures.length].every((count) => count === 0) ? "PASS" : "FAIL",
    distribution,
    registrationFailures: registrationFailures.length,
    importedRows: supportedConfigurations.length,
    sourceCount: sourceIds.size,
    linkedSourceRows: linksByConfiguration.size,
    sourceHealth: {
      importRuns: importRuns.length,
      latestRunStatus: importRuns.at(-1) ? id(importRuns.at(-1)!, "status") : null,
      trackedTasks: vpicTasks.length,
      failedTasks,
      pendingTasks: vpicTasks.filter((row) => ["PENDING", "RUNNING"].includes(String(id(row, "status")))).length,
    },
    coverageGaps,
  };
}

/** Read-only database report. It intentionally returns raw rows to the pure auditor. */
export async function buildCatalogQualityReport(database: any) {
  const client = database.db ?? database;
  const tables = await Promise.all([
    client.select().from(database.motorcycleConfigurationsTable),
    client.select().from(database.motorcycleConfigurationSourcesTable),
    client.select().from(database.motorcycleConfigurationSpecsTable),
    client.select().from(database.motorcycleConfigurationImagesTable),
    client.select().from(database.catalogSourcesTable),
    client.select().from(database.motorcycleKnowledgeProfilesTable),
    client.select().from(database.motorcycleKnowledgeProfileSourcesTable),
    client.select().from(database.motorcycleSourcesTable),
    client.select().from(database.manufacturerFactConflictsTable),
    client.select().from(database.catalogImportRunsTable),
    client.select().from(database.catalogImportTasksTable),
  ]);
  return validateCatalogQuality({
    configurations: tables[0], configurationSources: tables[1], specs: tables[2], images: tables[3],
    catalogSources: tables[4], knowledgeProfiles: tables[5], profileSources: tables[6],
    manufacturerSources: tables[7], conflicts: tables[8], importRuns: tables[9], importTasks: tables[10],
  });
}

if (/catalogQuality\.(?:ts|mjs)$/.test(process.argv[1] ?? "")) {
  import("@workspace/db").then(async (database) => {
    const report = await buildCatalogQualityReport(database);
    console.log(JSON.stringify(report, null, 2));
    if (!report.valid) process.exitCode = 2;
  }).catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  });
}