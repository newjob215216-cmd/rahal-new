import { BaseSequencer, type TestSpecification } from "vitest/node";
import { defineConfig } from "vitest/config";

/** Scheduling only: start the long scale workload before the shorter suites.
 * No files, tests, assertions or isolation boundaries are removed or changed. */
class ResearchSequencer extends BaseSequencer {
  async sort(files: TestSpecification[]) {
    const sorted = await super.sort(files);
    return sorted.sort((a, b) =>
      Number(b.moduleId.endsWith("/healthResearchPerformance.test.ts")) -
      Number(a.moduleId.endsWith("/healthResearchPerformance.test.ts")));
  }
}
// Vitest requires a constructor in configuration, not a CLI path string.
export default defineConfig({ test: { sequence: { sequencer: ResearchSequencer } } });
