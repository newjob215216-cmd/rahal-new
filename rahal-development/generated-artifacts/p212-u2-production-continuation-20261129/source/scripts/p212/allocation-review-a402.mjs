/* Fixed source-review allowlist. There is NO "approve generated inventory"
 * switch. Unreviewed/changed/new/duplicate sites refuse inventory admission.
 * Local source review cannot stand in for V8/SQLite/kernel layout proofs. */
export const reviewedSites402=Object.freeze([
  {site:'artifacts/rahal/lib/rawEvidence/persistence/boundedObservation.node.ts:receiver:Buffer.allocUnsafeSlow:1',
    sha256:'867c1e70b476c00883a38a34a3849d3c67242079da8f32bf1f579b20130a1f55',
    allocator:'V8_EXTERNAL_BUFFER',term:'ExternalBuffers'},
  {site:'artifacts/rahal/lib/rawEvidence/persistence/catalogAcquireA28.node.ts:acquirePrivateRowBody28:Buffer.allocUnsafeSlow:1',
    sha256:'14b81ea1b648e47f3926a2edbc83ba4e072a335a74f4e629088517fc4be4dcd6',
    allocator:'V8_EXTERNAL_BUFFER',term:'CatalogArena'},
]);
