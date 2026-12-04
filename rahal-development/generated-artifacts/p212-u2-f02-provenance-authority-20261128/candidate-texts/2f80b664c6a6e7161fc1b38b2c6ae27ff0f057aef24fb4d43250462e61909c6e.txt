# 06 — Unknown outcomes, orphan detection and recovery

UNKNOWN is durable and cannot be converted into success, known failure or “not created” by elapsed time, sign-out, missing local account, a sequence of exceptions, or process exit.

Before provisioning, approval must specify finite readback count/interval/deadline and cleanup deadline, plus a named recovery owner. No unbounded polling or implicit extension. When readback cannot resolve the outcome within its bound, retain UNKNOWN, keep the app isolated, complete independent local containment and escalate.

Read-only reconciliation is distinct from retry. A subsequent mutating attempt requires explicit approval naming the resource, known state, action and single-attempt bound. Do not recreate a deleted/unknown identity with the same email to “restore” cleanup access or rerun qualification. Do not replay creation after a lost response.

An orphan is a run-created external user, pending signup or session—or local resource—that remains outside active authorized lifecycle control, survives its cleanup deadline, or loses its responsible controller. A resource whose existence is uncertain after an issued mutation is a **suspected orphan**. Ordinary controlled CLEANUP_PENDING is not automatically an orphan.

Run-scoped detection uses durable pre-creation locators, observed provider IDs, session records, and independent readback. Enumeration must remain limited to owned qualification resources. A failed lookup or access-denied response is not absence. Unattributable resources must not be deleted speculatively.

Recovery sequence: authenticate the recovery authority and environment → recover ledger → freeze qualification → observe actual state without repeating mutations → record evidence → obtain any required action-specific approval → perform one bounded remediation action → independently confirm → update disposition.

Known or suspected orphans block final lifecycle closure and all further campaigns within this qualification scope until resolved; no “best effort cleanup passed.” Retain unresolved obligations under the named owner rather than silently abandoning them. External outages prevent guaranteed timely deletion: failure is a reported block requiring recovery, not a promise of impossible atomic cleanup.

No orphan detection, recovery action, provider lookup or retry was executed in this phase.
