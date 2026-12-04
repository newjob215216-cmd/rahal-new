# Separate source-review prerequisites

This report is the review packet and static conformance evidence, **not a claim that the separate completion/source review has approved native execution**.

| Required proof | Preparation evidence |
|---|---|
| Fixture-only changes | Exact additions confined to new qualification package and reports/evidence |
| No production/protected Health change | Full entry/exit protected hash comparison and Health subset |
| No semantic change | Actual router/executor/hash binding, no wrapper replacement or hook |
| No identity change | Literal supplied actor IDs; canonical production helper; original receipt prefixes and optional-no-ID branches |
| No retry/recovery | One-attempt ledger/holder, no second release/reset/fallback |
| No timing hacks | No timers/sleeps/yielding barriers; waits require native witness |
| No driver-private dependency | Public pool/client status/events and PostgreSQL catalogs only |
| No historical mutation | Phase 15–23 and retained fixture hash comparisons |

Static syntax checks, pure preparation tests and in-memory bundle compilation are permitted non-native checks. They prove parsability/preparation consistency, not DB behavior, route success, sound native schedules or qualification PASS.

The separate source review must inspect: private-loader sequencing, real route/auth middleware preservation, native-primitive labeling, result/lock/accounting completeness, active error ownership and every proposed future seed/compatibility/actor schedule. Do not infer approval from this checklist.

Before any native work: complete that review, approve exact private bootstrap/data plan, adjudicate unresolved prerequisites and obtain separately enumerated native execution permission. Source review approval alone would still not authorize execution.

No review recommendation may quietly weaken IC-09, F2 or the full matrix. If a review identifies missing capability, stop before native execution and request exact further preparation scope.
