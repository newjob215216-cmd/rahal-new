---
name: gate-slicer
description: Map a large authorized RAHAL gate into connected work groups and dependencies without replacing continuous implementation with planning-only checkpoints.
---

# Gate work grouping

Use `docs/engineering/U2_WORK_BREAKDOWN_TEMPLATE.md` for requirement-to-source
mapping and `TASK_CARD_TEMPLATE.md` only where a work card adds useful evidence.
These are not authorization to create task agents, branches or worktrees.

1. Read actual gate requirements and current source before listing gaps.
2. Map each requirement to its real production caller, implementation gap,
   exact evidence, shared invariant and local/external dependency.
3. Group coherent implementation with its actual caller wiring. A helper
   without required production integration is not a complete work item.
4. Sequence shared state machines, ABI contracts and overlapping paths.
   Parallel work requires proven disjoint ownership and delegation permission.
5. Define bounded source changes, authorized changed-path checks and the
   mandatory final acceptance point. Do not rerun unchanged historical suites.
6. Keep external provider/runtime/Oracle dependencies separate and continue
   independent authorized local construction.

For a planning request return the dependency map without edits. For an
implementation request use the map internally and keep implementing the active
unit; do not stop at a plan. Never start a later unit before predecessor closure.
