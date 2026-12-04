/* Fixed source-review allowlist. There is NO "approve generated inventory"
 * switch. Unreviewed/changed/new/duplicate sites refuse inventory admission.
 * Local source review cannot stand in for V8/SQLite/kernel layout proofs. */
export const reviewedSites402=Object.freeze([
  {site:'artifacts/rahal/lib/rawEvidence/persistence/boundedObservation.node.ts:receiver:Buffer.allocUnsafeSlow:1',
    sha256:'c6bf1e2c40177b7a8a77b96a226436f432b853c1f7876608f299fa4ee343e1f2',
    allocator:'V8_EXTERNAL_BUFFER',term:'ExternalBuffers'},
  {site:'artifacts/rahal/lib/rawEvidence/persistence/catalogAcquireA28.node.ts:acquirePrivateRowBody28:Buffer.allocUnsafeSlow:1',
    sha256:'9be4a4e01e4db5adf243b6b1205f95e60da707c6b7ad652e9dab1906b9d775df',
    allocator:'V8_EXTERNAL_BUFFER',term:'CatalogArena'},
]);
