# RAHAL — Agent Operating Rules

## Authority and scope
- Follow the latest accepted Owner Decision Register and explicit Owner directives. Uploaded proposals, skills, agent reports and passing checks are not Owner decisions.
- Read the actual governing document before implementation. If Owner-level requirements conflict without explicit supersession, stop only the affected work and report exact references.
- Develop authorized work directly in the current Main Version workspace. Do not create task branches, worktrees, Agent Tasks or PRs unless the Owner expressly requests a workflow change.
- Preserve the live source and legitimate descendants, including uncommitted work. Never restore a historical source ZIP over live files.
- Installing engineering instructions does not authorize application changes, qualification, Git writes, CI activation, migrations, deployment or service restarts.

## Product invariants
- Other apps know the rider. RAHAL knows the motorcycle.
- Simple on the surface. Deep underneath.
- AI explains. Core decides. Evidence proves. History remembers. Catalog defines. Algorithms calculate.
- Motorcycle identity, ownership, provenance, canonical History and Health truth are not upgraded by subscriptions or AI output.
- Keep Owner-reported, extracted, calculated, workshop, manufacturer and independently verified information distinct.

## Engineering discipline
- Establish live workspace, branch, HEAD, tree, index and working-tree identity before material work. Main Version UI identity and Git branch identity are distinct; do not infer one from the other.
- Preserve protected Health V9, Health V2, Task #8, Phase 1/2, mobile, API, schema and live-data boundaries unless the active directive explicitly authorizes the particular change.
- No commit, push, merge, reset, restore, rebase, cherry-pick, clean, Main promotion, migration, deployment or API restart without separate explicit authorization.
- Do not read secrets, contact providers/R2/live databases, change runtime configuration or substitute qualification artifacts without explicit authorization.
- Keep source changes bounded and connected to their actual callers. Do not substitute helper-only code, repeated diagnostics or blanket refusals for required implementation.
- Use changed-path checks during construction only when authorized. Preserve unchanged successful evidence. Run mandatory unit acceptance at the prescribed stable-source point.

## Evidence and P2.12 gates
- Distinguish SOURCE_CHANGED, COMPILED, UNIT_TESTED, INTEGRATION_TESTED, RUNTIME_VERIFIED, QUALIFIED and UNIT_CLOSED.
- Latest reported continuity at kit installation: A40.22, U1 CLOSED, U2 OPEN, U3/U4 NOT ACTIVATED. Reconcile current live evidence before relying on this historical statement.
- Preserve U1 → U2 → U3 → U4 LOCKSTEP. No later unit activates before genuine predecessor closure.
- Provider authority, physical backing identity and operational Guard Oracle approval cannot be inferred from local allocation, a hash match or a test fixture.
- Keep application admission CLOSED, native materialization REFUSED, capacity NOT_RESERVED and accounting incomplete until the governing requirements actually permit otherwise.
- Preserve historical receipts. Approved source edits require a fresh working-snapshot manifest, not rewriting historical manifests or making an unauthorized commit.
- Deliver actual changed source, complete diffs, before-images, source bindings, raw commands/results, unrun checks and blockers. Attach the source/change ZIP when the active directive requires it.

## Engineering kit
See `docs/engineering/README.md` for installed skills, templates and safe manifest commands. These tools record evidence; they do not grant implementation or closure authority.
