# Task 62 interaction inventory

This inventory is the regression contract for the repaired Garage, motorcycle
details, Account/settings, add-motorcycle, and document controls. It records
the current authority boundary: server responses and the account-scoped
`GarageContext` are authoritative; local storage is an offline cache only.

| Screen/control | Expected outcome and route | API/persistence/state |
| --- | --- | --- |
| Garage motorcycle card | Persist selection, then open `/bike/[id]` with the card id | `GarageContext.selectMotorcycle`; account-scoped selected-bike key |
| Garage add button | Open `/add-bike` | No mutation |
| Bike detail back | Return to the prior route | Expo Router history |
| Bike detail switch | Persist this bike as selected; remain on detail and show an error if persistence fails | `GarageContext.selectMotorcycle`; selected-bike key |
| Bike detail Health/Maintenance/Rides/History/Passport/Sale | Open the matching bike-bound route with the validated bike id | Existing route API/context owns loading |
| Bike detail transfer create/revoke | Create or revoke one-time transfer credential; refresh credential query; show explicit API error | Transfer mutation endpoints; React Query invalidation/refetch |
| Bike detail delete | Confirm, delete to Recently Deleted, revoke shares/codes server-side, refresh garage, return to `/garage`; remain visible with error on failure | `DELETE /api/motorcycles/:id`; `GarageContext` cache and deleted marker |
| Add-bike catalog choices | Replace downstream choices and ignore stale responses from prior selection | Catalog list endpoints; generation token |
| Add-bike confirm | Validate exact manufacturer/model/year/variant/market response before rendering preview | Catalog preview endpoint; preview state |
| Add-bike photo | Open native image picker; selected URI is local until save | Expo ImagePicker |
| Add-bike save | One submission only; validate mileage and preview; create server motorcycle, then return to garage; show save error without navigating on failure | `POST /api/motorcycles`; `GarageContext` serialized create queue |
| Account plan | Open `/monetization` | Billing query is read-only |
| Account sync local garage | Stage attachments, migrate only when all uploads and server response succeed; report errors and refresh history after retirement | `/api/account/migrate`, private upload tickets, migration snapshot |
| Account keep local | Keep migration snapshot and report that it remains available | AsyncStorage migration snapshot |
| Account receive transfer review/accept | Validate code, display server motorcycle, then accept once and refresh garage/history | Transfer validate/confirm endpoints |
| Account language | Open `/language` | Language screen owns locale persistence |
| Account Recently Deleted | Open `/recently-deleted` | Deleted-bike APIs and account-scoped state |
| Account change password | Submit once; clear fields only on success; show API error otherwise | Clerk `user.updatePassword` |
| Account sign out | Disable duplicate taps; await Clerk settlement; native route replaces with `/auth`; redirecting web flow lets Clerk redirect; failed sign-out stays on screen with error | Clerk session and `GarageContext` account boundary |
| Account delete | Confirm, clear private local state while identity is known, delete server account/Clerk user, settle navigation; failure reports explicit error | Account delete endpoint, scoped cache, Clerk |
| Bike Parts/Documents rows | **Unavailable; no action or route.** Rows are informational text with disabled accessibility state and no chevron, rather than fake tappable controls. | No API or persistence is claimed |

## Explicitly out of scope

History, Health, Passport, AI, map, and billing screens are not modified by
Task 62. Their rows may be reachable from the detail/account inventory, but
their interaction implementations and API contracts remain owned by those
screens.