NATIVE QUALIFICATION ONLY · NO PRODUCTION CHANGES · NO ACTIVATION

# F1 and F2 native evidence

## D — native termination/accounting subcase: PASS; complete F1 notification obligation: BLOCKED

A real PostgreSQL NOTICE established that backend 2692 was executing the pending DO command. The independent connection executed `pg_terminate_backend(2692)` and received true. PostgreSQL supplied native 57P01, not a fabricated driver exception.

Observed child timestamps, monotonic microseconds:

| Event | Time |
|---|---:|
| callback query settled (finally observation) | 5179998932 |
| native client error observed through errorMonitor | 5179999719 |
| destructive release, lease 7 | 5179999821 |
| public pool remove event | 5179999909 |

Callback count=1. Result was D1TransactionInfrastructureError, callbackOutcome REJECTED, outcome TERMINATION_UNPROVEN, disposition REMOVAL_REQUESTED. No query/release override or error-swallowing test listener was installed.

The public removal event completed. Replacement client 2/backend 2693 returned 42. Independent observer saw only 2693 idle, not terminated 2692. Pool total/idle/waiting=1/1/0 after borrower return. Release followed observed callback-query settlement; no duplicate release or callback replay.

**Limit:** the query rejection preceded the client error event. The internal invocation-local notification resolver is not an exposed observation point. The trace does not directly prove it fired while the callback promise was still pending, nor independently timestamp pending executor-control work at that event. Source conformance cannot fill that native evidence gap. Therefore the complete requested F1 case is BLOCKED despite the successful fatality/disposition subcase.

There is no demonstrated unsafe client or unaccounted identity in this case; the blocker concerns notification ordering proof, not missing removal evidence.

## E — post-BEGIN admission schedule: BLOCKED

The retained wire relay can observe PostgreSQL CommandComplete/ReadyForQuery, but cannot deterministically place a genuine fatal event between the executor's internal acknowledgement continuation and its immediate callback-admission check.

Delaying a wire frame tests a different boundary. Adding a production hook or patching the driver to force that exact microtask interval would not be this unchanged implementation. No such substitution was run, and no native F2 PASS is claimed.

Required next boundary: separately approved qualification-only observation/scheduling design that preserves the native fault and actual production code. No correction or retry was performed.
