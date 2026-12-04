import { describe, expect, it } from "vitest";
import { buildCatalogQualityReport, validateCatalogQuality } from "./catalogQuality";

describe("catalog quality audit", () => {
  it("reports exact coverage and identity/provenance defects without repairing data", () => {
    const report = validateCatalogQuality({
      catalogSources: [{ id: "vpic" }],
      configurations: [
        { id: "a", manufacturer: "Honda", model: "CB", modelYear: 2024, variant: "UNKNOWN", market: "US", normalizedKey: "same", supported: true },
        { id: "b", manufacturer: " honda ", model: "CB", modelYear: 2300, variant: "", market: "MARS", normalizedKey: "same", supported: false },
      ],
      configurationSources: [{ configurationId: "a", sourceId: "vpic" }, { configurationId: "missing", sourceId: "vpic" }],
      specs: [{ configurationId: "a", verificationStatus: "MANUFACTURER_VERIFIED", sourceId: "vpic" }],
      images: [{ configurationId: "a", licenseStatus: "LICENSED", sourceId: "vpic" }],
      knowledgeProfiles: [{ id: "p", configurationId: "a", status: "VERIFIED" }],
      profileSources: [{ profileId: "p" }],
      manufacturerSources: [{ sourceType: "OWNER_MANUAL", verificationState: "OFFICIAL_SOURCE" }],
      conflicts: [{ status: "OPEN" }],
    }, 2025);
    expect(report.valid).toBe(false);
    expect(report.checks.duplicateManufacturers).toBe(1);
    expect(report.checks.duplicateModels).toBe(1);
    expect(report.checks.duplicateExactConfigurations).toBe(1);
    expect(report.checks.invalidYears).toBe(1);
    expect(report.checks.invalidMarkets).toBe(1);
    expect(report.checks.missingVariants).toBe(1);
    expect(report.checks.invalidSourceMappings).toBe(1);
    expect(report.coverage).toMatchObject({
      manufacturers: 1, models: 1, exactConfigurations: 1, verifiedSpecifications: 1,
      manufacturerKnowledgeProfiles: 1, officialManuals: 1, officialSources: 1,
      verifiedImages: 1, conflictingRecords: 1, unsupportedRecords: 1,
    });
  });

  it("can produce a read-only report from a database-shaped adapter", async () => {
    const rows: Record<string, unknown[]> = {
      motorcycleConfigurationsTable: [{ id: "a", manufacturer: "Honda", model: "CB", modelYear: 2024, variant: "STD", market: "US", normalizedKey: "a", supported: true }],
      motorcycleConfigurationSourcesTable: [{ configurationId: "a", sourceId: "s" }],
      motorcycleConfigurationSpecsTable: [{ configurationId: "a", specs: {}, verificationStatus: "UNAVAILABLE", sourceId: "s" }],
      motorcycleConfigurationImagesTable: [{ configurationId: "a", licenseStatus: "UNAVAILABLE", sourceId: "s" }],
      catalogSourcesTable: [{ id: "s" }],
      motorcycleKnowledgeProfilesTable: [],
      motorcycleKnowledgeProfileSourcesTable: [],
      motorcycleSourcesTable: [],
      manufacturerFactConflictsTable: [],
    };
    const database: any = { select: () => ({ from: (table: string) => Promise.resolve(rows[table] ?? []) }) };
    for (const table of Object.keys(rows)) database[table] = table;
    const report = await buildCatalogQualityReport(database);
    expect(report.coverage.exactConfigurations).toBe(1);
    expect(report.checks.invalidSourceMappings).toBe(0);
  });

  it("accepts explicit UNKNOWN dimensions and does not require profiles for baseline catalog rows", () => {
    const report = validateCatalogQuality({
      catalogSources: [{ id: "vpic" }],
      configurations: [{
        id: "a", manufacturer: "Honda", model: "CB", modelYear: 2024,
        variant: "UNKNOWN", market: "UNKNOWN", normalizedKey: "a", supported: true,
      }],
      configurationSources: [{ configurationId: "a", sourceId: "vpic" }],
      specs: [{ configurationId: "a", verificationStatus: "UNAVAILABLE", sourceId: "vpic" }],
      images: [{ configurationId: "a", licenseStatus: "UNAVAILABLE", sourceId: "vpic" }],
    }, 2026);
    expect(report.valid).toBe(true);
    expect(report.checks.missingVariants).toBe(0);
    expect(report.checks.missingKnowledgeProfileMappings).toBe(0);
  });
});