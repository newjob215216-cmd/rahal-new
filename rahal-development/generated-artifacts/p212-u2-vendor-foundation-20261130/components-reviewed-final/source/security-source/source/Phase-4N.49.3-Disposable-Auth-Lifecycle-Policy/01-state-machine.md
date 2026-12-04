# 01 — Lifecycle state machine

Design contract only; none of these mechanisms is implemented or qualified by this document.

**Normal states:** PLANNED → AUTHORIZED → PROVISIONING → USER_OBSERVED → VERIFIED → SESSION_VERIFIED → DATABASE_BOUND → ACCOUNT_BOOTSTRAPPED → ADMITTED → EXECUTING → QUIESCED → CLEANUP_PENDING → CLEAN_CONFIRMED.

AUTHORIZATION requires approved nonproduction environment, verification channel, independent cleanup authority, resource limits, deadlines and recovery/readback procedure **before** provisioning. Journal provisioning intent before its first external side effect. A lost creation response must be discoverable using an approved run-specific locator.

SESSION_VERIFIED means genuine provider issuance and verification, not a decoded or caller-supplied claim. DATABASE_BOUND means private database identity and import-time connectivity are verified before application loading. ACCOUNT_BOOTSTRAPPED means the real bootstrap route has completed against that database. Reordering database binding ahead of provisioning is permitted; bootstrap may never precede binding.

ADMITTED requires unchanged middleware and route-specific authorization. EXECUTING refers only to a later separately authorized campaign. Authorization failure stops that case; no direct-handler fallback.

Any state can enter STOPPED_KNOWN_FAILURE, OUTCOME_UNKNOWN or RECOVERY_REQUIRED. These are not success states. A stopped/unknown run may perform only the already-authorized containment and cleanup procedure; no further qualification or replacement identity creation.

Track orthogonal substates rather than one Boolean: provider identity existence, session invalidation, local account/data existence, private DB existence, client credential erasure, and observer confirmation. Each has NOT_STARTED / OBSERVED_PRESENT / CONFIRMED_ABSENT_OR_INVALID / FAILED_KNOWN / UNKNOWN as applicable.

CLEAN_CONFIRMED requires all applicable cleanup obligations independently resolved. A pre-provisioning cancellation can be CLOSED_NO_RESOURCES only with evidence no external mutation was issued. Final qualification disposition remains separate: a failed case with complete cleanup is CLEAN_CONFIRMED plus QUALIFICATION_FAILED, never PASS.
