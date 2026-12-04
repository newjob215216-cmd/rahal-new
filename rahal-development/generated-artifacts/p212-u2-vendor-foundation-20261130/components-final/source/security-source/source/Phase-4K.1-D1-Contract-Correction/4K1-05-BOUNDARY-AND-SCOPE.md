READ-ONLY DOCUMENTATION CORRECTION · NO IMPLEMENTATION · NO RUNTIME QUALIFICATION

# Conditional implementation boundary and scope

## Written boundary decision

**If K-POOL-01 can later be qualified using the existing supported runtime/driver/pool without production source-boundary expansion, the three-file D1 implementation boundary remains valid.**

**If qualification demonstrates safe shared-pool disposition requires a wrapper modification, pool modification, driver modification, fourth production source file, new global coordination, schema change or retry/recovery machinery, implementation MUST STOP and return for a new scope decision.**

Neither the correction nor a future authorization confined to the three files pre-authorizes any such expansion. No recovery mechanism is proposed. Evidence is required before asserting unavoidable expansion; present source caveats alone are not a native finding that the boundary cannot exist.

## Future production boundary — still not authorization

| File | Bounded later responsibility, unchanged |
|---|---|
| `artifacts/api-server/src/routes/sync.ts` | Explicit helper insertion outcome; mutate/clear domain-free probes, invocation-private qualified full rollback and final O-before-I; original authority/replay/epoch/suffix/wrappers |
| `artifacts/api-server/src/routes/ride.ts` | Raw state split and new final O using existing helper; direct insertion evidence, original recordedAt/P-before-existing-S/command/mileage/errors |
| `artifacts/api-server/src/routes/garage.ts` | Motorcycle and actual legacy optional-I splits; original no-I paths, once-only preflight/generated legacy identity, capacity/configuration/service/dedup/mileage/status |

Existing O/hash/privateHistory facilities can be referenced without modifying their implementation. Installed source already supplies raw/mapped RETURNING evidence. Tiny invocation-private control flow inside these files may be considered only within the existing reviewed responsibility; no new shared manager.

Failed clean-termination proof cannot be repaired by a broad route catch or reusing the planned-abort signal. D1 cannot itself reset/recycle a pool, manually replace vendor release behavior, add timeout logic or initialize U.

## Forbidden expansion table

| Expansion | Why it could be suggested | Correct response |
|---|---|---|
| Drizzle/session wrapper change | BEGIN outside finally; release after failed rollback | Not authorized. Qualify existing behavior; if concrete evidence requires modification, stop/new scope |
| Shared pool or driver change | Unsafe next-borrower disposition or checkout accounting | Same stop rule; idle-error diagnostics are not a cleanup mechanism |
| Fourth production source file / new abstraction | Centralize control flow or cleanup | Not necessary for successful source path; no shared writer manager. Necessary expansion requires scope decision |
| Retry / generic rollback recovery / connection recycling / timeout | Make failure look recoverable | Forbidden in current scope; UNKNOWN cannot automatically continue |
| Schema/migration/receipt-status/generation/tombstone field | Tag NEW or identify account incarnation | No need: INSERT result supplies evidence; fixed receipt/account semantics remain |
| New operation namespace / prefix / epoch suffix | Avoid alias contention | Forbidden; original actual key remains, raw/prefixed collision must be qualified |
| Global locks / gateway / application-wide coordinator | Attempt to prove safe coexistence | Forbidden; EX10 admission-fence/request/backend drain remains required |
| Account/maintenance/transfer redesign | Alter lifecycle or replay order to avoid schedules | Not authorized; fixed contracts remain separate |
| Health/D4/H5 or AI/subscription/UI/odometer changes | Fold unrelated authority/features into D1 | Explicitly excluded; no Health U/I coordination |
| Test/harness/native/operational instrumentation | Obtain qualification evidence | Requires later separately bounded G4 authorization, not granted by these documents; no code or SQL now |

“External/vendor/pool evidence” in reports 02/06 means evidence **about** actual native behavior, not permission to modify those modules. A future evidence technique that itself needs new production instrumentation cannot bypass the three-file boundary.

## All fixed owner decisions preserved

The following are retained, not reopened:

1. A1 historical replay linearization.
2. B1 database-authoritative username/email uniqueness.
3. C2/C3 clean post-delete account requires actual successful new U insertion and commit.
4. Original committed matching probe receipt is terminal historical replay.
5. Only INSERT-confirmed NEW/no domain effect is eligible for deliberate rollback/re-finalization.
6. Provisional receipt priority may be lost.
7. Same-key same/different-h peer may win in release interval.
8. Final O acquisition may fail before late replay/mismatch.
9. Clean recreation timing remains permitted.
10. Later statement-time observation remains authoritative.
11. UNKNOWN remains terminal.
12. No retry after UNKNOWN.
13. No committed placeholder receipt.
14. No payload-shape/null inference of NEW.
15. No operation-key change.
16. No generation/tombstone schema.
17. No current motorcycle ownership gate on historical replay.
18. No delivery authorization extension.
19. No global lock.
20. No application-wide writer coordinator.
21. No Health/U/I coordination.
22. Health must not use U coordination.
23. EX10 old/new overlap remains activation-blocking until full admission/context/transaction drain.

## Current conclusion

The successful protocol remains source-feasible. **Three-file validity is conditional, not runtime-qualified.** No actual evidence in this phase demonstrates mandatory outside-boundary modification. Correctly documenting a blocking prerequisite does not waive it, certify current failure handling or expand implementation permission.

Health = OPEN

H5 = NOT AUTHORIZED
