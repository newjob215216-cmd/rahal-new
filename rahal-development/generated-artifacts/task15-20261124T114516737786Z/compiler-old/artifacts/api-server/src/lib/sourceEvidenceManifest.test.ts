import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import {
  MANIFEST_ALGORITHM, MANIFEST_ENCODING, MANIFEST_FORMAT,
  ManifestInputError, buildSourceEvidenceManifest, canonicalizeSourceEvidenceManifest,
  compareSourceEvidenceCommitment, digestSourceEvidenceManifest, profileSourceIdentity,
  validateSourceEvidenceManifest,
  type ManifestCollections, type RecordKind, type SourceEvidenceManifest,
} from "./sourceEvidenceManifest";

const time = (text = "2026-10-25T12:34:56.123456Z") => ({ kind: "timestamp" as const, text });
const decimal = (text: string) => ({ kind: "decimal" as const, text });
const integer = (text: string) => ({ kind: "integer" as const, text });
const json = (value: any) => ({ kind: "json" as const, value });
const object = (entries: [string, any][]) => ({
  kind: "object" as const, entries: entries.map(([key, value]) => ({ key, value })),
});
const number = (text: string) => ({ kind: "number" as const, text });
const clone = <T>(v: T): T => structuredClone(v);

/** Independent explicit column fixtures: never derive columns from the module's
 * own field map. These are observations, not database discovery or approvals. */
function row(kind: RecordKind, fields: Record<string, any>): any {
  const defaults = {
    sources: {
      id: "s", motorcycleId: null, sourceType: "UNKNOWN", title: "source",
      url: null, documentUrl: null, manufacturer: "Honda", model: "CB500X",
      modelYear: 2026, engineSize: "471", variant: "ABS", market: "AE",
      language: "en", documentIdentifier: null, publicationDate: null,
      retrievedAt: time(), provenanceType: "UNKNOWN", legalUse: "UNKNOWN",
      contentChecksum: null, checksumAlgorithm: "SHA256", status: "ACTIVE",
      verificationState: "UNVERIFIED", isVerified: false, verifiedAt: null,
      createdAt: time(), updatedAt: time(),
    },
    versions: {
      id: "v", sourceId: "s", sourceType: "UNKNOWN", title: "version",
      url: null, documentUrl: null, manufacturer: "Honda", model: "CB500X",
      modelYear: 2026, engineSize: "471", variant: "ABS", market: "AE", language: "en",
      documentIdentifier: null, provenanceType: "UNKNOWN", legalUse: "UNKNOWN",
      sourceVersion: null, versionNumber: 1, contentChecksum: "a".repeat(64),
      checksumAlgorithm: "SHA256", retrievedAt: time(), effectiveAt: null,
      supersededAt: null, publicationDate: null, storageKey: null, contentSizeBytes: null,
      status: "ACTIVE", verificationState: "UNVERIFIED", createdAt: time(),
    },
    chunks: {
      id: "c", sourceVersionId: "v", chunkIndex: 0, text: "excerpt", heading: null,
      pageNumber: null, startOffset: null, endOffset: null,
      verificationState: "UNVERIFIED", createdAt: time(),
    },
    facts: {
      id: "f", sourceId: "s", sourceVersionId: "v", sourceChunkId: null, factType: "INTERVAL",
      applicability: json(object([
        ["manufacturer", "Honda"], ["model", "CB500X"], ["modelYear", number("2026")],
        ["engineSize", "471"], ["variant", "ABS"], ["market", "AE"], ["language", "en"],
      ])),
      valueText: null, valueNumeric: null, valueJson: null, unit: null,
      sourceExcerpt: null, confidence: null, verificationState: "UNVERIFIED",
      evidenceLayer: "GENERAL", evidenceLevel: "GENERAL", createdAt: time(), updatedAt: time(),
    },
    factConflicts: {
      id: "x", factId: "f", conflictingFactId: "f2", conflictType: "VALUE",
      status: "OPEN", resolutionFactId: null, rationale: null, createdAt: time(), resolvedAt: null,
    },
    profiles: {
      id: "p", configurationId: "configuration", status: "DRAFT", profileVersion: 1,
      verifiedAt: null, facts: json(object([])), createdAt: time(), updatedAt: time(),
    },
    profileSources: {
      profileId: "p", sourceId: "s", applicability: json(object([])), isPrimary: false, createdAt: time(),
    },
    schedules: {
      id: "schedule", motorcycleId: "bike", name: "Oil", mileageInterval: null,
      timeIntervalDays: null, lastCompletedMileage: null, lastCompletedAt: null,
      nextMileage: null, nextAt: null, sourceId: "s", reminderThresholds: json(object([])), createdAt: time(),
    },
    externalObjects: {
      id: "o", namespace: "provider", objectKey: "key", generation: "1",
      contentSha256: "b".repeat(64), sizeBytes: integer("42"),
    },
    objectReferences: {
      id: "r", ownerKind: "version", ownerId: "v", field: "storageKey", locator: "key", objectId: "o",
    },
  };
  return { ...defaults[kind], ...fields };
}
function declare(m: SourceEvidenceManifest): SourceEvidenceManifest {
  for (const kind of ["sources", "versions", "chunks", "facts", "factConflicts", "profiles",
    "profileSources", "schedules", "externalObjects", "objectReferences"] as RecordKind[]) {
    const identities = (m.collections[kind] as any[]).map(r => kind === "profileSources"
      ? profileSourceIdentity(r.profileId, r.sourceId) : r.id);
    m.completeSets[kind] = { declaredComplete: true, count: identities.length, identities };
  }
  return m;
}
function fixture(): SourceEvidenceManifest {
  const collections: ManifestCollections = {
    sources: [row("sources", {
      id: "s", motorcycleId: "bike", sourceType: "UNKNOWN", provenanceType: "UNKNOWN",
      legalUse: "UNKNOWN", verificationState: "UNVERIFIED", title: "مرحبا 🏍",
    })],
    versions: [row("versions", {
      id: "v", sourceId: "s", contentChecksum: "a".repeat(64), versionNumber: 1,
      contentSizeBytes: integer("9007199254740993"),
    })],
    chunks: [row("chunks", { id: "c", sourceVersionId: "v", chunkIndex: 0, text: "exact excerpt" })],
    facts: [
      row("facts", {
        id: "f", sourceId: "s", sourceVersionId: "v", sourceChunkId: "c",
        valueNumeric: decimal("999999999999.12345678"), confidence: decimal("0.1234"),
        sourceExcerpt: "exact excerpt", valueJson: json(object([
          ["z", number("9007199254740993")], ["a", { kind: "array", items: [null, true, ""] }],
        ])),
      }),
      row("facts", { id: "f2", sourceId: "s", sourceVersionId: "v", valueText: "second fact" }),
    ],
    factConflicts: [row("factConflicts", {
      id: "x", factId: "f", conflictingFactId: "f2", resolutionFactId: null,
    })],
    profiles: [row("profiles", { id: "p", configurationId: "configuration" })],
    profileSources: [row("profileSources", { profileId: "p", sourceId: "s" })],
    schedules: [row("schedules", { id: "schedule", sourceId: "s", motorcycleId: "other-bike" })],
    externalObjects: [], objectReferences: [],
  };
  return declare({
    formatVersion: MANIFEST_FORMAT, canonicalizationVersion: MANIFEST_ENCODING,
    digestAlgorithm: MANIFEST_ALGORITHM, sourceId: "s",
    audience: { contractId: "proposed-access-contract", version: "1" },
    policy: { reference: "review-policy-not-an-approval", version: "1" },
    collections, completeSets: {} as SourceEvidenceManifest["completeSets"],
  });
}
function codes(input: unknown): string[] {
  const result = validateSourceEvidenceManifest(input);
  expect(result.structurallyValid).toBe(false);
  return result.issues.map(i => i.code);
}
function withObject(): SourceEvidenceManifest {
  const m = fixture();
  m.collections.versions[0].storageKey = "/objects/uploads/private-copy";
  m.collections.externalObjects = [row("externalObjects", {
    id: "o", namespace: "observed-provider/namespace", objectKey: "private-copy",
    generation: "9007199254740993", contentSha256: "b".repeat(64), sizeBytes: integer("42"),
  })];
  m.collections.objectReferences = [row("objectReferences", {
    id: "r", ownerKind: "version", ownerId: "v", field: "storageKey",
    locator: "/objects/uploads/private-copy", objectId: "o",
  })];
  return declare(m);
}

/** Standalone vector: no row map, row defaults, declaration builder or identity
 * helper from the implementation. Expected bytes below were derived with an
 * independent Python standard-library reference of the published framing grammar,
 * using these literal values; no TS module was imported. hashlib.sha256 supplies
 * the literal digest. The full 1,699 UTF8 bytes include NUL, Unicode, microseconds,
 * nullable fields, an int32, boolean and independently enumerated empty sets. */
function goldenFixture(): SourceEvidenceManifest {
  const t = { kind: "timestamp" as const, text: "2026-10-25T00:00:00.000001Z" };
  return {
    formatVersion: "rahal-source-evidence-manifest/1",
    canonicalizationVersion: "rahal-utf8-framed/1", digestAlgorithm: "SHA256", sourceId: "s",
    audience: { contractId: "test", version: "1" }, policy: { reference: "none", version: "1" },
    collections: {
      sources: [{
        id: "s", motorcycleId: null, sourceType: "UNKNOWN", title: "é", url: null, documentUrl: null,
        manufacturer: "Honda", model: "CB500X", modelYear: 2026, engineSize: null, variant: null,
        market: "UNKNOWN", language: "en", documentIdentifier: null, publicationDate: null,
        retrievedAt: t, provenanceType: "UNKNOWN", legalUse: "UNKNOWN", contentChecksum: null,
        checksumAlgorithm: "SHA256", status: "ACTIVE", verificationState: "UNVERIFIED",
        isVerified: false, verifiedAt: null, createdAt: t, updatedAt: t,
      }],
      versions: [], chunks: [], facts: [], factConflicts: [], profiles: [],
      profileSources: [], schedules: [], externalObjects: [], objectReferences: [],
    },
    completeSets: {
      sources: { declaredComplete: true, count: 1, identities: ["s"] },
      versions: { declaredComplete: true, count: 0, identities: [] },
      chunks: { declaredComplete: true, count: 0, identities: [] },
      facts: { declaredComplete: true, count: 0, identities: [] },
      factConflicts: { declaredComplete: true, count: 0, identities: [] },
      profiles: { declaredComplete: true, count: 0, identities: [] },
      profileSources: { declaredComplete: true, count: 0, identities: [] },
      schedules: { declaredComplete: true, count: 0, identities: [] },
      externalObjects: { declaredComplete: true, count: 0, identities: [] },
      objectReferences: { declaredComplete: true, count: 0, identities: [] },
    },
  };
}

describe("F1 source evidence manifest — non-authorizing integrity primitive", () => {
  it("matches a complete independently specified canonical-byte and SHA256 vector", () => {
    const expected = [
      "RAHAL-SOURCE-EVIDENCE\u0000o8:8:audienceo2:10:contractIds4:test7:versions1:123:canonicalizationVersions19:rahal-utf",
      "8-framed/111:collectionso10:6:chunksa0:15:externalObjectsa0:13:factConflictsa0:5:factsa0:16:objectReferencesa0",
      ":14:profileSourcesa0:8:profilesa0:9:schedulesa0:7:sourcesa1:o26:17:checksumAlgorithms6:SHA25615:contentChecksu",
      "mn9:createdAto2:4:kinds9:timestamp4:texts27:2026-10-25T00:00:00.000001Z18:documentIdentifiern11:documentUrln10",
      ":engineSizen2:ids1:s10:isVerifiedf8:languages2:en8:legalUses7:UNKNOWN12:manufacturers5:Honda6:markets7:UNKNOWN",
      "5:models6:CB500X9:modelYeari4:202612:motorcycleIdn14:provenanceTypes7:UNKNOWN15:publicationDaten11:retrievedAt",
      "o2:4:kinds9:timestamp4:texts27:2026-10-25T00:00:00.000001Z10:sourceTypes7:UNKNOWN6:statuss6:ACTIVE5:titles2:é9",
      ":updatedAto2:4:kinds9:timestamp4:texts27:2026-10-25T00:00:00.000001Z3:urln7:variantn17:verificationStates10:UN",
      "VERIFIED10:verifiedAtn8:versionsa0:12:completeSetso10:6:chunkso3:5:counti1:016:declaredCompletet10:identitiesa",
      "0:15:externalObjectso3:5:counti1:016:declaredCompletet10:identitiesa0:13:factConflictso3:5:counti1:016:declare",
      "dCompletet10:identitiesa0:5:factso3:5:counti1:016:declaredCompletet10:identitiesa0:16:objectReferenceso3:5:cou",
      "nti1:016:declaredCompletet10:identitiesa0:14:profileSourceso3:5:counti1:016:declaredCompletet10:identitiesa0:8",
      ":profileso3:5:counti1:016:declaredCompletet10:identitiesa0:9:scheduleso3:5:counti1:016:declaredCompletet10:ide",
      "ntitiesa0:7:sourceso3:5:counti1:116:declaredCompletet10:identitiesa1:s1:s8:versionso3:5:counti1:016:declaredCo",
      "mpletet10:identitiesa0:15:digestAlgorithms6:SHA25613:formatVersions32:rahal-source-evidence-manifest/16:policy",
      "o2:9:references4:none7:versions1:18:sourceIds1:s",
    ].join("");
    expect(Buffer.byteLength(expected, "utf8")).toBe(1699);
    expect(Buffer.from(canonicalizeSourceEvidenceManifest(goldenFixture()), "utf8"))
      .toEqual(Buffer.from(expected, "utf8"));
    expect(digestSourceEvidenceManifest(goldenFixture())).toEqual({
      formatVersion: "rahal-source-evidence-manifest/1", canonicalizationVersion: "rahal-utf8-framed/1",
      algorithm: "SHA256", hex: "8007f0a9450a845d2dc585b2f88a94d4cf86f46d72824d5daaefe6227dc9ad41",
    });
    expect(createHash("sha256").update(expected, "utf8").digest("hex"))
      .toBe("8007f0a9450a845d2dc585b2f88a94d4cf86f46d72824d5daaefe6227dc9ad41");
  });

  const dimensions = ["manufacturer", "model", "modelYear", "engineSize", "variant", "market", "language"] as const;
  function applicabilityEntry(m: SourceEvidenceManifest, key: string) {
    const value = m.collections.facts[0].applicability.value as { entries: { key: string; value: any }[] };
    return value.entries.find(e => e.key === key)!;
  }
  function onlyIssue(m: unknown, code: string, path: string) {
    expect(validateSourceEvidenceManifest(m)).toEqual({
      structurallyValid: false, issues: [{ code, path }],
    });
    expect(() => canonicalizeSourceEvidenceManifest(m)).toThrow(ManifestInputError);
  }
  it.each(dimensions)("rejects an independently missing applicability %s", key => {
    const m = fixture();
    const value = m.collections.facts[0].applicability.value as { entries: { key: string; value: any }[] };
    value.entries = value.entries.filter(e => e.key !== key);
    onlyIssue(m, "MISSING_APPLICABILITY_DIMENSION", `facts.f.applicability.${key}`);
  });
  it.each(dimensions)("rejects an independently contradictory applicability %s", key => {
    const m = fixture(); applicabilityEntry(m, key).value = key === "modelYear" ? number("2027") : "DIFFERENT";
    onlyIssue(m, "APPLICABILITY_CONTEXT_MISMATCH", `facts.f.applicability.${key}`);
  });
  it.each(dimensions.flatMap(key => [
    [key, null], [key, true], [key, object([])], [key, { kind: "array", items: [] }],
  ] as const))("rejects wrong applicability JSON kind for %s (%j)", (key, value) => {
    const m = fixture(); applicabilityEntry(m, key).value = value;
    onlyIssue(m, "INVALID_APPLICABILITY_DIMENSION", `facts.f.applicability.${key}`);
  });
  it.each(dimensions.filter(key => key !== "modelYear"))("rejects numeric tokens for text dimension %s", key => {
    const m = fixture(); applicabilityEntry(m, key).value = number("2026");
    onlyIssue(m, "INVALID_APPLICABILITY_DIMENSION", `facts.f.applicability.${key}`);
  });
  it("rejects an empty applicability object with all seven missing paths", () => {
    const m = fixture(); m.collections.facts[0].applicability = json(object([]));
    expect(validateSourceEvidenceManifest(m)).toEqual({
      structurallyValid: false,
      issues: dimensions.map(key => ({ code: "MISSING_APPLICABILITY_DIMENSION", path: `facts.f.applicability.${key}` })),
    });
  });
  it.each([null, false, "not an object", number("2026"), { kind: "array", items: [] }])(
    "rejects incorrect applicability root JSON kind %j", value => {
      const m = fixture(); m.collections.facts[0].applicability = json(value);
      onlyIssue(m, "INVALID_APPLICABILITY", "facts.f.applicability");
    },
  );
  it("accepts a matching numeric fact year for a numeric source year", () => {
    const m = fixture();
    expect(m.collections.sources[0].modelYear).toBe(2026);
    expect(applicabilityEntry(m, "modelYear").value).toEqual({ kind: "number", text: "2026" });
    expect(validateSourceEvidenceManifest(m)).toEqual({ structurallyValid: true, value: m, issues: [] });
  });
  it("rejects a matching textual fact year as the wrong kind for a numeric source year", () => {
    const m = fixture();
    expect(m.collections.sources[0].modelYear).toBe(2026);
    applicabilityEntry(m, "modelYear").value = "2026";
    onlyIssue(m, "INVALID_APPLICABILITY_DIMENSION", "facts.f.applicability.modelYear");
  });
  it.each(["2026.0", "2.026e3", "2027"])("does not rewrite year token %s to force agreement", year => {
    const m = fixture(); applicabilityEntry(m, "modelYear").value = number(year);
    onlyIssue(m, "APPLICABILITY_CONTEXT_MISMATCH", "facts.f.applicability.modelYear");
  });
  it.each(["modelYear", "engineSize", "variant"] as const)("uses UNKNOWN only for nullable source %s", key => {
    const m = fixture(); m.collections.sources[0][key] = null;
    for (const fact of m.collections.facts) {
      const value = fact.applicability.value as { entries: { key: string; value: any }[] };
      value.entries.find(e => e.key === key)!.value = "UNKNOWN";
    }
    expect(validateSourceEvidenceManifest(m).structurallyValid).toBe(true);
    applicabilityEntry(m, key).value = null;
    onlyIssue(m, "INVALID_APPLICABILITY_DIMENSION", `facts.f.applicability.${key}`);
  });
  it("rejects a numeric fact year as the wrong kind when the source year is null", () => {
    const m = fixture(); m.collections.sources[0].modelYear = null;
    for (const fact of m.collections.facts) {
      const value = fact.applicability.value as { entries: { key: string; value: any }[] };
      value.entries.find(e => e.key === "modelYear")!.value = "UNKNOWN";
    }
    applicabilityEntry(m, "modelYear").value = number("2026");
    onlyIssue(m, "INVALID_APPLICABILITY_DIMENSION", "facts.f.applicability.modelYear");
  });
  it.each(["engineSize", "variant", "market", "language"] as const)(
    "preserves exact empty/UNKNOWN/case/whitespace context for %s", key => {
      for (const exact of ["", "UNKNOWN", "unknown", " en "]) {
        const m = fixture(); m.collections.sources[0][key] = exact;
        for (const fact of m.collections.facts) {
          const value = fact.applicability.value as { entries: { key: string; value: any }[] };
          value.entries.find(e => e.key === key)!.value = exact;
        }
        expect(validateSourceEvidenceManifest(m).structurallyValid).toBe(true);
        applicabilityEntry(m, key).value = `${exact}!`;
        onlyIssue(m, "APPLICABILITY_CONTEXT_MISMATCH", `facts.f.applicability.${key}`);
      }
    },
  );
  it("retains additional JSON evidence without imposing a new closed-key schema", () => {
    const m = fixture(); const before = digestSourceEvidenceManifest(m);
    const value = m.collections.facts[0].applicability.value as { entries: any[] };
    value.entries.push({ key: "additionalEvidence", value: "retained" });
    expect(validateSourceEvidenceManifest(m).structurallyValid).toBe(true);
    expect(digestSourceEvidenceManifest(m)).not.toEqual(before);
  });
  it("rejects negative-zero count for an otherwise valid empty collection before encoding", () => {
    const m = fixture();
    expect(m.collections.externalObjects).toEqual([]);
    expect(validateSourceEvidenceManifest(m).structurallyValid).toBe(true);
    m.completeSets.externalObjects.count = -0;
    expect(Object.is(m.completeSets.externalObjects.count, -0)).toBe(true);
    onlyIssue(m, "COUNT_MISMATCH", "$.completeSets.externalObjects.count");
  });

  function multiMemberFixture(): SourceEvidenceManifest {
    const m = withObject();
    m.collections.versions.push({
      ...clone(m.collections.versions[0]), id: "v2", versionNumber: 2, contentChecksum: "c".repeat(64), storageKey: null,
    });
    m.collections.chunks.push({ ...clone(m.collections.chunks[0]), id: "c2", sourceVersionId: "v2" });
    m.collections.profiles.push({ ...clone(m.collections.profiles[0]), id: "p2", configurationId: "configuration2" });
    m.collections.profileSources.push({ ...clone(m.collections.profileSources[0]), profileId: "p2" });
    m.collections.schedules.push({ ...clone(m.collections.schedules[0]), id: "schedule2" });
    m.collections.factConflicts.push({
      ...clone(m.collections.factConflicts[0]), id: "x2", factId: "f2", conflictingFactId: "f",
    });
    m.collections.sources[0].url = "https://unclassified.invalid/source";
    m.collections.externalObjects.push({
      ...clone(m.collections.externalObjects[0]), id: "o2", objectKey: "second-object",
    });
    m.collections.objectReferences.push({
      id: "r2", ownerKind: "source", ownerId: "s", field: "url",
      locator: "https://unclassified.invalid/source", objectId: "o2",
    });
    return declare(m);
  }
  it.each([
    ["versions", ["v", "v2"]], ["chunks", ["c", "c2"]], ["facts", ["f", "f2"]],
    ["profiles", ["p", "p2"]],
    ["profileSources", ["profile-source:1:p1:s", "profile-source:2:p21:s"]],
    ["schedules", ["schedule", "schedule2"]], ["factConflicts", ["x", "x2"]],
    ["externalObjects", ["o", "o2"]], ["objectReferences", ["r", "r2"]],
  ] as [RecordKind, string[]][])("orders multiple %s rows and declarations independently", (kind, expectedIds) => {
    const m = multiMemberFixture();
    expect(validateSourceEvidenceManifest(m).structurallyValid).toBe(true);
    expect(m.collections[kind]).toHaveLength(2);
    const reordered = clone(m);
    reordered.collections[kind].reverse();
    reordered.completeSets[kind].identities.reverse();
    const built = buildSourceEvidenceManifest(reordered);
    expect(built.completeSets[kind].identities).toEqual(expectedIds);
    const ids = (built.collections[kind] as any[]).map(r => kind === "profileSources"
      ? `profile-source:${Buffer.byteLength(r.profileId)}:${r.profileId}${Buffer.byteLength(r.sourceId)}:${r.sourceId}` : r.id);
    expect(ids).toEqual(expectedIds);
    expect(reordered.completeSets[kind].identities).toEqual([...expectedIds].reverse());
    expect(canonicalizeSourceEvidenceManifest(reordered)).toBe(canonicalizeSourceEvidenceManifest(m));
    expect(digestSourceEvidenceManifest(reordered)).toEqual(digestSourceEvidenceManifest(m));
  });
  it("isolates duplicate version number from duplicate checksum and identity", () => {
    const m = fixture();
    m.collections.versions.push({
      ...clone(m.collections.versions[0]), id: "v2", contentChecksum: "c".repeat(64),
    });
    declare(m);
    onlyIssue(m, "DUPLICATE_RELATIONSHIP", "versions.versionNumber");
  });
  it("isolates duplicate version checksum from duplicate number and identity", () => {
    const m = fixture();
    m.collections.versions.push({ ...clone(m.collections.versions[0]), id: "v2", versionNumber: 2 });
    declare(m);
    onlyIssue(m, "DUPLICATE_RELATIONSHIP", "versions.contentChecksum");
  });
  it("isolates contradictory chunk/version from a missing version", () => {
    const m = fixture();
    m.collections.versions.push({
      ...clone(m.collections.versions[0]), id: "v2", versionNumber: 2, contentChecksum: "c".repeat(64),
    });
    m.collections.facts[0].sourceVersionId = "v2";
    declare(m);
    onlyIssue(m, "INCONSISTENT_ENDPOINT", "facts.f.sourceChunkId");
  });

  it("separates validation, snapshot construction, canonical bytes, digest and comparison", () => {
    const m = fixture();
    const result = validateSourceEvidenceManifest(m);
    expect(result).toEqual({ structurallyValid: true, value: m, issues: [] });
    const built = buildSourceEvidenceManifest(m);
    expect(built).not.toBe(m);
    const canonical = canonicalizeSourceEvidenceManifest(m);
    expect(canonical.startsWith("RAHAL-SOURCE-EVIDENCE\0o8:")).toBe(true);
    expect(canonical).toContain("8:audienceo2:10:contractIds24:proposed-access-contract7:versions1:1");
    expect(canonical).toContain("5:titles15:مرحبا 🏍"); // UTF8 byte length, not UTF16 length.
    expect(canonical).toContain("9007199254740993");
    expect(canonical).toContain("999999999999.12345678");
    expect(canonical).toContain("2026-10-25T12:34:56.123456Z");
    const digest = digestSourceEvidenceManifest(m);
    expect(digest).toEqual({
      formatVersion: MANIFEST_FORMAT, canonicalizationVersion: MANIFEST_ENCODING,
      algorithm: "SHA256", hex: createHash("sha256").update(Buffer.from(canonical, "utf8")).digest("hex"),
    });
    expect(compareSourceEvidenceCommitment(m, digest)).toEqual({ matches: true, actual: digest });
    built.collections.sources[0].title = "changed copy";
    expect(m.collections.sources[0].title).toBe("مرحبا 🏍");
  });

  it("normalizes unordered record/member/JSON object key order, not input objects", () => {
    const m = fixture();
    const changed = clone(m);
    changed.collections.facts.reverse();
    changed.completeSets.facts.identities.reverse();
    const value = changed.collections.facts[1].valueJson!.value as { entries: any[] };
    value.entries.reverse();
    changed.collections.sources[0] = Object.fromEntries(Object.entries(changed.collections.sources[0]).reverse()) as any;
    expect(canonicalizeSourceEvidenceManifest(changed)).toBe(canonicalizeSourceEvidenceManifest(m));
    expect(digestSourceEvidenceManifest(changed)).toEqual(digestSourceEvidenceManifest(m));
    expect(changed.collections.facts[0].id).toBe("f2");
  });

  it.each([
    ["source identity", (m: any) => {
      m.sourceId = "new-s"; m.collections.sources[0].id = "new-s";
      for (const kind of ["versions", "facts", "profileSources", "schedules"])
        for (const r of m.collections[kind]) r.sourceId = "new-s";
      declare(m);
    }],
    ["association", (m: any) => { m.collections.sources[0].motorcycleId = null; }],
    ["title", (m: any) => { m.collections.sources[0].title += "!"; }],
    ["version text", (m: any) => { m.collections.versions[0].title += "!"; }],
    ["chunk text", (m: any) => { m.collections.chunks[0].text += "!"; }],
    ["fact excerpt", (m: any) => { m.collections.facts[0].sourceExcerpt += "!"; }],
    ["profile content", (m: any) => { m.collections.profiles[0].facts = json(object([["private", "observation"]])); }],
    ["profile link", (m: any) => { m.collections.profileSources[0].isPrimary = true; }],
    ["schedule endpoint", (m: any) => { m.collections.schedules[0].motorcycleId = "different-bike"; }],
    ["fact conflict rationale", (m: any) => { m.collections.factConflicts[0].rationale = "different"; }],
    ["microsecond", (m: any) => { m.collections.sources[0].createdAt = time("2026-10-25T12:34:56.123457Z"); }],
    ["numeric last digit", (m: any) => { m.collections.facts[0].valueNumeric = decimal("999999999999.12345679"); }],
    ["audience", (m: any) => { m.audience.version = "2"; }],
    ["policy", (m: any) => { m.policy.version = "2"; }],
  ])("changes the digest for %s", (_name, mutate) => {
    const m = fixture(); const previous = digestSourceEvidenceManifest(m);
    mutate(m);
    expect(validateSourceEvidenceManifest(m).structurallyValid).toBe(true);
    expect(compareSourceEvidenceCommitment(m, previous)).toEqual({ matches: false, reason: "CONTENT_MISMATCH" });
  });

  it("changes for a valid parent relationship reassignment", () => {
    const a = fixture();
    a.collections.versions.push({ ...clone(a.collections.versions[0]), id: "v2", versionNumber: 2, contentChecksum: "c".repeat(64) });
    declare(a);
    const b = clone(a);
    b.collections.facts[1].sourceVersionId = "v2";
    expect(digestSourceEvidenceManifest(a)).not.toEqual(digestSourceEvidenceManifest(b));
  });

  it("distinguishes null, empty string, JSON null, empty JSON object/array and missing fields", () => {
    const a = fixture(); const b = clone(a);
    b.collections.sources[0].url = ""; // Nonnull locator needs a stable object observation.
    expect(codes(b)).toContain("MISSING_OBJECT_OBSERVATION");
    b.collections.sources[0].url = null;
    b.collections.sources[0].title = "";
    expect(digestSourceEvidenceManifest(a)).not.toEqual(digestSourceEvidenceManifest(b));
    const variants = [null, json(null), json(object([])), json({ kind: "array", items: [] })];
    const hashes = variants.map(v => {
      const m = fixture(); m.collections.facts[0].valueJson = v;
      return digestSourceEvidenceManifest(m).hex;
    });
    expect(new Set(hashes).size).toBe(4);
    const missing: any = fixture(); delete missing.collections.sources[0].url;
    expect(codes(missing)).toContain("MISSING_EVIDENCE");
    expect(() => canonicalizeSourceEvidenceManifest(missing)).toThrow(ManifestInputError);
  });

  it.each(["sources", "versions", "chunks", "facts", "factConflicts", "profiles",
    "profileSources", "schedules"] as RecordKind[])("detects missing declared %s content", kind => {
    const m = fixture(); m.collections[kind].pop();
    expect(codes(m)).toContain("COUNT_MISMATCH");
    m.completeSets[kind].count = m.collections[kind].length;
    expect(codes(m)).toContain("MEMBERSHIP_MISMATCH");
  });

  it.each(["sources", "versions", "chunks", "facts", "factConflicts", "profiles",
    "profileSources", "schedules"] as RecordKind[])("rejects duplicate %s identities", kind => {
    const m = fixture(); (m.collections[kind] as any[]).push(clone(m.collections[kind][0]));
    declare(m);
    expect(codes(m)).toContain("DUPLICATE_IDENTITY");
    expect(codes(m)).toContain("DUPLICATE_MEMBER");
  });

  it.each([
    ["missing version", (m: any) => { m.collections.chunks[0].sourceVersionId = "absent"; }, "MISSING_PARENT"],
    ["wrong source", (m: any) => { m.collections.facts[0].sourceId = "other"; }, "SOURCE_ENDPOINT_MISMATCH"],
    ["missing chunk", (m: any) => { m.collections.facts[0].sourceChunkId = "absent"; }, "MISSING_PARENT"],
    ["contradictory chunk version", (m: any) => {
      m.collections.versions.push({ ...clone(m.collections.versions[0]), id: "v2", versionNumber: 2, contentChecksum: "c".repeat(64) });
      m.collections.facts[0].sourceVersionId = "v2"; declare(m);
    }, "INCONSISTENT_ENDPOINT"],
    ["cross-source conflict", (m: any) => { m.collections.factConflicts[0].conflictingFactId = "external"; }, "UNSUPPORTED_CROSS_SOURCE_OR_MISSING_FACT"],
    ["self conflict", (m: any) => { m.collections.factConflicts[0].conflictingFactId = "f"; }, "INCONSISTENT_ENDPOINT"],
    ["missing profile", (m: any) => {
      m.collections.profiles = []; m.collections.profileSources[0].profileId = "missing"; declare(m);
    }, "MISSING_PARENT"],
    ["null schedule source", (m: any) => { m.collections.schedules[0].sourceId = null; }, "SOURCE_ENDPOINT_MISMATCH"],
    ["duplicate version number", (m: any) => {
      m.collections.versions.push({ ...clone(m.collections.versions[0]), id: "v2", contentChecksum: "c".repeat(64) }); declare(m);
    }, "DUPLICATE_RELATIONSHIP"],
  ])("rejects %s", (_name, mutate, expected) => {
    const m = fixture(); mutate(m); expect(codes(m)).toContain(expected);
  });

  it.each(["2026-02-29T12:00:00.000000Z", "2026-10-25T12:00:00.123Z",
    "2026-10-25T12:00:00.1234567Z", "2026-10-25T12:00:00.000000+00:00",
    "2026-10-25T24:00:00.000000Z", "infinity"])("rejects ambiguous/unsupported timestamp %s", text => {
    const m = fixture(); m.collections.sources[0].createdAt = time(text);
    expect(codes(m)).toContain("INVALID_EXACT_TIMESTAMP");
  });
  it("accepts leap-day microseconds but refuses Date instances", () => {
    const m = fixture(); m.collections.sources[0].createdAt = time("2024-02-29T23:59:59.999999Z");
    expect(validateSourceEvidenceManifest(m).structurallyValid).toBe(true);
    (m.collections.sources[0] as any).createdAt = new Date();
    expect(codes(m)).toContain("INVALID_OBJECT");
  });
  it.each(["NaN", "Infinity", "1e2", "+1", "01.2", ".5", "1.123456789",
    "1000000000000.00000000"])("rejects malformed/out-of-contract numeric %s", text => {
    const m = fixture(); m.collections.facts[0].valueNumeric = decimal(text);
    expect(codes(m)).toContain("INVALID_EXACT_DECIMAL");
  });
  it("refuses JS decimal/bigint numbers and out-of-range integer text", () => {
    const m: any = fixture(); m.collections.facts[0].valueNumeric = 0.123456789;
    expect(codes(m)).toContain("INVALID_OBJECT");
    m.collections.facts[0].valueNumeric = decimal("0.10000000");
    m.collections.versions[0].contentSizeBytes = 9007199254740993;
    expect(codes(m)).toContain("INVALID_OBJECT");
    m.collections.versions[0].contentSizeBytes = integer("9223372036854775808");
    expect(codes(m)).toContain("INVALID_EXACT_INTEGER");
  });
  it("preserves exact numeric lexical observations rather than normalizing them", () => {
    const a = fixture(); const b = clone(a);
    a.collections.facts[0].valueNumeric = decimal("1.0");
    b.collections.facts[0].valueNumeric = decimal("1.00");
    expect(digestSourceEvidenceManifest(a)).not.toEqual(digestSourceEvidenceManifest(b));
  });
  it("handles Unicode without normalization or UTF8 replacement collisions", () => {
    const a = fixture(); const b = clone(a);
    a.collections.sources[0].title = "\u00e9";
    b.collections.sources[0].title = "e\u0301";
    expect(digestSourceEvidenceManifest(a)).not.toEqual(digestSourceEvidenceManifest(b));
    b.collections.sources[0].title = "\ud800";
    expect(codes(b)).toContain("INVALID_STRING");
    expect(profileSourceIdentity("a:b", "c")).not.toBe(profileSourceIdentity("a", "b:c"));
  });
  it("rejects JSON duplicate keys, native numbers and malformed numeric tokens", () => {
    const m = fixture();
    m.collections.facts[0].valueJson = json(object([["a", null], ["a", true]]));
    expect(codes(m)).toContain("DUPLICATE_JSON_KEY");
    m.collections.facts[0].valueJson = json({ unsafe: 9007199254740993 });
    expect(codes(m)).toContain("INVALID_LOSSLESS_JSON");
    m.collections.facts[0].valueJson = json(number("01"));
    expect(codes(m)).toContain("INVALID_JSON_NUMBER");
  });
  it("does not sort JSON arrays", () => {
    const a = fixture(); const b = clone(a);
    a.collections.facts[0].valueJson = json({ kind: "array", items: ["a", "b"] });
    b.collections.facts[0].valueJson = json({ kind: "array", items: ["b", "a"] });
    expect(digestSourceEvidenceManifest(a)).not.toEqual(digestSourceEvidenceManifest(b));
  });
  it("domain-separates JSON number tokens, strings, booleans and null", () => {
    const values = [number("42"), "42", true, "true", null, "null"];
    const digests = values.map(value => {
      const m = fixture(); m.collections.facts[0].valueJson = json(value);
      return digestSourceEvidenceManifest(m).hex;
    });
    expect(new Set(digests).size).toBe(values.length);
  });
  it("requires stable external object identities for every retained locator", () => {
    const m = withObject();
    expect(validateSourceEvidenceManifest(m).structurallyValid).toBe(true);
    const prior = digestSourceEvidenceManifest(m);
    m.collections.externalObjects[0].generation = "new-generation";
    expect(compareSourceEvidenceCommitment(m, prior)).toEqual({ matches: false, reason: "CONTENT_MISMATCH" });
    m.collections.externalObjects[0].generation = "";
    expect(codes(m)).toContain("MISSING_EVIDENCE");
    const missing = withObject(); missing.collections.objectReferences = []; declare(missing);
    expect(codes(missing)).toContain("MISSING_OBJECT_OBSERVATION");
    const wrong = withObject(); wrong.collections.objectReferences[0].locator = "other";
    expect(codes(wrong)).toContain("INCONSISTENT_ENDPOINT");
  });
  it.each(["url", "documentUrl"] as const)("requires source and historical version %s observations", field => {
    for (const kind of ["sources", "versions"] as const) {
      const m = fixture(); m.collections[kind][0][field] = "https://public-looking.invalid/manual";
      expect(codes(m)).toContain("MISSING_OBJECT_OBSERVATION");
    }
  });
  it("rejects unsupported object edges and missing/duplicate object identities", () => {
    const m = withObject(); m.collections.objectReferences[0].ownerKind = "profile";
    expect(codes(m)).toContain("UNSUPPORTED_OBJECT_REFERENCE");
    const missing = withObject(); missing.collections.externalObjects = []; declare(missing);
    expect(codes(missing)).toContain("MISSING_PARENT");
    const duplicate = withObject();
    duplicate.collections.objectReferences.push({ ...duplicate.collections.objectReferences[0], id: "r2" });
    declare(duplicate);
    expect(codes(duplicate)).toContain("DUPLICATE_RELATIONSHIP");
  });
  it.each([
    ["formatVersion", "future", "UNSUPPORTED_FORMAT"],
    ["canonicalizationVersion", "future", "UNSUPPORTED_ENCODING"],
    ["digestAlgorithm", "MD5", "UNSUPPORTED_ALGORITHM"],
  ])("rejects unsupported %s", (key, value, code) => {
    const m: any = fixture(); m[key] = value; expect(codes(m)).toContain(code);
  });
  it("reports missing audience/policy and partial declarations rather than guessing", () => {
    const m: any = fixture(); delete m.audience;
    expect(codes(m)).toContain("MISSING_EVIDENCE");
    m.audience = { contractId: "", version: "1" }; m.policy = null;
    expect(codes(m)).toEqual(expect.arrayContaining(["MISSING_EVIDENCE", "INVALID_OBJECT"]));
    const partial: any = fixture(); partial.completeSets.facts.declaredComplete = false;
    expect(codes(partial)).toContain("INCOMPLETE_DECLARATION");
    delete partial.completeSets.chunks;
    expect(codes(partial)).toContain("MISSING_EVIDENCE");
  });
  it("rejects unsupported fields, sparse arrays, getters, undefined and cyclic JSON", () => {
    const m: any = fixture(); m.privacyApproved = true;
    expect(codes(m)).toContain("UNSUPPORTED_FIELD");
    delete m.privacyApproved;
    m.collections.facts = new Array(2);
    expect(codes(m)).toContain("INVALID_COLLECTION");
    m.collections.facts = fixture().collections.facts;
    Object.defineProperty(m.collections.sources[0], "title", { enumerable: true, get() { throw new Error("must not execute"); } });
    expect(codes(m)).toContain("INVALID_OBJECT");
    const undef: any = fixture(); undef.collections.sources[0].url = undefined;
    expect(codes(undef)).toContain("INVALID_STRING");
    const cyclic: any = { kind: "array", items: [] }; cyclic.items.push(cyclic);
    const loop = fixture(); loop.collections.facts[0].valueJson = json(cyclic);
    expect(codes(loop)).toContain("LIMIT_EXCEEDED");
  });
  it("rejects invalid prior commitments separately from stale data", () => {
    const m = fixture(); const previous = digestSourceEvidenceManifest(m);
    expect(compareSourceEvidenceCommitment(m, { ...previous, algorithm: "MD5" }))
      .toEqual({ matches: false, reason: "INVALID_COMMITMENT" });
    expect(compareSourceEvidenceCommitment({ ...m, audience: null }, previous))
      .toMatchObject({ matches: false, reason: "INVALID_MANIFEST" });
  });
  it("rejects over-limit arrays and malformed nested exact values without fallback", () => {
    const m: any = fixture(); m.collections.facts = new Array(10_001).fill(m.collections.facts[0]);
    expect(codes(m)).toContain("INVALID_COLLECTION");
    const nested = fixture(); nested.collections.facts[0].valueJson = json(42);
    expect(codes(nested)).toContain("INVALID_LOSSLESS_JSON");
    const partial: any = fixture(); delete partial.collections.versions[0].contentSizeBytes;
    expect(codes(partial)).toContain("MISSING_EVIDENCE");
  });
  it.each(["UNVERIFIED", "VERIFIED", "OFFICIAL_SOURCE", "MANUALLY_VERIFIED"])(
    "never turns %s or unknown provenance into approval", state => {
      const m = fixture(); m.collections.sources[0].verificationState = state;
      const result = validateSourceEvidenceManifest(m);
      expect(result.structurallyValid).toBe(true);
      expect(Object.keys(result).sort()).toEqual(["issues", "structurallyValid", "value"]);
      const digest = digestSourceEvidenceManifest(m);
      expect(Object.keys(digest).sort()).toEqual(["algorithm", "canonicalizationVersion", "formatVersion", "hex"]);
      expect(validateSourceEvidenceManifest(digest).structurallyValid).toBe(false);
      expect(buildSourceEvidenceManifest(m).collections.sources[0].provenanceType).toBe("UNKNOWN");
    },
  );
  it("states the pure boundary: consistent declarations cannot prove actual DB discovery", () => {
    const m = fixture();
    m.collections.facts = []; m.collections.factConflicts = [];
    declare(m);
    expect(validateSourceEvidenceManifest(m).structurallyValid).toBe(true);
    // This is NOT a claim of complete DB closure or usable privacy evidence.
    // A later trusted collector must compare actual DB membership under locks.
    expect(buildSourceEvidenceManifest(m)).not.toHaveProperty("authorization");
  });
});
