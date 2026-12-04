# 02 — Exact owner authorization package

Every line below needs a written approval record or supporting capability evidence. Status concerns readiness of this campaign, not the existence of an installed SDK.

| Item | Necessity | Current status | Required authorization/evidence |
|---|---|---|---|
| 1. Clerk environment selection | REQUIRED | REQUIRES EXTERNAL AUTHORIZATION | Named nonproduction environment and approving authority |
| 2. Nonproduction isolation | REQUIRED | UNKNOWN | Provider designation, environment/key/host pairing, exclusion of live users/keys |
| 3. Disposable user provisioning | REQUIRED | REQUIRES EXTERNAL AUTHORIZATION | Run-owned subjects only; finite user ceiling; genuine supported creation |
| 4. Disposable verification channel | REQUIRED | REQUIRES EXTERNAL INFRASTRUCTURE | Approved controlled qualification-only mailbox/channel; availability not established |
| 5. Genuine sign-in | REQUIRED | REQUIRES EXTERNAL AUTHORIZATION | Existing supported provider flow for these subjects |
| 6. Genuine session issuance | REQUIRED | REQUIRES EXTERNAL AUTHORIZATION | Approved session scope/count/lifetime |
| 7. Session verification | REQUIRED | UNKNOWN | Correct middleware/provider configuration and auditable validation procedure |
| 8. User/session cleanup | REQUIRED | REQUIRES EXTERNAL AUTHORIZATION | Independent run-scoped cleanup authority, not dependent on user session survival |
| 9. Pending-signup cleanup | REQUIRED | UNKNOWN | Supported cleanup and discovery mechanism, including incomplete signup |
| 10. Independent provider readback | REQUIRED | UNKNOWN | Authorized scoped existence/session queries and valid absence criteria |
| 11. Bounded orphan reconciliation | REQUIRED | REQUIRES EXTERNAL AUTHORIZATION | Named recovery owner, action boundaries and finite readback limits |
| 12. Credential custody | REQUIRED | REQUIRES EXTERNAL AUTHORIZATION | Approved custodian, secure delivery, process lifetime and revocation/erasure policy |
| 13. Auditability | REQUIRED | REQUIRES EXTERNAL AUTHORIZATION | Restricted run ledger, source/evidence hashes, retention and access policy |
| 14. Expiration/teardown | REQUIRED | REQUIRES EXTERNAL AUTHORIZATION | Absolute approval expiry, cleanup deadline and failure escalation |
| New dedicated tenant | OPTIONAL | UNKNOWN | Only if existing authorized nonproduction environment cannot meet isolation |
| Provider test-verification shortcut | NOT REQUIRED | UNKNOWN | No approved repository mechanism established; not selected |
| Production auth/schema changes | NOT REQUIRED | AVAILABLE | Proposed design avoids these changes; this is a source/design finding |

The approval record must specify: environment ID/designation; approver and operational custodian; allowed operations and provider-supported mechanism; verification channel reference; credential custody references (not secrets); permitted run scope; maximum users/sessions; approval start/expiry and cleanup deadline; finite readback count/interval/deadline; cleanup/recovery owner; evidence location/access/retention; recovery authorization rules.

No blank, default, “unlimited” or implied permission satisfies a required field. Capability proof must accompany permission: owner approval alone cannot make an unsupported provider operation available.

The approval must distinguish **fixture-only implementation permission** from later **external lifecycle validation** and **ID56 native execution**. This document grants none.
