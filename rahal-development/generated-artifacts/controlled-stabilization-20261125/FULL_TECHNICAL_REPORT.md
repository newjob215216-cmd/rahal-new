# Controlled RAHAL stabilization — source and publication checkpoint

## Overall result

Local historical correction and provenance: VERIFIED.
New hosted historical-typecheck registration and tooling coverage: SOURCE
CHANGED, locally verified.
Complete development synchronization and matching new hosted CI: BLOCKED by
the Agent workspace staging safeguard. No overall stabilization PASS or unit
closure is claimed.

## Phase 1 — adaptive live baseline

Workspace: `/home/runner/workspace`, existing Owner-designated Main Version;
no alternate workspace, branch, task or agent created. Git identity is distinct
from the Replit UI identity.

- Branch: `chore/dev-workspace-auth-hardening`
- HEAD: `9f75dc6a4a3640f408008e3f8a0d2e1131833273`
- Parent: `e6002e950e4198171741820c1535d6b6e2f4fd0a`
- Tree: `991bcdc0c128af8ad2e753937368992880ec69f7`
- Verified GitHub Development: `ca863a77b33cbdf04ba959b431bec1eac64391d3`
- Verified GitHub Main: `f53eabb3c6a552b603d9d169a146281a765d2f86`
- Origin: `https://github.replit.internal/newjob215216-cmd/rahal.git`

Initial staged diff and working tree were clean; no untracked source files.
Baseline source manifests, graph, refs, complete outgoing diff, before-images
and index identity were captured before repository edits. The latest
provenance documents and approved fixture match the previously delivered ZIP
bytes exactly. No legitimate descendant was replaced with historical source.

`e6002e950e4198171741820c1535d6b6e2f4fd0a` exists, is the direct parent of
HEAD and is not yet published to Development. GitHub Development is a verified
ancestor of HEAD, with three outgoing commits, no behind commits:

1. `53614a1da17d39da4a08932929c8499043fb9c61`
   parent `ca863a77b33cbdf04ba959b431bec1eac64391d3`
   — Add support submission documentation.
   Adds existing Owner workspace `SUPPORT_SUBMISSION.md` (zero bytes); preserved,
   not created, expanded or submitted by this batch.
2. `e6002e950e4198171741820c1535d6b6e2f4fd0a`
   parent `53614a1da17d39da4a08932929c8499043fb9c61`
   — Remove unused import in phase 1 harness test.
   Despite the subject, its actual diff removes only the approved annotation,
   not the pg import.
3. `9f75dc6a4a3640f408008e3f8a0d2e1131833273`
   parent `e6002e950e4198171741820c1535d6b6e2f4fd0a`
   — Update historical health documentation and add provenance data.
   Exactly the two delivered provenance paths.

Combined committed outgoing scope: four paths, +92/-17. Full per-commit
numstat, parents and complete unified diff are attached, not just a hash list.

## Phases 2–3 — historical closure and provenance

Original fixture:
`d674ae486065b363aefa02b4e6b210611608d3394bfb8947df2282c93d2bf83a`

Approved maintained descendant:
`503f5407e31a263b0df5784efad6e8cbfcc6a9181c693c5872ae19e4d1752006`

The only source delta is the approved annotation-line removal. Both current
fixture and provenance match the previous verified delivery. Original archives,
before-images and failed receipts are retained with their original identities.
No original failure was relabeled. No duplicate source edit was made.

The reused raw no-emit compiler receipt reports TypeScript 5.9.3, two historical
roots, zero diagnostics. The script, config, dependency lock and declaration
context are unchanged. That successful check was not needlessly repeated.
The reused exact-byte and Git-blob comparison also proves comment-free
ES2022/ESNext emitted JavaScript equality:
`b89074368047727cb22bd9b6ca258630513d87c3eee1e489549b6f19189380ef`.

New static resolution evidence confirms the unchanged production compiler
policy: direct archived lookup does not resolve pg, then the existing API
dependency anchor resolves `@types/pg` 8.20.0 `index.d.mts`, SHA-256
`5aea76ab98173f2c230b1f78dc010da403da622c105c468ace9fe24e3b77883c`.
No pg import, connection or fixture execution occurred.

## Necessary new repair

The existing hosted Fast command registry checked current application/tests
but omitted the separately verified historical boundary. The active directive
requires all three in matching hosted evidence.

Exactly three new working-tree paths:

1. `scripts/ci/commands.json` — add existing historical no-emit command once to
   Fast, without modifying workflow YAML or native execution.
2. `scripts/ci/test_tooling.py` — regression covering manual/unknown selection,
   docs-only, CI and API changes; require current and historical checks and
   reject native qualification commands in Fast.
3. `docs/engineering/POST_PUSH_REVIEW.md` — explain required historical command,
   raw exit/log evidence and strict compile-versus-qualification boundary.

No application, Health, schema, migration, dependency or skill file changed.
Candidate manifests compare every eligible entry; only these three differ
from this batch's baseline.

## New local checks

- CI tooling: `python3 -B -m unittest discover -s scripts/ci -p 'test_*.py'`
  — PASS, 66 tests. Expected nonzero fixture/redaction-test messages are
  preserved in the original successful tooling log.
- Manifest tooling: 16 tests, PASS.
- `python3 -B scripts/ci/sync_skills.py --check` — eight exact mirrors.
- `node scripts/ci/validate.mjs` — six workflows, two composites,
  31 command references; PASS, static validation only.
- `git diff --check` — PASS.
- New pg-resolution script — PASS, static resolution only.

Raw commands/results and scripts are included. No local application suites,
dependency reinstall, network tests, service launches or qualification reruns.

## Phase 4 — publication and actual safeguard

One ordinary `git add` was attempted for exactly the three reviewed paths.
It was refused with exit 254 by the workspace `.git/index.lock` write
safeguard. The complete tool response is in STAGING_REFUSAL.txt.

No override was used, no retry, no alternate index, no lock deletion or Git
metadata edit. Index SHA-256 and staged-entry identities remain unchanged.
No commit was attempted because no approved candidate was staged.

Independent authenticated GitHub repository GET succeeds and reports
`permissions.push=true`; repository is enabled and not archived. Git ls-remote
and GitHub ref API agree on Development/Main. This is not an authentication,
repository permission or proven stale-lock failure.

Official Replit documentation was consulted:
- https://docs.replit.com/features/workspace-tools/git-interface
- https://docs.replit.com/build/code/git-provider-proxy
- https://docs.replit.com/build/code/security

Ordinary Shell/proxy Git and the native Git Pane are supported paths. The
native Pane is documented but no callable Pane staging/commit control is
exposed in this Agent surface. No remote API commit/ref-rewrite substitute was
used. No broad credential grant, secret exposure or Support request.

Previously successful ordinary push does not prove local stage/commit access.
No redundant commit, partial publication, push, Actions dispatch or rerun was
performed. The complete reviewed candidate remains three unstaged files.
Safest next supported operation: publish a single reviewed commit of those
three paths when an allowed native/ordinary commit surface is available, then
review all outgoing commits and execute the existing preview/publish/readback
loop for the authorized development branch only. No manual file-by-file staging
request is made.

## Phase 5 — hosted evidence

No new candidate commit or push exists, so matching hosted CI for these changes
is BLOCKED / NOT RUN. Historical compilation in hosted Fast is not claimed PASS.

Previous verified run 45672123621 attempt 1 remains bound to
`ca863a77b33cbdf04ba959b431bec1eac64391d3`, not current HEAD or working source.
Its original artifacts/review and source bindings are retained in the prior ZIP:
Fast PASS, integration 361 passed, component NOT APPLICABLE, native BLOCKED.
Those results are reused only for unchanged production/test boundaries and
cannot establish completion of the new publication wave.

## Phases 6–8 — protected systems and cleanup

No hosted failure repair cycle was started, and no unchanged application suite
was rerun. Production calculations, locking, SQL, authorization, authoritative
history, six-query maintenance budget, map privacy/provider guards and all
account-deletion source remain unchanged from the prior verified hosted source.
The separate earlier deletion 56-test and mobile four-test receipts remain
historical evidence, not newly executed results.

Account deletion retains 30-day recovery and cancellation, export, retry-safe
cleanup, audit, Passport and ownership safeguards. Provider confirmation,
lawful-retention decisions and backup/restore expiry evidence remain unresolved;
complete external erasure and Task 16 completion are not claimed.

The inventory now binds all 4,736 paths, 4,735 eligible source entries, to the
current working snapshot. Byte-identical static analysis is reused; changed
source analysis is explicitly historical-only unless independently checked.
The resolved descendant no longer carries a current BROKEN/TS2578 label.
Four driver/fixture candidates were directly dispositioned: current/historical
drivers remain active or archived-required. Human-readable naming proposals
are included but not applied. Original 279 duplicate dispositions and 42
historical-driver dependencies remain attached for context.

No safe deletion or rename was established: equivalent replacement, migrated
consumers, dynamic/external invocation and qualification/evidence replacement
cannot be inferred from byte similarity or no direct import. Retain those
files. The inventory is not a claim of exhaustive manual review or measured
runtime test coverage.

## Phase 9 and remaining blockers

- U2 OPEN; U3/U4 NOT ACTIVATED. No native roadmap/gate change.
- Native qualification BLOCKED / NOT RUN; no acceptance evidence, runtime
  prerequisite or provider authority was invented.
- Automated staging/commit: OPEN — workspace operation permission/callable
  supported native commit surface required.
- Matching current hosted CI: OPEN — depends on publication of the complete
  candidate; required historical check must actually run.
- Historical cleanup: evidence-backed retention; unproved equivalence or
  unclear consumers remain NEEDS_INVESTIGATION, not deletion permission.
- External account erasure: OPEN — actual provider/legal/backup records needed.

All protected tracked source and Git history remain preserved. No deployment,
migration, live database/R2 operation, API restart, Main push or Main promotion.
This is verified local progress with an explicit publication blocker, not full
project completion or U2 closure.
