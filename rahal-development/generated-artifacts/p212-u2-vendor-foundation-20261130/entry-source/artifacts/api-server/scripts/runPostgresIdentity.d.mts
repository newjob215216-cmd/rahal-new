import type { EventEmitter } from "node:events";
import type { StdioOptions } from "node:child_process";

export const outputDirectory: string;

export interface PreparedIdentityRun {
  command: string;
  args: string[];
  options: {
    shell: false;
    env: Record<string, string>;
    cwd: string;
    stdio: StdioOptions;
    timeout: number;
    killSignal: "SIGTERM";
  };
}

export interface IdentityRunnerDependencies {
  spawn?: (
    command: string,
    args: string[],
    options: PreparedIdentityRun["options"],
  ) => EventEmitter & {
    pid?: number;
    stdout: EventEmitter & { setEncoding?: (encoding: BufferEncoding) => unknown };
  };
  verify?: () => Promise<{ sourceIdentity: string; buildIdentity: string }>;
  emit?: (result: unknown) => unknown;
}

export function prepareIdentityRun(
  args: string[],
  environment: Readonly<Record<string, string | undefined>>,
): PreparedIdentityRun;
export function verifyIdentityArtifact(): Promise<{ sourceIdentity: string; buildIdentity: string }>;
export function validateIdentityOutput(
  value: unknown,
  sourceIdentity: string,
  pid: number | undefined,
  expectedDatabase: string,
  buildIdentity: string,
): boolean;
export function runIdentityRunner(
  args: string[],
  environment: Readonly<Record<string, string | undefined>>,
  dependencies?: IdentityRunnerDependencies,
): Promise<number>;
