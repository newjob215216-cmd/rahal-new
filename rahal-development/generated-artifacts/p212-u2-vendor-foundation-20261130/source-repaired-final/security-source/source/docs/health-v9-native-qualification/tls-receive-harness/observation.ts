/**
 * Passive evidence intake only. No DB client, SQL executor, write/repair callback,
 * Health loader, initialization or retry exists in this module.
 * Independent collector permissions/identity must be authorized separately.
 */
export type Observation = Readonly<{
  operationId: string; targetIdentity: string; collectorIdentity: string;
  collectorConnectionId: string; observedAt: number; freshTransaction: true;
  roots: readonly Readonly<{ id: string; digest: string }>[];
  categories: readonly Readonly<{ id: string; rootId: string; digest: string }>[];
  backendGone: boolean; complete: true;
}>;

export function observationPair(before: Observation, after: Observation,
  actor: Readonly<{ connectionId: string; operationId: string; targetIdentity: string;
    collectorIdentity: string }>) {
  for (const record of [before, after]) {
    if (record.operationId !== actor.operationId || record.targetIdentity !== actor.targetIdentity ||
        record.collectorIdentity !== actor.collectorIdentity ||
        !record.collectorConnectionId || record.collectorConnectionId === actor.connectionId ||
        record.freshTransaction !== true || record.complete !== true || !Number.isFinite(record.observedAt))
      throw Error("Incomplete/non-independent observation");
    const roots = new Set(record.roots.map(r => r.id));
    const categories = new Set(record.categories.map(r => r.id));
    if (roots.size !== record.roots.length || categories.size !== record.categories.length ||
        record.categories.some(c => !roots.has(c.rootId)) ||
        [...record.roots, ...record.categories].some(r => !r.id || !/^[a-f0-9]{64}$/.test(r.digest)))
      throw Error("Invalid/ambiguous exact row evidence");
  }
  if (after.observedAt <= before.observedAt) throw Error("Invalid observation window");
  const freeze = (record: Observation): Observation => Object.freeze({ ...record,
    roots: Object.freeze(record.roots.map(r => Object.freeze({ ...r }))),
    categories: Object.freeze(record.categories.map(r => Object.freeze({ ...r }))),
  });
  // Intake does NOT assert commit/rollback or grant SQL privileges.
  return Object.freeze({ before: freeze(before), after: freeze(after), nativeQualification: false });
}
