import { describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { adapterCompatibility, configurationCompatibility, createCompatibilitySimulation, FUTURE, V9,
  productionCompatibilityBoundary, readerContract, readers } from "../lib/healthCompatibilityClosure";
import { canonicalManifest } from "../lib/healthManifestClosure";
import { setup, rowFixture, requestFor, layersFor, scenarios, now, later } from "./healthCompatibilityClosureFixtures";
const compatible = "COMPATIBLE_SYNTHETIC_ONLY";
const copy = structuredClone;
const labelFor = (f: ReturnType<typeof setup>) => ({ calculation: f.row.versions.calculation, meaning: f.row.meaning,
  projection: f.row.versions.projection, categories: f.row.categories, claim: "NO_PHYSICAL_CONDITION_CLAIM" });

describe("D10 adversarial review reproductions", () => {
  it("R1 history retains complete semantic and historical identity without duplicate rows", () => {
    const f = setup(), result = f.simulation.history([f.handle, f.handle], f.grant, f.request.scope, now);
    expect(result.rows).toHaveLength(1);
    expect(result.rows[0]).toMatchObject({ versions: f.row.versions,
      configurationContext: f.row.configuration, historical: f.row.historical, availability: "AVAILABLE" });
  });
  it("R2 same request is not identical AI evidence for distinct registered rows", () => {
    const f = setup(), other = rowFixture(FUTURE, "other");
    other.manifest.parameters.version = "different";
    other.row.manifestIdentity = canonicalManifest(other.manifest).canonical;
    const h = f.simulation.register(other.row, other.manifest);
    f.request.reader = "AI";
    expect(f.simulation.compareForAI([f.handle, f.handle], f.grant, [f.request, f.request], now))
      .toBe("READ_ONLY_IDENTICAL_CONTEXT");
    expect(f.simulation.compareForAI([f.handle, h], f.grant, [f.request, requestFor(other.row, "AI")], now))
      .toBe("INCOMPARABLE_CONTEXTS");
  });
  it("R3 an explicitly redacted representation cannot advertise unredacted replay", () => {
    const f = rowFixture(), s = createCompatibilitySimulation(); f.row.availability = "REDACTED";
    expect(() => s.register(f.row, f.manifest)).toThrow("REDACTION_STATE");
    f.row.replay = "REPLAYABLE_WITH_REDACTION";
    expect(s.register(f.row, f.manifest)).toBeDefined();
  });
  it("R4 duplicate category/schema entries reject instead of silently normalizing malformed shapes", () => {
    const f = setup(), layers = layersFor(f.row);
    expect(adapterCompatibility(f.row, layers)).toBe("SYNTHETIC_SHAPES_MATCH");
    layers[0].categories.push(layers[0].categories[0]);
    expect(() => adapterCompatibility(f.row, layers)).toThrow();
  });
  it("R5 selector does not resolve differing pinned evidence by row-id tie break", () => {
    const f = setup(), other = rowFixture(FUTURE, "other");
    other.manifest.parameters.version = "different";
    other.row.manifestIdentity = canonicalManifest(other.manifest).canonical;
    const h = f.simulation.register(other.row, other.manifest);
    expect(f.simulation.select([f.handle], f.grant, f.request, now)).toBe(f.handle);
    expect(f.simulation.select([f.handle, h], f.grant, f.request, now)).toBeNull();
    expect(f.simulation.select([h, f.handle], f.grant, f.request, now)).toBeNull();
  });
});

describe("D10 adversarial review additional coverage", () => {
  it("all version fields reject omission, null, collision selectors and oversized text", () => {
    const f = setup();
    for (const key of Object.keys(f.request.versions)) {
      for (const value of [undefined, null, "", "x".repeat(97)]) {
        const q = copy(f.request); Object.assign(q.versions, { [key]: value });
        expect(() => f.simulation.inspect(f.handle, f.grant, q, now)).toThrow();
      }
    }
    for (const selector of ["9.0.0/", "9.0.0/../9.0.0", FUTURE.toLowerCase(), "10.0.0"]) {
      expect(f.simulation.inspect(f.handle, f.grant, { ...f.request, selector }, now).state).toBe("UNSUPPORTED_VERSION");
    }
    // This contract accepts data objects, not JSON transport; duplicate raw keys
    // cannot be reconstructed after a caller has parsed them.
    expect(() => f.simulation.inspect(f.handle, f.grant, '{"selector":"9.0.0","selector":"future"}', now)).toThrow();
  });
  it("restricted grants deny cross-reader and purpose reuse with real positive controls", () => {
    const f = setup(), s = f.simulation;
    const grant = s.issue({ scope: f.row.scope, readers: ["HEALTH"], calculations: [FUTURE],
      purposes: ["DISPLAY"], expiresAt: later });
    expect(s.inspect(f.handle, grant, f.request, now).state).toBe(compatible);
    for (const reader of readers.filter(r => r !== "HEALTH"))
      expect(s.inspect(f.handle, grant, { ...f.request, reader }, now).state).toBe("DENIED");
    expect(s.inspect(f.handle, grant, { ...f.request, purpose: "REPLAY" }, now).state).toBe("DENIED");
    expect(s.inspect(f.handle, grant, f.request, later).state).toBe("DENIED");
    expect(s.history([f.handle], grant, f.request.scope, now).state).toBe("DENIED");
  });
  it("cache binds every request dimension and never trusts a copied token", () => {
    const f = setup(), s = f.simulation, token = s.storeCache(f.handle, f.grant, f.request, now, later, 1);
    expect(s.readCache(token, f.grant, f.request, now, 1, "COMPLETE").state).toBe(compatible);
    const mutations: Array<(q: typeof f.request) => void> = [
      q => { q.reader = "PASSPORT"; }, q => { q.client = "LEGACY_V9"; },
      q => { q.purpose = "REPLAY"; }, q => { q.selector = null; },
      q => { q.configuration.id = "other"; }, q => { q.configuration.severeUse = true; },
      q => { q.historical.asOf = "2024-12-31T00:00:00.000000Z"; },
      ...Object.keys(f.request.versions).map(key => (q: typeof f.request) => { Object.assign(q.versions, { [key]: "other" }); }),
      ...Object.keys(f.request.scope).map(key => (q: typeof f.request) => { Object.assign(q.scope, { [key]: "other" }); }),
    ];
    for (const mutate of mutations) {
      const q = copy(f.request); mutate(q);
      expect(s.readCache(token, f.grant, q, now, 1, "COMPLETE").state).toBe("CACHE_STALE_OR_INCOMPATIBLE");
    }
    expect(s.readCache(copy(token), f.grant, f.request, now, 1, "COMPLETE").state).toBe("CACHE_DENIED");
  });
  it("all public surfaces reject semantic promotion independently", () => {
    const f = setup();
    for (const reader of ["PUBLIC_JSON", "PUBLIC_HTML", "PASSPORT", "SALE", "AI"] as const) {
      const q = { ...f.request, reader };
      expect(f.simulation.project(f.handle, f.grant, q, now, labelFor(f)).state).toBe(compatible);
      for (const claim of ["inspection", "condition", "verified", "healthy", "measured_condition"])
        expect(() => f.simulation.project(f.handle, f.grant, q, now, { ...labelFor(f), claim })).toThrow();
      for (const label of [{ ...labelFor(f), meaning: "SERVICE_HISTORY_PROXY" },
        { ...labelFor(f), calculation: V9 }, { ...labelFor(f), categories: ["service_proxy"] }])
        expect(f.simulation.project(f.handle, f.grant, q, now, label).state).toBe("CROSS_VERSION_PROJECTION_DENIED");
      expect(() => f.simulation.project(f.handle, f.grant, q, now, { ...labelFor(f), title: "Health" })).toThrow();
      expect(JSON.stringify(f.simulation.project(f.handle, f.grant, q, now, labelFor(f))))
        .not.toContain("manifestIdentity");
    }
  });
  it("full history identity distinguishes equal-time different schemas and configurations", () => {
    const f = setup(), other = rowFixture(FUTURE, "different_history");
    other.row.versions.schema = "schema2"; other.row.configuration.engine = "other";
    const h = f.simulation.register(other.row, other.manifest);
    const a = f.simulation.history([h, f.handle], f.grant, f.request.scope, now);
    expect(a).toEqual(f.simulation.history([f.handle, h, h], f.grant, f.request.scope, now));
    expect(a.rows).toHaveLength(2); expect(a.rows[0]).not.toEqual(a.rows[1]);
    f.simulation.invalidate(h, "SOURCE_DELETED");
    const unavailable = f.simulation.history([h], f.grant, f.request.scope, now).rows[0];
    expect(unavailable).toMatchObject({ replay: "UNAVAILABLE_TO_REPLAY", availability: "UNAVAILABLE", comparable: false });
    f.simulation.invalidate(h, "TRANSFERRED");
    expect(f.simulation.history([h], f.grant, f.request.scope, now).rows).toEqual([]);
  });
  it("key/category/source order is invariant but semantic duplicates reject", () => {
    const f = rowFixture(), s = createCompatibilitySimulation();
    f.row.categories = ["z", "a"]; f.row.enumValues = ["Z", "A"];
    const reordered = Object.fromEntries(Object.entries(f.row).reverse());
    const h = s.register(reordered, { ...f.manifest, sources: [...f.manifest.sources].reverse() });
    const q = requestFor(f.row);
    const g = s.issue({ scope: q.scope, readers: ["HEALTH"], calculations: [FUTURE], purposes: ["DISPLAY"], expiresAt: later });
    expect(s.inspect(h, g, Object.fromEntries(Object.entries(q).reverse()), now).state).toBe(compatible);
    const layers = layersFor(f.row); layers.forEach(l => { l.categories.reverse(); l.enumValues.reverse(); });
    expect(adapterCompatibility(f.row, layers)).toBe("SYNTHETIC_SHAPES_MATCH");
    expect(() => s.register(f.row, f.manifest)).toThrow("DUPLICATE_ROW");
    const malformed = copy(f.row); malformed.enumValues.push("Z");
    expect(() => s.register(malformed, f.manifest)).toThrow();
  });
  it("same-process interleaving rechecks transfer and exclusive expiry without mutating earlier output", async () => {
    const f = setup(), s = f.simulation, token = s.storeCache(f.handle, f.grant, f.request, now, later, 1);
    const results = await Promise.all([
      Promise.resolve().then(() => s.readCache(token, f.grant, f.request, now, 1, "COMPLETE")),
      Promise.resolve().then(() => { s.invalidate(f.handle, "TRANSFERRED"); return f.run(); }),
      Promise.resolve().then(() => s.readCache(token, f.grant, f.request, now, 1, "COMPLETE")),
    ]);
    expect(results.map(r => r.state)).toEqual([compatible, "DENIED", "DENIED"]);
    expect(Object.isFrozen(results[0])).toBe(true);
    const fresh = setup();
    expect(await Promise.all([now, later].map(at => Promise.resolve().then(() =>
      fresh.simulation.inspect(fresh.handle, fresh.grant, fresh.request, at).state)))).toEqual([compatible, "DENIED"]);
  });
  it("bounded resource attacks fail without invoking getters or widening schemas", () => {
    const f = setup(), s = f.simulation;
    expect(() => s.history(Array(2049).fill(f.handle), f.grant, f.request.scope, now)).toThrow("ROW_BUDGET");
    expect(() => s.compareForAI(Array(33).fill(f.handle), f.grant, Array(33).fill(f.request), now)).toThrow("AI_BUDGET");
    const huge = copy(f.row); huge.categories = Array.from({ length: 33 }, (_, i) => `c${i}`);
    expect(() => s.register(huge, f.manifest)).toThrow();
    expect(() => adapterCompatibility(f.row, Array(6).fill(layersFor(f.row)[0]))).toThrow();
    let nested: unknown = {}; for (let i = 0; i < 70; i++) nested = { nested };
    expect(() => s.inspect(f.handle, f.grant, nested, now)).toThrow("RESOURCE_BUDGET");
    expect(() => readerContract("x".repeat(1048577))).toThrow("RESOURCE_BUDGET");
    expect(() => s.issue({ scope: f.row.scope, readers: Array(21).fill("HEALTH"),
      calculations: [FUTURE], purposes: ["DISPLAY"], expiresAt: later })).toThrow();
  });
  it("every schema layer rejects extra fields, removed enums, changed semantics and missing replay", () => {
    const f = setup();
    for (let i = 0; i < 5; i++) {
      const layers = layersFor(f.row);
      expect(adapterCompatibility(f.row, layers)).toBe("SYNTHETIC_SHAPES_MATCH");
      layers[i].semantics = "same_version_different_meaning";
      expect(adapterCompatibility(f.row, layers)).toBe("CLIENT_SCHEMA_MISMATCH");
      const extra = layersFor(f.row); Object.assign(extra[i], { approved: true });
      expect(() => adapterCompatibility(f.row, extra)).toThrow();
      const removed = layersFor(f.row); removed[i].enumValues = [];
      expect(() => adapterCompatibility(f.row, removed)).toThrow();
      const replay = layersFor(f.row); delete (replay[i] as Partial<typeof replay[number]>).replayPresent;
      expect(() => adapterCompatibility(f.row, replay)).toThrow();
    }
  });
});

describe("D10 governing audit §15: individually numbered synthetic scenarios", () => {
  scenarios.forEach((name, index) => it(`${index + 1}. ${name}`, () => {
    const f = setup(), { simulation: s, handle: h, grant: g, request: q } = f;
    expect(f.run().state).toBe(compatible); // non-vacuous positive control for every scenario
    const old = rowFixture(V9, "old"), oh = s.register(old.row), oq = requestFor(old.row);
    const cache = () => s.storeCache(h, g, q, now, later, 1);
    const project = () => s.project(h, g, q, now, labelFor(f));
    switch (index + 1) {
      case 1: case 2: case 21: case 26: {
        const candidate = rowFixture(FUTURE, "dated_candidate"), historicalV9 = rowFixture(V9, "dated_v9");
        const earlier = "2024-12-31T00:00:00.000000Z";
        if (index === 0) {
          candidate.row.historical.asOf = earlier; candidate.manifest.asOf = earlier;
          candidate.row.manifestIdentity = canonicalManifest(candidate.manifest).canonical;
        } else historicalV9.row.historical.asOf = earlier;
        const ch = s.register(candidate.row, candidate.manifest), vh = s.register(historicalV9.row);
        const vq = requestFor(historicalV9.row, index === 0 ? "HEALTH" : "PASSPORT");
        expect(s.select([ch, vh], g, vq, now)).toBe(vh);
        expect(s.select([vh, ch], g, requestFor(candidate.row, vq.reader), now)).toBe(ch);
        expect(candidate.row.historical.asOf === historicalV9.row.historical.asOf).toBe(false);
        break;
      }
      case 3: {
        const again = rowFixture(V9, "v9_again"); again.row.historical.asOf = "2025-01-02T00:00:00.000000Z";
        const first = rowFixture(V9, "v9_first"); first.row.historical.asOf = "2024-12-31T00:00:00.000000Z";
        const ah = s.register(again.row), fh = s.register(first.row);
        const history = s.history([fh, h, ah], g, q.scope, again.row.historical.asOf);
        expect(history.rows).toHaveLength(3);
        expect(history.rows.map(r => r.calculation)).toEqual([V9, FUTURE, V9]);
        expect(history.rows.every(r => !r.continuousTrend && !r.comparable)).toBe(true);
        break;
      }
      case 4: q.selector = "unsupported"; expect(f.run().state).toBe("UNSUPPORTED_VERSION"); break;
      case 5: oq.selector = null; oq.client = "LEGACY_V9";
        expect(s.inspect(oh, g, oq, now).state).toBe("LEGACY_CONTRACT_REVIEW_REQUIRED"); break;
      case 6: q.client = "LEGACY_V9"; expect(f.run().state).toBe("CLIENT_SCHEMA_MISMATCH"); break;
      case 7: expect(adapterCompatibility(f.row, layersFor(old.row))).toBe("CLIENT_SCHEMA_MISMATCH"); break;
      case 8: case 9: case 10: {
        const key = (["variant", "market", "language"] as const)[index - 7];
        q.configuration[key] = "wrong"; expect(f.run().state).toBe("CONFIGURATION_MISMATCH"); break;
      }
      case 11: {
        const c = copy(f.row.configuration); c.variant = null;
        expect(configurationCompatibility(c, {})).toBe("CONFIGURATION_UNKNOWN"); break;
      }
      case 12: expect(configurationCompatibility(f.row.configuration,
        { variant: "wrong", market: "wrong", language: "wrong" })).toBe("CONFIGURATION_MISMATCH"); break;
      case 13: q.configuration.severeUse = true; expect(f.run().state).toBe("CONFIGURATION_MISMATCH"); break;
      case 14: expect(() => s.inspect(h, g, { ...q, digest: "equal" }, now)).toThrow(); break;
      case 15: {
        const token = s.storeCache(oh, g, oq, now, later, 1);
        expect(s.readCache(token, g, q, now, 1, "COMPLETE").state).toBe("CACHE_STALE_OR_INCOMPATIBLE"); break;
      }
      case 16: expect(s.readCache(cache(), g, oq, now, 1, "COMPLETE").state).toBe("CACHE_STALE_OR_INCOMPATIBLE"); break;
      case 17: case 18: case 19: {
        const token = cache(), key = (["account", "motorcycle", "epoch"] as const)[index - 16];
        q.scope[key] = "different";
        expect(f.run().state).toBe("DENIED");
        expect(s.readCache(token, g, q, now, 1, "COMPLETE").state).not.toBe(compatible); break;
      }
      case 20: case 33: {
        const token = cache(); s.invalidate(h, "PURGED");
        expect(s.readCache(token, g, q, now, 1, "COMPLETE").state).toBe("DENIED");
        expect(s.history([h], g, q.scope, now).rows).toEqual([]);
        expect(project().state).toBe("PROJECTION_DENIED"); break;
      }
      case 22:
        for (const reader of ["PUBLIC_JSON", "PUBLIC_HTML"] as const) {
          q.reader = reader; expect(project().state).toBe(compatible);
          expect(s.project(h, g, q, now, { ...labelFor(f), calculation: V9 }).state).toBe("CROSS_VERSION_PROJECTION_DENIED");
        } break;
      case 23: q.reader = "SALE";
        expect(() => s.project(h, g, q, now, { ...labelFor(f), claim: "inspection" })).toThrow(); break;
      case 24: q.reader = "AI";
        expect(project()).toMatchObject({ calculation: FUTURE, meaning: "UNVALIDATED_CANDIDATE",
          replay: "REPLAYABLE", epoch: q.scope.epoch, configurationApplicability: "SAVED_EXACT", availability: "AVAILABLE" }); break;
      case 25: q.reader = "AI"; oq.reader = "AI";
        expect(s.compareForAI([h, oh], g, [q, oq], now)).toBe("INCOMPARABLE_CONTEXTS"); break;
      case 27: q.reader = "EXPLANATION";
        expect(s.project(h, g, q, now, { ...labelFor(f), categories: old.row.categories }).state).toBe("CROSS_VERSION_PROJECTION_DENIED"); break;
      case 28: q.reader = "CATEGORIES";
        expect(() => s.project(h, g, q, now, { ...labelFor(f), calculation: undefined })).toThrow(); break;
      case 29: expect(s.inspect({ snapshot: "guessed" }, g, q, now).state).toBe("DENIED"); break;
      case 30: q.scope.epoch = "old"; expect(f.run().state).toBe("DENIED"); break;
      case 31: q.purpose = "REPLAY"; q.versions.profile = "changed";
        expect(f.run().state).toBe("INCOMPATIBLE_PROJECTION_OR_SEMANTICS"); break;
      case 32: s.invalidate(h, "SOURCE_DELETED"); q.purpose = "REPLAY";
        expect(f.run().state).toBe("REPLAY_UNAVAILABLE"); q.purpose = "DISPLAY";
        expect(f.run()).toMatchObject({ state: compatible, replay: "UNAVAILABLE_TO_REPLAY", availability: "UNAVAILABLE" }); break;
      case 34: s.invalidate(oh, "PURGED");
        expect(s.select([oh], g, oq, now)).toBeNull();
        expect(s.history([oh], g, oq.scope, now).rows).toEqual([]); break;
      case 35: expect(s.project(h, g, q, now, { ...labelFor(f), meaning: "SERVICE_HISTORY_PROXY" }).state)
        .toBe("CROSS_VERSION_PROJECTION_DENIED"); break;
      case 36: {
        const layers = layersFor(f.row); layers[3].schema = "different";
        expect(adapterCompatibility(f.row, layers)).toBe("CLIENT_SCHEMA_MISMATCH"); break;
      }
      case 37: expect(s.readCache({ ...cache() }, g, q, now, 1, "COMPLETE").state).toBe("CACHE_DENIED");
        q.selector = V9; expect(f.run().state).toBe("VERSION_MISMATCH"); break;
      case 38: expect(s.history([oh, h], g, q.scope, now)).toEqual(s.history([h, oh], g, q.scope, now));
        expect(s.history([oh, h], g, q.scope, now).rows.every(r => !r.comparable)).toBe(true); break;
      case 39: { const token = cache(); q.versions.profile = "new";
        expect(s.readCache(token, g, q, now, 1, "COMPLETE").state).toBe("CACHE_STALE_OR_INCOMPATIBLE"); break; }
      case 40: q.historical.manufacturerVersion = "new";
        expect(f.run().state).toBe("HISTORICAL_CONTEXT_MISMATCH");
        expect(s.inspect(oh, g, oq, now)).toMatchObject({ calculation: V9, meaning: "SERVICE_HISTORY_PROXY" }); break;
    }
  }));
});

describe("D10 property / metamorphic boundaries", () => {
  const properties = [
    "P1 V9 remains V9", "P2 candidate never satisfies V9", "P3 V9 never satisfies candidate",
    "P4 omitted never latest", "P5 unsupported never fallback", "P6 configuration mismatch",
    "P7 epoch mismatch", "P8 bike alone not cache identity", "P9 replay required",
    "P10 public semantic isolation", "P11 AI incomparable", "P12 Sale no condition",
    "P13 history no false trend", "P14 generated mismatch", "P15 rollback no relabel", "P16 stale cannot overwrite",
  ];
  properties.forEach((name, i) => it(name, () => {
    const f = setup(), o = rowFixture(V9, "old"), oh = f.simulation.register(o.row), oq = requestFor(o.row);
    const s = f.simulation, q = f.request, g = f.grant, h = f.handle;
    expect(f.run().state).toBe(compatible);
    switch (i + 1) {
      case 1: expect(s.inspect(oh, g, oq, now)).toMatchObject({ calculation: V9, meaning: "SERVICE_HISTORY_PROXY", replay: "STORED_RESULT" }); break;
      case 2: expect(s.select([h], g, oq, now)).toBeNull(); break;
      case 3: expect(s.select([oh], g, q, now)).toBeNull(); break;
      case 4: q.selector = null; expect(s.select([h, oh], g, q, now)).toBeNull(); break;
      case 5: q.selector = "future_unknown"; expect(s.select([h, oh], g, q, now)).toBeNull(); break;
      case 6: q.configuration.engine = "new"; expect(f.run().state).not.toBe(compatible); break;
      case 7: q.scope.epoch = "new"; expect(f.run().state).toBe("DENIED"); break;
      case 8: expect(s.readCache({ motorcycle: q.scope.motorcycle }, g, q, now, 1, "COMPLETE").state).toBe("CACHE_DENIED"); break;
      case 9: { const bad = copy(f.row); delete (bad as Partial<typeof bad>).replay;
        expect(() => s.register(bad, f.manifest)).toThrow(); oq.purpose = "REPLAY";
        expect(s.inspect(oh, g, oq, now).state).toBe("REPLAY_UNAVAILABLE"); break; }
      case 10: expect(s.project(h, g, q, now, { ...labelFor(f), calculation: V9 }).state).not.toBe(compatible); break;
      case 11: q.reader = "AI"; oq.reader = "AI";
        expect(s.compareForAI([h, oh], g, [q, oq], now)).toBe("INCOMPARABLE_CONTEXTS"); break;
      case 12: q.reader = "SALE"; expect(s.project(h, g, q, now, labelFor(f))).toMatchObject({ physicalCondition: "NOT_ESTABLISHED" }); break;
      case 13: expect(s.history([h, oh], g, q.scope, now).rows.every(r => !r.continuousTrend)).toBe(true); break;
      case 14: expect(adapterCompatibility(f.row, layersFor(o.row))).toBe("CLIENT_SCHEMA_MISMATCH"); break;
      case 15: case 16: {
        const token = s.storeCache(h, g, q, now, later, 1);
        expect(s.readCache(token, g, q, now, 1, i === 14 ? "ROLLBACK" : "FAILED_REFRESH").state).not.toBe(compatible);
        expect(s.readCache(token, g, oq, now, 1, "COMPLETE").state).not.toBe(compatible); break;
      }
    }
  }));
});

describe("D10 attack, chronology, shape and reader matrices", () => {
  it.each(readers)("explicit reader %s has synthetic-only positive and negative paths", reader => {
    const f = setup(reader === "OLD_V9_CACHE" ? V9 : FUTURE); f.request.reader = reader;
    expect(f.run().state).toBe(compatible);
    expect(readerContract(reader)).toMatchObject({ approved: false, futureProductionCapable: false, unknownVersion: "DENY" });
    f.request.versions.projection = "wrong"; expect(f.run().state).not.toBe(compatible);
  });
  it.each(["schema", "projection", "semantics", "configuration", "profile", "target", "domain"] as const)(
    "separate version pin %s", pin => { const f = setup(); f.request.versions[pin] = "changed"; expect(f.run().state).not.toBe(compatible); });
  it.each(["mileage", "mileageAuthority", "authorityVersion", "anchor", "asOf", "correction", "manufacturerVersion"] as const)(
    "historical %s never today fallback", pin => {
      const f = setup();
      if (pin === "correction") f.request.historical.correction = "CORRECTED";
      else f.request.historical[pin] = pin === "asOf" ? "2025-01-01T00:00:00.000001Z" : pin === "mileage" ? "9999" : "changed";
      expect(f.run().state).toBe("HISTORICAL_CONTEXT_MISMATCH");
    });
  it.each([0, 1, 2, 3, 4])("server/OpenAPI/generated TS/Zod/mobile layer %i exact shape", layer => {
    const f = setup(), good = layersFor(f.row); expect(adapterCompatibility(f.row, good)).toBe("SYNTHETIC_SHAPES_MATCH");
    for (const mutate of [
      (l: typeof good[number]) => l.categories.push("added"),
      (l: typeof good[number]) => { l.categories = ["removed_original"]; },
      (l: typeof good[number]) => l.enumValues.push("NEW_ENUM"),
      (l: typeof good[number]) => { l.nullable = true; },
      (l: typeof good[number]) => { l.replayPresent = false; },
      (l: typeof good[number]) => { l.schema = "new_schema"; },
      (l: typeof good[number]) => { l.projection = "new_projection"; },
    ]) { const bad = copy(good); mutate(bad[layer]); expect(adapterCompatibility(f.row, bad)).toBe("CLIENT_SCHEMA_MISMATCH"); }
    const missing = copy(good); delete (missing[layer] as Partial<typeof good[number]>).calculation;
    expect(() => adapterCompatibility(f.row, missing)).toThrow();
  });
  it("partial request, engine, generation and unknown do not confer configuration authority", () => {
    const f = setup(); expect(configurationCompatibility(f.row.configuration, {})).toBe("SAVED_CONFIGURATION_MATCH");
    expect(configurationCompatibility(f.row.configuration, { variant: "variant" })).toBe("PARTIAL_REQUEST");
    for (const key of ["engine", "generation", "severeUse"] as const) {
      expect(configurationCompatibility(f.row.configuration, { [key]: key === "severeUse" ? true : "wrong" })).toBe("CONFIGURATION_MISMATCH");
    }
  });
  it("scope handles cannot be cloned, forged or used across simulators", () => {
    const f = setup(), other = setup();
    for (const h of [{}, { ...f.handle }, other.handle]) expect(f.simulation.inspect(h, f.grant, f.request, now).state).toBe("DENIED");
    for (const g of [{ authorized: true }, { ...f.grant }, other.grant]) expect(f.simulation.inspect(f.handle, g, f.request, now).state).toBe("DENIED");
  });
  it("hostile getter/proxy/prototype/unknown keys rejected without execution", () => {
    const f = setup(), spy = vi.fn();
    const getter = Object.defineProperty({}, "scope", { enumerable: true, get: spy });
    const proxy = new Proxy({}, { get: spy });
    for (const value of [getter, proxy, new Date(), { ...f.request, snapshot: "guess" }])
      expect(() => f.simulation.inspect(f.handle, f.grant, value, now)).toThrow();
    expect(spy).not.toHaveBeenCalled();
    expect(() => f.simulation.select(new Proxy([], { get: spy }), f.grant, f.request, now)).toThrow();
    expect(() => f.simulation.history(new Proxy([], { get: spy }), f.grant, f.request.scope, now)).toThrow();
    expect(spy).not.toHaveBeenCalled();
  });
  it("registration copies freeze metadata; expiry and generation invalidate caches", () => {
    const f = setup(), s = f.simulation; f.row.scope.account = "mutated";
    expect(f.run().state).toBe(compatible);
    const token = s.storeCache(f.handle, f.grant, f.request, now, later, 1);
    expect(s.readCache(token, f.grant, f.request, now, 1, "COMPLETE").state).toBe(compatible);
    expect(s.readCache(token, f.grant, f.request, now, 2, "COMPLETE").state).not.toBe(compatible);
    expect(s.readCache(token, f.grant, f.request, later, 1, "COMPLETE").state).not.toBe(compatible);
    for (const state of ["PARTIAL", "INTERRUPTED", "ROLLBACK", "FAILED_REFRESH"])
      expect(s.readCache(token, f.grant, f.request, now, 1, state).state).not.toBe(compatible);
  });
  it("D09 canonical identity and deleted/redacted input firewall", () => {
    const f = rowFixture(), s = createCompatibilitySimulation();
    const altered = copy(f.manifest); altered.profile.version = "changed";
    expect(() => s.register(f.row, altered)).toThrow("MANIFEST_BINDING");
    const bad = rowFixture(); bad.manifest.sources[0].availability = "DELETED";
    bad.row.manifestIdentity = canonicalManifest(bad.manifest).canonical;
    expect(() => s.register(bad.row, bad.manifest)).toThrow("UNAVAILABLE_REPLAY_INPUT");
    bad.row.replay = "STORED_RESULT";
    expect(() => s.register(bad.row, bad.manifest)).toThrow("SOURCE_AVAILABILITY_LABEL");
    bad.row.availability = "UNAVAILABLE";
    expect(s.register(bad.row, bad.manifest)).toBeDefined();
    const redacted = setup(); redacted.simulation.invalidate(redacted.handle, "SOURCE_DELETED");
    redacted.simulation.invalidate(redacted.handle, "PURGED");
    redacted.simulation.invalidate(redacted.handle, "SOURCE_DELETED");
    expect(redacted.run().state).toBe("DENIED");
  });
  it("redacted replay is explicit; stored and unavailable cannot perform replay", () => {
    for (const replay of ["REPLAYABLE_WITH_REDACTION", "STORED_RESULT", "UNAVAILABLE_TO_REPLAY"] as const) {
      const f = rowFixture(), s = createCompatibilitySimulation(); f.row.replay = replay;
      const h = s.register(f.row, f.manifest), q = requestFor(f.row); q.purpose = "REPLAY";
      const g = s.issue({ scope: q.scope, readers: ["HEALTH"], calculations: [FUTURE], purposes: ["REPLAY"], expiresAt: later });
      expect(s.inspect(h, g, q, now).state).toBe(replay === "REPLAYABLE_WITH_REDACTION" ? compatible : "REPLAY_UNAVAILABLE");
    }
  });
  it("unknown clients, incompatible history handles and oversized matrices fail closed", () => {
    const f = setup(); f.request.client = "UNKNOWN"; expect(f.run().state).toBe("CLIENT_UNKNOWN");
    expect(f.simulation.history([{}], f.grant, f.request.scope, now).rows).toEqual([]);
    expect(() => f.simulation.select(Array(2049).fill(f.handle), f.grant, f.request, now)).toThrow();
  });
  it("bounded 256-row reordered scale matrix retains V9/future separation", () => {
    const f = setup(), handles: object[] = [], q9 = requestFor(rowFixture(V9).row);
    for (let i = 0; i < 256; i++) {
      const row = rowFixture(i % 2 ? V9 : FUTURE, `matrix_${i.toString().padStart(4, "0")}`);
      handles.push(f.simulation.register(row.row, row.manifest));
    }
    const h = f.simulation.select(handles, f.grant, q9, now);
    expect(h).not.toBeNull();
    expect(f.simulation.select([...handles].reverse(), f.grant, q9, now)).toBe(h);
    expect(f.simulation.history(handles, f.grant, q9.scope, now).rows).toHaveLength(256);
  });
  it("production stays denied; test issuance is unavailable outside tests", () => {
    expect(productionCompatibilityBoundary()).toMatchObject({ authorized: false, productionSelector: false, productionWireContract: false });
    const original = process.env.NODE_ENV;
    try { process.env.NODE_ENV = "production"; expect(() => createCompatibilitySimulation()).toThrow("TEST_ONLY"); }
    finally { process.env.NODE_ENV = original; }
  });
  it("five immutable V9 files retain established direct hashes", () => {
    const files = [
      ["src/lib/healthEngine.ts", "38f65673e54cd06d4bcb0fe8b2d5211910a5bb59bcb2e35b5a45015dd029524b"],
      ["src/lib/healthEngine.test.ts", "ca5aad70582caed842ec89c0fd514c792de65ac68253d4d65e25b7b82bfc78a2"],
      ["src/routes/healthIntelligence.ts", "d9d8f2f9b78e904310dd256ffa3cb01ed82aeb92ff6799111363ea317595b026"],
      ["../rahal/context/HealthContext.tsx", "0d3c932d0ed64d247317ce5bffa291a68367f1919db754fbdf5b8a94c1d446ab"],
      ["../rahal/lib/healthPhase9.ts", "1234e5730b4e48103e607d5057df61bf229d70a1884f4d166c8da60c490530b1"],
    ];
    for (const [path, hash] of files) expect(createHash("sha256").update(readFileSync(path)).digest("hex")).toBe(hash);
  });
});
