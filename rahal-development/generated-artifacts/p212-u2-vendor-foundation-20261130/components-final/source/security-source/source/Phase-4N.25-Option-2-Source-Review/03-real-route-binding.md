# Real route binding review

All five real callbacks are **actually imported/mounted**, not merely descriptive surrogates. Their surrounding app path is defective as report 02 explains.

Shared entry: bind-production.ts:createQualificationApp, lines 22–36, POST allowlist without production /api mount. Existing signed test headers enter authenticatedUserId; real router authorization remains in handlers. Shared transaction path is dynamic @workspace/db import → actual runD1Transaction → actual leased-client Drizzle schema. No callback body is replaced.

| Callback / production source | Fixture entry, callback arguments and prerequisites | Identity/result/failure boundary |
|---|---|---|
| Sync mutate, sync.ts:135,153–200 | POST /sync/mutate; detached body, trusted ownerId, tx/isProbe/private Symbol; actual entity/state/owner/receipt/user and domain dependencies, clearEpoch | Raw operationId; requestHash(body). Original conflict/authority validation, 409/423/400 and generic 503 remain handler code, not fully asserted by fixture |
| Sync clear, sync.ts:549–608 | POST /sync/clear; body/owner/tx/isProbe; users, owner state, receipts, bikes/entities and clear prerequisites | Raw operationId/body hash; stored replay versus one fresh epoch change; hash mismatch 409, generic 503 |
| Raw ride, ride.ts:115–154,497 | POST /ride/state; body/owner/clientRideId/command/prepared recordedAt, tx/isProbe; sessions/state/official rides, motorcycle/access and mileage dependencies | Raw ID/body hash; original NOT_FOUND 404, trash expiry 410, conflict/transition 409, otherwise 400 |
| Motorcycle create, garage.ts:286–302 and closure | POST /motorcycles; detached body, owner, supplied/generated IDs and tx/isProbe; users/owner state, catalog/configuration/ownership/capacity and optional service/Y/mileage | motorcycle-create: prefix and kind/body hash; original new 201/replay 200 and validation/capacity/hash/infrastructure mappings; original no-ID receipt applicability |
| Actual legacy create, garage.ts:865–902 and closure | POST /motorcycles/:motorcycleId/rides hits the real :resource handler; owner, definition, normalized value/stable ID/time/body and tx/isProbe; owned/access preflight, rides/clientRequestId/mileage dependencies | ride-create: prefix, kind/motorcycleId/body hash; original earlier access/404, payload 400/413, inserted 201 versus duplicate 200; optional-no-I preserved in handler |

Expected pool ownership for each actual D1 closure: one acquired lease, native command/state proof, normal release after clean proof or destructive release on unproven state; release exception is independent unknown disposition. Expected backend identity: actual processID plus backend/xact epochs tied to logical invocation and probe/final lease. These are requirements, not observed in this review.

Fixture receiptIdentity:43–53 calls the real canonical helper, with correct valid-string prefixes. It is not wired to ledger validation. Optional non-string truthy operationId is rejected by the helper while production creation selects receipt applicability using a string-type check; the helper must not replace route acceptance/error mapping.

No native route/body/error case has been executed. Phase 24's one generic response description per route is insufficient to verify all result/denial precedence cells.
