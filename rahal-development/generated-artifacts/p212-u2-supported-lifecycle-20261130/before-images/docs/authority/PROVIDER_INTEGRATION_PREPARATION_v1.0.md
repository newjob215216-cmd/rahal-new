# Provider integration preparation v1.0

Date: 2026-11-28. **Preparation only. No provider has been integrated, reserved,
released, accepted or charged by this work.** Authority: current Owner
authorization §8. This is not a provider contract, price quote, verified service
inventory or a declaration that a named service is currently used by RAHAL.
No external provider API was called. GitHub repository inspection is separate.

## Distinct responsibilities

| Candidate | Intended capability | Does NOT establish |
|---|---|---|
| Cloudflare R2 | Permitted user documents, images and attachments | Active SQLite Main/WAL/SHM filesystem or block capacity |
| Google Cloud SQL | Managed PostgreSQL application database candidate | B03 compute/block-resource reserve/verify/release |
| Amazon RDS | Managed relational database candidate | EC2/EBS lifecycle or B03 block-resource authority |
| GCP Compute Engine + Persistent Disk | Candidate B03 compute/block evaluation | An already accepted RAHAL reservation contract |
| AWS EC2 + EBS | Alternative B03 compute/block evaluation | An already accepted RAHAL reservation contract |

These are preparation categories selected by the Owner, not architecture
alternatives proposed for a new decision.

## Account and manual setup matrix

| Provider | Ownership/manual configuration needed | Identity/secrets and least privilege | Cost dependencies |
|---|---|---|---|
| R2 | Owner-controlled account, approved bucket/region/jurisdiction and data classification; retention/lifecycle, deletion, backup and recovery documentation | Bucket-scoped application identity limited to approved object operations and prefix; separate admin identity; credentials only through secrets tooling | Verify current storage, operation, network and retention rates plus expected workload; no estimate invented |
| Cloud SQL | Owner-controlled GCP project and billing authority; chosen PostgreSQL version/region, private connectivity, TLS, backup/PITR and retention policy | Separate least-privilege runtime DB role and deployment/migration role; connector/service identity must not imply schema/deletion authority | Selected instance, HA, storage, backups, network and retention; quote/account authorization required |
| RDS | Owner-controlled AWS account; region, private subnet/security controls, TLS, PostgreSQL choice, backup/PITR and retention policy | Separate restricted DB/runtime identity from provisioning/migration identity; no broad account credentials | Instance/HA, storage/IOPS, snapshots, network and retention; quote/account authorization required |
| Compute Engine + Persistent Disk | Owner-owned project; approved compute/disk profile, zone, encryption, labels/ownership, mount and failure/recovery policy | Dedicated service identity with only approved lifecycle operations for the scoped resources; explicit role review and separate cleanup identity | Compute, provisioned disk/capacity/performance, snapshots, traffic and retained failures; spending cap and cleanup authorization required |
| EC2 + EBS | Owner-owned account; region/zone, instance/volume profile, encryption, tags, attachment and failure/recovery policy | Dedicated resource-scoped role with reviewed create/describe/attach/detach/delete permissions as actually required; ownership conditions; separate cleanup scope | Instance, provisioned capacity/performance, snapshots, traffic and failed-resource retention; spending cap and cleanup authorization required |

Exact IAM action lists, credentials, endpoints and prices are **NOT VERIFIED**.
They must be checked against the selected account's actual API/version,
organization policy and provider documentation before manual setup. No
wildcard scope or paid-resource creation is authorized by this document.
Do not copy any credential value into source, logs or this matrix.

## Contract/evidence matrix

| Provider | Capability to verify against actual contract | Evidence required | Recovery/idempotency | Local checks / real-provider checks |
|---|---|---|---|---|
| R2 | Scoped object PUT/GET/HEAD/DELETE and actual consistency/lifecycle guarantees | Authenticated account/bucket/key identity, object version/checksum where supported, request/result and actual deletion/retention evidence | Resolve ambiguous upload/delete using authenticated object state; bind retries to operation/object identity; no inferred processor completion | Local adapter validation and deterministic error/idempotency cases; real authenticated object lifecycle separately authorized |
| Cloud SQL | Authorized connection, transaction isolation, backups/restores and retention | Instance/project/database identity, TLS/trust chain, role grants, observed backup/restore policy and receipts | DB transaction/reconciliation and documented restore procedure; never infer committed state from timeout | Static contract and disposable local PostgreSQL checks when authorized; real TLS/identity/backup verification separately authorized |
| RDS | Authorized connection, transaction isolation, backups/restores and retention | Account/region/instance/database identity, TLS/trust chain, role grants and actual backup/restore receipts | Reconcile ambiguous transactions using established application identities; documented restore procedure | Static contract/disposable local DB checks when authorized; real authentication and restore evidence separately authorized |
| Compute Engine + Persistent Disk | Authenticated reserve/verify/release semantics, quota versus actual allocation, attachment/backing identity, durable status/readback | Project/zone/resource/operation identity; trusted issuer; exact requested and actual capacity; current state; request-to-resource binding; release confirmation | Durable operation/resource identity and idempotency contract; reconcile restart/timeout before retry/release; do not release uncertain ownership | Provider-neutral admission/state-machine checks when authorized; real allocation/backing identity/failure/release requires account/cost permission |
| EC2 + EBS | Authenticated reserve/verify/release, actual allocation and attachment/backing identity rather than quota alone | Account/region/zone/resource/operation identity; trusted issuer; exact actual capacity and state; request/resource binding; release confirmation | Explicit idempotency/ambiguous-result contract; reconcile tags, ownership and operation state before retries/deletion | Provider-neutral checks when authorized; real provisioning/attachment/failure/release requires account/cost permission |

## Unresolved B03 input — precise boundary

The actual authenticated provider reservation/release contract and its trust
provenance are not supplied. A quota, local file allocation, DB instance,
object bucket, successful HTTP request or engineering-generated JSON receipt
cannot replace that contract. Provider-neutral source may be developed without
claiming external capacity; operational reservation must remain UNKNOWN and
`capacityStatus=NOT_RESERVED`.

Required before an external experiment: selected account/project ownership,
approved resource scope and region, spending cap, least-privilege authorization,
exact reserve/verify/release and idempotency contract, authenticated resource
identity/readback, failure and recovery policy, cleanup authority and raw
evidence retention. No provider secret is requested by this preparation.
