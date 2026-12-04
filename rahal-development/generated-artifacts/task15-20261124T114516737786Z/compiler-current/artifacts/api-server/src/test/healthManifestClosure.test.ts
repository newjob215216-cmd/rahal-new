import { describe, expect, it } from "vitest";
import {
  canonicalManifest, equivalentManifests, productionReplayBoundary, mixedVersionProjection,
  deletionSummary, advanceDeletion, createClosureSimulation, type ClosureManifest,
} from "../lib/healthManifestClosure";
import { auditScenarios, earlier, fixture, later, now } from "./healthManifestClosureFixtures";

const unavailable = (f: ReturnType<typeof fixture>) => {
  const r = f.run();
  expect(["STORED_RESULT", "UNAVAILABLE_TO_REPLAY"]).toContain(r.state);
  expect(r.productionAuthorized).toBe(false);
};
const alter = (f: ReturnType<typeof fixture>, edit: (m: ClosureManifest) => void) => {
  edit(f.observation.actualManifest); unavailable(f);
};
describe("D09 exact governing audit §15 synthetic acceptance matrix", () => {
  it.each(auditScenarios.map((name, i) => [i + 1, name] as const))("%i %s", (n) => {
    const f = fixture();
    expect(f.run().state).toBe("REPLAYABLE"); // positive control: tests aren't an always-deny stub
    switch (n) {
      case 1: f.request.requester = "owner_B"; unavailable(f); break;
      case 2: f.request.scope.epoch = "epoch_B"; expect(f.run().state).toBe("UNAVAILABLE_TO_REPLAY"); break;
      case 3: f.observation.sourceStatus[0].availability = "DELETED"; unavailable(f); break;
      case 4: expect(() => f.simulation.replay(f.mh, f.gh, { ...f.request,
        objectPath: "/owner_A/private_invoice" }, f.observation, now)).toThrow(); break;
      case 5: f.observation.origin = "CACHE"; f.request.requester = "owner_B"; unavailable(f); break;
      case 6:
        f.copies.DATABASE = "LOCALLY_REMOVED"; f.copies.ATTACHMENT = "PENDING";
        f.observation.sourceStatus[0].availability = "DELETED"; unavailable(f);
        expect(deletionSummary(f.copies).states.ATTACHMENT).toBe("PENDING"); break;
      case 7: f.observation.sourceStatus[0].availability = "UNAVAILABLE";
        expect(f.run()).toMatchObject({ state: "STORED_RESULT", reason: "INPUT_UNAVAILABLE" }); break;
      case 8: f.observation.sourceStatus[0].availability = "DELETED";
        expect(f.run().reason).toBe("INPUT_UNAVAILABLE"); expect(JSON.stringify(f.run())).not.toContain("false_claim"); break;
      case 9: f.observation.resultPurged = true; expect(f.run().state).toBe("UNAVAILABLE_TO_REPLAY"); break;
      case 10: f.copies.DATABASE = "BLOCKED"; expect(deletionSummary(f.copies)).toMatchObject({
        globalErasure: "NOT_ESTABLISHED", states: { DATABASE: "BLOCKED" } }); break;
      case 11: f.copies.DATABASE = "LOCALLY_REMOVED"; f.copies.CLEANUP_JOB = "PENDING";
        expect(deletionSummary(f.copies).states.PROVIDER).toBe("UNKNOWN"); break;
      case 12:
        for (const state of ["FAILED", "PENDING", "TERMINAL"] as const) {
          f.copies.CLEANUP_JOB = state; expect(deletionSummary(f.copies).globalErasure).toBe("NOT_ESTABLISHED");
        } break;
      case 13: f.job.liveReference = true;
        expect(f.simulation.runJob(f.simulation.registerJob(f.job), f.job.scope, now)).toBe("DENIED"); break;
      case 14: {
        const a = f.simulation.registerJob({ ...f.job, leaseExpiresAt: now });
        const b = f.simulation.registerJob({ ...f.job, lease: "lease_2" });
        expect(f.simulation.runJob(a, f.job.scope, now)).toBe("DENIED");
        expect(f.simulation.runJob(b, f.job.scope, now)).toBe("SIMULATED_LOCAL_OPERATION_ONLY");
        expect(f.simulation.runJob(b, f.job.scope, now)).toBe("DENIED"); break;
      }
      case 15: f.copies.DATABASE = "LOCALLY_REMOVED"; f.copies.AI_MEDIA = "PENDING";
        expect(deletionSummary(f.copies).states.AI_MEDIA).toBe("PENDING"); break;
      case 16: f.observation.sourceStatus[0].availability = "UNAVAILABLE"; unavailable(f); break;
      case 17: f.observation.sourceStatus[0].version = "2"; unavailable(f); break;
      case 18: alter(f, m => { m.profile.version = "2"; }); break;
      case 19: alter(f, m => { m.catalog.version = "2"; }); break;
      case 20: alter(f, m => { m.odometer.authorityDecision = "new_authority"; m.odometer.value = "9999"; }); break;
      case 21: f.request.scope.epoch = "wrong_epoch"; expect(f.run().reason).toBe("SCOPE_DENIED"); break;
      case 22: f.observation.redacted = true; f.observation.calculationRepresentationSufficient = false;
        unavailable(f); break;
      case 23:
        for (const origin of ["CACHE", "BACKUP", "CURRENT", "PUBLIC", "STORED_OUTPUT"] as const) {
          f.observation.origin = origin; unavailable(f);
        } break;
      case 24:
        expect(mixedVersionProjection("HISTORY", "9.0.0").meaning).not.toBe(mixedVersionProjection("HISTORY", "2.0.0").meaning);
        expect(mixedVersionProjection("HISTORY", "2.0.0").meaning).toBe("UNAVAILABLE"); break;
      case 25: expect(mixedVersionProjection("PASSPORT", "2.0.0").manifestDisclosure).toBe(false); break;
      case 26: expect(mixedVersionProjection("AI", "2.0.0").meaning).toBe("UNAVAILABLE"); break;
      case 27: expect(mixedVersionProjection("SALE", "9.0.0").meaning).toBe("STORED_SERVICE_PROXY_NOT_PHYSICAL_CONDITION"); break;
      case 28:
        for (const guessed of [{ snapshotId: "guessed" }, { digest: canonicalManifest(f.manifest).digest }])
          expect(f.simulation.replay(guessed, guessed, f.request, f.observation, now).state).toBe("UNAVAILABLE_TO_REPLAY");
        break;
      case 29: expect(() => f.simulation.registerJob({ ...f.job, objectReference: "/arbitrary/owner/private" })).toThrow(); break;
      case 30: {
        const forged = structuredClone(f.manifest); forged.profile.version = "2";
        expect(equivalentManifests(f.manifest, forged)).toBe(false);
        // A supplied digest is not part of admitted input, regardless of equality.
        expect(() => canonicalManifest({ ...forged, digest: canonicalManifest(f.manifest).digest })).toThrow(); break;
      }
      case 31: { const reordered = structuredClone(f.manifest); reordered.sources.reverse();
        expect(equivalentManifests(f.manifest, reordered)).toBe(true); break; }
      case 32: expect(JSON.stringify(mixedVersionProjection("PASSPORT", "2.0.0"))).not.toMatch(/source_A|owner_A|receipt|verifier/); break;
      case 33: f.copies.DATABASE = "LOCALLY_REMOVED"; f.copies.QR_PNG = "PRESENT"; f.copies.GPX = "PRESENT";
        expect(deletionSummary(f.copies).deviceErasure).toBe("DEVICE_VERIFICATION_REQUIRED"); break;
      case 34: f.copies.BACKUP = "PRESENT"; f.observation.origin = "BACKUP"; unavailable(f);
        expect(deletionSummary(f.copies).states.BACKUP).toBe("PRESENT"); break;
      default: throw new Error("UNMAPPED_SCENARIO");
    }
  });
});

describe("D09 properties P1–P12", () => {
  it("P1 digest never authorizes, including exact known digest and cloned capability", () => {
    const f = fixture();
    for (const fake of [{}, structuredClone(f.gh), { digest: canonicalManifest(f.manifest).digest, authorized: true }])
      expect(f.simulation.replay(f.mh, fake, f.request, f.observation, now).reason).toBe("AUTHORIZATION_REQUIRED");
  });
  it("P2 current data never substitutes pins", () => {
    const f = fixture();
    for (const p of ["catalog", "profile", "configuration", "calculation", "candidate", "parameters"] as const) {
      f.observation.actualManifest = structuredClone(f.manifest);
      f.observation.actualManifest[p].version = "2"; unavailable(f);
    }
  });
  it("P3 deleted proof remains unavailable even with cached digest/output", () => {
    const f = fixture(); f.observation.sourceStatus[0].availability = "DELETED";
    for (const origin of ["PINNED", "CACHE", "STORED_OUTPUT", "BACKUP"] as const) {
      f.observation.origin = origin; unavailable(f);
    }
    f.simulation.invalidate(f.mh, "INPUT_REMOVED");
    f.observation.sourceStatus[0].availability = "AVAILABLE";
    f.observation.origin = "PINNED"; unavailable(f);
    f.simulation.invalidate(f.mh, "PURGED");
    f.simulation.invalidate(f.mh, "INPUT_REMOVED");
    expect(f.run().state).toBe("UNAVAILABLE_TO_REPLAY");
  });
  it("P4 transfer cannot widen access", () => {
    const f = fixture(); f.request.scope.owner = "owner_B"; f.request.scope.epoch = "epoch_B";
    expect(f.run().state).toBe("UNAVAILABLE_TO_REPLAY");
    const original = fixture();
    original.simulation.invalidate(original.mh, "TRANSFERRED");
    original.simulation.invalidate(original.mh, "INPUT_REMOVED");
    expect(original.run().state).toBe("UNAVAILABLE_TO_REPLAY");
  });
  it("P5 epochs never collapse", () => {
    const f = fixture(); f.request.scope.epoch = "epoch_B"; expect(f.run().reason).toBe("SCOPE_DENIED");
  });
  it("P6 source/version/content mismatch fails closed", () => {
    for (const key of ["id", "version", "contentIdentity"] as const) {
      const f = fixture(); f.observation.sourceStatus[0][key] = "different"; unavailable(f);
    }
  });
  it("P7 redaction requires explicit synthetic approval AND sufficient retained representation", () => {
    const f = fixture(); f.observation.redacted = true; unavailable(f);
    const approved = f.simulation.issue({ ...f.grant, approveRedactedRepresentation: true });
    expect(f.simulation.replay(f.mh, approved, f.request, f.observation, now).state).toBe("REPLAYABLE_WITH_REDACTION");
    f.observation.calculationRepresentationSufficient = false;
    expect(f.simulation.replay(f.mh, approved, f.request, f.observation, now).state).toBe("STORED_RESULT");
  });
  it("P8 stored result alone does not mean replayable", () => {
    const f = fixture(); f.observation.algorithmAvailable = false; expect(f.run().state).toBe("STORED_RESULT");
    const noDisplay = f.simulation.issue({ ...f.grant, allowStoredDisplay: false });
    expect(f.simulation.replay(f.mh, noDisplay, f.request, f.observation, now).state).toBe("UNAVAILABLE_TO_REPLAY");
  });
  it("P9 provider unknown cannot turn into erasure confirmation", () => {
    const f = fixture(); f.copies.CLEANUP_JOB = "WORKER_REPORTED_COMPLETE";
    expect(deletionSummary(f.copies)).toMatchObject({ states: { PROVIDER: "UNKNOWN" }, globalErasure: "NOT_ESTABLISHED" });
    expect(() => deletionSummary({ ...f.copies, PROVIDER: "DELETED" })).toThrow();
  });
  it("P10 cache presence never overrides authorization", () => {
    const f = fixture(); f.observation.origin = "CACHE"; f.request.requester = "intruder"; unavailable(f);
  });
  it("P11 contract helpers have no V9 mutation surface; inputs untouched", () => {
    const f = fixture(), before = structuredClone(f.manifest);
    canonicalManifest(f.manifest); f.run(); deletionSummary(f.copies);
    expect(f.manifest).toEqual(before); expect(Object.isFrozen(f.manifest)).toBe(false);
    expect(() => canonicalManifest({ ...f.manifest, v9Snapshot: { score: 80 } })).toThrow();
  });
  it("P12 every public/legacy consumer receives no private projection", () => {
    for (const reader of ["V9", "HISTORY", "PASSPORT", "AI", "SALE", "MOBILE_CACHE", "OLD_CLIENT"]) {
      const projection = mixedVersionProjection(reader, "future/2");
      expect(projection.manifestDisclosure).toBe(false);
      expect(projection.replayAuthorized).toBe(false);
      expect(Object.keys(projection).sort()).toEqual(["calculationVersion", "manifestDisclosure", "meaning", "reader", "replayAuthorized", "simulationOnly"]);
    }
  });
});

describe("D09 canonical/metamorphic and hostile-data boundaries", () => {
  it("canonical object/source/contribution/edge/set/duplicate ordering is invariant", () => {
    const f = fixture();
    f.manifest.contributions.push({ ...structuredClone(f.manifest.contributions[1]), id: "contribution_C",
      dependsOn: ["contribution_A", "contribution_B"] });
    const reordered = structuredClone(f.manifest);
    reordered.sources.reverse(); reordered.sources.push(structuredClone(reordered.sources[0]));
    reordered.contributions.reverse();
    reordered.contributions.forEach(c => { c.evidenceReferences.reverse(); c.dependsOn.reverse(); });
    reordered.contributions[0].dependsOn.push("contribution_A");
    reordered.canonicalSet.reverse(); reordered.canonicalSet.push("synthetic");
    const reverseKeys = (value: any): any => value && typeof value === "object"
      ? Array.isArray(value) ? value.map(reverseKeys)
        : Object.fromEntries(Object.entries(value).reverse().map(([k, v]) => [k, reverseKeys(v)])) : value;
    expect(canonicalManifest(reverseKeys(reordered)).canonical).toBe(canonicalManifest(f.manifest).canonical);
    expect(canonicalManifest(reverseKeys(reordered)).digest).toBe(canonicalManifest(f.manifest).digest);
  });
  it.each(["scope", "configuration", "generation", "candidate", "calculation", "target", "domain",
    "asOf", "sourceVersion", "authority", "profile", "parameters", "normalization", "eligibility"] as const)
  ("%s is identity-bearing", field => {
    const f = fixture(), other = structuredClone(f.manifest);
    switch (field) {
      case "scope": other.scope.epoch = "epoch_B"; other.sources.forEach(s => s.scope.epoch = "epoch_B");
        other.contributions.forEach(c => c.scope.epoch = "epoch_B"); break;
      case "configuration": other.configuration.version = "2"; break;
      case "generation": other.component.generation++; other.contributions.forEach(c => c.generation++); break;
      case "candidate": case "calculation": case "profile": case "parameters": other[field].version = "2"; break;
      case "target": case "domain": other[field] = "different"; other.contributions.forEach(c => c[field] = "different"); break;
      case "asOf": other.asOf = "2025-01-01T00:00:00.000001Z"; break;
      case "sourceVersion": other.sources[0].version = "2"; break;
      case "authority": other.odometer.authorityDecision = "different"; break;
      case "normalization": case "eligibility": other[field] = "2"; break;
    }
    expect(equivalentManifests(f.manifest, other)).toBe(false);
  });
  it("contradictory duplicates, omitted fields, nulls, numeric ambiguity and cyclic dependencies reject", () => {
    const f = fixture();
    const duplicate = structuredClone(f.manifest);
    duplicate.sources.push({ ...duplicate.sources[0], version: "2" });
    expect(() => canonicalManifest(duplicate)).toThrow();
    for (const raw of [null, undefined, {}, { ...f.manifest, asOf: null }, { ...f.manifest, asOf: undefined },
      { ...f.manifest, odometer: { ...f.manifest.odometer, value: "01234" } }])
      expect(() => canonicalManifest(raw)).toThrow();
    f.manifest.contributions[0].dependsOn = ["contribution_B"];
    expect(() => canonicalManifest(f.manifest)).toThrow("D09_DEPENDENCY_CYCLE");
  });
  it("microseconds/timezones/exact effective and recorded boundaries", () => {
    const f = fixture(); f.manifest.asOf = "2025-01-01T01:00:00+01:00";
    expect(equivalentManifests(f.manifest, fixture().manifest)).toBe(true);
    f.manifest.sources[0].recordedAt = "2025-01-01T00:00:00.000001Z";
    expect(() => canonicalManifest(f.manifest)).toThrow("D09_AS_OF");
    f.manifest.sources[0].recordedAt = now; expect(() => canonicalManifest(f.manifest)).not.toThrow();
    f.manifest.sources[0].recordedAt = "2024-12-31T23:59:59.999999Z";
    expect(() => canonicalManifest(f.manifest)).not.toThrow();
    for (const bad of [new Date(now), "2025-01-01", "2025-01-01T00:00:00", "malformed"])
      expect(() => canonicalManifest({ ...f.manifest, asOf: bad })).toThrow();
  });
  it("rejects getters/proxies/prototype pollution without invoking them", () => {
    const f = fixture(); let reads = 0;
    const getter = { ...f.manifest }; Object.defineProperty(getter, "scope", { enumerable: true, get() { reads++; return f.manifest.scope; } });
    const proxy = new Proxy(f.manifest, { ownKeys() { reads++; return []; } });
    const customArray = [...f.manifest.sources]; Object.setPrototypeOf(customArray, { map() { reads++; } });
    for (const raw of [getter, proxy, { ...f.manifest, sources: customArray },
      { ...f.manifest, constructor: "pollute" }, { ...f.manifest, __proto__: { polluted: true } }])
      expect(() => canonicalManifest(raw)).toThrow();
    expect(reads).toBe(0);
  });
  it("bounds trees, strings, arrays and rejects hidden/symbol/cyclic data", () => {
    const f = fixture(), cycle: any = {}; cycle.self = cycle;
    let deep: any = {}; for (let i = 0; i < 70; i++) deep = { deep };
    const hidden = { ...f.manifest }; Object.defineProperty(hidden, "secret", { value: "secret" });
    for (const raw of [cycle, deep, hidden, { ...f.manifest, [Symbol("secret")]: 1 },
      { ...f.manifest, canonicalSet: Array(257).fill("x") }, { ...f.manifest, target: "x".repeat(1048577) }])
      expect(() => canonicalManifest(raw)).toThrow();
  });
  it("no independent evidence claim can be manufactured from a fresh row id", () => {
    const f = fixture(); expect(() => canonicalManifest({ ...f.manifest, contributions:
      f.manifest.contributions.map(c => ({ ...c, independence: "INDEPENDENT" })) })).toThrow();
    expect(canonicalManifest(f.manifest).manifest.sources.map(s => s.causalGroup)).toEqual(["same_receipt", "same_receipt"]);
  });
  it("policy-required/not-retained fields cannot carry a private representation", () => {
    const f = fixture();
    for (const disposition of ["POLICY_REQUIRED", "NOT_RETAINED", "UNAVAILABLE"] as const)
      expect(() => canonicalManifest({ ...f.manifest, fields: [{ ...f.manifest.fields[0], disposition }] })).toThrow();
  });
});

describe("D09 scope, workers and minimized audit", () => {
  it.each(["owner", "motorcycle", "epoch"] as const)("rejects worker wrong %s", key => {
    const f = fixture(), handle = f.simulation.registerJob(f.job);
    expect(f.simulation.runJob(handle, { ...f.job.scope, [key]: "wrong" }, now)).toBe("DENIED");
  });
  it("worker denies cloned job, current entity, unknown provider, expired lease, completed duplicate", () => {
    const f = fixture();
    expect(f.simulation.runJob({ ...f.job }, f.job.scope, now)).toBe("DENIED");
    for (const override of [{ entityDeleted: false }, { providerKnown: false }, { leaseExpiresAt: now }]) {
      const h = f.simulation.registerJob({ ...f.job, ...override });
      expect(f.simulation.runJob(h, f.job.scope, now)).toBe("DENIED");
    }
    const h = f.simulation.registerJob(f.job);
    expect(f.simulation.runJob(h, f.job.scope, now)).toBe("SIMULATED_LOCAL_OPERATION_ONLY");
    expect(() => f.simulation.registerJob(f.job)).toThrow("D09_JOB_COMPLETED");
  });
  it("expired grant, missing protected scope and wrong purpose fail closed", () => {
    const f = fixture();
    expect(f.simulation.replay(f.mh, f.gh, f.request, f.observation, later).state).toBe("UNAVAILABLE_TO_REPLAY");
    expect(f.simulation.replay(f.mh, f.gh, f.request, f.observation, earlier).state).toBe("UNAVAILABLE_TO_REPLAY");
    expect(f.simulation.replay(f.mh, f.gh, { ...f.request, purpose: "DISPLAY" }, f.observation, now).state).toBe("UNAVAILABLE_TO_REPLAY");
    const req = { ...f.request, protectedScope: ["source_A"] };
    const grant = f.simulation.issue({ ...f.grant, ...req });
    expect(f.simulation.replay(f.mh, grant, req, f.observation, now).reason).toBe("PROTECTED_SCOPE_DENIED");
  });
  it("caller mutation cannot modify registered original manifest or grant", () => {
    const f = fixture(); f.manifest.profile.version = "2"; f.grant.scope.owner = "attacker";
    expect(f.run().state).toBe("REPLAYABLE"); // registered private copies, not modified caller aliases
    const foreign = createClosureSimulation();
    expect(foreign.replay(f.mh, f.gh, f.request, f.observation, now).state).toBe("UNAVAILABLE_TO_REPLAY");
  });
  it("audit has bounded scopes/codes and no invoice/OCR/URL/free text", () => {
    const f = fixture();
    const outcome = f.run();
    const audit = f.simulation.audit(f.gh, f.request, now, outcome);
    expect(audit.retention).toBe("POLICY_REQUIRED");
    expect(Object.keys(audit).sort()).toEqual(["actorReference", "at", "authorization", "operation", "reason", "result", "retention", "scope", "simulationOnly"]);
    expect(() => f.simulation.audit(f.gh, { ...f.request, privateUrl: "https://private" }, now, outcome)).toThrow();
    expect(() => f.simulation.audit({}, f.request, now, outcome)).toThrow();
    expect(() => f.simulation.audit(f.gh, f.request, now, structuredClone(outcome))).toThrow();
    expect(() => f.simulation.audit(f.gh, { ...f.request, purpose: "DISPLAY" }, now, outcome)).toThrow();
  });
  it("production gate cannot be upgraded by successful synthetic replay", () => {
    const f = fixture(); expect(f.run().state).toBe("REPLAYABLE");
    expect(productionReplayBoundary()).toMatchObject({ authorized: false, productionReplay: false, status: "POLICY_REQUIRED" });
    expect(productionReplayBoundary().requirements).toHaveLength(5);
  });
  it("deletion transitions keep provider/device scopes separate and cannot undo local removal", () => {
    const f = fixture();
    let s = advanceDeletion(f.copies, "DATABASE", "PENDING").states;
    s = advanceDeletion(s, "DATABASE", "LOCALLY_REMOVED").states;
    expect(s.PROVIDER).toBe("UNKNOWN");
    expect(() => advanceDeletion(s, "DATABASE", "PRESENT")).toThrow();
    s = advanceDeletion(s, "PROVIDER", "PENDING").states;
    expect(() => advanceDeletion(s, "PROVIDER", "LOCALLY_REMOVED")).toThrow("D09_EXTERNAL_VERIFICATION_REQUIRED");
    expect(advanceDeletion(s, "PROVIDER", "WORKER_REPORTED_COMPLETE").globalErasure).toBe("NOT_ESTABLISHED");
    expect(() => advanceDeletion(s, "DEVICE_STORAGE", "DELETED")).toThrow();
  });
  it("synthetic issuance factory cannot run outside test environment", () => {
    const prior = process.env.NODE_ENV;
    try { process.env.NODE_ENV = "production"; expect(() => createClosureSimulation()).toThrow("D09_TEST_ONLY"); }
    finally { process.env.NODE_ENV = prior; }
  });
  it("changed verifier, raw/private fields, missing sources and cross-bike contributions reject or become unavailable", () => {
    const f = fixture();
    f.observation.actualManifest.sources[0].verification.verifierReference = "another_verifier";
    unavailable(f);
    const missing = structuredClone(f.manifest); missing.sources.pop();
    expect(() => canonicalManifest(missing)).toThrow("D09_MISSING_REFERENCE");
    const cross = structuredClone(f.manifest); cross.contributions[0].scope.motorcycle = "other_bike";
    expect(() => canonicalManifest(cross)).toThrow("D09_CONTRIBUTION_SCOPE");
    for (const key of ["invoice", "ocr", "privateNote", "privateUrl", "rawPrompt", "secret"])
      expect(() => canonicalManifest({ ...f.manifest, [key]: "not_allowed" })).toThrow();
    expect(() => canonicalManifest({ ...f.manifest, contract: "unknown/2" })).toThrow();
    expect(() => f.simulation.replay(f.mh, f.gh, { ...f.request, digest: "guessed" }, f.observation, now)).toThrow();
  });
});
