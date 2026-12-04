// Public experimental protocol constants only. Never put keys or grants here.
export const fields = ["version","operation","target","authority","transaction","backend","nonce","invoker"];
export const fixed = {
  version: "rahal-local-purge-grant-v1",
  operation: "DELETE_FIXED_HEALTH_SNAPSHOT",
  target: "tx-grant-purge-target",
  authority: "LOCAL_ISSUER_TEST_ONLY",
  invoker: "qual_app",
};
export function canonical(grant) {
  if (!grant || Object.keys(grant).sort().join() !== [...fields].sort().join()
    || fields.some(f => typeof grant[f] !== "string" || Buffer.byteLength(grant[f]) > 128)) {
    throw new Error("Invalid grant representation");
  }
  return Buffer.concat(fields.map(f => {
    const value = Buffer.from(grant[f], "utf8");
    return Buffer.concat([Buffer.from(`${value.length}:`, "ascii"),value]);
  }));
}
