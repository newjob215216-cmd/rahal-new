/** Declaration-only view of the build helper. No build executes on import. */
export const diagnosticProjectInputs: readonly string[];
export function assertDiagnosticGraph(metafile: {
  inputs: Record<string, unknown>;
  outputs: Record<string, {
    imports: ReadonlyArray<{ external?: boolean; path: string }>;
  }>;
}): void;
export function buildPostgresIdentity(): Promise<void>;
