# 03 — Caller, account, authorization and epochs

Caller subject and database account must be the **same identity**. A valid provider session alone does not create the local account required by owner-state foreign keys and classification queries.

The existing supported account path is POST `/api/account/bootstrap` (`routes/account.ts:57–123`). Outside the test/mock exception, it calls `verifiedClerkEmail` (`:42–50`) to obtain the provider's verified primary email through the server API, not trusted custom JWT claims or a caller-selected email. Its transaction inserts the account with conflict handling. Qualification requires a genuinely new disposable subject and a successful new-account insertion, not an upsert restoring old authority.

Do not use `NODE_ENV=test` to skip the verified-email bootstrap contract. A future reviewed child configuration can use the existing development runtime with genuine Clerk credentials, no signed-test secret, no mock bearer, and no real-user inputs. The development mock code must remain inactive for every admitted campaign request. Do not use production runtime merely to obtain stricter checks: `app.ts:19–30` requires live keys in that runtime.

Account setup therefore requires genuine nonproduction provider sign-up/sign-in and verified primary address, local bootstrap, independent account-row confirmation and unchanged owner-state/classification behavior. The exact provider-supported disposable provisioning and cleanup procedure is an unresolved prerequisite, not implemented here.

`lib/garageAccess.ts:60–129,170–184` reconciles classification, checks capacity/entitlements and locks owner state. Accessibility depends on the bike's position within total capacity and OWNED versus subscription access; ownership alone is insufficient for routes that call this helper. Fixture data must satisfy actual access, not substitute an “authorized=true” result.

Important differences:

- Sync mutate enforces branch-specific access/capacity and fresh clearEpoch (`sync.ts:200–222`). clearEpoch is not an ownership epoch or credential.
- Sync clear selects owner rows with its existing SQL subscription exclusions (`sync.ts:558–570`); do not replace that with universal deletion or a different access helper.
- Raw ride uses owner/session/active-bike checks (`ride.ts:143–218`), not the global motorcycle-path guard or a blanket call to garage entitlement helpers. Preserve this existing distinction.
- Create checks capacity and supported exact catalog configuration. It does not require a preexisting bike.
- Legacy ride needs the current owner, nondeleted bike and real entitlement checks at each described boundary.

These five command routes do not require a caller-supplied ownership epoch claim. Preserve actual ownership records created by normal source operations, but do not invent a new epoch header or rewrite receipt keys. Historical receipt replay remains in source-defined order; no new current-owner replay gate is proposed.

Request prerequisites are not interchangeable: sync mutate requires operationId, entityId and nonnegative integer clearEpoch (`sync.ts:135–147`); sync clear requires a bounded operationId (`:549–552`). Raw ride requires clientRideId, operationId and command, with additional command-specific inputs (`ride.ts:115–138`). Motorcycle creation requires manufacturer/model/modelYear, supported configurationId and at least one of id or operationId (`garage.ts:286–325`). Legacy creation requires startedAt/clientRequestId and valid ride payload; operationId remains optional (`garage.ts:869–888`). These are command identities and validation inputs, not trusted user identities.

For later ownership evidence, independently read the current owner and deletion/access state before each fresh case and after its outcome. If preparing transfer/epoch scenarios, retain actual server-created ownership history rather than synthesizing epoch credentials. This design does not authorize transfers or component operations. A receipt replay cannot prove that a fresh ownership check or callback effect occurred.
