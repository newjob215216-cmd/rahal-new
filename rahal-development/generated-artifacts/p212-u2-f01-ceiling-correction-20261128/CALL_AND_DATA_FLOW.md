# Complete F01 production call and data-flow map

This extends the initial map with verification, settlement and bind continuation edges. Exact native code is in source/.

| Source | Lines | Data / authority meaning |
|---|---|---|
| `artifacts/rahal/lib/rawEvidence/persistence/inspectionGuardianA27.node.c` | 144, 223 | Native callback table binds the existing reserve/verify/consume/settle functions; no new installer. |
| `artifacts/rahal/lib/rawEvidence/persistence/inspectionGuardianA27.node.c` | 222 | engine_admit39 calls bootstrap only after complete policy/root hold; real provider gate remains unavailable. |
| `artifacts/rahal/lib/rawEvidence/persistence/bootstrapJournalA403.node.h` | 323 | Two base journals, two references and one Scratch directory; only three categories have bootstrap requirements. |
| `artifacts/rahal/lib/rawEvidence/persistence/localMetadataA422.node.h` | 138 | Existing native allocator: epoch/namespace/root/source identity plus independent provider readiness. |
| `artifacts/rahal/lib/rawEvidence/persistence/localMetadataA422.node.h` | 48 | RESERVED, verifier, complete R39 policy, unexpired shaped provider body and COW/replication requirements unchanged. |
| `artifacts/rahal/lib/rawEvidence/persistence/localMetadataA422.node.h` | 131 | Pure validation retains every authenticated external ceiling; checked aggregate addition, no local hold. |
| `artifacts/rahal/lib/rawEvidence/persistence/localMetadataA422.node.h` | 104, 169 | Exactly five actual bootstrap R39 holds before all four journal O_CREAT/fallocate operations. |
| `artifacts/rahal/lib/rawEvidence/persistence/localMetadataA422.node.h` | 171 | Objects/IDs/one-inode-one-entry, rounded sizes, Registry subtraction and existing metadata charges unchanged. |
| `artifacts/rahal/lib/rawEvidence/persistence/localMetadataA422.node.h` | 82 | Exact receipt/Guardian/root/epoch/source/volume, held inode/extent identity and aggregate physical budget checks unchanged. |
| `artifacts/rahal/lib/rawEvidence/persistence/bootstrapJournalA403.node.h` | 334 | Corrected consumer checks bootstrap minima and mandatory metadata; future ceilings are not misread as local reservations. |
| `artifacts/rahal/lib/rawEvidence/persistence/bootstrapJournalA403.node.h` | 343 | Borrow already-held native object leases; no new issuer or widening of bootstrap holds. |
| `artifacts/rahal/lib/rawEvidence/persistence/bootstrapJournalA403.node.h` | 361 | Independent authenticated provider/expiry gate, all-category provider upper bounds, and per-FD physical checks remain mandatory. |
| `artifacts/rahal/lib/rawEvidence/persistence/localMetadataA422.node.h` | 231 | Only existing slot4 directory intent can permit Scratch mkdir; no category ceiling is a creation permit. |
| `artifacts/rahal/lib/rawEvidence/persistence/metadataLifecycleWave2.node.h` | 102 | Later objects need exact source/category/dimensions/namespace, real provider/physical metadata checks and per-object intent. |
| `artifacts/rahal/lib/rawEvidence/persistence/metadataLifecycleWave2.node.h` | 150 | Existing R39 commit validates and consumes that intent atomically; absent intent/capacity refuses without ledger mutation. |
| `artifacts/rahal/lib/rawEvidence/persistence/localStorageA40.node.h` | 137 | All typed local file categories reserve canonically, journal intent, then openat. |
| `artifacts/rahal/lib/rawEvidence/persistence/guardianSharedA420.node.h` | 162 | SHM retains its own dimensional plan, hold and durable intent before memfd. |
| `artifacts/rahal/lib/rawEvidence/persistence/markerLifecycleWave3.node.h` | 73 | Source controls retain their own canonical hold and durable intent before physical effects. |
| `artifacts/rahal/lib/rawEvidence/persistence/bootstrapJournalA403.node.h` | 115 | A403 aliases authority->verify to the private A422 verifier; validates exact receipt/root/source/epoch/generation/expiry, never trusts quantities alone. |
| `artifacts/rahal/lib/rawEvidence/persistence/bootstrapJournalA403.node.h` | 284 | Only after both durable base/reference journal writes does A403 invoke the existing settle callback. |
| `artifacts/rahal/lib/rawEvidence/persistence/localMetadataA422.node.h` | 253 | Settlement re-verifies the exact receipt and provider/physical predicates, then accepts the existing sequence/hash/phase checkpoint; no new record or release meaning. |
| `artifacts/rahal/lib/rawEvidence/persistence/bootstrapJournalA403.node.h` | 435 | Actual Scratch namespace bind rechecks metadata/provider/directory identity and durable bind before setting metadataReserved/journalReady. |
| `artifacts/rahal/lib/rawEvidence/persistence/metadataLifecycleWave2.node.h` | 77 | Every subsequent canonical reservation must match exact typed metadata intent, namespace, object, epoch, dimensions and available ceilings. |
