# Workstream A — F01 descendant commit provenance

## Result

**PROVENANCE_UNRECOVERABLE within the accessible retained local evidence.**

The exact parent-to-child transition, checkpoint linkage and stored timestamps
are established. The actual write actor, execution interface and specific
authorization event are **not** established. This result does not assert that
the commit was unauthorized, malicious, human-created or automatically created.
It means the required attribution cannot be recovered from the inspected records.

## Commit objects — claims stored in Git, not actor authentication

| Field | Parent | Target |
|---|---|---|
| SHA | `36cd603c75dbfaad1b19e5d3d118af932c2d43db` | `b47a7d4fcd8fb4a3c8041f07ec7f08e23431b2e5` |
| Tree | `efd851549e44af9c4757562e86046a039ca497bc` | `b84c67d97d375e8d8478284994a149007c9c0eaa` |
| Author | `Replit Agent <agent@replit.com>` | `Replit Agent <agent@replit.com>` |
| Committer | `Replit Agent <agent@replit.com>` | `Replit Agent <agent@replit.com>` |
| Author epoch / zone | `1795828681 +0000` | `1795831844 +0000` |
| Committer epoch / zone | `1795828681 +0000` | `1795831844 +0000` |
| Stored UTC | 2026-11-28T01:18:01Z | 2026-11-28T02:10:44Z |
| Signature headers | No `gpgsig` / `gpgsig-sha256` | No `gpgsig` / `gpgsig-sha256` |

Target subject: `Update bootstrap journal and expand lifecycle and wiring test coverage`.

Target trailer: `Replit-Commit-Author: Agent`.

Raw objects are delivered under `git-objects/`; exact object-content SHA-256 and
headers are in `commit-objects.json`. No `verify-commit`, GPG, keyserver or remote
verification was invoked. There is no embedded commit signature to verify.
An unsigned name, email or trailer is not proof of the actor or a Git Pane action.
Stored commit/reflog times are not independently attested wall-clock events.

## Retained reflog evidence

| Location | Exact transition / stored timestamp | What it establishes |
|---|---|---|
| `.git/logs/HEAD:86` | Parent → target, `1795831844 +0000`; `Replit Agent <agent@replit.com>`; no operation message | Local HEAD transition was logged |
| `.git/logs/refs/heads/chore/dev-workspace-auth-hardening:83` | Same parent → target, same actor label and time; no operation message | Development branch ref transition was logged |
| `.git/logs/refs/heads/replit-agent:80` | `7b9e641a6b475ec91e0b431fde9e63e7d8fe9465` → `fa07f44e177e62869a8115a092ff2fe7e5660a6c`, `1795831845 +0000`; no operation message | A separate checkpoint ref transition was logged one stored second later |
| `.git/logs/refs/remotes/gitsafe-backup/main:79` | Parent → target, `1795831846 +0000`, `update by push` | A local backup tracking-ref update was logged; does not identify who initiated the write or prove a GitHub push |

Exact relevant rows, including parent-transition context, are delivered. Their
full original reflog file hashes were recorded before inspection and verified
unchanged at exit. No reflog was expired, rewritten or refreshed.

## Agent-ledger / checkpoint evidence

`refs/replit/agent-ledger` and `refs/heads/replit-agent` both resolve to:

`fa07f44e177e62869a8115a092ff2fe7e5660a6c`

This is an unsigned two-parent commit:

- Tree: `b84c67d97d375e8d8478284994a149007c9c0eaa`, **exactly target's tree**.
- First parent: `7b9e641a6b475ec91e0b431fde9e63e7d8fe9465`.
- Second parent: **the target** `b47a7d4fcd8fb4a3c8041f07ec7f08e23431b2e5`.
- Stored author/committer time: **2026-11-28T02:10:45Z**.
- Same subject and `Replit-Commit-Author: Agent` trailer.

The previous ledger commit's tree equals the parent tree and its second parent
is the parent `36cd603…`. The graph establishes paired source/checkpoint
continuity. It does **not** directly identify the process/API/UI that created
the source commit or establish that the source commit was an automatic
platform operation. Nor does it contain an Owner approval event.

The `.git/logs/refs/replit/agent-ledger` operation log is not retained at the
inspected path. The named ref and unsigned object graph are not an authenticated
platform actor log. No new platform API call was made to obtain such a log.

## Preserved surrounding evidence

1. F01 `preservation.json` records **2026-11-28T02:07:59.453475+00:00**:
   HEAD parent, empty staged diff, exactly three authorized unstaged paths,
   publication BLOCKED. Its preserved ending state does not contain target.
2. Target commit/reflog fields record **02:10:44Z**, approximately 165 stored
   seconds after that receipt. This timing correlation does not identify
   the operation or actor.
3. Ledger fields record **02:10:45Z**; backup-ref reflog records **02:10:46Z**.
4. F02 `before.json` records **03:00:38.663628+00:00**: target already HEAD,
   clean tree, exact F01 parent diff.
5. F02 `preservation.json` records **03:10:00.859400+00:00**: same target and
   clean tree. Its entire delivered package is hash-bound and preserved.

The target's complete parent diff still equals the delivered F01 patch:
`65f1542bb640838c2c60489658548903bee42ec97477bbbbe99cb360d2ab889f`.

The receipts establish the **observed before/after boundary**, not an
authorization event between them. Existing audit reports that say “actor
UNKNOWN” are evidence of that report's limits, not evidence of an actor.

## Exact missing attribution evidence

An existing authenticated operation record is needed that directly correlates:

- this repository/workspace and target/parent transition;
- actor principal/session, operation type and execution interface;
- platform transaction/checkpoint or Git Pane operation identity;
- and, where applicable, the specific Owner authorization event/scope.

No such record was recovered from the inspected local corpus and retained Git
metadata. Accessible local filename discovery found no Replit platform operation
log in the inspected project/temporary metadata paths. Tool output/spooled
inspection logs are not authenticated platform write-actor records. The current
tooling did not provide an offline Git Pane operation-history reader.
Remote or inaccessible platform records remain **unqueried**, not proven absent.

No request to amend, remove, recreate, publish or rewrite this commit is made.
