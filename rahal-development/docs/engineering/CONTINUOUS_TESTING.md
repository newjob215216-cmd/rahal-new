# RAHAL continuous testing — prepared, not activated

Authority: Owner's “GitHub Actions Continuous Testing Integration” directive in
`attached_assets/Pasted--RAHAL-GitHub-Actions-Continuous-Testing-Integration-Ow_1795466965090.txt`.
It explicitly authorizes exact generated `.github/skills` mirrors, superseding
the previous navigation-only/canonical-location operation. Canonical instructions
remain unchanged in `.agents/skills`; no Owner Authority text is replaced.

## Live baseline and remote inventory at preparation

- Development workspace branch: `chore/dev-workspace-auth-hardening`.
- HEAD: `f11aff5278e7f3a2d4e8426588b926c24db6a0dc`.
- Tree: `10929c30a1fb211ae031673ebff70d00cc9882e5`.
- Working tree was clean before CI preparation.
- Configured origin: `https://github.com/newjob215216-cmd/rahal.git`.
  Effective authenticated Git transport uses `github.replit.internal`.
- Authenticated GitHub API: default `main` at
  `f53eabb3c6a552b603d9d169a146281a765d2f86`; matching development branch at
  `8f3e914f54e0fe3b289433235d2bf758c49026db`.
- GitHub reported zero workflows and zero runs. Therefore there are no current
  GitHub CI failure receipts. Historical local type errors are not reclassified
  as current CI results; no full local API typecheck was repeated.
- The baseline is not synchronized with GitHub. No CI workflow is activated by
  preparing these local files. No commit, push, dispatch or repository setting
  was performed.

## Tool and command discovery

`scripts/ci/commands.json` is the machine-readable command inventory used by the
runner and static validator. Existing package scripts are used without editing
package manifests or the lockfile.

| Area | Existing command or source | Scope / caveat |
|---|---|---|
| Package manager | pnpm **10.26.1**, `pnpm-lock.yaml` lockfile format 9 | Observed installed pnpm; no root `packageManager`/`engines` field |
| Ordinary Node | **22.23.5** | Observed installed Node; `.replit` module is `nodejs-22`; not U2's runtime |
| Install | `pnpm install --frozen-lockfile --ignore-scripts` | No lock updates or lifecycle scripts; no local install performed |
| Types | `pnpm run typecheck` | Existing Expo-location build, library TS build and workspace no-emit checks; failures are preserved |
| Lint | `pnpm --filter expo-location run lint` | Only discovered package lint entry point; not a workspace-wide lint claim |
| Format | No configured repository check discovered | Reported NOT_CONFIGURED; no invented formatter/dependency |
| Architecture | `pnpm run verify:architecture` | Existing generated-API drift plus migration-journal verification, not proof of all product architecture invariants |
| Source integrity | Existing `scripts/rahal_source_manifest.py` | Explicit scoped SHA-256 snapshot before commands, exact verification afterward |
| Skill integrity | `python3 scripts/ci/sync_skills.py --check` | Exact byte equality, seven approved names, unexpected canonical/mirror files fail |
| Metadata | `node scripts/ci/validate.mjs` | Parses five workflows/two composite actions, action pins, referenced scripts/tests |
| Tooling regression | Two Python unittest discovery commands in `commands.json` | Manifest and CI tooling only, no application execution |
| API component | Existing Vitest, explicitly selected storage tests | SDK mocks and localhost HTTP/TLS fixtures; no live R2 |
| API map unit | `pnpm --filter @workspace/api-server run test:phase13` | Existing mocked-provider suite |
| Mobile pure tests | Existing `test:gps`, `test:history`, `test:health`, `test:passport` | Exact changed-prefix mapping; run in Fast, not repeated in Component |
| PostgreSQL integration | Existing API `test`, `test:integration`, phase14–18, knowledge and curated-catalog scripts | Sequential in one isolated service job; exact list in `commands.json` |
| Scheduled ordinary regression | Above integration suites; mobile `test`, `test:startup`, `test:server`; control-center `test:localization`; type/lint/architecture/mirror checks; storage/maps | Supported ordinary coverage only; excludes native qualification and live/device suites |
| SQLite/native build | `scripts/p212/build-a422.py` | Existing source-bound build driver; requires retained approved inputs, not portable to a fresh runner as-is; NOT RUN |
| SQLite/native tests | `repository.test.ts`, `recovery.test.ts`, `sqlite.node.test.ts`, `qualification.node.test.ts`, `resourceProofA33.node.test.ts` | Existing files cover transaction/rollback/recovery/idempotency/concurrency/accounting, but require approved engine/runtime; NOT RUN |
| Historical native driver | `qualificationRunA29.node.py --execute --out <unique-output>` | Partial historical runner with explicit unexecuted prerequisites; NOT a complete current U2 acceptance command |

The static validator proves command/script/file references exist, not that a
suite will pass on GitHub. Dependency installation, lint, code generation,
application tests, native builds and PostgreSQL were not executed locally.

## Five workflows and execution policy

| File | Trigger / selection | Timeout | Cancellation |
|---|---|---:|---|
| `rahal-fast.yml` | Every development-branch push; manual dispatch on that branch | 20 min | Superseded same-ref run cancelled |
| `rahal-component.yml` | Same; selected storage checks plus explicit native readiness failure when native/shared inputs require it | 20 min | Same |
| `rahal-integration.yml` | Same; integration selection from actual changed paths; docs-only reports NOT_APPLICABLE | 45 min | Same |
| `rahal-u2-qualification.yml` | Manual only, development branch | 5 min | Never automatically cancels an earlier run |
| `rahal-regression.yml` | Weekly Monday 02:23 UTC; manual development dispatch | 60 min | Serial, no cancellation |

No push path filters are used. Each eligible workflow starts and reports its
selection, so a path filter cannot strand a required status. A missing push base
fails selection instead of silently reducing coverage. A new branch or manual
dispatch selects all supported components conservatively.

The scheduled workflow explicitly checks out the approved development branch.
**GitHub only schedules workflows present on the default branch.** Manual
`workflow_dispatch` also requires the workflow to exist on the default branch.
No default-branch integration is authorized here; schedules/dispatch cannot be
claimed active before that separate decision and remote verification.

## PostgreSQL isolation

The existing `.replit` module identifies PostgreSQL **16**. Integration and
regression use `postgres:16`, with a disposable runner-local service and no
production credentials. This major-version image tag remains mutable; pinning
a reviewed platform-specific digest is a remaining reproducibility improvement,
not an invented exact server patch version.

The only allowed base URL is the literal CI localhost service on port 5432,
database `rahal_ci`, user `postgres`. It is supplied as `CI_DATABASE_URL`, never
as a repository secret. The runner strips inherited live database/token/secret
variables and injects `DATABASE_URL`/`MIGRATION_DATABASE_URL` only after validation.
The existing `phase1Harness.ts` creates unique `phase1_test_*` databases, applies
the committed migrations there, and destroys those fixtures. No migration is
run against development/production data, and no local database is contacted.

## U2 qualification is deliberately NOT READY

The requested complete acceptance workflow cannot be truthfully wired yet:

1. U2 source is incomplete/OPEN; final mandatory acceptance is not eligible.
2. The approved Node 26.13.0 executable/support identities in `commands.json`
   are not available on a fresh GitHub-hosted runner. No download/substitution
   is authorized. Ordinary Node 22 is never used for U2 tests.
3. Existing native build inputs reference retained workspace paths and source
   receipts. The historical A29 runner is not a complete current acceptance
   entry point.
4. Kernel/mapping/COW/provider provenance and the existing Replit-only
   qualification boundary remain unresolved for external hosted execution.

The manual workflow records these blockers and **fails readiness** without
launching Guardian/Owner, opening SQLite or running qualification. It does not
contain an invented acceptance driver, issue closure or make a successful check
stand in for Owner acceptance. Its current name accurately says “Readiness.”
It must be extended only after real prerequisites and the accepted complete
command exist. Native Component selection likewise reports BLOCKED rather than
running substitute tests. Scheduled ordinary regression explicitly reports
excluded native coverage; a green ordinary run is not full P2.12 coverage.

## Evidence, failure triage and security

- Per-command exit status, elapsed time, redacted original stdout/stderr,
  log hashes, selected commands/paths and original failures are retained.
- No retries. Timeouts terminate the command process group and remain failures.
- Failure classification now uses the nine categories in `test-failure-triage`
  with explicit confidence/disposition. Deterministic suggestions are not proven
  diagnoses. Timeout flags, HTTP 500 and intermittency never establish a race.
  No application expectation, assertion or acceptance requirement is changed.
- At initial CI preparation no `test-failure-triage` skill was installed. A later
  explicit Owner directive added it as the seventh canonical skill, with exact
  generated mirror and deterministic packets in the existing evidence export.
  Original first-run receipts remain unchanged; reviewed labels never erase them.
- The existing evidence action exports `triage-packet.json` and `triage-report.md`
  with fingerprints, original labels, facts/hypotheses and source/run bindings.
  A derivation error produces `triage-error.json`, fails explicitly and still
  exports the original allowlisted evidence. No new workflow or service is added.
- Existing runner-native reports remain in the captured original logs. Only the
  explicit evidence directory is uploaded, not broad application report trees,
  databases, private records, `.env`, credentials or arbitrary build outputs.
  No native binaries exist to upload because native build/qualification is blocked.
- Artifacts: seven days, SHA-256 manifest, no hidden-file upload; each command
  log capped at 32 MiB with explicit Evidence Failure if exceeded.
- Workflow permission is only `contents: read`. Checkout does not persist
  credentials. No secret references, deployment permissions, PR triggers,
  privileged events, paid/larger runners, publication or repository settings.
- Third-party Actions are pinned to verified commit identities. Their manifests
  were inspected through authenticated read-only GitHub APIs. This is not a
  claim of a complete audit of their bundled implementation.
- Standard `ubuntu-24.04` runners and pnpm-store caching only. No database/evidence
  cache. Node-based Actions themselves use their own Node 20 action runtime;
  application check tooling is separately pinned to observed Node 22.23.5.

## Cost model (estimate, not an observed bill)

GitHub's published standard Linux x64 rate is **$0.006/minute**:
https://docs.github.com/en/billing/reference/actions-runner-pricing

- Fast + Component + Integration timeout ceiling: **85 runner-minutes/push**,
  approximately **$0.51/push** before included usage.
- Weekly regression ceiling: **60 minutes**, approximately **$0.36/run**.
- Manual U2 readiness ceiling: **5 minutes**, approximately **$0.03/run**.
- Illustrative 100 pushes + five regressions + one readiness run at every timeout:
  8,805 minutes, approximately **$52.83** compute before allowance/storage.
- Normal estimates (unmeasured): Fast 5–12, Component 2–10, Integration 10–30
  minutes for relevant changes. Docs-only selections still incur setup cost.
- Account allowance/billing limits were not queried or changed. Artifact storage
  charges depend on actual generated size and allowance; seven-day retention
  bounds time, not a dollar guarantee. No paid runner/service is enabled here.

## First controlled activation

1. Review this diff and the entire outgoing source history. Existing remote
   branches are far behind; do not push the whole baseline merely to test CI.
2. Obtain explicit commit/push and, if needed, default-branch integration
   authorization. This task performs neither and does not change branches.
3. Approve the initial development push as activation of Fast, Component and
   Integration together, within their 85-minute combined ceiling. If only Fast
   may run initially, separately authorize a staged trigger change before pushing.
   The new workflows do not yet exist on GitHub, so do not assume they can be
   individually disabled there in advance. Push **will activate CI**; a push
   dry-run will not validate execution.
4. After approved source synchronization, verify exact remote SHA/files and
   inspect the first Fast run's install, metadata, types, lint and architecture
   results. Keep all initial failures. Then enable/observe Component and Integration.
5. Only after separate approval puts the workflow definitions on the default
   branch can manual dispatch/schedules be relied on. No Main merge/promotion
   is inferred from this document.
6. Keep U2 qualification disabled as acceptance until the exact prerequisites
   above are resolved. A readiness failure is expected and must not be waived.

## Not covered by hosted ordinary CI

Real Android/iOS background/location lifecycle, device sensors and native map
SDK behavior; live Clerk/auth, billing, R2, maps and voice/provider suites;
Task #8/Health lab-specific qualification; full current U2 physical/native
acceptance. These need their existing authorized environment/fixtures. Do not
inject production secrets or weaken a contract to run them here.
