# Offline Health contract gaps — no decisions selected

Authority: the current uploaded Offline Health audit brief. A recovered local-first principle is not approval of a numerical offline calculator, snapshot uploader, retry strategy or cached-authorization lease. Original Health-specific planning authority is not fully recovered.

Health V9 OPEN; engineering IN_PROGRESS; G11/G49 CLOSED in their retained scopes; G22/G23 OPEN; AP01 BLOCKED; implementation/execution UNAUTHORIZED; population NOT STARTED. R1–R7 remain unresolved. No overall offline qualification is claimed.

## 1. Classification boundaries

- **SOURCE-ESTABLISHED:** a source fact or retained documented core constraint; not runtime correctness.
- **CURRENTLY-IMPLEMENTED:** an existing code path, with its limits.
- **MISSING-CONTRACT:** no recovered complete product rule for the question.
- **OWNER-DECISION-REQUIRED:** product alternatives need the owner; none is chosen.
- **RUNTIME-EVIDENCE-REQUIRED:** future measurements/receipts need separate execution authorization.

The main audit supplies the A–F distinction between recovered principle, generic implementation, current Health, future proposal, owner decision and evidence. Questions below do not weaken retained core requirements (no stale canonical persistence, no implicit automatic calculation retry, fresh authorization, exact requested evaluation instant, immutable history).

## 2. Required 16-question truth model

| # / Question | Source-established or currently implemented | Missing contract / owner decision — not chosen | Future evidence |
|---|---|---|---|
| 1. What may Health show without internet? | CURRENTLY-IMPLEMENTED: previous server snapshot is hydrated stale and shown if Garage contains the bike (`context/HealthContext.tsx:193–226`; `app/health/[bikeId]/index.tsx:59–87,153–164`). | MISSING-CONTRACT / OWNER-DECISION-REQUIRED: permit which private score/category/explanatory/history fields when current authorization is unknown; whether to withhold some or all. | RUNTIME-EVIDENCE-REQUIRED: cold/warm offline start, no-cache paths, unauthorized session and device privacy. |
| 2. Is offline calculation allowed? | SOURCE-ESTABLISHED: no production client Health calculator invocation was found; server engine is `API lib/healthEngine.ts:164–182`. | OWNER-DECISION-REQUIRED: whether to authorize local computation at all, with which admitted inputs and deployment/version lineage. Local-first alone does not approve it. | Same-input/time determinism and platform time/numeric behavior, only if later approved. |
| 3. Informational or canonical? | CURRENTLY-IMPLEMENTED: cache copies a server result; no local result admission (`HealthContext:66–162`). | OWNER-DECISION-REQUIRED: informational estimate versus any proposed canonical class. Neither a local formula run nor cached server JSON proves authority. | Server/client class enforcement and non-promotion counterexamples. |
| 4. May offline outputs be persisted? | CURRENTLY-IMPLEMENTED: server response bytes persist locally; no locally calculated result producer (`HealthContext:76–95,133–149`). | OWNER-DECISION-REQUIRED: permitted durable local-result classes, retention, association and lifecycle; distinguish device persistence from server canonical storage. | Crash/restart/write/removal and class/version validation. |
| 5. May offline outputs be queued? | SOURCE-ESTABLISHED: generic outbox union has no Health kind (`lib/history-sync/src/index.ts:165–174`). | OWNER-DECISION-REQUIRED: whether any offline Health candidate/intent may queue; semantics cannot be borrowed from generic entity coalescing. | Cancellation, identity change, storage failure and ambiguous acknowledgement receipts. |
| 6. Can they become server snapshots? | SOURCE-ESTABLISHED: audited client has no local-score upload; server endpoint calculates from server loaders (`API healthIntelligence.ts:173–204`). | OWNER-DECISION-REQUIRED: whether promotion is ever allowed. Any approved design must specify fresh server admission/validation versus recomputation, without bypassing C0/C*, epoch or immutable history. No option selected. | Native persistence/freshness/terminal evidence plus device/API non-promotion cases. |
| 7. How labelled? | CURRENTLY-IMPLEMENTED: stale badge says cached/offline; score/version/calculatedAt rendered (`HealthScreen:153–164`). No local-estimate or STORED/LIVE_ONLY client distinction. | OWNER-DECISION-REQUIRED: explicit labels for cached historical/current server output, local informational output, pending/unconfirmed/unknown authority, result instant and storage disposition. | Signed-in UI and accessibility/localization checks for every class. |
| 8. Authorization uncertainty? | SOURCE-ESTABLISHED: generation is not permission; existing refresh keeps old data on 401/403/423 (`HealthContext:96–121`). | OWNER-DECISION-REQUIRED: private-data availability while offline/unknown. No invented lease, permission lifetime or cached entitlement grant. Explicit denial cannot be treated as fresh authorization. | Logout, session expiry, denied-versus-unavailable and revocation sequences. |
| 9. Transfer invalidation? | CURRENTLY-IMPLEMENTED: Garage transfer tombstone/quarantine and Passport invalidation; no Health resource epoch (`GarageContext:359–377`). | OWNER-DECISION-REQUIRED: retained display/bytes policy for former ownership and reacquisition. Engineering must distinguish account generation from server ownership epoch. | A→B→A ownership, late response, offline transfer observation and same-ID reacquisition. |
| 10. Deletion invalidation? | CURRENTLY-IMPLEMENTED: Garage removal hides ordinary Health screen; Health 404/409 nulls cache; Garage deletion invalidates Passport only (`GarageContext:738–752`; `HealthContext:96–115`). | OWNER-DECISION-REQUIRED: offline knowledge of deletion, private retention, restore/new-epoch rules and eviction versus inaccessible retention. No local resurrection of server access. | Delete→restore, soft/permanent delete, cleanup failures, retained route/navigation. |
| 11. Offline expiry? | SOURCE-ESTABLISHED: no Health TTL/expiry guard in `healthPhase9.ts:18–48` or HealthContext; app can bootstrap from cached billing on non-auth failure (`app/_layout.tsx:550–570`). | OWNER-DECISION-REQUIRED: offline display usefulness/lifetime and clock uncertainty. Do not invent numeric TTL, trust device clock or freeze subscription access at a prior instant. | Clock skew, suspension, entitlement/session expiry and R7 access timing. |
| 12. Reconnect reauthorization? | CURRENTLY-IMPLEMENTED: missing/stale screen effect, not a Health network/AppState coordinator (`HealthScreen:64–68`; `HealthContext:1–245`). | OWNER-DECISION-REQUIRED: required sequence to release private/canonical content after reconnect and treatment of pending inputs. Engineering then defines guards; no conflict-resolution design here. | Native/web reconnect, multiple screens/bikes, denial/new success order and interruption. |
| 13. C0/C* and offline work? | SOURCE-ESTABLISHED: retained future complete-canonical freshness contract; workspace calculates before its limited final access/epoch check (`API healthIntelligence:173–204`). | MISSING-CONTRACT / OWNER-DECISION-REQUIRED: local candidate lifetime/admission intent, if any. A local generation cannot stand in for protected server C*. Core no-stale-persistence/no-implicit-retry rules remain. | Accepted future C0/C* source design, R1–R7 and affected G22/G23/G24 schedules; not authorized now. |
| 14. Option B and local calculation? | SOURCE-ESTABLISHED: public cache lacks original canonical material/fingerprint/epoch (`API healthIntelligence:56–66`). Generic sync request fingerprint is unrelated (`history-sync/index.ts:203–212`). | OWNER-DECISION-REQUIRED: if local calculation is allowed, required catalog/evidence/odometer/context/version/evaluation lineage and unknown-data admissibility. No final algorithm or serializer selected. | Independent identity/equivalence oracle and missing/conflicting input cases; no historical reconstruction. |
| 15. Stale-result display? | CURRENTLY-IMPLEMENTED: hydration stale; refresh failure stale; recalc failure leaves stale flag unchanged; trends not separately labelled (`HealthContext:96–172`; `HealthScreen:206–219`). | OWNER-DECISION-REQUIRED: distinguish data age, pending inputs, current authorization uncertainty and expired delivery; define what “current” means without relabelling old evaluation time. | Every failure/status class, per-bike isolation, dates, labels and history identity. |
| 16. Useful offline without current authority claims? | A recovered local-first product principle and existing cached score/category/code presentation, not a complete approved policy. | OWNER-DECISION-REQUIRED: choose allowed useful informational operations without claiming current security/canonical authority. No selection or blanket server requirement imposed here. | Signed-in user/device scenarios against the subsequently selected contract. |

Bare client citations above are under `artifacts/rahal`; API citations under `artifacts/api-server/src`. Shared `history-sync/index.ts` means `lib/history-sync/src/index.ts`.

## 3. Engineering implementation gaps, separate from owner choices

These are future conditional engineering needs, not edits:

- An explicit Health result/cache envelope if policy requires identity, epoch, configuration lineage, calculation version, exact result time, delivery class and authorization availability. Current Health DTO intentionally withholds private fingerprint/row IDs; **do not expose these automatically** to solve a cache issue.
- Resource invalidation and response ordering independent of account cleanup, connected to observed deletion/transfer/configuration/access/evidence/mileage changes. Do not replace server canonical equivalence with generic revision.
- Separate screen history identity/reset and stale/error availability; latest-result cache and durable historical-result storage are different features.
- Denied/unknown/expired versus network-unavailable states and labels; outcomes of recalculate must not be conflated with `'saved'`.
- A reconnect/foreground coordinator only after the owner contract; incidental effect retries cannot define admission.
- Commands/pending evidence/mileage reconciliation must remain non-authoritative until acknowledged accepted server actions. Generic one-entry outbox coalescing is not an approved Health result journal.
- Validated storage envelopes and cleanup outcomes; encryption, retention and backup policy need their own security contract/evidence.
- Only if approved: a local calculation/admission design with frozen numerical semantics, source lineage and non-promotion rules. No algorithm port, shared loader change, migration or upload endpoint is selected here.

## 4. Why Passport does not answer Health policy

Passport has resource/request generations, unavailable hydrated bytes, explicit denial cleanup and network reauthorization (`lib/passportPhase10.ts:20–39`; `lib/passportCacheLifecycle.ts:192–295`; `context/PassportContext.tsx:144–161`). Health does not. That is an existing difference, not evidence that Health was historically intended to behave identically. Preserve Passport's own protections while the owner decides permitted offline Health utility/privacy.

## 5. Master-plan dependencies and execution boundary

Contract review may inform the future master plan now. No G22/G23 execution, implementation or population starts.

- Cached informational presentation: owner privacy/availability contract → client/cache/history UI design → explicit authorization → device/storage evidence. It cannot certify current server authorization.
- Any future canonical/local-to-server path: additionally depends on accepted C0/C*, Option B admission, exact-time delivery, immutable storage, R1–R7 and the relevant G22/G23/G24 receipts.
- G37: generic and dedicated replay/presentation correspondence, accepted inputs versus cached Health, clear/ownership epochs, conflicting/blocked/ambiguous commands.
- G33/G34/G35: generated contract/cache compatibility, signed-in UI and complete storage noninterference. Offline planning is not a waiver of ordinary mobile or native evidence.

No master-roadmap gate is relabelled and no owner alternative is chosen.

```text
source_changes = 0
production_changes = 0
database_operations = 0
tests_qualification = 0
fixtures = 0
runner_implementation = 0
configuration_changes = 0
commit_push_Main_deploy = 0
```

OFFLINE HEALTH = PARTIALLY IMPLEMENTED — CONTRACT INCOMPLETE
