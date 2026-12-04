FIXTURE PREPARATION ONLY · NO NATIVE QUALIFICATION · NO ACTIVATION

# Adversarial fixture safeguards

| False-positive risk | Implemented protection / explicit limit |
|---|---|
| Different borrower hides old unsafe client | F1/lost-ACK require original remove event, independently absent old backend, distinct borrower identity/PID and successful native query |
| Release event mistaken for handoff | Ledger labels it NOT_HANDOFF_PROOF; subscriber-failure result stays unresolved |
| Internal Promise signal inferred from fatality | Only native operation, external callback and terminal observations recorded; internal notification is not claimed |
| F1 SQL already settled before error event | External callback gate remains pending; separate SQL and callback timestamps; no claim of SQL-pending-at-error unless evidence establishes it |
| Native wait not actually reached | Independent ungranted advisory-lock witness mandatory; one-shot failure stops without retry |
| ACK loss simulated by fabricated backend messages | Real C/E-to-Z suffix retained, hashed and forwarded once or dropped; no fake backend responses |
| Server COMMIT confused with caller confirmation | Independent marker visibility and actual executor outcome recorded separately |
| Drop intent mistaken for connection loss | Socket-close records and actual client error/removal required for prepared lost-ACK case |
| Retry repairs the counterexample | One case per fixture, one ACK decision, no callback replay or timeout; transaction/callback counts retained |
| Release API secretly repaired | Public listener only; no compensating release or private mutation; unresolved case stops |
| Static success mistaken for native proof | Self-check and bundle results explicitly fixture-only; no native run occurred |
| Fixture accesses production DB | Exact private identity verification and binding URL equality before case dispatch; no secret discovery or default endpoint fallback |

Readiness limitations: one-shot native lock observation may miss the wait and yield BLOCKED; pending operations have no invented deadlines; a fatal frame without complete expected suffix may leave a controller wait unresolved. These do not become PASS. The future launcher must capture journal/ledger and private teardown state on interruption without relabeling teardown as request completion.

No lower-layer, vendor or production change was required. Exact F2 and after-removal synchronous exceptions remain BLOCKED/excluded. Fixture checks assess capability logic only, not the native safety of any case.
