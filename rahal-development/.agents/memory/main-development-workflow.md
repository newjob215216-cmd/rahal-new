---
name: Main development workflow
description: Owner decisions on direct Main development and explicit migration authorization.
---

Continue RAHAL development directly in Main Version. The owner has stopped using Agent Tasks for the current engineering workflow.

**Why:** The owner explicitly designated Main Version as the primary development workspace.

**How to apply:** Work directly on authorized changes; do not create Agent Tasks for this workflow or interpret a merge as proof that all historical task work transferred.

Database migrations require a separate explicit operation and authorization; ordinary post-merge setup must not run them, including through dependency lifecycle hooks.

**Why:** Automatic post-merge migration execution was rejected by the owner after the migration configuration guard stopped setup.

**How to apply:** Keep migration tooling/configuration intact, but restrict post-merge setup to dependency installation and API build.

Reconcile newer local descendants and user edits rather than stopping solely on
historical HEAD/tree/index differences. Establish an immutable pre-reconciliation
snapshot and a separate Umbrella Baseline fingerprint; never reset, restore,
clean or force Git state to recreate a historical hash.

**Why:** The Owner's Master Directive explicitly superseded rigid SHA-only
preflight stops and requires preservation and semantic reconciliation.

**How to apply:** Compare staged content and actual bytes, preserve compatible
repairs, retain unresolved conflicting versions and continue independent work.
Keep unknown historical index writers and unavailable original bytes explicit.

Actual implementation prompts authorize safe descriptive commits and ordinary
pushes to `chore/dev-workspace-auth-hardening`, followed by matching CI evidence
review and at most three bounded repair cycles. Discussion, planning and
read-only requests do not authorize commits or pushes.

**Why:** The Owner explicitly established an automatic development-only push
and session-bound CI feedback policy, while preserving control of Main,
protected product/privacy decisions, deployment and qualification.

**How to apply:** Preserve source/diff evidence and reject incomplete, corrupted,
secret-containing or unexplained destructive candidates. Never push Main,
force-push, rewrite shared history, deploy, run production migrations or activate
U3/U4; stop repairs for repeated unchanged fingerprints, insufficient evidence,
protected semantics, qualification, privacy/retention or schema-migration needs.

P2.12 proceeds U1 → U2 → U3 → U4. The owner states U1 remains CLOSED, U2 is the immediate priority, and U3/U4 cannot activate before their predecessor closes.

**Why:** The owner explicitly preserved these gates when moving development to Main Version.

**How to apply:** Preserve admission refusals and distinguish implementation or focused tests from qualification/closure.

P2.12 qualification must stay inside this Replit project. A nested full-system
Ubuntu guest is allowed only after a safe capability/resource preflight; do not
request or assume an external development environment.

**Why:** The Owner's Replit-only execution directive superseded the older
external-VM recommendation without relaxing any closure requirement.

**How to apply:** Preserve unavailable host/guest evidence and all affected
refusals when a local kernel, tool or storage boundary cannot be proved.
Continue independent work in the active unit; never bypass security controls or
equate guest filesystem bounds with outer Replit physical storage reservation.

Temporary isolated SQLite fixtures are authorized for P2.12 testing only, including memory, file-backed, sidecar, crash and ENOSPC fixtures.

**Why:** The owner explicitly superseded the earlier no-database restriction only for disposable local P2.12 test fixtures.

**How to apply:** Prove fixture paths are inside a dedicated unique temporary test directory before opening; fail closed outside it. Remove DATABASE_URL and MIGRATION_DATABASE_URL from child test environments. Never use retained project/Health data, external databases, PostgreSQL, migrations or API database setup. Delete only current-test registered objects; retain uncertain ownership in quarantine.

The Owner explicitly permits one short-lived memory-only SQLite registration
anchor per process to load the Guardian VFS through the approved engine's own
extension API. Disable extension loading and close the anchor afterward.

**Why:** The Owner's A40.13 architecture decision superseded only the former
no-bootstrap restriction to solve same-engine pre-open VFS registration.

**How to apply:** Never put RAHAL data/schema in the anchor or treat it as an
application/U4 database. Permanent-load success requires actual authenticated
host installation and non-default VFS registration; it does not grant admission
or prove provider, mapping, COW or cleanup authority.

An explicit approved executable identity is not superseded automatically by the contents of a correctly signed official archive.

**Why:** During A33 recovery, the verified official archive matched the approved archive digest but its executable differed from the newer explicit executable pin. Treating either value as an automatic correction would silently change qualification authority.

**How to apply:** Preserve both observations and fail closed; require an Owner resolution before executing the image as the approved Owner runtime. Do not rewrite historical receipts or promote a downloaded binary using its own computed hash.

The Owner historically approved the verified official Node executable after reviewing the A33 executable-pin conflict.

**Why:** The Owner selected “Approve verified official executable.” That decision concerned only the executable, not support libraries, production deployment or U2 closure.

**How to apply:** Preserve this historical approval as context, but use the latest explicit Owner pins below for current recovery. This approval did not authorize production use or relax qualification/admission requirements.

The Owner corrected A33's support digest to the existing canonical library in the final Owner-approved Frozen Specification and retained November 18 evidence, not a new or unverified library.

**Why:** The Owner identified A33's support value as a boundary-transposition error and explicitly authorized the canonical identity for isolated U2 qualification.

**How to apply:** Preserve the historical correction, but use the latest explicit Owner pins below for current qualification. Retain two-tool hashing, resolved-path/ELF verification, command-scoped support only and post-qualification rehashing; never change historical receipts or global runtime configuration.

The Owner's authority-reconciliation directive distinguishes the requested
executable identity from the different active source declarations. Do not treat
an active pin or an older directive as silently superseding the current request,
and do not silently rewrite the declarations to make them agree.

**Why:** The Owner requested an explicit source-to-decision crosswalk after
successive directives used different executable and support-library literals.

**How to apply:** Read the current directive for exact identities, preserve
historical decisions and receipts, and record each source declaration separately.
The reconciliation work package authorizes no runtime execution, installation,
artifact loading or qualification, even when a retained file matches the
requested digest. Continue independent U2 source work without changing pins.

P2.12 work is implementation-first: build coherent production-source waves, retain unchanged successful evidence, and defer each unit's full mandatory acceptance until its source is complete and stable.

**Why:** The Owner's A39.1 directive explicitly rejected repeated unchanged capability probes, already-passing focused tests and planning-only checkpoints, without relaxing any closure condition.

**How to apply:** Continue independent implementation inside the active unit when one environment capability is blocked. Compile affected stable groups and add regressions for new behavior only. Never treat focused checks as mandatory acceptance, or begin the next unit while the current unit remains OPEN.

Every material P2.12 source delivery must attach the downloadable source/change ZIP required by the active Owner directive. A workspace path or summary is not an attachment.

**Why:** The Owner explicitly repeated that the actual source archive is required for independent review, including changed files, full diff and raw evidence.

**How to apply:** Package the ending live source, preserve its path hierarchy and historical evidence, exclude secrets/live data/private agent notes, and present the archive itself. If attachment fails, state that plainly rather than claiming delivery.

Qualify the colliding requirement labels: `LOCKSTEP-U2-R3` is the physical Guard Catalog, `LOCKSTEP-U2-R4` is Safe Scratch Inspector, and `LOCKSTEP-U2-R5` is catalog/Inspector acceptance. `RESOURCE-U2-R3` is memory/resource accounting and `RESOURCE-U2-R5` is storage reservation/lifecycle.

**Why:** The Owner explicitly distinguished the original unit contract from later resource work; progress on one does not satisfy the other.

**How to apply:** Keep the labels qualified in new code comments, evidence and reports. Do not substitute resource refusal evidence for physical catalog/Inspector acceptance.

P2.12's Linux-specific persistence/Guardian qualification is backend work, not
an Android/iOS on-device implementation. Keep mobile API/data contracts portable
and preserve accepted Local First behavior.

**Why:** The Owner explicitly separated the Linux backend qualification scope
from the product's Android and iOS client requirements.

**How to apply:** Do not put Linux VFS, `/proc`, `openat2`, cgroup or userfaultfd
calls into mobile client paths. On-device SQLite/VFS work needs separate
platform-specific design and authorization.
