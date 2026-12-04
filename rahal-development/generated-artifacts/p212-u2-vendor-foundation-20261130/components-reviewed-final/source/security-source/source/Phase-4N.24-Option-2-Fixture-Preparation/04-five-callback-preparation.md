# Five actual callbacks prepared

Only the approved real routers are bound:

| Callback | Actual path / key-hash boundary | Distinct accounting |
|---|---|---|
| Sync mutate | POST /sync/mutate; raw operationId and requestHash(body) | Original entity/state/mileage rules and receipt; sync error envelope |
| Sync clear | POST /sync/clear; raw operationId and requestHash(body) | One fresh clearEpoch increment; none on replay |
| Raw ride | POST /ride/state; original raw ID/body hash | P-before-existing-S, original time/immutable/mileage state machine; raw error mapping |
| Motorcycle create | POST /motorcycles; motorcycle-create: prefix and original kind/body hash | Motorcycle, initial service/Y and receipt atomicity; 201/200 distinction |
| Actual legacy ride create | POST /motorcycles/:motorcycleId/rides; ride-create: prefix and original kind/motorcycleId/body hash | Earlier owned/access preflight, stable generated ID/time and insertion-only mileage |

The binding uses existing production functions; it does not replace a closure or intercept its planned Symbol. The allowlist excludes all other HTTP paths. No server is started.

Prepared route-specific cells: fresh success, replay including null/empty/malformed receipts, mismatch/error precedence, callback failure/full probe rollback, owner failure, real interval peer win, clear/delete/clean recreation/transfer/redaction, applicable PI, COMMIT ambiguity and disposition/accounting. Existing no-operation-ID branches apply only to creation/legacy routes.

Both sync operation_hash compatibility configurations are explicit preparation inputs. No DDL is invented or schema source changed to create one.

Full disposable data must supply actual schema relationships and original subscription/access/domain prerequisites. New-user seeding is actual INSERT, not restoration; domain setup uses unchanged routes/schema. No legacy parts become verified installed components.

One witness may cover several properties actually present in that trace. No route-equivalence PASS, no generic SELECT marker standing for domain evidence, no successful rejection control standing for fresh success.

Prepared library binding/data interfaces are not a native orchestration campaign. Scenario-specific request bodies, native setup and reachable actor schedules require the separate reviewed execution plan and permission.
