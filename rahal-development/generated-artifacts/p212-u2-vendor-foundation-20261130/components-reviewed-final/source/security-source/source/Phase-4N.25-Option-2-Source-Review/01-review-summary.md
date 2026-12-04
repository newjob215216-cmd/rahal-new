# Adversarial review summary

**BLOCKED — FIXTURE PREPARATION DEFECT**

D1 remains INCOMPLETE. Native qualification NOT AUTHORIZED. This is review only; no defect is repaired.

All ten actual Phase 24 fixture files and eight reports were inspected, with production app/middleware/router/executor and retained accounting/observer references. Compilation success and the prior 50 pure descriptor checks are not qualification evidence.

## Findings

| Finding | Severity | Source evidence and consequence |
|---|---|---|
| F-01: production middleware bypass | HIGH — FAIL against boundary requirement | bind-production.ts:25–34 constructs a reduced app; production app.ts:152–160,181–219 installs parsing/auth/rate/access middleware. Missing garageAccessMiddleware specifically removes a real owner-lock/access precheck before legacy creation |
| F-02: outcome/identity accounting underspecified | HIGH | evidence.cjs:17–36 accepts arbitrary event data; required caller knowledge, DB truth, disposition and pool ownership have no separate validated fields or reconciliation. Actor label is not proof of real operation/command identity |
| F-03: PI preparation not an executable/validated case oracle | HIGH | plan.cjs:42–79 validates strings/counts but not holder/waiter role, real request/hash/key derivation or stage-to-route evidence; no required native-primitive proof status. All cases require more preparation |
| F-04: retained response changed by primitive | HIGH | primitive-holder.cjs:47 uses actor.response ?? {}; explicit JSON null becomes {}, invalidating required null-response coverage |
| F-05: common callback cells and domain accounting incomplete | HIGH | plan.cjs:22–26,82–85 copies one common list to all callbacks; native-observer.cjs:39–45 covers receipts/owner-state/motorcycles only, not ride/service/Y/mileage effects |
| F-06: single-lease accounting helper reused for multi-actor scope | MEDIUM | pool-accounting.cjs:11 returns retained accounting; its current():39–42 asserts one active lease. No per-actor correlation adapter is provided |
| F-07: case-ID validation is not closed | MEDIUM | plan.cjs:44 uses inherited property lookup pi[s.caseId], unlike callback own-property validation. A fully shaped “toString” input can pass that check |

These are fixture/source-review findings, not claims of production defects or observed native failures. The absent automatic campaign launcher is intentional and is **not** itself a defect.

RELEASE/F2 workarounds were not found. Frozen production source/Health/identity/executor semantics are unchanged. However, fixture equivalence and complete evidence accounting cannot be approved merely because source files were not modified.

Next action requires separate authorization to correct the fixture preparation, followed by review. No correction or native run is authorized here.
