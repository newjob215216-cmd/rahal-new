# Frozen-contract protection

The following protections apply to any candidate admitted for further review. Semantic alternatives in reports 02/03 are evaluated and rejected as automatic evidence solutions; they are **not** asserted to satisfy these protections.

| Protected invariant | Required restriction and current verification |
|---|---|
| Health semantics | No Health calculation/history/version/authority changes; protected Health hashes unchanged |
| D1 transaction semantics | Same command sequence/proof predicates; no inserted yield, changed result or error precedence |
| Ownership semantics | Same lease ownership, one-attempt release latch, error-listener transfer and disposition meanings |
| Retry | No command, callback, release or historical-case retry |
| Timeout | No new timer, deadline-based success or production timeout |
| PostgreSQL configuration | No global configuration change; no PostgreSQL executed here |
| U/I/Health coordination | No new lock, coordinator, gateway or authority coupling |
| Operation identity | Same original operation ID, prefixes and canonical hash |
| Receipt identity | Same owner/key and insertion-defined outcome; no salt, generation or status replacement |
| Replay semantics | Historical matches remain terminal under original checks; no new ownership gate |
| COMMIT UNKNOWN | Observer-known commit never fabricates caller ACK |
| Qualification status | No UNKNOWN/BLOCKED upgrade from instrumentation, related case or teardown |
| IC-09 | Unresolved mandatory disposition accounting still withholds closure |
| Production behavior | Fixture evidence cannot replace actual production path evidence; any instrumented-path limit disclosed |

Observability-only is an unproved design property until reviewed. A logging facility that can throw, block, invoke user code, yield, reorder listeners or mutate the object being observed is not accepted merely because it is called telemetry.

No candidate is justified solely by convenience. RELEASE lacks an actual successful transition; extra telemetry cannot supply it. F2 needs exact causal evidence; a convenient scheduling hook would alter that obligation's execution.

All frozen contracts remain unchanged. An owner decision to investigate scope is not a waiver and does not automatically permit a later semantic change. This phase does not recommend a product behavior change or assert that the frozen contract requires one particular repair.
