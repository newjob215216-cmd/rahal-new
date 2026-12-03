// RAHAL_DEPLOYMENT is the provider-neutral signal. Keep the Replit flag as a
// compatibility input until existing deployments have moved to explicit config.
export function isDeployedRuntime(): boolean {
  return process.env.NODE_ENV === "production" ||
    process.env.RAHAL_DEPLOYMENT === "1" ||
    process.env.REPLIT_DEPLOYMENT === "1";
}