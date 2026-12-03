---
name: baseline-and-git-integrity
description: Reconcile RAHAL live source, Git identity and historical ZIP evidence without changing Git state or overwriting descendants.
---

# Baseline and Git integrity

Use the ordinary workspace Git context, preserving inherited write guards.
Do not run Git through native qualification's sanitized environment or bypass
a guard if inspection is refused.

Read-only invocation:

```sh
git --no-optional-locks -c core.fsmonitor=false \
  -c core.untrackedCache=false -c diff.autoRefreshIndex=false <read-only-command>
```

Record workspace identity, branch, HEAD, tree, index SHA-256, staged/unstaged
diffs, untracked paths and time. Never print credential-bearing remote URLs;
redact userinfo, query and fragment before reporting or storing them.

Treat status paths as candidates: stat-only differences can occur without byte
changes. Compare HEAD/index/worktree identities before attributing changes.
Never refresh the index merely to remove misleading status entries.

`scripts/rahal_source_manifest.py` creates fresh, ignored working snapshots
without Git writes. See `docs/engineering/README.md` for exclusions and limits.
File hashes prove bytes, not authority, provider identity or qualification.

Reconcile historical packages using ancestry and semantic diffs. Keep archives
read-only; do not overlay or concatenate them into live source. Preserve
uncommitted changes and every historical manifest. New hashes after authorized
edits are expected; creating a commit to bind evidence is not authorized.

Report base/live identity, continuity evidence, actual changed paths, protected
comparisons and unknowns. Stay in the existing direct-Main workspace unless the
Owner expressly changes the workflow.

Bind each `test-failure-triage` report to the failing source commit/tree and
run-specific evidence, separately from the current workspace identity. Read-only
investigation does not authorize any Git-state alteration or source restoration.
