# 06 — Provider deletion and orphan state machine

| State | Entry/evidence | Allowed next action / transition |
|---|---|---|
| PROVIDER_DELETE_REQUESTED | Durable intent before one approved deletion submission | Await result; no duplicate submission |
| PROVIDER_DELETE_CONFIRMED | Independent authoritative absence confirmation with separate session obligations satisfied or explicitly tracked | Record confirmation; finish remaining local cleanup |
| PROVIDER_DELETE_UNKNOWN | Lost response, timeout, ambiguous error or unconfirmed success response | ORPHAN_SUSPECTED and RECONCILIATION_REQUIRED; bounded readback only |
| PROVIDER_DELETE_FAILED | Definitive rejection/failure, not ambiguous transport | RECONCILIATION_REQUIRED; establish current existence; no automatic retry |
| ORPHAN_SUSPECTED | Possible residual run resource beyond controller certainty/control/deadline | Scoped independent discovery; block qualification |
| ORPHAN_CONFIRMED | Run-owned residual identity/session observed outside authorized lifecycle control/deadline | Remediation requires explicit action-specific approval |
| RECONCILIATION_REQUIRED | Unknown result or residual resource unresolved | Named recovery authority performs preapproved bounded reads |
| RECONCILIATION_CONFIRMED | Correct environment/resource and actual state independently established | If absent, confirm deletion; if present, retain orphan block and seek remediation approval |

RECONCILIATION_CONFIRMED means **state known**, not automatically “resource removed.” A successful deletion response without independent confirmation remains pending/unknown, not final success. Forbidden shortcuts include local-account absence, sign-out, elapsed time, provider permission errors and wrong-environment not-found results.

No automatic mutating retry, identity recreation or case replay. Readback has preapproved finite count/interval/deadline. On exhaustion, preserve UNKNOWN and escalate; do not silently extend the limit.

Orphan detection uses crash-durable pre-creation locators, actual provider IDs/session records and independent observations. Known/suspected orphans block closure and further qualification campaigns in this scope. Resolution requires run-scoped authorized remediation and final independent proof of identity/pending-state removal, session invalidation and local cleanup. Never delete unattributable resources.

Recovery must survive process loss and deletion of local account/browser data. The ledger contains protected mappings and evidence, not reusable credentials.
