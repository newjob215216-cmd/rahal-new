import { isDeployedRuntime } from "../../lib/deploymentRuntime";

export const PUBLISHED_TEST_ORIGIN = "https://rahal-motorcycle-companion.replit.app";

/** Explicit fixture state, restored even when the assertion/request rejects. */
export async function withPublishedTestOrigin<T>(body: () => Promise<T>): Promise<T> {
  if (process.env.NODE_ENV !== "test" || isDeployedRuntime()) throw new Error("CORS fixture requires isolated test runtime");
  const previous = process.env.CORS_ORIGINS;
  process.env.CORS_ORIGINS = PUBLISHED_TEST_ORIGIN;
  try { return await body(); }
  finally {
    if (previous === undefined) delete process.env.CORS_ORIGINS;
    else process.env.CORS_ORIGINS = previous;
  }
}
