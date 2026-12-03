# RAHAL production recovery and storage runbook

This runbook is a launch prerequisite checklist, not evidence that a provider
backup, PITR, object-store bucket, or recovery service is enabled. Operators
must record the selected provider, environment, and observed results without
putting credentials or private object paths in tickets or logs.

## Controlled database changes

* Application startup never runs migrations. One named operator or deployment
  job runs the committed Drizzle migration chain during an announced window.
  Acquire the repository's migration advisory lock and stop competing runners.
* Before a production migration or destructive operation, create an encrypted
  full backup, verify its SHA-256 checksum, and record the immutable location,
  migration tag, expiry, and restore-test status. Never edit an applied
  migration; use a new additive migration or a reviewed forward fix.
* Quiesce incompatible writes, apply the migration, then verify migration
  metadata, catalog objects, foreign keys/indexes, critical counts, ownership
  invariants, and application health. Preserve the backup and evidence if
  verification fails; do not improvise SQL or use a force-push operation.

## Backup, PITR, and restore drill prerequisites

The production operator/provider must implement and evidence:

1. Daily encrypted PostgreSQL full backups, plus a pre-migration backup.
   Retain daily copies for 35 days, weekly copies for 12 weeks, and monthly
   copies for 12 months unless an approved legal/privacy policy differs.
2. WAL archiving and PITR to a separate isolated restore target. RPO and RTO
   are **not promised** until the provider has selected measurable targets,
   configured them, and recorded an observed drill.
3. Least-privilege, MFA-protected backup and restore IAM. Encryption keys must
   be separate from backup data and access audited.
4. A recurring restore drill that checks checksums, migration state, users,
   motorcycles, ownership/history rows, workshop evidence, and sync tables.
   Restore only into a disposable isolated database; never overwrite
   production during a drill.

For an incident, stop migration runners and unsafe writes, preserve evidence,
identify the last verified backup/WAL point, and choose a reviewed forward fix,
rollback, or isolated restore. A rollback is not a substitute for restoring
deleted data. Record UTC timestamps, migration tag, recovery point, observed
data loss, and recovery duration without exposing `DATABASE_URL`.

## Private object storage controls

The application retains the provider-neutral object storage abstraction. A
private upload reference must match exactly `/objects/uploads/<safe-token>`;
bucket names, parent segments, encoded traversal, and arbitrary provider paths
are rejected. Every download is authenticated and must resolve the exact
object reference through an owned motorcycle attachment or image. Other
accounts, absent objects, and malformed references receive the same safe
not-found response; no object listing or provider path is exposed.

Upload requests are limited server-side to the approved MIME allowlist and
10 MiB. The upload claim is owner- and motorcycle-scoped, expires after 15
minutes, and must be unused before an attachment can be persisted. The
selected storage provider must additionally enforce the same content type and
maximum byte limit at its signed-upload boundary; this is a launch
verification item, not an assumption. Failed, expired, and missing uploads
must be safe to retry and cleanup is idempotent.

## Provider migration and IAM checklist

Before migrating away from environment-specific Replit storage:

* inventory only the private upload namespace and its owner-scoped database
  references; do not export arbitrary buckets or provider credentials;
* provision a private bucket/container with encryption, versioning/retention
  policy, TLS-only access, no public listing, and separate staging and
  production identities;
* grant the API identity only signed-upload, exact-object read, and
  idempotent-delete permissions needed by this abstraction. Operators receive
  migration/restore access separately and with MFA;
* copy objects through a controlled, checksummed job, verify size/type and
  every database reference, then cut over reads/writes and retain a tested
  rollback window;
* revoke the old provider identity only after a verified restore/read drill and
  an approved retention decision.

Object retention/deletion must follow the account deletion policy and legal
holds. Account cleanup removes private claims and owned private attachments
when deletion is permitted, but it refuses deletion while immutable ownership
history is retained and does not delete workshop identity, QR history, or
maintenance evidence owned by the system/workshop.
