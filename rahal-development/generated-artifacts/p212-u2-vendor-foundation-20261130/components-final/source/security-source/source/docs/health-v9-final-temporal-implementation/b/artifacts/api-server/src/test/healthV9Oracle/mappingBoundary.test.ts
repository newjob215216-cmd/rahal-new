import { beforeEach, afterEach, describe, expect, it, vi } from "vitest";
import type {} from "pino-http";
import { loadHealthSourceFrame } from "../../routes/healthIntelligence";
import { assertExact } from "./assertions";

// SUT-only boundary driver. No production output is used to construct expectations.
// Mapping-only observation: guards are explicitly mocked; this suite proves
// neither source admission nor transaction/provenance qualification.
vi.mock("../../lib/healthPhaseExecutor", () => ({assertProtectedCollectionDb:vi.fn(),ownedHealthPhase:vi.fn(()=>{throw Error("MAPPING_TEST_FORBIDS_COORDINATOR");})}));
vi.mock("../../lib/healthLiveAdmission", () => ({registerLiveFrame:(_db:unknown,frame:any)=>frame,calculateDetachedHealth:vi.fn(()=>{throw Error("MAPPING_TEST_FORBIDS_CALCULATION");})}));
const harness = vi.hoisted(() => ({
  input: undefined as unknown, admitted: true,
  items: [] as Record<string, unknown>[],
  conflicts: [] as unknown[], service: [] as unknown[], history: [] as unknown[],
}));
vi.mock("../../lib/authenticatedUser", () => ({ authenticatedUserId: () => "actor" }));
vi.mock("../../lib/garageAccess", () => ({
  GarageLockedError: class extends Error {}, lockGarageOwner: vi.fn(), resolveAccessibleMotorcycle: vi.fn(),
}));
vi.mock("../../routes/maintenance", () => ({
  load: async () => harness.admitted ? ({
    bike: { current_mileage: "12000.000", revision: 7 },
    context: { variant: "saved", market: "saved-market", language: "en", severeUseConditions: [] },
    requestedSevereUseConditions: ["dust"], facts: [], conflicts: harness.conflicts, calculationHistory: [],
    history:[], completionOrigins:new Map(),
  }) : null,
}));
vi.mock("../../lib/maintenanceEngine", () => ({
  calculateMaintenance: (input: unknown) => {
    assertExact({
      context: { variant: "saved", market: "saved-market", language: "en", severeUseConditions: [] },
      currentMileage: 12000, asOf: new Date("2026-01-01T00:00:00.000Z"), facts: [],
      conflicts: harness.conflicts, history: [], severeUseConditions: ["dust"],
    }, input, "MAINTENANCE_INPUT");
    return { items: harness.items };
  },
}));
vi.mock("../../lib/healthEngine", () => ({
  HEALTH_CALCULATION_VERSION: "9.0.0",
  HEALTH_CODE_CATALOG: ["MAINTENANCE_SCHEDULE_UPCOMING", "MAINTENANCE_SCHEDULE_APPROACHING",
    "MAINTENANCE_SCHEDULE_DUE", "MAINTENANCE_SCHEDULE_OVERDUE", "MAINTENANCE_SCHEDULE_COMPLETED",
    "COMPONENT_SERVICE_RECORDED", "SERVICE_HISTORY_RECORDED", "EVIDENCE_COVERAGE_PRESENT"],
  calculateHealth: (input: unknown) => { harness.input = input; throw Error("QUALIFICATION_CAPTURE_COMPLETE"); },
}));
const coverage = { id: "coverage:available", sourceKey: "coverage-system", category: "evidence_coverage",
  provenance: "SYSTEM_GENERATED", health: 60, positive: "EVIDENCE_COVERAGE_PRESENT" };
function item(status: string, label = "brake pad", completion?: Record<string, unknown>) {
  return { status, item: { key: "", label }, serviceGroup: "", ruleKey: "rule", lastCompletion: completion };
}
async function observe() {
  const execute = vi.fn()
    .mockResolvedValueOnce({ rows: [{ id: "epoch", started_at: new Date("2025-01-01Z") }] })
    .mockResolvedValueOnce({ rows: harness.service })
    .mockResolvedValueOnce({ rows: harness.history });
  const transaction = vi.fn(() => { throw Error("FORBIDDEN_PERSISTENCE"); });
  const frame = await loadHealthSourceFrame({execute,transaction}, "symbol", "actor",
    new Date("2026-01-01T00:00:00.000Z"), {query:{variant:"untrusted-request"}} as never);
  harness.input=frame?.input;
  expect(transaction).not.toHaveBeenCalled();
  expect(execute).toHaveBeenCalledTimes(3);
  return harness.input as { evidence: Record<string, unknown>[]; conflicts: unknown[]; warnings: string[]; uncertaintyEvents: number };
}
beforeEach(() => {
  vi.useFakeTimers(); vi.setSystemTime(new Date("2026-01-01T00:00:00.000Z"));
  harness.input = undefined; harness.admitted = true;
  harness.items = []; harness.conflicts = []; harness.service = []; harness.history = [];
});
afterEach(() => vi.useRealTimers());
describe("real Health adapter input boundary, captured before calculation/persistence", () => {
  it("does not calculate when source admission fails", async () => {
    harness.admitted = false;
    expect(await loadHealthSourceFrame({}, "symbol", "actor",new Date("2026-01-01T00:00:00.000Z"), { query: {} } as never)).toBeNull();
    expect(harness.input).toBeUndefined();
  });
  it.each([
    ["OVERDUE", 20, false], ["DUE", 45, false], ["APPROACHING", 65, true],
    ["COMPLETED", 90, true], ["UPCOMING", 78, true],
  ] as const)("maps maintenance %s from independent literal expectations", async (status, health, positive) => {
    harness.items = [item(status)];
    const actual = await observe();
    assertExact([{
      id: "maintenance:rule", sourceKey: "schedule:rule", category: "maintenance",
      provenance: "SYSTEM_GENERATED", health,
      positive: positive ? `MAINTENANCE_SCHEDULE_${status}` : undefined,
      negative: positive ? undefined : `MAINTENANCE_SCHEDULE_${status}`,
      warning: status === "DUE" || status === "OVERDUE" ? `MAINTENANCE_SCHEDULE_${status}` : undefined,
    }, coverage], actual.evidence);
  });
  it.each([
    ["brake fluid", "brakes"], ["tyre", "tires"], ["sprocket", "chain_final_drive"],
    ["oil", "fluids"], ["battery", "electrical_battery"], ["fork", "suspension"],
    ["clutch", "engine_drivetrain"], ["unrecognized", null],
  ])("qualifies category precedence for %s", async (label, category) => {
    harness.items = [item("COMPLETED", label!, { verification: "document_verified", completedAt: "2025-12-01T00:00:00Z", completedMileage: 10000 })];
    const actual = await observe();
    const completions = actual.evidence.filter(e => String(e.id).startsWith("completion:"));
    assertExact(category ? [{
      id: "completion:rule", sourceKey: "completion:rule", category, provenance: "DOCUMENT_VERIFIED",
      health: 85, recordedAt: "2025-12-01T00:00:00Z", recordedMileage: 10000, mileageRelevant: true,
      positive: "COMPONENT_SERVICE_RECORDED",
    }] : [], completions);
  });
  it.each([
    ["document_verified", "DOCUMENT_VERIFIED"], ["DOCUMENT_VERIFIED", "DOCUMENT_VERIFIED"],
    ["workshop_verified", "WORKSHOP_VERIFIED"], ["WORKSHOP_VERIFIED", "WORKSHOP_VERIFIED"],
    ["verified", "WORKSHOP_VERIFIED"], ["SYSTEM_GENERATED", "SYSTEM_GENERATED"],
    ["owner_recorded", "OWNER_REPORTED"], ["OWNER_REPORTED", "OWNER_REPORTED"],
    ["MANUFACTURER_BACKED_COMPLETION", "UNKNOWN"], ["other", "UNKNOWN"],
  ])("qualifies service alias %s without importing the mapper", async (verification, provenance) => {
    harness.service = [{ id: "service-source", verification, completed_mileage: "9000.000", completed_at: "2025-12-01T00:00:00Z" }];
    const actual = await observe();
    assertExact([{
      id: "service:service-source", sourceKey: `service:${provenance}`, category: "service_history",
      provenance, health: 80, recordedAt: "2025-12-01T00:00:00Z", recordedMileage: 9000, mileageRelevant: true,
      positive: "SERVICE_HISTORY_RECORDED",
    }, coverage], actual.evidence);
  });
  it("qualifies exclusions, conflict locality and history-derived uncertainty", async () => {
    harness.items = [item("INSUFFICIENT_EVIDENCE"), item("CONFLICTING_EVIDENCE")];
    harness.conflicts = [{ id: "conflict" }];
    harness.history = [{ event_type: "DAMAGE" }, { event_type: "INCIDENT" }, { event_type: "OTHER" }];
    const actual = await observe();
    assertExact([], actual.evidence);
    assertExact([{ category: "maintenance", description: "APPLICABLE_MAINTENANCE_EVIDENCE_CONFLICT" }], actual.conflicts);
    assertExact(["DAMAGE_REPORTED", "INCIDENT_REPORTED", "CONFLICTING_EVIDENCE"], actual.warnings);
    assertExact(2, actual.uncertaintyEvents);
  });
});