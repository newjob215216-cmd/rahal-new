import { insist, unique } from "./assertions";
import { capture } from "./baseline";
export interface CoverageCase {
  id: string; coordinate: string; dimensions: Record<string, string>; specification: string;
}
export interface CoverageRequirements {
  count: number;
  values: Record<string, Record<string, number>>;
  interactions: Record<string, string>[];
  mandatoryIds: string[];
  pairedExceptions: [string, string][];
}
/** Generic validator only. No Stage-14 allocation/manifest or motorcycle factory. */
export function coverageContract(requirements: CoverageRequirements) {
  const frozen = capture(requirements, 0);
  return (observed: readonly CoverageCase[]) => {
    const required = frozen.read();
    insist(observed.length === required.count, "COVERAGE_COUNT");
    unique(observed.map(c => c.id), "COVERAGE_IDS");
    unique(observed.map(c => c.coordinate), "COVERAGE_COORDINATES");
    insist(required.mandatoryIds.every(id => observed.some(c => c.id === id)), "MANDATORY_SCENARIO");
    for (const [dimension, values] of Object.entries(required.values)) {
      insist(observed.every(c => Object.hasOwn(values, c.dimensions[dimension])), "UNKNOWN_DIMENSION_VALUE");
      for (const [value, count] of Object.entries(values)) {
        insist(observed.filter(c => c.dimensions[dimension] === value).length === count, "COVERAGE_BALANCE");
      }
    }
    for (const interaction of required.interactions) {
      insist(observed.some(c => Object.entries(interaction).every(([k, v]) => c.dimensions[k] === v)), "MISSING_INTERACTION");
    }
    for (let i = 0; i < observed.length; i++) for (let j = i + 1; j < observed.length; j++) {
      if (observed[i].specification === observed[j].specification) {
        insist(required.pairedExceptions.some(pair => pair.includes(observed[i].id) && pair.includes(observed[j].id)), "DUPLICATE_SPECIFICATION");
      }
    }
    for (const pair of required.pairedExceptions) {
      insist(pair[0] !== pair[1] && pair.every(id => observed.some(c => c.id === id)), "INCOMPLETE_PAIR");
    }
  };
}