# Supported Agent Git write access — support case

## Submission status

**NOT SUBMITTED.** This Agent session has self-service troubleshooting capability,
not a support-ticket submission capability. No ticket ID or response is claimed.
The Owner can submit the following exact case through Replit's official
**? / Get Help** support entry or https://replit.com/support .

## Exact case text

**Subject:** Authorized ordinary Agent Git staging rejected with exit 254;
no index lock exists

Please investigate the supported automatic Agent Git write path for this
existing Replit workspace:

- Runtime REPL_ID: `e0469e2b-4c13-4b94-ac4c-3e1f92019150`
- Workspace and repository root: `/home/runner/workspace`
- Repository: `newjob215216-cmd/rahal`
- Sanitized origin: `https://github.com/newjob215216-cmd/rahal.git`
- Authorized development branch: `chore/dev-workspace-auth-hardening`
- GitHub `main` is protected from Agent publication.

The Owner has authorized ordinary development commits and fast-forward pushes.
An ordinary scoped staging operation was refused by the execution tool:

```text
git add -- artifacts/api-server/package.json artifacts/api-server/scripts/qualificationDb.d.ts artifacts/api-server/scripts/typecheck.mjs artifacts/api-server/scripts/typecheck.test.mjs artifacts/api-server/src/test/health-local-lab/boundary/r2-population.test.ts artifacts/api-server/src/test/healthProtectedOutput.test.ts artifacts/api-server/src/test/qualificationDependencies.d.ts artifacts/api-server/src/test/qualificationModules.d.ts docs/engineering/HISTORICAL_HEALTH_COMPILATION.md replit.md
```

**Exit code: 254.** The response identified a guarded write to
`/home/runner/workspace/.git/index.lock`:

```text
Modifying the workspace `.git` directory requires increased scrutiny.
Some commands can seriously interact with Replit's Git setup and degrade
the user's experience.
```

The complete original refusal, including its suggested override, is preserved
in the attached evidence as `prior/git-write-refusal.txt`. The override was
**not used** and is not the requested resolution.

Read-only inspection found **no actual `.git/index.lock` file**. Staged entries
remained unchanged and the staged diff was empty. No lock deletion, alternate
index, Git-internal edit, update-ref, reset, restore or dangerous override was
used. Native Git Pane controls are not exposed to this Agent's callable tools.

Since the refusal, a later read-only inspection found that the exact ten-file
candidate exists in commit
`e51498a0003fb4eb7605cd7b02c810fbd0a82d8e`, parent
`b4ede99290c0a30f80857e175eedcc9a9f6fa871`.
Its bytes match the reviewed source archive. This does **not** prove that the
Agent's ordinary Git write capability has been restored; the actor/mechanism
creating the commit was not observed.

Please identify the applicable permission/integration control and restore or
document a **supported automated Agent stage → review → commit → ordinary
development push** operation. The Owner should not need to stage each repair
file manually. Do not require bypassing the write safeguard.

No application restart, deployment, database operation, secret disclosure or
GitHub Main modification is requested.

## Investigation already performed

- Read the original refusal and verified the subsequent local source identity.
- Confirmed absence of a stale lock; no destructive lock-removal advice applied.
- Checked ordinary repository root/worktree/branch and sanitized remote identity.
- Verified the previously published eight-file repair and exact ten-file commit.
- Consulted official Git Pane/troubleshooting documentation.
- Checked https://status.replit.com: no active incident was reported at inspection.
  This is not proof that this account/workspace-specific operation is healthy.
- Did not repeat the unchanged denied staging command or attempt another write.

## Remaining unknowns

The Agent cannot inspect Replit's account-level permission controls, Git Pane
UI context, platform policy logs, or the cause of this command-specific guard.
It cannot claim the integration is broken globally or that restoration occurred.

References:
- https://docs.replit.com/features/workspace-tools/git-interface
- https://docs.replit.com/help/troubleshooting/overview
