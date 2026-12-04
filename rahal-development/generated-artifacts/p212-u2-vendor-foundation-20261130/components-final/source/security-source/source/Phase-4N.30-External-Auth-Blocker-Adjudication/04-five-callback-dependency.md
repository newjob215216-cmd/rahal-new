# Five callbacks — all retained

Production URLs include the app's `/api` mount. All rows permit source-only preparation/binding review without Clerk; none permits app import, HTTP execution or mock callback substitution here.

| Callback / source entry | Preparation and source binding without Clerk | Actual execution / later dependency |
|---|---|---|
| POST /api/sync/mutate — routes/sync.ts:135 | Preserve raw operation key, actual request hash, compatibility branches, entity/service/event/mileage and receipt obligations | Blocked: genuine Clerk owner, unchanged authorization/stack, isolated native DB; handler garage rules remain |
| POST /api/sync/clear — routes/sync.ts:549 | Model fresh clearEpoch increment versus replay, owner scope and retained receipt/error behavior | Blocked: genuine owner/authorization and DB; no inferred epoch increment from descriptor |
| POST /api/ride/state — routes/ride.ts:115 | Preserve raw key, state/session/official ride/time/mileage effects and original error envelope | Blocked: Clerk identity, real stack/handler and DB; no surrogate state-machine callback |
| POST /api/motorcycles — routes/garage.ts:286 | Preserve motorcycle-create key prefix, optional-ID branch, capacity/configuration/identity, initial service/Y and atomic receipt accounting | Blocked: Clerk identity, capacity/authorization and full schema; creation path passes through nonmatching global motorcycle guard |
| POST /api/motorcycles/:motorcycleId/rides — routes/garage.ts:865 generic resource handler, rides branch | Preserve ride-create prefix, optional-ID behavior, generated ID/time, successful-insert-only mileage and earlier access/error checks | Blocked: Clerk owner, matching global garage-access transaction, repeated handler access and native DB |

`bind-production.ts:42–53` supplies current receipt derivation; `plan.cjs:4–9` supplies the five callback inventory. These helpers do not establish middleware fidelity. Preparation must compare actual wire payload/hash/key behavior rather than trusting arbitrary descriptor strings.

For every callback: source binding **possible**; authenticated route execution **blocked**; later session must resolve to the exact newly inserted disposable account. The four nonmatching paths must not be credited with legacy ride's global owner-lock transaction. No callback is removed, replaced, treated as already qualified or collapsed into another.
