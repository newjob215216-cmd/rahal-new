# Observed execution capabilities

## Platform-backed task agents
Official Replit documentation was queried on 2026-11-28:
- https://docs.replit.com/learn/build-in-parallel
- https://docs.replit.com/core-concepts/agent/task-system
- https://docs.replit.com/features/agent/task-lifecycle

The documentation describes isolated task project copies/sandboxes, manual review, and applying results to Main as a separate operation. The available project-task interface supports proposing these tasks, not accepting or selecting their executor on the user's behalf. Four isolated execution candidates were proposed. None was accepted or started by this coordinator.

Documentation establishes the supported platform feature, not a measured identity for an as-yet unstarted task. Each executor must independently verify its isolation and no-commit boundary before editing. Automatic checkpoint behavior is not represented as agent-authorized Git writes. If the required isolation or no-commit boundary cannot be established, the executor must stop edits and report the limitation.

## Local subagents
The inspected local delegation interface exposes a general subagent callback with name, instructions and relevant files/skills. It provides no documented independent-workspace, branch or filesystem isolation option. Therefore all four local subagents were explicitly restricted to read-only text-return audits, with no tests, source edits or output files. Their reports are audit observations, not independently accepted gate evidence. No local writer subagent was started.

## Fallback
Do not create Git worktrees, branches, alternate indexes or other isolation workarounds. If isolated concurrent task execution is unavailable, execute source-changing tasks sequentially only in separately verified isolated project copies. Do not fall back to Main. Do not apply returned task results.

## Permission distinction
The latest Owner dispatch authorizes the bounded isolated engineering work. The remaining user action is choosing isolated task execution through the platform's task cards, not a request to reapprove architecture or weaken the dispatch. Source execution has not started in this coordination turn.

## Audit-report qualification
The R4-B auditor's statement that tests were prohibited describes its read-only audit assignment, not the subsequent source-execution permissions in the Owner dispatch. The dispatch permits the specified pure/native-helper/approved isolated-fixture tests after source construction. It still forbids positive production inspection sessions and Guardian/Owner launches.
