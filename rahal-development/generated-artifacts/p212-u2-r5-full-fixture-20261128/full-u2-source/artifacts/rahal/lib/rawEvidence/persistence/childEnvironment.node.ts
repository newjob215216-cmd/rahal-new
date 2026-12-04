/**
 * Native children intentionally do NOT inherit the Expo application's environment.
 * Expo augments NodeJS.ProcessEnv with a required NODE_ENV. Node's native spawn
 * APIs accept an empty string map; assert only that API boundary, never options,
 * child-process results, or the inherited process.env.
 */
export function childEnvironment(values: Readonly<Record<string, string | undefined>>): NodeJS.ProcessEnv {
  return values as NodeJS.ProcessEnv;
}
