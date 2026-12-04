# Controlled Development publication preflight

Authority: current Owner attachment ending `1795895627005.txt`, Phases 1–3.
Permitted operations: read-only scope/security/trigger/authentication inspection,
one ordinary fast-forward push of the existing exact commit to the verified
Development ref, then exact-SHA Actions retrieval. No implementation, new
commit, staging, Main write, workflow/settings edit, deployment or repair.

## Live and remote identities

* HEAD `965c5c3d323e53bf4c3f5e74ef2c9e568ad49ef5`, exact expected commit.
* Branch `chore/dev-workspace-auth-hardening`.
* Working tree clean; no staged change; index bytes/flags/entries captured.
* Configured fetch/push origin, unchanged:
  `https://github.replit.internal/newjob215216-cmd/rahal.git`.
* GitHub integration independently confirms repository
  `newjob215216-cmd/rahal`, read/push permission and default branch `main`.
* Actual Development ref:
  `refs/heads/chore/dev-workspace-auth-hardening`, uniquely matched against
  previously recorded `1b6bf883b7704220dec1e290ad1ed99d0e70a72d`.
* Main/default `f53eabb3c6a552b603d9d169a146281a765d2f86`.
* Development tip is an ancestor of local HEAD: 29 ahead / 0 behind.

The configured upstream's remote-tracking ref is absent locally. Direct remote
and independent API verification resolve the branch without fetching, changing
configuration or guessing its name. Explicit SHA-to-ref publication does not
depend on a local tracking ref. No URL was rewritten to bypass the supported
Replit Git proxy.

## Full outgoing review

All 29 commits, their parents and complete per-commit binary-capable diffs are
retained. All are single-parent descendants. Both the 772,554-byte full
per-commit input and the 663,171-byte net diff were inspected; the final
eleven-file candidate was not substituted for the whole range.

The 77 unique paths are confined to:

* `artifacts/rahal/lib/rawEvidence/persistence/`
* `scripts/p212/`
* `docs/authority/`

Every changed blob version was hashed and scanned for credential signatures.
No credential signature was found. This supplements source inspection; it is
not a general proof that all possible secret formats can be detected.

Complete-diff extraction covered all inputs without requested truncation.
Those machine-assisted extraction notes are supporting evidence, not authority
or a substitute for the deterministic path/version checks and direct boundary
inspection. One extraction note speculates about serialization truncation; the
callback was explicitly set to reject truncation, and the complete byte/section
inputs are retained. Its summaries are not used as gate acceptance.

Directly inspected boundaries include canonical A22 refusal before loading a
production inspection session, inherited/pinned-only native lease access,
correlated private supervisor/Guardian authentication, retained uncertain
leases, read-only size-hint denial, provider verification and separate release
provenance, metadata/SHM lifecycle, guarded marker creation, exact accepted
journal/reference checkpoints, and cleanup error preservation.

Net removals replace cleanup that masked failures, move marker effects behind
the actual guarded writer, enforce accepted checkpoint/terminal/provider
evidence, and extract shared column parsing/bootstrap quantity checks. The
source does not treat future category ceilings as allocated capacity.
No file is deleted and no unexplained destructive change was found.

Resource/allocation changes are scoped static/source-bound evidence; unknown
whole-engine costs stay unknown. Physical SQL cases are disposable fixture
tests, not Guard installation or production admission. Guard review/export
tools preserve exact-definition approval requirements and unresolved conflicts.
New authority documentation distinguishes accepted decisions, missing history,
engineering choices and external contracts; it issues no operational approval.

No outgoing path changes Health V9/V2, Task #8, Phase 1/2, API/mobile source,
workflow definitions, CI configuration, schema migrations, production
configuration, credentials or deployment settings. Approved U2 persistence
library production-source changes ARE present; that is distinct from changing
or invoking the Production environment. No operational SQL or enabling Guard
definition was installed by this publication inspection.

The prior whole-file R5 receipt remains valid for its exact inputs: 30/30, no
skips. No local application/fixture suite was repeated during this task.
No full U2 acceptance or qualification is inferred.

## Workflow trigger and authentication proof

GitHub API returned HTTP 200 for repository metadata, actual branch refs,
workflow registry and Actions runs filtered to exact candidate HEAD. The
pre-push exact-SHA run count was zero. All six workflow blobs at the authenticated
remote Development tip exactly match local HEAD and are unchanged across the
entire outgoing range.

| Workflow | Push outcome |
|---|---|
| RAHAL Development CI (`rahal-post-push.yml`, ID 429013590) | Matches exact Development branch; no path filters; eligible for the push |
| RAHAL Fast CI | Invoked as reusable `fast` job; not a separate push event |
| RAHAL Component CI | Invoked as reusable `component` job; not a separate push event |
| RAHAL Integration CI | Invoked as reusable `integration` job; disposable localhost CI PostgreSQL |
| RAHAL Scheduled Regression | No push trigger; schedule/manual only |
| RAHAL U2 Qualification Readiness | No push trigger; manual only; not dispatched |

The Development wrapper also runs its `post-push-review` aggregation job with
Actions read permission. This predicts trigger eligibility, not run success.
Only actual matching-SHA run/job receipts may establish outcomes.

## Decision

**Preflight passed for one ordinary explicit SHA-to-Development-ref push.**
Use the configured proxy and inherited Git interface; do not force, follow
tags, create a commit or circumvent a guard. If the guard rejects the attempt,
stop without another route. All RAHAL acceptance/admission gates remain as before.
