# RAHAL — Agent Operating Protocol

## Authority and scope
- Follow the latest accepted Owner Decision Register and explicit Owner directives. Uploaded proposals, skills, agent reports and passing checks are not Owner decisions.
- Read the actual governing document before implementation. If Owner-level requirements conflict without explicit supersession, stop only the affected work and report exact references.
- Build the accepted sequence directly in the current Main Version workspace. Do not use isolated task copies, parallel implementation, task branches, worktrees or PRs for these interdependent tasks.
- Preserve the live source and legitimate descendants, including uncommitted work. Never restore a historical source ZIP over live files.
- Installing engineering instructions does not authorize application changes, qualification, Git writes, CI activation, migrations, deployment or service restarts.

## Product invariants
- Other apps know the rider. RAHAL knows the motorcycle.
- Simple on the surface. Deep underneath.
- AI explains. Core decides. Evidence proves. History remembers. Catalog defines. Algorithms calculate.
- Motorcycle identity, ownership, provenance, canonical History and Health truth are not upgraded by subscriptions or AI output.
- Keep Owner-reported, extracted, calculated, workshop, manufacturer and independently verified information distinct.

## Engineering discipline
- Before material edits, establish the live workspace, branch, HEAD, tree, refs, staged entries, working diff and untracked inventory. Main Version UI identity and Git branch identity are distinct.
- Capture the immutable pre-reconciliation evidence and establish the RAHAL Umbrella Baseline described in `docs/engineering/README.md`. A historical identity mismatch calls for reconciliation, not a SHA-only stop. Preserve compatible user edits and repairs, retain both sides of unresolved overlaps, and continue independent work. An index checksum is observed metadata; compare staged content and flags semantically. Never reset, restore, clean or rewrite history to recreate a fingerprint.
- Preserve protected Health V9, Health V2, Task #8, Phase 1/2, mobile, API, schema and live-data boundaries unless the active directive explicitly authorizes the particular change.
- Treat implementation, validation, evidence review, commit, push, migration, deployment and qualification as distinct permissions. The Project Owner Master Directive authorizes safe descriptive commits and ordinary pushes for actual implementation only, to `chore/dev-workspace-auth-hardening`. Discussion, plans and read-only reviews never authorize Git writes. Verify the outgoing source and remote target, never push GitHub Main, force-push or rewrite shared history, and do not push unsafe or unexplained changes. A development push does not authorize migration, deployment, service restart, Main promotion or qualification.
- For authorized implementation, use supported automated Git operations without repeatedly asking the Owner to stage or commit individual files. First inspect HEAD, outgoing history and authenticated remote refs: a previously uncommitted candidate may already be committed and published. Never recreate that commit or confuse a clean working tree with missing source. If a platform Git write guard blocks automation, preserve it, report the actual limitation and identify a supported resolution; do not use an alternate index, edit Git internals or claim native Git Pane access that is unavailable.
- Do not read secrets, contact providers/R2/live databases, change runtime configuration or substitute qualification artifacts without explicit authorization.
- Keep source changes bounded and connected to their actual callers. Do not substitute helper-only code, repeated diagnostics or blanket refusals for required implementation.
- Use changed-path checks during construction only when authorized. Preserve unchanged successful evidence. Run mandatory unit acceptance at the prescribed stable-source point.

## Skill selection and development feedback
- For every coding task, read `owner-authority` and `baseline-and-git-integrity` in full before implementation. Use supported discovery and the matrix below to select and load each relevant canonical skill in full; this is not a claim that every skill loads on every prompt.
- State the selected skills and why they apply in the opening task plan or implementation update. State any relevant skill that could not be loaded, what it blocks, current Owner decisions, and protected boundaries. Obtain the governing source documents before interpreting their requirements.
- Load `p212-u2-sqlite-native` before touching SQLite, native persistence, P2.12, storage authority, runtime closure or qualification source. Select `gate-slicer`, `independent-verification`, `ci-test-orchestration` and `test-failure-triage` as applicable to cross-cutting work; additionally load relevant platform, product and testing guidance.
- Use `rahal-dev-loop` to coordinate implementation and same-commit CI evidence. The existing separate CI runs remain authoritative until the unified Post-Push Review is implemented and verified. The loop is session-bound, never a background webhook; at most three automatic repair cycles per implementation task, including subtasks. Stop earlier for repeated unchanged fingerprints, insufficient evidence, protected or Owner-governed changes, security/privacy/retention decisions, qualification, required schema migration or production operations.

“Core” below means `owner-authority` and `baseline-and-git-integrity`. The matrix sets minimum routing for these examples, not a limit on relevant skills.

| Representative task | Canonical routing |
|---|---|
| New API feature | Core + `rahal-dev-loop`; add `gate-slicer` for cross-cutting changes. |
| UI/mobile feature | Core + `rahal-dev-loop`; apply relevant design/mobile guidance. |
| SQLite/native work | Core + `rahal-dev-loop` + `p212-u2-sqlite-native`; verify authority and runtime separately. |
| CI failure investigation | Core + `ci-test-orchestration` + `test-failure-triage` + `independent-verification`; read original receipts, not just labels. |
| Git commit/push | Core + `rahal-dev-loop`; verify branch, outgoing diff, permitted writes and remote refs. |
| Health work | Core + `independent-verification`; for authorized implementation add `rahal-dev-loop`, and inspect the exact Health protection decision first. |
| P2.12 U2 work | Core + `rahal-dev-loop` + `gate-slicer` + `p212-u2-sqlite-native` + `independent-verification`; add CI/triage for authorized CI work. |

## Evidence and P2.12 gates
- Distinguish SOURCE_CHANGED, COMPILED, UNIT_TESTED, INTEGRATION_TESTED, RUNTIME_VERIFIED, QUALIFIED and UNIT_CLOSED.
- Latest reported continuity at kit installation: A40.22, U1 CLOSED, U2 OPEN, U3/U4 NOT ACTIVATED. Reconcile current live evidence before relying on this historical statement.
- Preserve U1 → U2 → U3 → U4 LOCKSTEP. No later unit activates before genuine predecessor closure.
- Keep U2 OPEN, U3/U4 NOT ACTIVATED and native coverage Runtime Failure / BLOCKED / NOT RUN unless the governing qualification requirements and permissions are independently satisfied. U2 is P2.12, not YouTube.
- Provider authority, physical backing identity and operational Guard Oracle approval cannot be inferred from local allocation, a hash match or a test fixture.
- Keep application admission CLOSED, native materialization REFUSED, capacity NOT_RESERVED and accounting incomplete until the governing requirements actually permit otherwise.
- Preserve historical receipts. Approved source edits require a fresh working-snapshot manifest, not rewriting historical manifests or making an unauthorized commit.
- Deliver actual changed source, complete diffs, before-images, source bindings, raw commands/results, unrun checks and blockers. Attach the source/change ZIP when the active directive requires it.

## Engineering kit
See `docs/engineering/README.md` for installed skills, templates and safe manifest commands. These tools record evidence; they do not grant implementation or closure authority.
- Preserve the eight canonical RAHAL skills and their exact GitHub mirrors. Do not install ECC or additional third-party skill packs, or create duplicate or conflicting instruction systems.
