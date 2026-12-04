# 04 — Local account, isolated database and five callbacks

Actual chain:

genuine Clerk subject → authenticated POST `/api/account/bootstrap` → provider-verified primary email → local account transaction → owner state → source-defined catalog/create/access behavior.

`routes/account.ts:93–119` **upserts** users by subject and inserts sync_owner_state on conflict do nothing. It does not prove the subject/account is newly created. A qualification supervisor must independently establish a fresh run-owned provider subject and absence of the corresponding local account before observing bootstrap insertion. Do not invent an insert-only bootstrap or restore old-account authority.

Ownership/access comes from current database state, not a Clerk custom claim. Real motorcycle creation must use supported configuration and capacity rules. Subsequent ride/clear/mutate prerequisites must remain callback-specific.

| Callback | Compatibility with one genuine auth boundary |
|---|---|
| POST `/api/sync/mutate` | Yes, conditional on real identity/account and branch-specific ownership/access/clearEpoch checks |
| POST `/api/sync/clear` | Yes; retain owner-lock and source selection rules |
| POST `/api/ride/state` | Yes; retain actual session/ride owner and live-bike command checks |
| POST `/api/motorcycles` | Yes; retain catalog, capacity and identity rules |
| POST `/api/motorcycles/:motorcycleId/rides` | Yes; preserve global garage guard, separate pre-preparation ownedMotorcycle transaction and in-create-transaction access check |

Sources: `middlewares/garageAccess.ts`; `lib/garageAccess.ts`; `routes/garage.ts:45–67,286–437,865–953`; `routes/sync.ts:135–608`; `routes/ride.ts:115–500`, all under API src. Replay order is not replaced with a new authorization check.

Disposable PostgreSQL infrastructure is **EXISTING BUT UNAPPROVED** for a newly composed route/auth campaign until its launcher is reviewed. The retained initdb/pg_ctl runner and verified observer provide infrastructure precedent, not execution in this phase.

The future child must bind only verified private database/role/schema/data-directory and isolated network endpoints before app import. DATABASE_URL is consumed during shared DB module import (`lib/db/src/index.ts:9–15`). No inherited workspace database connection is permitted. The observer must use a separate connection, preserve actual cursor values and remain independent from application expectations.

Database teardown cannot remove Clerk state. Conversely provider deletion cannot prove local DB cleanup. Both need separate completion evidence.
