---
name: Provider intent durability
description: Prevent circular bootstrap durability and loss of release intents during cold reconstruction.
---

The first outer provider request needs an independently pre-provisioned, authenticated control-plane journal. Do not try to create it through inner namespace bootstrap, which already requires the provider grant.

**Why:** using the inner journals would require obtaining the very grant whose pending intent must be durable before submission. A local file or its allocated blocks do not establish external provider capacity.

**How to apply:** keep control-plane metadata custody, resource authorization, authentication and rollback floor explicit; do not change accepted inner persisted layouts or introduce another provider state machine.

The Owner accepted this independent journal and cleanup-only same-intent recovery design as the implementation baseline. Extend the connected implementation; do not replace accepted components without a concrete related defect.

**Why:** the Owner explicitly accepted the prior journal, Guardian, close-observation and accounting integration and directed continuous construction of its remaining callers.

**How to apply:** preserve the accepted source and receipts when continuing cold startup, Backup and terminal custody. Acceptance of the design is not provider authority, resource completion or unit closure.

During authenticated cold reconstruction, revalidation of old signed outcomes must not checkpoint intermediate request identities. Write only the fully validated recovered intent.

**Why:** replaying a reservation while rebuilding an outstanding release can otherwise overwrite that release; a crash during replay would lose its original idempotency key.

**How to apply:** suppress intermediate replay checkpoints and new-effect admission, preserve the original reserve/release linkage, and checkpoint once after complete validation. This does not waive real signature checks or final durability.

Cold recovery needs existing-pair, non-provisioning custody. A warm capability that permits initialization must not silently become cold authority, even if its files happen to contain valid records.

**Why:** the composed cold caller has a stricter no-new-intent contract than the standalone journal backend; successful backend replay alone does not establish that the actual startup caller can safely use that capability.

**How to apply:** qualify the complete caller/backend boundary with the original request identity and cleanup-only mode. Keep the new recovery actor's budget distinct from the crashed actor's retained identity.
