# Frozen post-release settlement boundary

Current approved semantics do not define an authenticated durable terminal transaction. Do not bypass RESERVED checks or repurpose fields.

- Ordinary A403 writer: Requires r403_metadata_valid and r403_provider_valid; metadata verification requires RESERVED. Phase grammar only permits existing bootstrap/bind transitions. Calling it after authenticated release is rejected/quarantined; bypassing checks is prohibited.
- Provider reservation check: p.state==RESERVED, authenticated reservation digest and freshness/shape/volume constraints. No RELEASED allocation/journal authority.
- Metadata authority: r422_provider_ready requires RESERVED; bootstrap slots must match actual held named files; settle calls verify again. Local metadata settle cannot certify a post-release final transaction.
- Object phase writer: Existing enum values are explicitly rejected by actual production namespace writer. Presence of names in an enum is not approval to encode terminal semantics.
- Provider receipt retention: R40Provider holds reservation body + digest; release witness holds parsed bodies/hashes/verifier pointer only in volatile memory. Original canonical signed bytes/signatures and trust provenance are NOT durably retained by these structures.
- Base layout fields: Frozen v2 has ledger/objects/phases/source/reservation providerReceiptHash/localReceiptHash, but no approved signed-release artifact binding/terminal all-holder/final settlement protocol. Hash field repurposing or new meanings would change persisted semantics even with identical sizeof.
- Reference layout: v4 ties references/sessions/observations to accepted bootstrap hash/sequence and physical pair identities. No approved original signed release retention/successor-barrier/final-settlement meaning.
- Accepted checkpoints: R423Checkpoint is volatile derivative acceptance; not part of serialized base/reference layouts. Cannot recover terminal authority or dimensional capacity from a pointer/hash after process death.
- Recovery: Reads raw pair and reference binding, then normalizes to quarantine; torn/missing/mismatched accepted sideband never becomes FREE. Old HELD is not restored as released capacity; no accepted post-release recovery result exists.
- Canonical destruction: Canonical in-memory decrement after accounting and metadata terminal hook. No fsync, provider evidence persistence or durable final ledger transaction follows automatically.

## Exact missing Owner decisions

1. An explicit Owner-approved durable terminal settlement representation/version or an explicitly approved reuse of the frozen format with fully defined new semantics. No such reuse is assumed.
2. Exact immutable linkage to the original authenticated reservation and release canonical bytes/signatures, pinned trust provenance, workspace/volume/lease and signed hashes. Specify provider release ordering and status while local settlement still needs physical journal writes.
3. Exact terminal record binding of source identity/hash, epoch, namespace/generation, every canonical reservation/object, dimensions/accounting, accepted pre-release base/reference sequences/hashes, and independent current all-holder proof.
4. How both accepted pre-release base/reference checkpoints and original provider evidence remain preserved when alternating journal slots would otherwise overwrite them.
5. A precise atomic commit/recovery/crash matrix for partial base/reference writes, fsync failure, repeated recovery, provider release without local commit, and local commit without final journal deletion. Torn/ambiguous means refusal/quarantine.
6. The independently accepted successor startup-refusal barrier, where it is stored, how identity/provenance is verified, and how it survives each unlink/close/unmap, crash and final lease handoff.
7. Explicit distinction between accepted fresh genesis and prior-run recovery when both Source names are absent; absence must never be interpreted as a completed settlement or evidence of returned capacity.
8. Per-obligation bootstrap/base/reference/Registry/Scratch/arena retirement and exact canonical decrement/durable-accounting order, including how a live issuer arena terminates without accounting itself as destroyed while still in use.
