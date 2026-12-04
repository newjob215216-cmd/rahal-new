import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  canonicalProfile, createProfileRegistry, deserializeProfile, parseProfile, profileCompatibility, profilePin,
} from "../lib/componentProfileContract";
import { absenceStates, exactProfileValue, parseProfileUnit } from "../lib/componentProfilePrimitives";
import { domainDefinitions } from "../lib/healthTargetDefinitions";
import { measurementTypes } from "../lib/healthReferenceContract";
import { exactScope, reordered, testProfile, testUnit, withScope } from "./componentProfileFixtures";

describe("D02 internal structural contract: all 23 required categories", () => {
  it("1 profile schema rejects missing fields, plugins, accessors, hidden fields and prototypes", () => {
    expect(parseProfile(testProfile()).identity.versionNumber).toBe(1);
    for (const key of Object.keys(testProfile())) {
      const p: any = testProfile(); delete p[key]; expect(() => parseProfile(p), key).toThrow();
    }
    let calls = 0;
    for (const p of [
      { ...testProfile(), plugin: () => true },
      Object.defineProperty(testProfile(), "authority", { get() { calls++; return "NOT_ESTABLISHED"; } }),
      Object.defineProperty(testProfile(), "hidden", { value: true, enumerable: false }),
      Object.assign(Object.create({ inherited: true }), testProfile()),
      { ...testProfile(), [Symbol("hidden")]: true },
    ]) expect(() => parseProfile(p)).toThrow();
    expect(calls).toBe(0);
  });
  it("2 canonical serialization is portable, deterministic and strict on interchange", () => {
    const c = canonicalProfile(testProfile());
    expect(c.contentHash).toMatch(/^sha256:component-profile-semantics\/1:[a-f0-9]{64}$/);
    expect(deserializeProfile(c.serialization)).toEqual(c);
    expect(() => deserializeProfile(` ${c.serialization}`)).toThrow();
    expect(() => deserializeProfile(c.serialization.replace('"authority":', '"authority":"NOT_ESTABLISHED","authority":'))).toThrow();
  });
  it("3 version pinning checks ID, version, type, key and semantic content hash independently", () => {
    const p = testProfile(), pin = profilePin(p), r = createProfileRegistry([p]);
    expect(r.resolve(pin)).toEqual(p);
    for (const [key, value] of Object.entries({ profileId: "other", versionNumber: 2, componentTypeId: "other",
      profileKey: "other", contentHash: pin.contentHash.replace(/[a-f0-9]$/, (v) => v === "0" ? "1" : "0") })) {
      expect(r.resolve({ ...pin, [key]: value }), key).toEqual({ state: "UNAVAILABLE" });
    }
  });
  it("4 duplicate canonical identities and independently duplicated IDs fail closed", () => {
    const p = testProfile();
    for (const other of [p, { ...p, identity: { ...p.identity, profileId: "OTHER" } },
      { ...p, identity: { ...p.identity, profileKey: "other" } }]) {
      expect(() => createProfileRegistry([p, other])).toThrow("DUPLICATE");
    }
  });
  it("5 unit quantity, exact representation, signedness and syntactic precision are explicit", () => {
    expect(parseProfileUnit(testUnit()).unit).toBe("mm");
    expect(exactProfileValue("-001.2300", testUnit())).toBe("-1.23");
    expect(exactProfileValue("0", testUnit())).toBe("0");
    for (const unit of ["cm", "UNKNOWN", "banana"]) expect(() => parseProfileUnit({ ...testUnit(), unit })).toThrow();
    expect(() => parseProfileUnit({ ...testUnit(), quantity: "pressure" })).toThrow();
    expect(() => exactProfileValue("-1", { ...testUnit(), signed: false })).toThrow();
    expect(() => exactProfileValue("1.00001", testUnit())).toThrow();
    for (const n of [1, NaN, Infinity, "1e3", "1".repeat(129)]) expect(() => exactProfileValue(n, testUnit())).toThrow();
  });
  it("6 unavailable methods cannot establish measurable claims or accept mismatched unit/property/scope", () => {
    for (const mutate of [
      (p: any) => { p.property.measurable = true; },
      (p: any) => { delete p.property.unit; },
      (p: any) => { delete p.property.method; },
      (p: any) => { p.property.method.methodId = "invented_procedure"; },
      (p: any) => { p.property.method.propertyId = "other"; },
      (p: any) => { p.property.method.expectedUnit.unit = "m"; },
      (p: any) => { p.property.method.applicability = exactScope("OTHER"); },
    ]) { const p = testProfile(); mutate(p); expect(() => parseProfile(p)).toThrow(); }
  });
  it("7 seven absence states remain seven tagged states, never zero or a measurement", () => {
    const serialized = new Set<string>();
    for (const state of absenceStates) {
      const p = testProfile(); p.property.value = { state };
      expect(exactProfileValue({ state }, testUnit())).toEqual({ state });
      expect(parseProfile(p).capabilities.MEASURED).toBe("UNAVAILABLE");
      serialized.add(canonicalProfile(p).contentHash);
    }
    expect(serialized.size).toBe(7);
  });
  it("8 configuration compatibility requires ID, revision and every exact dimension", () => {
    const p = testProfile(), scope: any = exactScope();
    expect(profileCompatibility(p, scope)).toBe("EXACT_STRUCTURAL_ONLY");
    for (const key of Object.keys(scope.dimensions)) {
      expect(profileCompatibility(p, { ...scope, dimensions: { ...scope.dimensions,
        [key]: key === "modelYear" ? "2025" : "OTHER" } }), key).toBe("SCOPE_MISMATCH");
    }
    expect(profileCompatibility(p, { ...scope, revision: { state: "UNAVAILABLE" } })).toBe("REVISION_UNAVAILABLE");
    expect(() => profileCompatibility(p, { ...scope, revision: "UNKNOWN" })).toThrow();
    expect(() => profileCompatibility(p, { ...scope, sourceVersion: "TEST_REVISION_1" })).toThrow();
  });
  it("9 existing seven review mappings are reused without production bindings", () => {
    expect(domainDefinitions).toHaveLength(7);
    for (const d of domainDefinitions) {
      expect(d.productionFamilyBindings).toEqual([]);
      for (const familyId of d.includedComponentFamilies) {
        expect(parseProfile({ ...testProfile(), familyId, domainId: d.domainId }).familyId).toBe(familyId);
      }
    }
    expect(() => parseProfile({ ...testProfile(), domainId: "fluids" })).toThrow("FAMILY_DOMAIN");
  });
  it("10 definitions do not carry instance, installation, removal or replacement truth", () => {
    for (const key of ["instanceId", "installed", "removed", "replaced", "lifecycleState"]) {
      expect(() => parseProfile({ ...testProfile(), [key]: true })).toThrow();
    }
    expect(parseProfile(testProfile()).lifecycleRelevance).toBe("DEFINITION_NOT_INSTANCE_OR_INSTALLATION");
  });
  it("11 all eight source types remain separate from authority and Health eligibility", () => {
    for (const source of measurementTypes) {
      const p = parseProfile(testProfile(1, source));
      expect(p.authority).toBe("NOT_ESTABLISHED");
      expect(p.property.method.authority).toBe("NOT_ESTABLISHED");
      expect(p.capabilities.USABLE_HEALTH).toBe(false);
      expect(() => parseProfile({ ...p, authority: source })).toThrow();
    }
    const p = testProfile(); p.property.sourceClass = "direct_mechanical";
    expect(() => parseProfile(p)).toThrow();
  });
  it("12 AI/OCR remains extraction and cannot authenticate or establish measurement", () => {
    const p = testProfile(1, "ai_ocr_extraction");
    expect(parseProfile(p).property.observation).toBe("EXTRACTION_ONLY");
    expect(() => parseProfile({ ...p, property: { ...p.property, observation: "CLAIM_ONLY" } })).toThrow();
    expect(() => parseProfile({ ...p, capabilities: { ...p.capabilities, AUTHENTICATED: true } })).toThrow();
  });
  it("13 absent catalog and historical profile never fall back to a generic or current version", () => {
    expect(createProfileRegistry([]).resolve(profilePin(testProfile()))).toEqual({ state: "UNAVAILABLE" });
    expect(createProfileRegistry([testProfile(2)]).resolve(profilePin(testProfile(1)))).toEqual({ state: "UNAVAILABLE" });
  });
  it("14 append v2 without changing immutable v1 or reconstructing from current catalog", () => {
    const v1 = testProfile(), pin = profilePin(v1), before = canonicalProfile(v1);
    const v2 = testProfile(2); v2.property.value = { state: "UNKNOWN" };
    const old = createProfileRegistry([v1]), appended = createProfileRegistry([v1, v2]);
    v1.property.value = { state: "CONTRADICTORY" };
    expect(old.resolve(pin)).toEqual(before.profile);
    expect(appended.resolve(pin)).toEqual(before.profile);
    expect(Object.isFrozen(appended.resolve(pin))).toBe(true);
    expect(canonicalProfile(appended.resolve(pin))).toEqual(before);
  });
  it("15 deterministic repeated evaluation has no time, random or catalog lookup", () => {
    const p = testProfile(), first = canonicalProfile(p);
    for (let i = 0; i < 100; i++) expect(canonicalProfile(p)).toEqual(first);
  });
  it("16 bounded deterministic malformed fuzzing rejects all 15 requested categories (480 cases)", () => {
    const mutations: ((p: any, n: number) => void)[] = [
      (p, n) => { p.property.unit.unit = `BAD_${n}`; },
      (p, n) => { p.identity.versionNumber = `${n}.1`; },
      (p) => { p.identity = null; },
      (p) => { p.property.measurable = true; },
      (p) => { p.duplicate = p.identity; },
      (p) => { p.property.method.dependency = p; },
      (p) => { p.applicability = { kind: "exact" }; },
      (p, n) => { p.domainId = `bad_${n}`; },
      (p) => { p.property.measurementType = "photo_is_measurement"; },
      (p) => { p.property.sourceClass = "manufacturer_authority"; },
      (p) => { p.authority = "ESTABLISHED"; },
      (p) => { p.property.value = "9".repeat(1000); },
      (p) => { p.identity.versionNumber = -1; },
      (p) => { p.property.unit.precision = 33; },
      (p) => { p.corrupted = "{"; },
    ];
    let count = 0;
    for (let n = 0; n < 32; n++) for (const [index, mutate] of mutations.entries()) {
      const p = testProfile(); mutate(p, n);
      if (index === 4) expect(() => createProfileRegistry([testProfile(), testProfile()])).toThrow();
      if (index === 14) expect(() => deserializeProfile(`{"${n}`)).toThrow();
      expect(() => parseProfile(p), `${n}/${index}`).toThrow(); count++;
    }
    expect(count).toBe(480);
  });
  it("17 seeded valid profile generation is nonvacuous (256 cases, each with positive and negative properties)", () => {
    let seed = 20261001;
    const next = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0);
    for (let i = 0; i < 256; i++) {
      const p = testProfile(1 + next() % 1000, measurementTypes[next() % 8]);
      const d = domainDefinitions[next() % 7];
      p.domainId = d.domainId; p.familyId = d.includedComponentFamilies[next() % d.includedComponentFamilies.length];
      p.property.value = { state: absenceStates[next() % 7] };
      p.identity.profileId = `TEST_GENERATED_${i}`;
      const c = canonicalProfile(p);
      expect(canonicalProfile(reordered(p))).toEqual(c);
      expect(deserializeProfile(c.serialization)).toEqual(c);
      expect(createProfileRegistry([p]).resolve(profilePin(p))).toEqual(p);
      expect(profileCompatibility(p, exactScope())).toBe("EXACT_STRUCTURAL_ONLY");
      expect(profileCompatibility(p, exactScope(`OTHER_${i}`))).toBe("SCOPE_MISMATCH");
      expect(p.capabilities.USABLE_HEALTH).toBe(false);
      expect(() => parseProfile({ ...p, identity: { ...p.identity, versionNumber: 0 } })).toThrow();
    }
  });
  it("18 field reordering preserves hash; irrelevant outer metadata never changes projected semantics", () => {
    const p = testProfile(), c = canonicalProfile(p);
    expect(canonicalProfile(reordered(p))).toEqual(c);
    const envelopeA = { semanticProfile: p, note: "one" }, envelopeB = { semanticProfile: p, note: "two" };
    expect(canonicalProfile(envelopeA.semanticProfile)).toEqual(canonicalProfile(envelopeB.semanticProfile));
    expect(() => canonicalProfile({ ...p, note: "not part of semantic contract" })).toThrow();
  });
  it("19 cross-profile contamination cannot resolve another type/key/content with a valid ID", () => {
    const a = testProfile(), b = testProfile(2);
    b.identity.componentTypeId = "OTHER_TYPE"; b.identity.profileKey = "other.profile";
    const r = createProfileRegistry([a, b]), pin = profilePin(a);
    expect(r.resolve({ ...pin, contentHash: profilePin(b).contentHash })).toEqual({ state: "UNAVAILABLE" });
    expect(r.resolve(profilePin(b))).toEqual(b);
  });
  it("20 exact A/B configuration scope cannot be mixed, including method scope", () => {
    const a = testProfile(), b = withScope(testProfile(2), exactScope("TEST_CONFIGURATION_B"));
    expect(profileCompatibility(a, b.applicability)).toBe("SCOPE_MISMATCH");
    expect(profileCompatibility(b, a.applicability)).toBe("SCOPE_MISMATCH");
    a.property.method = b.property.method; expect(() => parseProfile(a)).toThrow("METHOD_SCOPE");
  });
  it("21 exact, family, partial, unknown and unsupported are distinct; family is not exact", () => {
    const family = { kind: "family" as const, familyId: testProfile().familyId };
    const p = withScope(testProfile(), family);
    expect(profileCompatibility(p, family)).toBe("FAMILY_ONLY");
    expect(profileCompatibility(p, exactScope())).toBe("SCOPE_MISMATCH");
    for (const [scope, expected] of [
      [{ kind: "partial", dimensions: { model: "TEST_MODEL" } }, "PARTIAL_ONLY"],
      [{ kind: "unknown" }, "UNKNOWN"], [{ kind: "unsupported" }, "UNSUPPORTED"],
    ] as const) expect(profileCompatibility(withScope(testProfile(), scope), scope)).toBe(expected);
    expect(() => parseProfile(withScope(testProfile(), { kind: "family", familyId: "review_family:engine_oil" }))).toThrow();
  });
  it("22 unsupported components cannot inherit another family or generic parameters", () => {
    expect(() => parseProfile({ ...testProfile(), familyId: "unsupported" })).toThrow();
    const p = withScope(testProfile(), { kind: "unsupported" });
    expect(profileCompatibility(p, exactScope())).toBe("UNSUPPORTED");
  });
  it("23 all forbidden promotion keys reject true, false and null rather than being stripped", () => {
    for (const key of ["verified", "authoritative", "manufacturer_verified", "measurement_authority", "exact_fitment", "installed", "authenticated"]) {
      for (const value of [true, false, null]) {
        expect(() => parseProfile({ ...testProfile(), [key]: value })).toThrow();
        const p = testProfile();
        expect(() => parseProfile({ ...p, property: { ...p.property, [key]: value } })).toThrow();
      }
    }
  });
  it("preserves committed V9 safety hashes without relying on a local /tmp baseline", () => {
    const hashes = {
      "artifacts/api-server/src/lib/healthEngine.ts": "38f65673e54cd06d4bcb0fe8b2d5211910a5bb59bcb2e35b5a45015dd029524b",
      "artifacts/api-server/src/lib/healthEngine.test.ts": "ca5aad70582caed842ec89c0fd514c792de65ac68253d4d65e25b7b82bfc78a2",
      "artifacts/api-server/src/routes/healthIntelligence.ts": "d9d8f2f9b78e904310dd256ffa3cb01ed82aeb92ff6799111363ea317595b026",
      "artifacts/rahal/context/HealthContext.tsx": "0d3c932d0ed64d247317ce5bffa291a68367f1919db754fbdf5b8a94c1d446ab",
      "artifacts/rahal/lib/healthPhase9.ts": "1234e5730b4e48103e607d5057df61bf229d70a1884f4d166c8da60c490530b1",
    };
    for (const [path, hash] of Object.entries(hashes)) {
      expect(createHash("sha256").update(readFileSync(new URL(`../../../../${path}`, import.meta.url))).digest("hex"), path).toBe(hash);
    }
  });
});