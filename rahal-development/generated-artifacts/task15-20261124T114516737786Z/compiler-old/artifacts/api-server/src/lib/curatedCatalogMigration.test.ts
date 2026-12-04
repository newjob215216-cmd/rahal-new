import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const migration = readFileSync(new URL("../../../../lib/db/migrations/0037_expanded_motorcycle_catalog.sql", import.meta.url), "utf8");
const catalogRoute = readFileSync(
  new URL("../routes/motorcycleCatalog.ts", import.meta.url),
  "utf8",
);

describe("curated motorcycle catalog migration contract", () => {
  it("contains 25 requested manufacturers and bounded representative families", () => {
    const manufacturers = [...migration.matchAll(/\('([^']+)',\s*'([^']+)',\s*'[^']+',\s*'[^']+',\s*'GLOBAL',\s*'en',\s*(\d+),\s*(\d+)\)/g)]
      .map((match) => match[1]);
    expect(new Set(manufacturers)).toHaveLength(25);
    expect(migration).toContain("('Honda','Africa Twin','1084cc','Adventure Sports'");
    expect(migration).toContain("('Honda','Africa Twin','1084cc','Standard'");
    expect(migration).toContain("generate_series(m.\"start_year\", m.\"end_year\")");
    expect(migration).not.toContain("DELETE FROM \"motorcycle_configurations\"");
    expect(migration).not.toContain("supported\" = false");
  });

  it("uses normalized-key conflict resolution and preserves dependencies", () => {
    expect(migration).toContain('ON CONFLICT ("normalized_key") DO UPDATE');
    expect(migration).toContain('CREATE TEMP TABLE "_rahal_expanded_catalog_resolved"');
    expect(migration).toContain('ON CONFLICT ("configuration_id") DO NOTHING');
  });

  it("keeps curated provenance honest and does not manufacture evidence", () => {
    expect(migration).toContain("'UNKNOWN', 'IMPORTED'");
    expect(migration).toContain("'UNAVAILABLE', 'catalog-source-curated-expansion-2026'");
    expect(migration).toContain('SELECT "id", NULL, \'UNAVAILABLE\', NULL');
    expect(migration).not.toMatch(/MANUFACTURER_VERIFIED|MANUFACTURER_LICENSED|OFFICIAL_SOURCE|MANUFACTURER_PORTAL|LICENSED/);
    expect(migration).not.toMatch(/INSERT INTO "motorcycle_sources"/);
  });

  it("keeps selector queries supported-only and filters models by manufacturer and year", () => {
    expect(catalogRoute).toContain('eq(t.motorcycleConfigurationsTable.supported, true)');
    expect(catalogRoute).toContain('eq(t.motorcycleConfigurationsTable.modelYear, modelYear)');
    expect(catalogRoute).toContain("groupBy(t.motorcycleConfigurationsTable.model)");
    expect(catalogRoute).toContain("orderBy(asc(t.motorcycleConfigurationsTable.model))");
  });
});