IMPLEMENTATION PHASE · NO RUNTIME QUALIFICATION · NO ACTIVATION

# Invocation-private full-probe abort

## Exact local implementation

Each affected callback allocates its own `Symbol("D1 planned probe rollback")` and closes over it in a local `runTransaction(isProbe)` function. The Symbol description is diagnostic text only: recognition uses strict identity, never text/name/public code, payload shape, a shared singleton or an unwrapped generic cause.

Current API source citations are relative to `artifacts/api-server/src/`:

| Callback | Private identity / new-probe throw | Awaited recognition / single final |
|---|---|---|
| Sync mutate | `routes/sync.ts:152,200` | `524–533` |
| Sync clear | `routes/sync.ts:557,567` | `600–606` |
| Raw state | `routes/ride.ts:142,154` | `483–489` |
| Motorcycle create | `routes/garage.ts:301,314` | `428–434` |
| Actual legacy ride create | `routes/garage.ts:889,902` | `942–948` |

The new-probe throw follows this transaction's actual insertion evidence and precedes the unchanged fresh suffix. Matching receipt paths return normally through the existing full transaction and never throw the planned identity. There is no response/success return from a NEW probe.

The invocation first awaits the full probe transaction promise. Its catch immediately rethrows every error other than that invocation's private identity. For that identity only, it awaits one final transaction; an error from final escapes to the original outer route mapping, not back into the probe catch or a loop.

## Existing full-wrapper dependency, unchanged

Installed `node_modules/.pnpm/drizzle-orm@0.45.2_@types+pg@8.20.0_pg@8.22.0/node_modules/drizzle-orm/node-postgres/session.js:180–194` remains byte-for-byte unchanged:

* BEGIN is awaited before callback execution.
* Normal callback return leads to COMMIT.
* Callback throw enters catch, which awaits full ROLLBACK then rethrows the original identity.
* Failed ROLLBACK throws its own query failure before that original rethrow.
* Failed release/finalization replaces the original outcome rather than authorizing continuation.

A direct callback Symbol is not a query failure wrapped by `pg-core/session.js:36–42`. No manual ROLLBACK, client checkout/release, nested transaction/savepoint, wrapper inspection API or driver-private production guard is added.

## Conditions implemented versus qualification obligations

**Implemented source boundary:** exact insertion-controlled no-domain planned throw; awaited full wrapper; exact same-invocation identity check; no generic catch continuation; no ordinary/BEGIN/rollback/release/final-COMMIT error becomes a fresh marker; one final attempt only.

**Not proved here:** actual clean native rollback/ReadyForQuery/lock and FK-effect termination under every supported transport/error state; safe disposition/accounting of abnormal pool clients; next-borrower protection. Exact-identity source control flow is not a universal transaction-status oracle.

K-POOL-01 remains mandatory. No runtime safety result is inferred from the installed wrapper or the caller stopping. Failed/ambiguous termination remains terminal; no eventual cleanup reopens UNKNOWN.

## Known unmodified pool risks

The existing wrapper still awaits BEGIN outside its try/finally and releases in finally without an error argument even after rollback failure. Existing pg-pool release does not test transaction status before returning a queryable client to idle. These already-recorded risks were neither repaired nor concealed.

The nine A–I pool-disposition cases in the Phase 4K.1 matrix remain unqualified, including failed-BEGIN checkout accounting and caller-versus-next-borrower safety. If supported-runtime evidence shows a necessary wrapper/pool/driver/fourth-file/recovery change, stop for new scope; do not improvise a route-local cleanup workaround.

## Static result only

Source inspection found exactly five invocation-private identities, five NEW-probe throws, five exact-identity rejection guards and five final call sites. The three mandatory entry paths call a probe; the two optional paths use receiptId presence and skip probe entirely without opId. No abort/concurrency/backend experiment was run.

K-POOL-01 = NOT QUALIFIED
