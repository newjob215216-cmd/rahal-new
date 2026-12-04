# Health V9 offline runner preflight — Phase 2

## Scope and result

This is an offline documentary-consistency validator, not a launcher or approval
issuer. No function reads files, process environment, credential values or Secrets;
imports executable harness/Health/test modules; constructs clients; starts workers;
runs SQL/migrations; or writes evidence. Its only import dependencies are node:crypto,
node:util for Proxy detection, and the local JSON schema. Importing it does not perform preflight.

The controller/caller must independently supply an explicit, approved inventory of
artifact bytes. Never resolve plan-supplied paths through a filesystem loader or
collect environment/credential files to satisfy a reference. Paths are labels here,
not filesystem capabilities. Every supplied artifact must correspond to a plan
descriptor and match its ID, kind, path and SHA-256. Foundation bytes/hashes and all
foundation source identities are mandatory. No directory/glob discovery or test
imports are permitted. Runtime/migration/schema/worker/lockfile artifacts are hashed,
not executed or interpreted as proof of compatible binaries or complete migrations.

`preflightOffline` either throws a fixed, sanitized `RDS_OFFLINE_*` code or returns
`OFFLINE_PREFLIGHT_CONSISTENT`, `DOCUMENTARY_ONLY`, with execution, connection,
qualification and resource-fit verification all false. A success is not connection
success, qualification success, approval issuance or authenticated ownership.
Both exported functions normalize malformed inputs to fixed codes without forwarding
message/cause/stack or sensitive input content. Errors carry executionAuthorized=false.
Outer inputs and inventory entries are snapshotted from own data descriptors before
indexing; nulls, missing/extra fields, proxies, accessors, sparse arrays and malformed
entries are refused without invoking caller accessors or Proxy traps.

## Input encoding and schema

Use runner-plan.schema.json, Draft 2020-12. The bundled validator implements exactly
the local schema's types, references, constants, enums, required/additional fields,
patterns, lengths, array uniqueness and bounds. It is not a general schema engine.
Plans must be canonical UTF-8 JSON: recursively sort object keys, preserve array
order, serialize without whitespace or trailing newline. Byte comparison rejects
duplicate keys and noncanonical/lossy encodings. Foundation manifest bytes instead
must match their accepted exact-byte digest. JSON documents are limited to 2 MiB.

No schema field accepts credentials, connection URLs, CA PEM, tokens or environment
dumps. Unknown fields fail. Artifact inventories and planning records must come
from an independent caller-controlled review channel, not be self-approved by the
proposed plan. The validator hashes supplied bytes; it does not authenticate that
channel or a receipt issuer. Those remain future prerequisites.

Use `offlinePlanSubjectSha256` to bind documentary records to the domain-separated
subject. It excludes approval references, their receipt artifacts and approval ID
links (to avoid a circular digest); all target/case/review/artifact/evidence/bounds
content otherwise remains bound. Receipts themselves must be separately supplied,
hash-checked, matched to independent planning records and used by a required scope.
Records bind campaign, endpoint/port, subject and selected case IDs. There are no
execution-approval scopes in this format.

## Selection and identities

The frozen foundation manifest contains 74 proposed instances, eight blocked
instances and the separately unreviewed P01 probe; none is executable. A planning
receipt does not change these baseline statuses. Explicit selected case IDs must
exist, retain the baseline status and not-run state, and have matching planning
review records. All eight blocked IDs are excluded even if a receipt claims review.
P01 remains unreviewed/not-run and is excluded from successful Phase 2 plans.
No independently trusted approval verifier exists here. Any explicit P01 selection
fails with RDS_OFFLINE_P01_PLANNING_APPROVAL_UNRESOLVED, even with matching caller-made
probe-planning-review records and receipts. Those are not proof of genuine reviewer
approval. No authentication mechanism or execution capability has been invented.
No numerical assertion, timing policy, decoder or original source is rewritten.

All foundation source hashes are required, including original test files, the pure
resolver, actual shared bootstrap and probe. Full-source hashes bind the manifest's
inclusive source/assertion ranges and shared helper assertions. A later independently
reviewed launcher must verify the exact import graph, assertion mapping and complete
migration/schema lineage before executing anything. Hash consistency alone does not
prove that a referenced assertion is copied correctly into a future companion.

## Separate future approval stages

1. Owner-approved offline packaging and documentary preflight.
2. Verified private routing, staging, roles and target binding.
3. Separately authorized one-connection/no-SQL probe, including cleanup.
4. Separately authorized fixture setup, migration and live ownership verification.
5. Separately authorized, reviewed compatible cases: an explicit execution approval
   reference is required for each selected case.
6. Separately authorized inspection/verification of evidence: its own approval
   reference is required and does not authorize acceptance.
7. Acceptance of qualification evidence: a separate explicit acceptance approval
   reference is required after inspection; inspection or retention-policy approval
   must not be reused as acceptance authorization.
8. Exact-resource cleanup under its own explicit approval reference; evidence
   acceptance does not authorize deletion.

The schema now requires stageApprovalReferences.testCaseExecution (one entry per
selected case), evidenceInspection, evidenceAcceptance and resourceCleanup.
References must be distinct from each other and from all documentary planning/
retention review IDs. They are unresolved reference labels only: verificationState
is fixed to unresolved and authorized is fixed to false. No stage approval is
authenticated, issued or activated by this format. Returned evidence-inspection,
evidence-acceptance and cleanup authorization flags also remain false.

Existing non-P01 plans must add these newly required reference fields. Their valid
documentary-only behavior otherwise remains unchanged. Actual approvals require an
independently trusted, separately approved mechanism before any operative stage.

The frozen transport/fixture APIs remain deny-only. This phase neither extends nor
bypasses them. An operative execution-authority integration needs a separately
approved versioned design. Never fabricate private handles or enable execution by
editing the foundation manifest. Receipt-shaped strings and supplied OIDs remain
documentary. No Health gate can be closed by this preflight.

## Verified TLS connection inventory — not implemented

Future setup/admin connections, migration tooling, application pools, observers,
maintenance actors, private reuse pools and child workers must all use the existing
pure resolver as the sole TLS builder. Require exact approved endpoint and explicit
5432; authorized role and database; reviewed CA digest and CA validation; hostname/SNI
verification, checkServerIdentity, rejectUnauthorized=true, TLS >= 1.2 and PostgreSQL
SSL negotiation. No URL SSL parameters, ambient PG*/TLS overrides or default-target
fallback. Migration tooling must not rely on URL-only TLS. Child environments must
be minimal and private. Actual-bootstrap cases load unchanged shared bootstrap, not
a substitute subject Pool. Credentials are delivered only through a future authorized
private channel; never command arguments, package contents or evidence logs.

## Ownership, fencing and cleanup — not implemented

Use synthetic, campaign-owned disposable databases. Prefixes are labels, not
authority. Bind exact target, database name/OID, owner role name/OID, campaign, case,
authorized actors and live session identity to an authenticated creation journal.
postgres is the administrative entry only, never fixture data. CREATEDB is
instance-wide authority and must remain with the approved setup controller.

Current reservations protect only registry instances sharing one loaded module.
They do not fence processes, worker isolates, duplicate modules or distributed
controllers. Future cooperative controller leases require a durable authenticated
action journal, fail-stop on lease loss and no timeout takeover while prior actors
remain uncertain. Advisory locks cannot fence arbitrary SQL. No automatic orphan
adoption, prefix-based deletion, cluster-wide termination or FORCE cleanup.

Cleanup requires preserved evidence and exact-owned-resource checks, followed by
disappearance receipts. Unknown ownership, lost lease or incomplete receipts stop
the workflow; they never become a pass. Removing AWS runner/network/staging/RDS or
snapshot resources needs separately scoped approval.

## Evidence, packaging and remaining blockers

The plan requires all eleven evidence record classes, private same-region encrypted
S3 staging, campaign-bound object prefix, per-case/before-cleanup exports, SHA-256
and an authenticated completeness index, approved retention and credential redaction.
No S3 existence, IAM, encryption, retention or upload is verified here. Export uses
unique immutable object identities and includes failures and not-run cases.

CloudShell: 1 vCPU/2 GiB RAM; VPC storage ephemeral; approximately 12-hour sessions
and 20–30-minute inactivity expiry; no console Actions upload/download. A private
same-region S3 path, scoped IAM, authorized security-group source, routing/DNS/NACL
and ENI availability remain prerequisites. Use architecture-compatible offline
Node 22.22.0/pnpm 10.26.1/pg 8.22.0 artifacts and the pinned lockfile. The proposed
x64 AL2023 packaging must be verified against the actual runner; do not assume
registry Internet access, persistent storage or full pnpm-store fit.

Bounds are planning ceilings, not measured resource fit: one worker, original
120-second test/hook limits, 360–600 seconds case allocation, campaign <= 10 hours,
<= 64 connections, <= 75 fixtures, <= 1536 MiB process memory and <= 8192 MiB disk.
Campaign budget must cover every selected case allocation. Setup/export/cleanup
headroom and actual native timing feasibility must be accepted separately; no Health
timing assertions may be relaxed. Versions/hashes do not prove binary compatibility.

ACK-loss/delay, plaintext relay controls/wire-loss subprocesses and localhost/server
port assumptions remain blocked. Controlled acknowledged-query clock/event cases
and native active-body UNKNOWN are not ACK-wire substitutes. Internal FK-trigger
disablement also remains blocked pending legitimate capability proof.

Next stages still require authenticated authority/ownership, cross-process fencing,
accepted source/assertion/migration/import inventory, measured runner fit, private
infrastructure and explicit probe/setup/case-execution/evidence-inspection/
evidence-acceptance/cleanup approvals. No such authority
or qualification progress is established by these files.
