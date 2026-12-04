# Root settlement evidence — final engineering recommendation

**NOT APPROVED. NOT A DURABLE FORMAT IN USE. NO WRITER, REPLAYER OR ROOT
DESTRUCTOR IS AUTHORIZED BY THIS DOCUMENT.**

The controlling Owner directive requests a concrete recommendation, not another
positive authority. The existing R39 issuer remains canonical. A402, A403 v2 and
A418 remain byte-for-byte unchanged. No local file, digest, PID, empty holder
table, timeout, callback or passing fixture issues a terminal authorization.

## Recommended carrier and accountability

Use an independently versioned evidence object in the **existing independent
authority's append-only evidence facility**, outside the target Root's physical
volume, namespace and descendant obligation graph. This is a recommendation
requiring the bounded Owner design review: no available approved implementation
or authenticated endpoint for that facility has been established. It does not
authorize creating a new Registry or Admission Arbiter.

Do not place the only surviving settlement proof in a journal, inode, directory,
buffer or reservation that must disappear to settle this Root. That would create
a circular destruction dependency. The independent carrier needs its own
authenticated reservation and retention contract under the existing authority,
not a second R39 ledger. Its bytes, metadata, replicas, transport workspace,
retained receipts and references remain charged for their full real lifetimes.
Logical record size is not a physical maximum. Those physical costs and the
carrier's retention deadline remain UNKNOWN pending the actual contract.

Root, bootstrap, directory FDs, metadata and journal references remain charged.
Existing safe local closes remain one-shot and uncertain closes remain unknown.
No destructive behavior follows from preparing or querying evidence.

## Exact proposed schema, version and encoding

Proposed format tag: `RAHAL_R39_ROOT_SETTLEMENT_EVIDENCE`; proposed version `1`.
These are **proposal identifiers only**, not new accepted ABI/layout tags.

Canonical UTF-8 JSON with RFC 8785 key ordering, no whitespace, BOM, duplicate
keys, unknown keys, floats or JSON numeric tokens. Restrict this envelope's
strings to ASCII. All unsigned integers are canonical decimal strings
`0|[1-9][0-9]*`, at most uint64; epoch, generation and reservation identities
must be nonzero. SHA-256 strings are exactly 64 lowercase hex digits. Boolean
fields below are JSON booleans. IDs are 1–128 characters from
`[A-Za-z0-9._:/-]`; they are opaque identifiers, never credential-bearing URLs.
Strings representing the phase/format/kind use exactly the enumerated literals.
The complete encoded envelope is at most **65,536 bytes**. This is a recommended
logical limit for approval, not an implemented R39 physical storage grant.

Every object below is closed (no additional properties). Every listed field is
required except where the discriminated alternatives explicitly exclude it:

```
{
 format, version,
 phase, operationId, sequence, previousEvidenceHash,
 scope: {
   systemId, environmentId, namespaceId, generation, epoch,
   rootReservationId, rootObjectId,
   rootDevice, rootInode, rootMountId,
   parentDevice, parentInode, parentMountId,
   sourcePlanHash, sourceManifestHash, runtimeHash, engineHash
 },
 checkpoint,
 head: { authorityId, previousHeadHash, expectedHeadHash, fenceId, fenceEpoch },
 carrier: { authorityId, objectId, reservationId, reservationEvidenceHash },
 holders,
 provider,
 authentication: { issuerId, keyId, algorithmId, signatureEvidenceId }
}
```

`format` is the exact tag above; `version` is decimal string `"1"`.
`phase` is one of `INTENT`, `LOCAL_RETIRED`, `PROVIDER_RELEASED`, `SETTLED`.
`sequence`, generation/epoch, reservation/object IDs and physical identity
components use the uint64 representation; other IDs use the restricted ID
representation. `previousEvidenceHash` is the previous authenticated record hash,
or exactly `"GENESIS"` only for this operation's first INTENT after an
independent freshness/CAS check. It is not system Genesis authorization.

`checkpoint` is exactly one of:

* `{ kind:"ACCEPTED", baseSequence, baseHash, referenceSequence, referenceHash,
  resourceSequence }`, with actual accepted nonzero sequences and hashes; or
* `{ kind:"NEVER_BOOTSTRAPPED", nonInitializationEvidenceId,
  nonInitializationEvidenceHash }`, with independent positive evidence of that
  fact. Missing local journals are not such evidence.

`holders` is exactly:

* INTENT: `{ kind:"PENDING" }`; or
* later phases: `{ kind:"VERIFIED", witnessId, witnessHash, verifierId,
  verifierSourceHash, queryHash, admissionFenceId, admissionFenceEpoch }`.

`provider` is exactly:

* INTENT/LOCAL_RETIRED: `{ kind:"PENDING", providerId, volumeId, reservationId,
  releaseOperationId, reservationEvidenceHash }`; or
* PROVIDER_RELEASED/SETTLED: `{ kind:"VERIFIED_RELEASE", providerId, volumeId,
  reservationId, releaseOperationId, reservationEvidenceHash, releaseEvidenceId,
  releaseEvidenceHash, verificationEvidenceId, verificationEvidenceHash }`.

Evidence IDs resolve to original immutable authenticated bytes in the independent
carrier. Hash equality alone never authenticates them. No private key, bearer
token, session secret or raw memory/function pointer belongs in this envelope.
The signature's canonical payload is the entire envelope with
`authentication.signatureEvidenceId` omitted; algorithm and key acceptance come
from independently approved trust policy, not a locally selected string.

## Native witness and provider release

The native all-holder witness must bind the actual R439 query, exact original
Root/backing identity, accepted checkpoint/reference sequence, R39 obligations,
runtime/source/engine identities, actor sessions, all duplicated/inherited/
transferred descriptors, OFDs, SQLite/statements/SHM, loader/DSO, address spaces,
Mapping/COW and pending operations. It also proves the admission fence excludes
new holders. Process exit, local table counts and close success are insufficient.
The current process-local control-graph digest is a continuity observation, not
a stable physical identity or a cross-restart authority.

Provider release needs the real authenticated reserve/lookup/release contract,
original reservation, volume/resource identity, deterministic operation ID,
idempotency, independent receipt verification, terminal status and replay
semantics. A transport acknowledgment or local allocation is insufficient.
Provider release and all-holder verification are separate requirements. The
current native adapter invalidates its witness if provider state changes during
the callback; that continuity guard does not manufacture either prerequisite.

## Ordering, crash, replay, rollback and lost acknowledgments

1. Validate exact scope, current authenticated Head and existing R39 obligations.
   Obtain the independent admission fence. Refusal/unknown retains every charge.
2. Reserve and durably commit the carrier's INTENT using expected-Head CAS and a
   deterministic operation ID. Confirm original bytes by authenticated lookup.
   A failed/lost append acknowledgment requires lookup, never a new operation.
3. Complete only Owner-approved local retirement after durable INTENT; record
   LOCAL_RETIRED with the independent all-holder witness and continuing fence.
   The future destructive sequence needs separate approval; no implementation
   is enabled here. A failed/uncertain close cannot be retried as if FD identity
   were unchanged. Parent obligations and the Root hold remain.
4. Request provider release once using the recorded operation ID. A lost reply
   requires authenticated reconciliation. Never treat timeout as release.
5. Append PROVIDER_RELEASED only with original verified release evidence and
   fresh independent all-holder/fence verification covering the same scope.
6. CAS-append SETTLED only when both prerequisites and carrier durability remain
   proven; only the approved terminal controller could then apply the single
   R39 terminal transition. Carrier cleanup has a separate evidenced lifetime.

For a crash before step 2 there is no settlement authority. After INTENT but
before local retirement, retain and reconcile exact local state. During local
retirement, preserve ambiguous descriptors and every parent/child obligation.
Before/after a lost provider response, retain Root and lookup the exact release
operation. After provider release but before durable record acknowledgment, the
independent provider lookup and existing INTENT must reconstruct evidence, not
repeat physical effects. After SETTLED but before local acknowledgment, lookup
the original record and reconcile the one existing R39 transition; never refund
twice or reuse an old reservation/generation.

Rollback never erases accepted evidence, reverses a monotonic Head or converts
an unknown release to RESERVED/EMPTY success. Identical operation+phase+bytes
duplicates are idempotent lookup results; differing bytes for that tuple,
sequence gaps, cross-scope records, stale Head/fence, wrong predecessor,
duplicate JSON keys, noncanonical encodings, invalid signatures and corruption
are quarantine conditions. A partial/truncated record never advances the Head.
Do not discard it or infer it was never committed; query independent authority.

Anti-rollback requires independent monotonic Head/sequence, previous-evidence
hash, actual fence freshness and atomic CAS. Local timestamps and valid old
signatures alone cannot satisfy it. Replay is preparation/verification only
until the Owner authorizes the durable writer/replayer/destructor protocol.

## Frozen compatibility and precise approval/input boundary

No A402/A403 v2/A418 byte, enum, offset, CRC, reader interpretation or SQL changes.
An old reader never consumes this independent envelope. Its own version and
authentication are checked before use; a future supported reader must refuse
unknown versions, rather than downcast them into a frozen journal record.

Owner review must approve this schema, carrier placement/accountability, logical
limit, trust policy, ordering and destructive transition scope. External inputs
still needed: the actual independent carrier/Head/fence contract and authenticated
endpoint; accountable capacity/lifetime; native governed witness implementation
and provenance; actual authenticated provider reserve/release and receipt
verification. None is supplied or simulated by this document.

Until then: **U2 OPEN, Root retained, admission CLOSED, native materialization
REFUSED, capacity NOT_RESERVED, physical accounting incomplete, U3/U4 inactive.**
