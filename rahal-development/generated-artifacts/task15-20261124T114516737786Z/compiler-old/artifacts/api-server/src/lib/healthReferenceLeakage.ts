import { parseReference, referenceDataOnly, splitSemantics, type ReferenceRecord } from "./healthReferenceContract";
import { serializeResearch } from "./candidateModelFramework";

/** Pure declared-identity graph analysis, not proof of real-world independence. */
export function analyzeReferenceLeakage(raw: unknown, semantics: unknown = splitSemantics) {
  const codes = new Set<string>();
  const finish = () => ({
    status: codes.has("INVALID_REFERENCE") || [...codes].some((c) =>
      c !== "REPEATED_PHYSICAL_EVENT" && c !== "DEPENDENT_OUTCOME") ? "blocked" as const : "structural_only" as const,
    codes: [...codes].sort(), independenceBenefit: false, actualDataset: "NONE" as const,
  });
  if (!referenceDataOnly(raw) || !referenceDataOnly(semantics) ||
    serializeResearch(semantics) !== serializeResearch(splitSemantics) || !Array.isArray(raw)) {
    codes.add("INVALID_REFERENCE"); return finish();
  }
  const parsed = raw.map(parseReference);
  if (parsed.some((r) => r === null)) { codes.add("INVALID_REFERENCE"); return finish(); }
  const records = parsed as ReferenceRecord[];
  if (!records.length) { codes.add("NO_REFERENCES"); return finish(); }
  const edges = records.map(() => new Set<number>());
  const byId = new Map<string, number[]>();
  records.forEach((r, i) => byId.set(r.referenceId, [...(byId.get(r.referenceId) ?? []), i]));
  const directed = records.map(() => [] as number[]);
  const link = (i: number, j: number) => { edges[i].add(j); edges[j].add(i); };
  records.forEach((r, i) => {
    const d = r.dependency;
    if (d.classification === "unknown") codes.add("UNKNOWN_DEPENDENCE");
    if (new Set(d.references).size !== d.references.length ||
      (d.classification === "independent" && d.references.length) ||
      (["dependent", "duplicate"].includes(d.classification) && !d.references.length))
      codes.add("INVALID_DEPENDENCY");
    if (["dependent", "duplicate"].includes(d.classification)) codes.add("DEPENDENT_OUTCOME");
    for (const id of d.references) {
      const matches = byId.get(id);
      if (!matches) { codes.add("MISSING_DEPENDENCY_REFERENCE"); continue; }
      if (matches.length !== 1) codes.add("AMBIGUOUS_DEPENDENCY_REFERENCE");
      for (const j of matches) { directed[i].push(j); link(i, j); }
    }
    records.slice(i + 1).forEach((b, offset) => {
      const j = i + offset + 1;
      const cross = r.validationRole.role !== b.validationRole.role;
      for (const [key, code] of [
        ["motorcycle", "MOTORCYCLE_SPLIT_LEAKAGE"], ["ownerGroup", "OWNER_SPLIT_LEAKAGE"],
        ["configurationGeneration", "CONFIGURATION_GENERATION_SPLIT_LEAKAGE"],
      ] as const) {
        if (r.scope[key] === b.scope[key]) { link(i, j); if (cross) codes.add(code); }
      }
      // Same event across changed IDs or cohorts is still the same support.
      const sameObservationCoordinate = r.scope.motorcycle === b.scope.motorcycle &&
        r.scope.configurationGeneration === b.scope.configurationGeneration && r.scope.component === b.scope.component &&
        serializeResearch(r.observedAt) === serializeResearch(b.observedAt) &&
        serializeResearch(r.effectiveAt) === serializeResearch(b.effectiveAt);
      // Conservative possible-repeat grouping survives changed reference AND
      // event IDs. This is not a claim that an ordinal authenticates an event.
      if (r.eventIdentity === b.eventIdentity || r.referenceId === b.referenceId || sameObservationCoordinate) {
        link(i, j); codes.add("REPEATED_PHYSICAL_EVENT");
        if (cross) codes.add("EVENT_SPLIT_LEAKAGE");
        if (r.referenceId === b.referenceId && serializeResearch(r) !== serializeResearch(b))
          codes.add("CONFLICTING_REFERENCE_ID");
      }
    });
  });
  const active = new Set<number>(); const visited = new Set<number>();
  const visit = (i: number) => {
    if (active.has(i)) { codes.add("DEPENDENCY_CYCLE"); return; }
    if (visited.has(i)) return;
    active.add(i); directed[i].forEach(visit); active.delete(i); visited.add(i);
  };
  records.forEach((_, i) => visit(i));
  const grouped = new Set<number>();
  records.forEach((_, i) => {
    if (grouped.has(i)) return;
    const queue = [i]; const roles = new Set<string>();
    while (queue.length) {
      const j = queue.pop()!;
      if (grouped.has(j)) continue;
      grouped.add(j); roles.add(records[j].validationRole.role);
      edges[j].forEach((k) => { if (!grouped.has(k)) queue.push(k); });
    }
    if (roles.size > 1) codes.add("TRANSITIVE_SPLIT_LEAKAGE");
  });
  return finish();
}