# 04 — Cleanup order decision: explicit two-phase teardown

**Selected: C. explicit two-phase teardown.** This is orchestration, not an atomic distributed transaction or modification of production deletion.

Alternatives:

- External-first alone can remove access needed by self-service local cleanup and strand local resources.
- Local-first alone can destroy identity/session context before provider deletion succeeds. Existing `artifacts/rahal/app/account.tsx:293–309` clears local state, calls API delete, then user.delete; its catch does not prove provider removal.
- A run-owned supervisor with independent local and provider authority avoids depending on either account surviving to clean the other.

## Phase 1 — Quiesce and preserve recovery authority

Stop new requests, isolate the private listener, settle or explicitly classify in-flight transactions, retain required evidence, and durably write cleanup intent/resource inventory. Mark qualification stopped. Preserve restricted recovery mappings and independently provisioned cleanup capability before erasing client state. Never preserve session tokens merely as audit evidence.

## Phase 2 — Execute and independently confirm each cleanup obligation

Normal planned order: invalidate run sessions through the approved provider mechanism → delete run-owned provider identity/pending signup state → confirm provider absence/invalidation → remove private local account/database resources and client credentials → independently confirm local resource removal → final disposition.

The local cleanup executor must not need the deleted user's session. For a fully disposable database, authorized shutdown/removal of the verified run-owned database/cluster can remove application account state without calling or changing production DELETE /account semantics. Never run these operations against a shared DB.

Provider failure does **not** require leaving local data or a listening application alive. After preserving necessary nonsecret evidence, independently authorized local teardown proceeds while the external obligation remains OPEN/UNKNOWN. That is containment, not permission to report full cleanup.

If session invalidation is unknown, stop further external mutations until readback resolves it. If it is a known failure, any alternative provider deletion/remediation requires explicit authorization; do not silently retry or change strategy. Local containment remains allowed.

Independent confirmation must distinguish authoritative absence from permission errors, network errors, wrong environment and eventually inconsistent reads. Session invalidation/deletion semantics, including previously issued token validity, must be established by the approved provider contract; do not infer them from signOut or a delete response alone.

The normal self-service deletion chain is insufficient as the qualification cleanup controller. A fixture-only supervisor is feasible in design **if** the required independent provider cleanup/readback capabilities are available and authorized.
