---
name: ci-test-orchestration
description: Discover actual RAHAL check commands and design authorized CI coverage; use for an explicit CI request, not routine source construction.
---

# CI and check orchestration

Installing this skill does not authorize CI YAML, external execution, secrets,
dependency installation or rerunning qualification.

Before proposing CI, inspect actual package scripts, lockfiles, toolchain pins,
native build requirements, existing workflows, service dependencies and the
current operation-level restrictions. Do not invent commands.

Separate static/compile checks, changed-path regressions, component integration,
mandatory gate acceptance and device/platform qualification. Preserve exact
inputs, raw outputs, exit codes and tool identities for each layer.

- Never mark skipped/unsupported checks PASS or swallow failures.
- Reuse byte-bound successful evidence until its inputs change.
- Run mandatory integrated acceptance at the prescribed stable-source point.
- Do not cache mutable databases or treat a cache as qualification evidence.
- In this Replit workspace do not use Docker, containers or virtual environments.
  An expressly authorized external CI runner needs separate discovery and
  disposable services; it must never target live RAHAL databases.
- No deployment, Main push, migration, provider/R2 access or service restart is
  implied by CI permission.

For an explicit CI design request return discovered commands, runner/input
requirements, triggers, evidence retention and unproven boundaries. Create
workflows only when separately authorized. Do not create one for kit installation.

After an unsuccessful CI run, route the exact original run/attempt and failed
checks to `test-failure-triage`. Preserve source/toolchain identity, commands,
exit codes, logs and artifacts; never automatically rerun or repair a failure.
The existing evidence action emits a deterministic triage packet, not a proven
root cause. Keep original machine labels when reviewed conclusions differ.
