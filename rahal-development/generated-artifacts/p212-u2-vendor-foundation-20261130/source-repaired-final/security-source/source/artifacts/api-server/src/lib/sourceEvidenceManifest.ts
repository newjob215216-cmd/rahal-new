import { createHash } from "node:crypto";

/**
 * F1: identity of supplied observations ONLY. No collection, review, rights,
 * eligibility, issuer, lease, DB access or mutation capability exists here.
 *
 * Schema basis: lib/db/src/schema/rahal.ts source/version/chunk/fact/conflict,
 * knowledge profile/source-link and maintenance schedule declarations.
 * One source is the scope; cross-source fact conflicts fail closed.
 *
 * Required boundary adapter (NOT implemented): exact UTC microsecond timestamp
 * text, numeric/bigint text and lossless JSONB number tokens from the DB.
 * Date, JS floating-point decimals and already-rounded JSON numbers are refused.
 * SQL NULL is null; JSON null is {kind:"json", value:null}.
 *
 * Complete sets are independent membership declarations, not proof of database
 * completeness. Removing a row AND its declaration cannot be detected here.
 * Every nonnull source/version URL/documentUrl/storageKey requires an explicit
 * stable-object observation. No locator is fetched or classified.
 */
export const MANIFEST_FORMAT = "rahal-source-evidence-manifest/1" as const;
export const MANIFEST_ENCODING = "rahal-utf8-framed/1" as const;
export const MANIFEST_ALGORITHM = "SHA256" as const;

export type ExactTimestamp = { kind: "timestamp"; text: string };
export type ExactDecimal = { kind: "decimal"; text: string };
export type ExactInteger = { kind: "integer"; text: string };
export type JsonNode = null | boolean | string
  | { kind: "number"; text: string }
  | { kind: "array"; items: JsonNode[] }
  | { kind: "object"; entries: { key: string; value: JsonNode }[] };
export type ExactJson = { kind: "json"; value: JsonNode };

// Explicit column contracts: nullable columns remain required own properties.
// String enums are observations, deliberately NOT privacy decisions.
export const MANIFEST_ROW_FIELDS = {
  sources: {
    id: "text", motorcycleId: "text?", sourceType: "text", title: "text",
    url: "text?", documentUrl: "text?", manufacturer: "text", model: "text",
    modelYear: "int?", engineSize: "text?", variant: "text?", market: "text",
    language: "text", documentIdentifier: "text?", publicationDate: "time?",
    retrievedAt: "time", provenanceType: "text", legalUse: "text",
    contentChecksum: "text?", checksumAlgorithm: "text", status: "text",
    verificationState: "text", isVerified: "bool", verifiedAt: "time?",
    createdAt: "time", updatedAt: "time",
  },
  versions: {
    id: "text", sourceId: "text", sourceType: "text", title: "text", url: "text?",
    documentUrl: "text?", manufacturer: "text", model: "text", modelYear: "int?",
    engineSize: "text", variant: "text", market: "text", language: "text",
    documentIdentifier: "text?", provenanceType: "text", legalUse: "text",
    sourceVersion: "text?", versionNumber: "int", contentChecksum: "text",
    checksumAlgorithm: "text", retrievedAt: "time", effectiveAt: "time?",
    supersededAt: "time?", publicationDate: "time?", storageKey: "text?",
    contentSizeBytes: "bigint?", status: "text", verificationState: "text",
    createdAt: "time",
  },
  chunks: {
    id: "text", sourceVersionId: "text", chunkIndex: "int", text: "text",
    heading: "text?", pageNumber: "int?", startOffset: "int?", endOffset: "int?",
    verificationState: "text", createdAt: "time",
  },
  facts: {
    id: "text", sourceId: "text", sourceVersionId: "text", sourceChunkId: "text?",
    factType: "text", applicability: "json", valueText: "text?",
    valueNumeric: "numeric?", valueJson: "json?", unit: "text?",
    sourceExcerpt: "text?", confidence: "confidence?", verificationState: "text",
    evidenceLayer: "text", evidenceLevel: "text", createdAt: "time", updatedAt: "time",
  },
  factConflicts: {
    id: "text", factId: "text", conflictingFactId: "text", conflictType: "text",
    status: "text", resolutionFactId: "text?", rationale: "text?",
    createdAt: "time", resolvedAt: "time?",
  },
  profiles: {
    id: "text", configurationId: "text", status: "text", profileVersion: "int",
    verifiedAt: "time?", facts: "json", createdAt: "time", updatedAt: "time",
  },
  profileSources: {
    profileId: "text", sourceId: "text", applicability: "json",
    isPrimary: "bool", createdAt: "time",
  },
  schedules: {
    id: "text", motorcycleId: "text", name: "text", mileageInterval: "int?",
    timeIntervalDays: "int?", lastCompletedMileage: "int?", lastCompletedAt: "time?",
    nextMileage: "int?", nextAt: "time?", sourceId: "text?",
    reminderThresholds: "json", createdAt: "time",
  },
  // Observation/binding records, not invented database tables or FKs.
  externalObjects: {
    id: "text", namespace: "text", objectKey: "text", generation: "text",
    contentSha256: "text", sizeBytes: "bigint",
  },
  objectReferences: {
    id: "text", ownerKind: "text", ownerId: "text", field: "text",
    locator: "text", objectId: "text",
  },
} as const;

type Column<T extends string> =
  T extends `${infer Base}?` ? Column<Base> | null :
  T extends "text" ? string : T extends "int" ? number :
  T extends "bool" ? boolean : T extends "time" ? ExactTimestamp :
  T extends "bigint" ? ExactInteger : T extends "json" ? ExactJson : ExactDecimal;
export type RecordKind = keyof typeof MANIFEST_ROW_FIELDS;
export type ManifestRow<K extends RecordKind> = {
  -readonly [F in keyof typeof MANIFEST_ROW_FIELDS[K]]: Column<typeof MANIFEST_ROW_FIELDS[K][F] & string>
};
export type ManifestCollections = { [K in RecordKind]: ManifestRow<K>[] };
export type SourceEvidenceManifest = {
  formatVersion: typeof MANIFEST_FORMAT;
  canonicalizationVersion: typeof MANIFEST_ENCODING;
  digestAlgorithm: typeof MANIFEST_ALGORITHM;
  sourceId: string;
  audience: { contractId: string; version: string };
  policy: { reference: string; version: string };
  collections: ManifestCollections;
  completeSets: { [K in RecordKind]: { declaredComplete: true; count: number; identities: string[] } };
};
export type ManifestIssue = { code: string; path: string };
export type ManifestValidation =
  | { structurallyValid: true; value: SourceEvidenceManifest; issues: [] }
  | { structurallyValid: false; issues: ManifestIssue[] };
export type ManifestCommitment = {
  formatVersion: typeof MANIFEST_FORMAT;
  canonicalizationVersion: typeof MANIFEST_ENCODING;
  algorithm: typeof MANIFEST_ALGORITHM;
  hex: string;
};
export class ManifestInputError extends Error {
  constructor(readonly issues: ManifestIssue[]) {
    super(`Invalid evidence manifest: ${issues.map(i => `${i.code}@${i.path}`).join(", ")}`);
    this.name = "ManifestInputError";
  }
}

const kinds = Object.keys(MANIFEST_ROW_FIELDS) as RecordKind[];
const MAX_MEMBERS = 10_000;
const MAX_NODES = 200_000;
const MAX_TEXT_BYTES = 16 * 1024 * 1024;
const utf8Order = (a: string, b: string) => Buffer.compare(Buffer.from(a, "utf8"), Buffer.from(b, "utf8"));
const frame = (s: string) => `${Buffer.byteLength(s, "utf8")}:${s}`;
export const profileSourceIdentity = (profileId: string, sourceId: string) =>
  `profile-source:${frame(profileId)}${frame(sourceId)}`;

function identity(kind: RecordKind, row: any): string {
  return kind === "profileSources" ? profileSourceIdentity(row.profileId, row.sourceId) : row.id;
}

/** Own, enumerable data properties only; no getters, symbols or custom instances. */
function dictionary(value: unknown): value is Record<string, any> {
  if (value === null || typeof value !== "object" || Array.isArray(value)) return false;
  if (![Object.prototype, null].includes(Object.getPrototypeOf(value))) return false;
  return Reflect.ownKeys(value).every(key => typeof key === "string"
    && Object.getOwnPropertyDescriptor(value, key)?.enumerable
    && "value" in Object.getOwnPropertyDescriptor(value, key)!);
}
function denseArray(value: unknown): value is any[] {
  return Array.isArray(value) && value.length <= MAX_MEMBERS && Object.getPrototypeOf(value) === Array.prototype
    && Reflect.ownKeys(value).length === value.length + 1
    && Array.from({ length: value.length }, (_, i) => Object.getOwnPropertyDescriptor(value, String(i)))
      .every(d => d?.enumerable && "value" in d);
}
function unicode(s: string): boolean {
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    if (c >= 0xd800 && c <= 0xdbff) {
      const next = s.charCodeAt(++i);
      if (!(next >= 0xdc00 && next <= 0xdfff)) return false;
    } else if (c >= 0xdc00 && c <= 0xdfff) return false;
  }
  return true;
}
function timestamp(text: string): boolean {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})\.(\d{6})Z$/.exec(text);
  if (!m) return false;
  const [y, mo, d, h, mi, s] = m.slice(1, 7).map(Number);
  const leap = y % 4 === 0 && (y % 100 !== 0 || y % 400 === 0);
  const days = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  return y >= 1 && mo >= 1 && mo <= 12 && d >= 1 && d <= days[mo - 1]
    && h < 24 && mi < 60 && s < 60;
}

/** Reports only structural evidence issues, never privacy or mutation permission. */
export function validateSourceEvidenceManifest(input: unknown): ManifestValidation {
  const issues: ManifestIssue[] = [];
  const issue = (code: string, path: string) => { if (issues.length < 100) issues.push({ code, path }); };
  let nodes = 0;
  let textBytes = 0;
  const text = (v: unknown, path: string): v is string => {
    if (typeof v !== "string" || !unicode(v)) { issue("INVALID_STRING", path); return false; }
    textBytes += Buffer.byteLength(v, "utf8");
    if (textBytes > MAX_TEXT_BYTES) { issue("LIMIT_EXCEEDED", path); return false; }
    return true;
  };
  const nonempty = (v: unknown, path: string) => {
    if (text(v, path) && v.length === 0) issue("MISSING_EVIDENCE", path);
  };
  const shape = (v: unknown, keys: readonly string[], path: string): v is Record<string, any> => {
    if (!dictionary(v)) { issue("INVALID_OBJECT", path); return false; }
    for (const k of keys) if (!Object.hasOwn(v, k)) issue("MISSING_EVIDENCE", `${path}.${k}`);
    for (const k of Object.keys(v)) if (!keys.includes(k)) issue("UNSUPPORTED_FIELD", `${path}.${k}`);
    return true;
  };
  const taggedText = (v: unknown, kind: string, path: string): string | undefined => {
    if (!shape(v, ["kind", "text"], path)) return;
    if (v.kind !== kind) issue("INVALID_EXACT_VALUE", path);
    if (text(v.text, `${path}.text`)) return v.text;
    return undefined;
  };
  const json = (v: unknown, path: string, depth = 0): void => {
    if (++nodes > MAX_NODES || depth > 64) { issue("LIMIT_EXCEEDED", path); return; }
    if (v === null || typeof v === "boolean") return;
    if (typeof v === "string") { text(v, path); return; }
    if (!dictionary(v)) { issue("INVALID_LOSSLESS_JSON", path); return; }
    if (v.kind === "number") {
      const t = taggedText(v, "number", path);
      if (t !== undefined && !/^-?(0|[1-9]\d*)(\.\d+)?([eE][+-]?\d+)?$/.test(t))
        issue("INVALID_JSON_NUMBER", path);
    } else if (v.kind === "array" || v.kind === "object") {
      const arrayKey = v.kind === "array" ? "items" : "entries";
      shape(v, ["kind", arrayKey], path);
      if (!denseArray(v[arrayKey]) || v[arrayKey].length > MAX_MEMBERS) {
        issue("INVALID_JSON_COLLECTION", path); return;
      }
      const seen = new Set<string>();
      v[arrayKey].forEach((entry: unknown, i: number) => {
        const p = `${path}.${arrayKey}[${i}]`;
        if (arrayKey === "items") json(entry, p, depth + 1);
        else if (shape(entry, ["key", "value"], p)) {
          if (text(entry.key, `${p}.key`)) {
            if (seen.has(entry.key)) issue("DUPLICATE_JSON_KEY", p);
            seen.add(entry.key);
          }
          json(entry.value, `${p}.value`, depth + 1);
        }
      });
    } else issue("INVALID_LOSSLESS_JSON", path);
  };
  const column = (v: unknown, spec: string, path: string) => {
    const nullable = spec.endsWith("?");
    if (v === null && nullable) return;
    const type = nullable ? spec.slice(0, -1) : spec;
    if (type === "text") text(v, path);
    else if (type === "bool") { if (typeof v !== "boolean") issue("INVALID_BOOLEAN", path); }
    else if (type === "int") {
      if (!Number.isInteger(v) || (v as number) < -2147483648 || (v as number) > 2147483647
        || Object.is(v, -0)) issue("INVALID_INT32", path);
    } else if (type === "time") {
      const t = taggedText(v, "timestamp", path);
      if (t !== undefined && !timestamp(t)) issue("INVALID_EXACT_TIMESTAMP", path);
    } else if (type === "json") {
      if (shape(v, ["kind", "value"], path)) {
        if (v.kind !== "json") issue("INVALID_LOSSLESS_JSON", path);
        json(v.value, `${path}.value`);
      }
    } else if (type === "bigint") {
      const t = taggedText(v, "integer", path);
      if (t !== undefined && (!/^(0|[1-9]\d*)$/.test(t) || t.length > 19
        || BigInt(t) > 9223372036854775807n)) issue("INVALID_EXACT_INTEGER", path);
    } else {
      const t = taggedText(v, "decimal", path);
      if (t !== undefined) {
        const m = /^(-?)(0|[1-9]\d*)(?:\.(\d+))?$/.exec(t);
        const scale = type === "confidence" ? 4 : 8;
        const whole = type === "confidence" ? 1 : 12;
        if (!m || m[2].length > whole || (m[3]?.length ?? 0) > scale)
          issue("INVALID_EXACT_DECIMAL", path);
      }
    }
  };
  if (!shape(input, ["formatVersion", "canonicalizationVersion", "digestAlgorithm",
    "sourceId", "audience", "policy", "collections", "completeSets"], "$"))
    return { structurallyValid: false, issues };
  if (input.formatVersion !== MANIFEST_FORMAT) issue("UNSUPPORTED_FORMAT", "$.formatVersion");
  if (input.canonicalizationVersion !== MANIFEST_ENCODING) issue("UNSUPPORTED_ENCODING", "$.canonicalizationVersion");
  if (input.digestAlgorithm !== MANIFEST_ALGORITHM) issue("UNSUPPORTED_ALGORITHM", "$.digestAlgorithm");
  nonempty(input.sourceId, "$.sourceId");
  for (const [key, fields] of [["audience", ["contractId", "version"]], ["policy", ["reference", "version"]]] as const) {
    if (shape(input[key], fields, `$.${key}`))
      fields.forEach(f => nonempty(input[key][f], `$.${key}.${f}`));
  }
  const colsOK = shape(input.collections, kinds, "$.collections");
  const setsOK = shape(input.completeSets, kinds, "$.completeSets");
  if (!colsOK || !setsOK) return { structurallyValid: false, issues };
  for (const kind of kinds) {
    const rows = input.collections[kind];
    const p = `$.collections.${kind}`;
    if (!denseArray(rows) || rows.length > MAX_MEMBERS) { issue("INVALID_COLLECTION", p); continue; }
    const fields = MANIFEST_ROW_FIELDS[kind];
    for (const [i, row] of rows.entries()) {
      if (shape(row, Object.keys(fields), `${p}[${i}]`))
        Object.entries(fields).forEach(([f, s]) => column(row[f], s, `${p}[${i}].${f}`));
    }
    const declaration = input.completeSets[kind];
    if (shape(declaration, ["declaredComplete", "count", "identities"], `$.completeSets.${kind}`)) {
      if (declaration.declaredComplete !== true) issue("INCOMPLETE_DECLARATION", `$.completeSets.${kind}`);
      if (!Number.isSafeInteger(declaration.count) || Object.is(declaration.count, -0)
        || declaration.count < 0 || declaration.count !== rows.length)
        issue("COUNT_MISMATCH", `$.completeSets.${kind}.count`);
      if (!denseArray(declaration.identities) || declaration.identities.length > MAX_MEMBERS)
        issue("INVALID_COLLECTION", `$.completeSets.${kind}.identities`);
      else declaration.identities.forEach((id: unknown, i: number) => nonempty(id, `$.completeSets.${kind}.identities[${i}]`));
    }
  }
  if (issues.length) return { structurallyValid: false, issues };
  const m = input as SourceEvidenceManifest;
  const byKind = {} as Record<RecordKind, Map<string, any>>;
  for (const kind of kinds) {
    const ids = new Map<string, any>();
    for (const row of m.collections[kind]) {
      const id = identity(kind, row);
      nonempty(id, `$.collections.${kind}.identity`);
      if (ids.has(id)) issue("DUPLICATE_IDENTITY", `$.collections.${kind}`);
      ids.set(id, row);
    }
    byKind[kind] = ids;
    const declared = m.completeSets[kind].identities;
    if (new Set(declared).size !== declared.length) issue("DUPLICATE_MEMBER", `$.completeSets.${kind}`);
    if (declared.length !== ids.size || declared.some(id => !ids.has(id))
      || [...ids.keys()].some(id => !declared.includes(id))) issue("MEMBERSHIP_MISMATCH", `$.completeSets.${kind}`);
  }
  if (m.collections.sources.length !== 1 || !byKind.sources.has(m.sourceId))
    issue("SOURCE_SCOPE_MISMATCH", "$.sourceId");
  const parent = (kind: RecordKind, id: string, path: string) => {
    if (!byKind[kind].has(id)) issue("MISSING_PARENT", path);
  };
  const root = (id: string | null, path: string) => {
    if (id !== m.sourceId) issue("SOURCE_ENDPOINT_MISMATCH", path);
  };
  const unique = (rows: any[], key: (r: any) => string, path: string) => {
    const keys = rows.map(key);
    if (new Set(keys).size !== keys.length) issue("DUPLICATE_RELATIONSHIP", path);
  };
  for (const v of m.collections.versions) root(v.sourceId, `versions.${v.id}.sourceId`);
  unique(m.collections.versions, v => String(v.versionNumber), "versions.versionNumber");
  unique(m.collections.versions, v => v.contentChecksum, "versions.contentChecksum");
  for (const c of m.collections.chunks) parent("versions", c.sourceVersionId, `chunks.${c.id}`);
  unique(m.collections.chunks, c => `${frame(c.sourceVersionId)}${c.chunkIndex}`, "chunks.versionIndex");
  const applicabilityFields = ["manufacturer", "model", "modelYear", "engineSize", "variant", "market", "language"] as const;
  for (const f of m.collections.facts) {
    root(f.sourceId, `facts.${f.id}.sourceId`);
    parent("versions", f.sourceVersionId, `facts.${f.id}.sourceVersionId`);
    const applicability = f.applicability.value;
    const path = `facts.${f.id}.applicability`;
    if (applicability === null || typeof applicability !== "object" || applicability.kind !== "object") {
      issue("INVALID_APPLICABILITY", path);
    } else {
      const dimensions = new Map(applicability.entries.map(e => [e.key, e.value]));
      const source = byKind.sources.get(f.sourceId) as ManifestRow<"sources"> | undefined;
      for (const field of applicabilityFields) {
        if (!dimensions.has(field)) { issue("MISSING_APPLICABILITY_DIMENSION", `${path}.${field}`); continue; }
        const value = dimensions.get(field);
        // Explicitly approved strict seven-dimension agreement, not the SQL <>
        // null loophole for manufacturer/model. No coercion, trimming or repair.
        // A known source year requires a JSON-number token, not a text year.
        // A null source year retains the UNKNOWN string sentinel. Compare exact
        // token text without rewriting its committed kind/bytes; JSON null is
        // never a substitute for UNKNOWN.
        const numericYear = field === "modelYear" && source !== undefined && source.modelYear !== null;
        const observed = numericYear
          ? value !== null && typeof value === "object" && value.kind === "number" ? value.text : undefined
          : typeof value === "string" ? value : undefined;
        if (observed === undefined) {
          issue("INVALID_APPLICABILITY_DIMENSION", `${path}.${field}`);
        } else if (source) {
          const expected = source[field] === null ? "UNKNOWN" : String(source[field]);
          if (observed !== expected) issue("APPLICABILITY_CONTEXT_MISMATCH", `${path}.${field}`);
        }
      }
    }
    if (f.sourceChunkId !== null) {
      parent("chunks", f.sourceChunkId, `facts.${f.id}.sourceChunkId`);
      if (byKind.chunks.get(f.sourceChunkId)?.sourceVersionId !== f.sourceVersionId)
        issue("INCONSISTENT_ENDPOINT", `facts.${f.id}.sourceChunkId`);
    }
    if (f.valueText === null && f.valueNumeric === null && f.valueJson === null)
      issue("MISSING_EVIDENCE", `facts.${f.id}.value`);
  }
  for (const c of m.collections.factConflicts) {
    for (const id of [c.factId, c.conflictingFactId, c.resolutionFactId].filter(id => id !== null))
      if (!byKind.facts.has(id)) issue("UNSUPPORTED_CROSS_SOURCE_OR_MISSING_FACT", `factConflicts.${c.id}`);
    if (c.factId === c.conflictingFactId) issue("INCONSISTENT_ENDPOINT", `factConflicts.${c.id}`);
  }
  unique(m.collections.factConflicts, c => `${frame(c.factId)}${frame(c.conflictingFactId)}`, "factConflicts.pair");
  for (const link of m.collections.profileSources) {
    root(link.sourceId, "profileSources.sourceId");
    parent("profiles", link.profileId, "profileSources.profileId");
  }
  for (const p of m.collections.profiles)
    if (!m.collections.profileSources.some(l => l.profileId === p.id)) issue("UNLINKED_PROFILE", `profiles.${p.id}`);
  unique(m.collections.profiles, p => p.configurationId, "profiles.configurationId");
  for (const s of m.collections.schedules) root(s.sourceId, `schedules.${s.id}.sourceId`);
  const observedBindings = new Set<string>();
  for (const r of m.collections.objectReferences) {
    const kind = r.ownerKind === "source" ? "sources" : r.ownerKind === "version" ? "versions" : null;
    if (!kind || !["url", "documentUrl", ...(kind === "versions" ? ["storageKey"] : [])].includes(r.field)) {
      issue("UNSUPPORTED_OBJECT_REFERENCE", `objectReferences.${r.id}`); continue;
    }
    const row = byKind[kind].get(r.ownerId);
    parent(kind, r.ownerId, `objectReferences.${r.id}.ownerId`);
    parent("externalObjects", r.objectId, `objectReferences.${r.id}.objectId`);
    if (!row || row[r.field] === null || row[r.field] !== r.locator)
      issue("INCONSISTENT_ENDPOINT", `objectReferences.${r.id}.locator`);
    const key = `${frame(kind)}${frame(r.ownerId)}${frame(r.field)}`;
    if (observedBindings.has(key)) issue("DUPLICATE_RELATIONSHIP", `objectReferences.${r.id}`);
    observedBindings.add(key);
  }
  for (const kind of ["sources", "versions"] as const)
    for (const row of m.collections[kind])
      for (const field of ["url", "documentUrl", ...(kind === "versions" ? ["storageKey"] : [])]) {
        const r = row as any;
        if (r[field] !== null && !observedBindings.has(`${frame(kind)}${frame(r.id)}${frame(field)}`))
          issue("MISSING_OBJECT_OBSERVATION", `${kind}.${r.id}.${field}`);
      }
  for (const o of m.collections.externalObjects) {
    for (const key of ["namespace", "objectKey", "generation"] as const) nonempty(o[key], `externalObjects.${o.id}.${key}`);
    if (!/^[0-9a-f]{64}$/.test(o.contentSha256)) issue("INVALID_CONTENT_COMMITMENT", `externalObjects.${o.id}`);
    if (!m.collections.objectReferences.some(r => r.objectId === o.id)) issue("UNREFERENCED_OBJECT", `externalObjects.${o.id}`);
  }
  unique(m.collections.externalObjects, o => `${frame(o.namespace)}${frame(o.objectKey)}${frame(o.generation)}`, "externalObjects.identity");
  return issues.length ? { structurallyValid: false, issues } : { structurallyValid: true, value: m, issues: [] };
}

/** Snapshot the supplied observations, sorting record/member collections.
 * JSON object keys are sorted by the encoder; JSON array order and exact
 * numeric spelling remain significant.
 */
export function buildSourceEvidenceManifest(input: unknown): SourceEvidenceManifest {
  const result = validateSourceEvidenceManifest(input);
  if (!result.structurallyValid) throw new ManifestInputError(result.issues);
  const copy = structuredClone(result.value);
  for (const kind of kinds) {
    (copy.collections[kind] as any[]).sort((a, b) => utf8Order(identity(kind, a), identity(kind, b)));
    copy.completeSets[kind].identities.sort(utf8Order);
  }
  return copy;
}

// Encoding grammar: n=null; t/f=bool; s<byte-length>:<UTF8>; i<framed int32>;
// a<count>:<values>; o<count>:<framed-key/value pairs sorted by UTF8 bytes>.
// Tagged exact DB/JSON values keep kinds separate; JSON object entry sets sort.
// No locale ordering, JSON.stringify, Unicode normalization or number rounding.
function encode(value: any): string {
  if (value === null) return "n";
  if (typeof value === "boolean") return value ? "t" : "f";
  if (typeof value === "string") return `s${frame(value)}`;
  if (typeof value === "number") return `i${frame(String(value))}`;
  if (Array.isArray(value)) return `a${value.length}:${value.map(encode).join("")}`;
  const keys = Object.keys(value).sort(utf8Order);
  return `o${keys.length}:${keys.map(key => {
    const v = value.kind === "object" && key === "entries"
      ? [...value.entries].sort((a, b) => utf8Order(a.key, b.key)) : value[key];
    return `${frame(key)}${encode(v)}`;
  }).join("")}`;
}
export function canonicalizeSourceEvidenceManifest(input: unknown): string {
  return `RAHAL-SOURCE-EVIDENCE\0${encode(buildSourceEvidenceManifest(input))}`;
}
export function digestSourceEvidenceManifest(input: unknown): ManifestCommitment {
  return {
    formatVersion: MANIFEST_FORMAT, canonicalizationVersion: MANIFEST_ENCODING,
    algorithm: MANIFEST_ALGORITHM,
    hex: createHash("sha256").update(canonicalizeSourceEvidenceManifest(input), "utf8").digest("hex"),
  };
}
export type CommitmentComparison =
  | { matches: true; actual: ManifestCommitment }
  | { matches: false; reason: "INVALID_COMMITMENT" | "CONTENT_MISMATCH" | "INVALID_MANIFEST"; issues?: ManifestIssue[] };
export function compareSourceEvidenceCommitment(input: unknown, previous: unknown): CommitmentComparison {
  if (!dictionary(previous) || Object.keys(previous).length !== 4
    || previous.formatVersion !== MANIFEST_FORMAT || previous.canonicalizationVersion !== MANIFEST_ENCODING
    || previous.algorithm !== MANIFEST_ALGORITHM || typeof previous.hex !== "string"
    || !/^[a-f0-9]{64}$/.test(previous.hex)) return { matches: false, reason: "INVALID_COMMITMENT" };
  const result = validateSourceEvidenceManifest(input);
  if (!result.structurallyValid) return { matches: false, reason: "INVALID_MANIFEST", issues: result.issues };
  const actual = digestSourceEvidenceManifest(result.value);
  return actual.hex === previous.hex ? { matches: true, actual } : { matches: false, reason: "CONTENT_MISMATCH" };
}
