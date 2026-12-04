import { verifyFocusedHealthIsolation } from "./helpers/focusedHealthIsolation";
import type { SQL } from "drizzle-orm";
import { PgDialect } from "drizzle-orm/pg-core";
import { describe, expect, it, vi } from "vitest";
import { composePassport } from "../routes/passport";
import { loadCurrentPersistedHealthForPassport } from "../routes/healthIntelligence";

// Invoke the real composer/loader with an execute-only in-memory seam.
// No app, HTTP handler, database module, pool or authorization grant is used.
const motorcycleId = "internal-bike";
const ownerId = "current-owner";
const epoch = "current-epoch";
const snapshotId = "persisted-snapshot";
const dialect = new PgDialect();
const settings = {
  maintenance: false, parts: false, expenses: false, documents: false,
  damageIncidents: false, health: true, ownershipHistory: false, photos: false,
  selectedDocumentIds: [], selectedPhotoPaths: [],
};
const expectedHealth = {
  overallScore: 72, overallStatus: "GOOD", confidence: 64, evidenceCoverage: 58,
  calculatedAt: "2026-01-01T00:00:00.000Z", calculationVersion: "9.0.0",
  warnings: [], positiveFactors: ["SERVICE_HISTORY_RECORDED"], negativeFactors: [],
  missingEvidence: [], categories: [{
    id: "brakes", score: 70, status: "GOOD", confidence: 60, evidenceCoverage: 50,
    positiveFactors: [], negativeFactors: [], warnings: [], missingEvidence: [],
    evidenceCount: 2,
  }],
};

type HealthRead = "ownership" | "snapshot" | "categories";
function fixture(options: { missing?: "ownership" | "snapshot"; fail?: HealthRead } = {}) {
  const error = new Error(`Unavailable ${options.fail} read`);
  const rawSnapshot = {
    id: snapshotId, motorcycle_id: motorcycleId, ownership_epoch: epoch,
    overall_score: "72", overall_status: "GOOD", confidence: "64", evidence_coverage: "58",
    calculated_at: expectedHealth.calculatedAt, calculation_version: "9.0.0",
    warnings: [], positive_factors: ["SERVICE_HISTORY_RECORDED"], negative_factors: [],
    missing_evidence: [], source_references: ["PRIVATE_SOURCE_REFERENCE"],
  };
  const rawCategory = {
    snapshot_id: snapshotId, category_id: "brakes", score: "70", status: "GOOD",
    confidence: "60", evidence_coverage: "50", positive_factors: [], negative_factors: [],
    warnings: [], missing_evidence: [], evidence_count: "2",
  };
  const reads: string[] = [];
  const db = {
    execute: vi.fn(async (query: SQL) => {
      const decoded = dialect.sqlToQuery(query);
      const text = decoded.sql.replace(/\s+/g, " ").trim();
      // Verify the actual producer's selectors; these assertions are not a SQL
      // interpreter or proof that any installed database satisfies the query.
      expect(text).toMatch(/^select /);
      if (text.startsWith("select id, rahal_motorcycle_id")) {
        reads.push("motorcycle");
        expect(text).toContain("where id=$1 and owner_id=$2 and deleted_at is null limit 1");
        expect(decoded.params).toEqual([motorcycleId, ownerId]);
        return { rows: [{
          id: motorcycleId, rahal_motorcycle_id: "RAHAL-PUBLIC-BIKE",
          manufacturer: "Test", model: "Model", model_year: "2026",
          engine_size: "500", current_mileage: "2500",
        }] };
      }
      let stage: HealthRead;
      if (text.includes("from motorcycle_ownerships")) {
        stage = "ownership";
        expect(text).toContain("where motorcycle_id=$1 and owner_id=$2 and status='CURRENT' limit 1");
        expect(decoded.params).toEqual([motorcycleId, ownerId]);
      } else if (text.includes("from health_snapshots")) {
        stage = "snapshot";
        expect(text).toContain("where motorcycle_id=$1 and ownership_epoch=$2 order by calculated_at desc, id desc limit 1");
        expect(decoded.params).toEqual([motorcycleId, epoch]);
      } else if (text.includes("from health_category_results")) {
        stage = "categories";
        expect(text).toContain("where snapshot_id=$1 order by category_id limit 10");
        expect(decoded.params).toEqual([snapshotId]);
      } else {
        throw new Error(`Unexpected composition query: ${text}`);
      }
      reads.push(stage);
      if (options.fail === stage) throw error;
      if (options.missing === stage) return { rows: [] };
      return { rows: stage === "ownership" ? [{ id: epoch }]
        : stage === "snapshot" ? [rawSnapshot] : [rawCategory] };
    }),
  };
  return { db, reads, error, rawSnapshot, rawCategory };
}

describe("Passport persisted-Health composition (database-free)", () => {
  it("enforces shared I/O isolation even when forbidden exceptions are caught", verifyFocusedHealthIsolation);

  it("selects the current epoch and retains persisted motorcycle identity in the loader DTO", async () => {
    const f = fixture();
    const before = JSON.stringify([f.rawSnapshot, f.rawCategory]);
    expect(await loadCurrentPersistedHealthForPassport(f.db, motorcycleId, ownerId))
      .toEqual({ motorcycleId, ...expectedHealth });
    expect(f.reads).toEqual(["ownership", "snapshot", "categories"]);
    expect(JSON.stringify([f.rawSnapshot, f.rawCategory])).toBe(before);
  });

  it("removes internal Health identity while projecting public motorcycle metadata separately", async () => {
    const f = fixture();
    const before = JSON.stringify([f.rawSnapshot, f.rawCategory]);
    const value = await composePassport(f.db, motorcycleId, ownerId, settings);
    expect(value.identity).toEqual({
      publicId: "RAHAL-PUBLIC-BIKE", manufacturer: "Test", model: "Model",
      year: 2026, engine: "500", currentMileage: 2500,
    });
    expect(value.sections).toEqual({ health: expectedHealth });
    expect(value.sections.health).not.toHaveProperty("motorcycleId");
    expect(JSON.stringify(value.sections.health)).not.toContain("RAHAL-PUBLIC-BIKE");
    for (const privateValue of [motorcycleId, ownerId, epoch, snapshotId, "PRIVATE_SOURCE_REFERENCE"]) {
      expect(JSON.stringify(value)).not.toContain(privateValue);
    }
    expect(f.reads).toEqual(["motorcycle", "ownership", "snapshot", "categories"]);
    expect(JSON.stringify([f.rawSnapshot, f.rawCategory])).toBe(before);
  });

  it.each(["ownership", "snapshot"] as const)("does not fabricate Health when %s is missing", async missing => {
    const loader = fixture({ missing });
    expect(await loadCurrentPersistedHealthForPassport(loader.db, motorcycleId, ownerId)).toBeNull();
    const composed = fixture({ missing });
    const value = await composePassport(composed.db, motorcycleId, ownerId, settings);
    expect(value.identity.publicId).toBe("RAHAL-PUBLIC-BIKE");
    expect(value.sections).toEqual({});
    const expectedReads = missing === "ownership" ? ["ownership"] : ["ownership", "snapshot"];
    expect(loader.reads).toEqual(expectedReads);
    expect(composed.reads).toEqual(["motorcycle", ...expectedReads]);
  });

  it.each(["ownership", "snapshot", "categories"] as const)(
    "propagates an unavailable %s read without returning partial or invented Health", async fail => {
      const loader = fixture({ fail });
      await expect(loadCurrentPersistedHealthForPassport(loader.db, motorcycleId, ownerId))
        .rejects.toBe(loader.error);
      const composed = fixture({ fail });
      await expect(composePassport(composed.db, motorcycleId, ownerId, settings))
        .rejects.toBe(composed.error);
      const expectedReads = ["ownership", "snapshot", "categories"].slice(
        0, ["ownership", "snapshot", "categories"].indexOf(fail) + 1,
      );
      expect(loader.reads).toEqual(expectedReads);
      expect(composed.reads).toEqual(["motorcycle", ...expectedReads]);
    },
  );
});
