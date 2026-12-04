/** D08 extension of reference-split/1. Internal research metadata, never authority.
 * Indexed union-find conserves transitive support without quadratic pair scans.
 * Limits are software resource budgets, not scientific sample-size policies.
 */
import { createHash } from "node:crypto";
import { types } from "node:util";
import { z } from "zod";
import { instant as canonicalInstant } from "./canonicalHealthInputManifest";
import { parseReference, splitRoles } from "./healthReferenceContract";
import { serializeResearch, verifyCandidateInput, type CandidateInput } from "./candidateModelFramework";

export const researchIdentityKinds = Object.freeze([
  "motorcycle", "ownerGroup", "vin", "physicalEvent", "failure", "repair", "document",
  "receipt", "ocrExtraction", "telemetrySession", "ride", "routeSession", "componentInstance",
  "serviceEvent", "measurement", "providerFeed", "configurationFamily", "source",
] as const);
const id = z.string().regex(/^[a-zA-Z0-9_:./-]{1,256}$/);
export function researchInstant(value: string) {
  if (typeof value !== "string" || value.length > 40) throw new Error("D08_INVALID_TIME");
  const normalized = canonicalInstant(value);
  // Lexicographic comparison requires fixed-width years. Offset rollover
  // outside the canonical four-digit range must not appear earlier via '+'.
  if (!/^\d{4}-/.test(normalized)) throw new Error("D08_UNSUPPORTED_TIME_RANGE");
  return normalized;
}
const time = z.string().max(40).transform(researchInstant);
const identities = z.object(Object.fromEntries(researchIdentityKinds.map(k => [k, id.nullable()])) as
  Record<typeof researchIdentityKinds[number], z.ZodNullable<typeof id>>).strict();
const rowSchema = z.object({
  id, role: z.enum(splitRoles), identities,
  dependency: z.enum(["independent", "dependent", "duplicate", "unknown"]),
  dependsOn: z.array(id).max(128),
  evidenceKind: z.enum(["maintenance", "repair", "failure", "owner", "configuration",
    "component_revision", "mileage", "telemetry", "document", "measurement"]),
  observedAt: time, availableAt: time, outcomeAt: time.nullable(),
  intervalEnd: time.nullable(),
  configurationAvailableAt: time.nullable(),
  anomaly: z.enum(["observed", "suspicious", "conflicting", "invalid", "excluded_by_protocol"]),
  exclusionReason: id.nullable(),
}).strict();
export type ResearchRow = z.input<typeof rowSchema>;

export function assertResearchData(value: unknown) {
  // Count the expanded JSON tree, not just distinct objects: shared DAG aliases
  // must not bypass the work/byte budget of downstream recursive serializers.
  const queue: { value: unknown; depth: number; leave?: boolean }[] = [{ value, depth: 0 }];
  const ancestors = new Set<object>(); let visited = 0, bytes = 0;
  while (queue.length) {
    const { value: v, depth, leave } = queue.pop()!;
    if (leave) { ancestors.delete(v as object); continue; }
    if (++visited > 250000 || depth > 64) throw new Error("D08_RESOURCE_BUDGET");
    if (v === null || ["string", "boolean"].includes(typeof v)) {
      if (typeof v === "string" && (v.length > 1048576 || (bytes += Buffer.byteLength(v)) > 8388608))
        throw new Error("D08_RESOURCE_BUDGET");
      continue;
    }
    if (typeof v === "number" && Number.isFinite(v)) continue;
    if (!v || typeof v !== "object" || types.isProxy(v) || ancestors.has(v)) {
      throw new Error("D08_INVALID_DATA");
    }
    ancestors.add(v);
    if (Object.getPrototypeOf(v) !== (Array.isArray(v) ? Array.prototype : Object.prototype))
      throw new Error("D08_INVALID_DATA");
    if (Array.isArray(v) && Object.keys(v).length !== v.length) throw new Error("D08_INVALID_DATA");
    const keys = Reflect.ownKeys(v);
    if (keys.length + queue.length + visited > 250000) throw new Error("D08_RESOURCE_BUDGET");
    queue.push({ value: v, depth, leave: true });
    for (const key of keys) {
      if (Array.isArray(v) && key === "length") continue;
      const d = Object.getOwnPropertyDescriptor(v, key)!;
      if (typeof key !== "string" || !d.enumerable || !("value" in d) ||
        Array.isArray(v) && !/^(0|[1-9]\d*)$/.test(key)) throw new Error("D08_INVALID_DATA");
      if (key.length > 1048576 || (bytes += Buffer.byteLength(key)) > 8388608) throw new Error("D08_RESOURCE_BUDGET");
      queue.push({ value: d.value, depth: depth + 1 });
    }
  }
}

export function parseResearchRows(raw: unknown) {
  assertResearchData(raw);
  return z.array(rowSchema).max(2048).parse(raw).map(r => ({ ...r, dependsOn: r.dependsOn.sort() }));
}

/** Stateful identity index permits streaming batches; no silent eviction.
 * Caller receives bounded codes, not private identities. All connected role
 * sets are inspected at finish, including AUDIT_ONLY. Unknowns fail closed.
 */
export function createResearchLeakageIndex(evaluatedAt: string) {
  if (typeof evaluatedAt !== "string" || evaluatedAt.length > 40) throw new Error("D08_INVALID_TIME");
  const at = researchInstant(evaluatedAt);
  type Node = Pick<z.output<typeof rowSchema>, "id" | "role" | "identities" | "dependsOn">;
  const rows = new Map<string, Node>();
  const fingerprints = new Map<string, string>();
  const parent = new Map<string, string>();
  const keys = new Map<string, string>();
  const codes = new Set<string>();
  const root = (x: string): string => {
    let r = x;
    while (parent.get(r) !== r) r = parent.get(r)!;
    while (x !== r) { const next = parent.get(x)!; parent.set(x, r); x = next; }
    return r;
  };
  const union = (a: string, b: string) => {
    const x = root(a), y = root(b);
    if (x !== y) parent.set(x < y ? y : x, x < y ? x : y);
  };
  let repeated = 0, retainedBytes = 0, retainedEdges = 0, manifestNodes = 0;
  function register(r: Node, fingerprint: string) {
    const previous = rows.get(r.id);
    if (previous) {
      if (fingerprints.get(r.id) !== fingerprint) codes.add("CONFLICTING_ROW");
      else repeated++;
      return false;
    }
    // Cumulative budgets apply equally to row and reference entry points.
    // Explicit software ceilings, not a claim of million-case capacity.
    const bytes = Buffer.byteLength(fingerprint);
    if (rows.size >= 100000 || retainedBytes + bytes > 67108864 ||
      retainedEdges + r.dependsOn.length > 250000) throw new Error("D08_RESOURCE_BUDGET");
    retainedBytes += bytes; retainedEdges += r.dependsOn.length;
    rows.set(r.id, r); parent.set(r.id, r.id); fingerprints.set(r.id, fingerprint);
    for (const k of researchIdentityKinds) {
      const v = r.identities[k];
      if (v === null) continue;
      const key = `${k}:${v}`, prior = keys.get(key);
      if (prior) {
        union(prior, r.id);
        if (k === "source" || k === "measurement") repeated++;
        if (k === "physicalEvent" && rows.get(prior)!.role !== r.role) codes.add("PHYSICAL_EVENT_LEAKAGE");
      } else keys.set(key, r.id);
    }
    return true;
  }
  function add(raw: unknown) {
    assertResearchData(raw);
    const r = rowSchema.parse(raw); r.dependsOn.sort();
    if (!register(r, serializeResearch(r))) return;
    if (!r.identities.motorcycle || !r.identities.physicalEvent || !r.identities.source)
      codes.add("IDENTITY_NOT_ESTABLISHED");
    if (r.dependency === "unknown") codes.add("DEPENDENCY_NOT_ESTABLISHED");
    if (r.dependency === "independent" && r.dependsOn.length ||
      ["dependent", "duplicate"].includes(r.dependency) && !r.dependsOn.length ||
      new Set(r.dependsOn).size !== r.dependsOn.length) codes.add("INVALID_DEPENDENCY");
    if ([r.observedAt, r.availableAt, r.configurationAvailableAt, r.intervalEnd].some(t => t !== null && t > at))
      codes.add("FUTURE_EVIDENCE");
    if (r.availableAt < r.observedAt) codes.add("CLOCK_ORDER_CONTRADICTION");
    if (r.outcomeAt !== null && (r.availableAt > r.outcomeAt || r.observedAt > r.outcomeAt))
      codes.add("POST_OUTCOME_EVIDENCE");
    if (r.intervalEnd !== null && r.intervalEnd < r.observedAt) codes.add("INVALID_TEMPORAL_INTERVAL");
    if (r.configurationAvailableAt === null) codes.add("HISTORICAL_CONFIGURATION_PIN_MISSING");
    if (r.anomaly === "excluded_by_protocol" && !r.exclusionReason ||
      r.anomaly !== "excluded_by_protocol" && r.exclusionReason !== null) codes.add("EXCLUSION_REASON_INVALID");
    if (r.anomaly === "invalid") codes.add("INVALID_OBSERVATION");
  }
  /** Reference ordinal times have NO ISO/physical interpretation. Only identity
   * edges enter this graph; their original reference temporal semantics remain
   * in the existing reference contract, never fabricated into calendar times. */
  function addReference(raw: unknown) {
    assertResearchData(raw); const ref = parseReference(raw);
    if (!ref) throw new Error("D08_INVALID_REFERENCE");
    ref.dependency.references.sort();
    if (ref.dependency.classification === "independent" && ref.dependency.references.length ||
      ["dependent", "duplicate"].includes(ref.dependency.classification) && !ref.dependency.references.length ||
      new Set(ref.dependency.references).size !== ref.dependency.references.length) codes.add("INVALID_DEPENDENCY");
    const identities = Object.fromEntries(researchIdentityKinds.map(k => [k, null])) as Node["identities"];
    Object.assign(identities, { motorcycle: ref.scope.motorcycle, ownerGroup: ref.scope.ownerGroup,
      physicalEvent: ref.eventIdentity, configurationFamily: ref.scope.configurationGeneration,
      componentInstance: ref.scope.component, source: ref.referenceId });
    const prefix = (id: string) => `reference-node:${id}`;
    register({ id: prefix(ref.referenceId), role: ref.validationRole.role, identities,
      dependsOn: ref.dependency.references.map(prefix) }, serializeResearch(ref));
    if (ref.dependency.classification === "unknown") codes.add("DEPENDENCY_NOT_ESTABLISHED");
  }
  /** Preserve identities already known from canonical inputs across streamed
   * cases. Caller ledger aliases cannot erase the actual motorcycle/source set.
   * This joins declared support; it does not authenticate undeclared aliases. */
  function bindManifest(input: CandidateInput, rowIds: readonly string[]) {
    assertResearchData(input); assertResearchData(rowIds);
    if (verifyCandidateInput(input, input.manifest.generation) ||
      input.manifest.effectiveAt.state !== "present" || input.manifest.effectiveAt.value !== at)
      throw new Error("D08_INVALID_MANIFEST");
    if (rowIds.length > 2304 || rowIds.some(id => !rows.has(id))) throw new Error("D08_INVALID_MANIFEST_BINDING");
    const scoped = new Map<string, string[]>();
    for (const id of rowIds) {
      const role = rows.get(id)!.role;
      const ids = scoped.get(role) ?? []; ids.push(id); scoped.set(role, ids);
    }
    for (const [role, ids] of scoped) {
      // '$' is outside the caller row/reference ID grammar.
      const nodeId = `$manifest:${input.hash}:${role}`;
      const identities = Object.fromEntries(researchIdentityKinds.map(k => [k, null])) as Node["identities"];
      identities.motorcycle = input.manifest.motorcycle.id;
      const node: Node = { id: nodeId, role: role as Node["role"], identities, dependsOn: [] };
      if (register(node, input.hash + role)) {
        manifestNodes++;
        for (const collection of ["components", "maintenance", "evidence", "observations", "history"] as const) {
          for (const row of input.manifest[collection]) {
            const key = `canonical:${collection}:${row.id}`, prior = keys.get(key);
            if (prior) union(prior, nodeId);
            else {
              if (retainedBytes + Buffer.byteLength(key) > 67108864 || keys.size >= 1000000)
                throw new Error("D08_RESOURCE_BUDGET");
              retainedBytes += Buffer.byteLength(key); keys.set(key, nodeId);
            }
          }
        }
      }
      for (const id of ids) union(nodeId, id);
    }
  }
  function finish() {
    const incoming = new Map<string, number>(); const children = new Map<string, string[]>();
    for (const r of rows.values()) {
      incoming.set(r.id, r.dependsOn.length);
      for (const p of r.dependsOn) {
        if (!rows.has(p)) { codes.add("DEPENDENCY_REFERENCE_MISSING"); continue; }
        union(r.id, p);
        const list = children.get(p) ?? []; list.push(r.id); children.set(p, list);
      }
    }
    const queue = [...incoming].filter(([, n]) => n === 0).map(([id]) => id);
    let visited = 0;
    for (let at = 0; at < queue.length; at++) {
      visited++;
      for (const child of children.get(queue[at]) ?? []) {
        incoming.set(child, incoming.get(child)! - 1);
        if (incoming.get(child) === 0) queue.push(child);
      }
    }
    if (visited !== rows.size) codes.add("DEPENDENCY_CYCLE_OR_MISSING");
    const groups = new Map<string, Set<string>>();
    for (const r of rows.values()) {
      const g = root(r.id); const roles = groups.get(g) ?? new Set<string>();
      roles.add(r.role); groups.set(g, roles);
    }
    for (const roles of groups.values()) {
      if (roles.size > 1 && roles.has("CALIBRATION")) codes.add("CALIBRATION_LEAKAGE");
      if (roles.size > 1 && roles.has("HELD_OUT")) codes.add("HELD_OUT_LEAKAGE");
      if (roles.size > 1) codes.add("TRANSITIVE_SPLIT_LEAKAGE");
    }
    // A common motorcycle plus overlapping intervals is already one leakage group.
    return { status: codes.size ? "LEAKAGE_DETECTED" as const : "STRUCTURAL_ONLY" as const,
      codes: [...codes].sort(), rows: rows.size - manifestNodes, groups: groups.size, repeated,
      independenceBenefit: false, scientificIndependence: "NOT_ESTABLISHED" as const };
  }
  /** Explicit deterministic software partition proposal, never scientific sampling.
   * Call before assigning roles; connected components stay together. */
  function partition(seed: number) {
    if (!Number.isSafeInteger(seed) || seed < 0) throw new Error("D08_INVALID_SEED");
    if (finish().status !== "STRUCTURAL_ONLY") throw new Error("D08_INVALID_PARTITION_GRAPH");
    return [...rows.keys()].sort().map(id => ({
      id, role: splitRoles[Number.parseInt(createHash("sha256").update(`${seed}:${root(id)}`).digest("hex").slice(0, 8), 16) % splitRoles.length],
    }));
  }
  // A caller catching a rejected addition must not obtain a clean partial graph.
  const guarded = <A extends unknown[], R>(work: (...args: A) => R) => (...args: A): R => {
    try { return work(...args); }
    catch (error) { codes.add("INDEX_INPUT_REJECTED"); throw error; }
  };
  return { add: guarded(add), addReference: guarded(addReference), bindManifest: guarded(bindManifest), finish, partition };
}
