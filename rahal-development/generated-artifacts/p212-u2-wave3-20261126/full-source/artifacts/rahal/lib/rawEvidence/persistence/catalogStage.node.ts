import { freezeData } from '../serialization.ts';
import { insist } from './model.ts';
import { compareV2PhysicalCatalog, V2_EXPECTED_PHYSICAL_CATALOG } from './sqlite.node.ts';
import { compareV2DesignGuardInventory } from './guardSpecification.node.ts';
import { compareOperationalInventory } from './operationalGuards.node.ts';

// Verification scopes only. These are not stored version labels or opening credentials.
export const V2_CATALOG_STAGES = freezeData({
  U2_PRE_ENFORCEMENT: {
    tables: V2_EXPECTED_PHYSICAL_CATALOG.tables,
    indexes: V2_EXPECTED_PHYSICAL_CATALOG.indexes,
    autoindexes: V2_EXPECTED_PHYSICAL_CATALOG.autoindexes,
    metadata: V2_EXPECTED_PHYSICAL_CATALOG.metadata,
    guards: [] as readonly never[],
  },
  U3_ENFORCED: { guards: V2_EXPECTED_PHYSICAL_CATALOG.guards.operational.definitions },
  U3_OPERATIONAL_GUARD_SPECIFICATION: { guards: V2_EXPECTED_PHYSICAL_CATALOG.guards.operational.definitions },
  // Legacy design-stage spelling retained for existing callers, not a stored
  // schema identity or evidence that enforcement has actually been installed.
  U3_ENFORCEMENT: { guards: V2_EXPECTED_PHYSICAL_CATALOG.guards.definitions },
});
export type V2CatalogStage = keyof typeof V2_CATALOG_STAGES;

/**
 * Compare already-supplied evidence only. The requested stage is independent of
 * the observation's stage tag; neither is inferred from the absence of triggers.
 */
export function compareV2CatalogStage(requested: V2CatalogStage, evidence: unknown) {
  insist(typeof requested === 'string' && Object.hasOwn(V2_CATALOG_STAGES, requested), 'UNKNOWN_V2_CATALOG_STAGE');
  insist(evidence !== null && typeof evidence === 'object' && !Array.isArray(evidence)
    && [Object.prototype, null].includes(Object.getPrototypeOf(evidence)), 'MISSING_V2_CATALOG_STAGE_EVIDENCE');
  const stage = Object.getOwnPropertyDescriptor(evidence, 'stage');
  const observed = Object.getOwnPropertyDescriptor(evidence, 'observation');
  insist(stage && 'value' in stage && stage.enumerable && typeof stage.value === 'string' && Object.hasOwn(V2_CATALOG_STAGES, stage.value)
    && observed && 'value' in observed && observed.enumerable && observed.value !== undefined
    && Reflect.ownKeys(evidence).length === 2, 'MISSING_V2_CATALOG_STAGE_EVIDENCE');
  insist(stage.value === requested, 'V2_CATALOG_STAGE_MISMATCH');

  const physical = compareV2PhysicalCatalog(observed.value);
  const finalGuard = 'FINAL_GUARD_NAMES_BODIES_AND_RETAIN_REPLACE_DROP_DISPOSITION';
  const unresolved = physical.unresolved.filter(item => item === finalGuard);
  const operationalBlockers = physical.unresolved.filter(item => item !== finalGuard);
  const expectedSpecificationStatus = unresolved.length ? 'INCOMPLETE' : 'COMPLETE';
  const guards = requested === 'U3_ENFORCED' || requested === 'U3_OPERATIONAL_GUARD_SPECIFICATION'
    ? compareOperationalInventory(physical.triggers)
    : compareV2DesignGuardInventory(requested, physical.triggers);
  if (requested === 'U2_PRE_ENFORCEMENT') {
    const differences = [...physical.differences, ...guards.differences];
    return freezeData({
      stage: requested,
      status: differences.length ? 'INCOMPATIBLE' : 'BASELINE_MATCH',
      differences, unresolvedGuards: [],
      expectedSpecificationStatus, operationallyAccepted: false,
      unresolved, operationalBlockers,
    } as const);
  }
  // Exact denial inventory is comparable but cannot complete the missing
  // successful-transition oracle. Even exact physical evidence stays blocked.
  const differences = [...physical.differences, ...guards.differences];
  return freezeData({
    stage: requested,
    status: differences.length ? 'INCOMPATIBLE' : 'ENFORCEMENT_UNRESOLVED',
    differences, unresolvedGuards: physical.triggers,
    expectedSpecificationStatus, operationallyAccepted: false,
    unresolved, operationalBlockers,
  } as const);
}
