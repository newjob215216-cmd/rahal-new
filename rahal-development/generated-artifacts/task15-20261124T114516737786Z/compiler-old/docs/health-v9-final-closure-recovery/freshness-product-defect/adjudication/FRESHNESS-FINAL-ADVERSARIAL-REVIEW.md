# Final adversarial adjudication

No tests or native scenarios executed. Every case remains OPEN. Source citations and candidate/active distinctions are in `FRESHNESS-FINAL-DESIGN-ADJUDICATION.md` and the incorporated parent analysis.

| # | Attack | Required future assertion; present gap |
|---|---|---|
| 1 | Mileage mutation | Changed exact mileage after C0 rejects before lookup/write; active H lacks comparison. |
| 2 | Maintenance mutation | Include all-record summaries, selected anchors and outside-display-limit records; complete child/insertion protection unproved. |
| 3 | Evidence mutation | Verification/time/mileage changes reject even if score equal; unconsumed OCR/files gain no authority. |
| 4 | History mutation | Correction/tombstone/top-200 predicate changes covered, not only returned rows. |
| 5 | Applicability/configuration mutation | Saved configuration and active catalog membership protected; query views cannot substitute configuration. |
| 6 | Ownership epoch mutation | E0/start fidelity independently validated with bytes/current epoch. |
| 7 | Access loss | Entitlement/capacity and clock expiry deny delivery appropriately; locked rows cannot freeze time. |
| 8 | Deletion | No output for deleted/inaccessible target; root protection through decision. |
| 9 | Transfer A→B | Old owner cannot reuse/insert result. Real transfer lock order required. |
| 10 | Transfer A→B→A | New epoch rejects old capture despite same owner string/score. |
| 11 | Generic revision mutation | Unchanged canonical material is not invalidated merely by revision; availability conflict is separate. |
| 12 | Multiple simultaneous mutations | No hybrid C0/C* assembled across independent source commits. |
| 13 | Partial reconstruction | Omitted conflict/summary/history/metadata dependency denies admission, not silent default. |
| 14 | False equality | Exact bytes/source origins/order/null/absence retained; digest or score alone cannot prove equality. |
| 15 | Stale transaction snapshot | Final phase explicitly establishes current-read isolation; plain BEGIN/comment insufficient. |
| 16 | Implicit FK/index acquisition | Bound FK/unique/initialization waits and prove writer-victim behavior, not only explicit NOWAIT. |
| 17 | Unique-key arbitration | Correct approved semantic identity scope; no pre-admission contention/reuse path. |
| 18 | Writer after C* read | Attempt insert/update/reparent after final read; protected writer cannot commit material mutation before boundary, or Health fails. |
| 19 | Provider REINDEX | Before/after relation preclaims and during loader/output; fail bounded, no universal fence claim. |
| 20 | Lock timeout | Retain SQLSTATE, acknowledged rollback if possible; no arbitrary bound or retry. |
| 21 | NOWAIT conflict | Immediate explicit conflict rejection; account separately for remaining implicit waits. |
| 22 | Connection failure | Before begin/during read/write/rollback/commit; terminal knowledge must match actual ACK evidence. |
| 23 | Commit ACK loss | UNKNOWN even if server may have committed; no replay, success or assumed rollback. |
| 24 | Late callback | Candidate executor:220–277,304–336 invalidates/poisons capabilities and discards late acquisition. Prove late query/result/commit callbacks cannot dispatch new work, publish success or restore a destroyed lease; no integration proof yet. |
| 25 | Duplicate semantic identity | Independent sessions must not create partial/multiple semantic winners; no legacy canonical bridge. |
| 26 | Winner lookup race | Every initial/conflict/final reread remains under current admission and complete protection. |
| 27 | Category insert race | One transaction and complete expected category set; injected failure rolls back snapshot/categories when rollback acknowledged. |
| 28 | LIVE_ONLY | Freshness rejection is failure, never LIVE_ONLY fallback. Valid earlier same-bucket winner is a separate positive control. |
| 29 | UNKNOWN terminal | Preserve unknown state across cleanup/delivery; 503 is not rollback evidence. |

Future focused test proposal, **not permission to add/run**: a new `artifacts/api-server/src/test/health-freshness-admission.test.ts` for producer/copy/byte/scope controls; `health-freshness-persistence.integration.test.ts` for actual operation schedules and atomicity; `health-freshness-terminal.test.ts` for executor/late-callback/ACK outcomes. Do not modify protected `healthEngine.test.ts`. Exact imports/fixtures and executable commands belong to the later approved diff, not this withheld package.

Native cases must use the actual approved operation, independent writer session and independent output/terminal observation, with barriers at capture completion, last C* read, first lookup, first output, category insertion and commit send/ACK. Include positive unchanged-input, revision-only, unrelated-bike, valid same-instant STORED and admitted LIVE_ONLY controls. None may bootstrap authorization to connect or resume qualification now.

```text
Health V9 = OPEN
Freshness defect = OPEN
Population = STOPPED
Catalog = NOT STARTED
Final adversarial = NOT STARTED
H5 = NOT STARTED
Provider selection = NOT FINAL
Provisioning = NOT AUTHORIZED
DESIGN INSUFFICIENT — MORE DESIGN REQUIRED
```
