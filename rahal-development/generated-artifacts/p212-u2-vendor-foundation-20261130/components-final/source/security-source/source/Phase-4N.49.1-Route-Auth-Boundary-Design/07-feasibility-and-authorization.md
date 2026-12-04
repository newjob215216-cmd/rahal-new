# 07 — Feasibility, security and authorization

| Callback | Feasibility decision | Dependency after auth readiness |
|---|---|---|
| Sync mutate | EXTERNAL AUTH INFRASTRUCTURE REQUIRED | Reviewed shared launcher and branch baseline |
| Sync clear | EXTERNAL AUTH INFRASTRUCTURE REQUIRED | Same launcher; owner/clear selection baseline |
| Raw ride | EXTERNAL AUTH INFRASTRUCTURE REQUIRED | Same launcher; actual command/session states |
| Motorcycle create | EXTERNAL AUTH INFRASTRUCTURE REQUIRED | Same launcher; supported catalog and capacity |
| Legacy ride create | EXTERNAL AUTH INFRASTRUCTURE REQUIRED | Same launcher; independent proof of separate access checks and live owned bike |

“Requires auth infrastructure” means approved access/provisioning/verification/cleanup for genuine disposable identities. It does **not** assert that this project lacks Clerk or that a new tenant must be purchased or created. Fixture preparation is also needed; it cannot supply genuine authentication on its own.

Exact further authorization required:

- Approve a named nonproduction provider environment and an auditable temporary user/session lifecycle, including verified email, supported sign-in and cleanup, with no real users or production credentials.
- Approve fixture-only preparation and review of the private full-app launcher, import closure, host/provider configuration, secure child configuration and independent observer interface.
- Review the resulting boundary before reauthorizing execution. Any unresolved auth access, cleanup or source-side-effect prerequisite is a stop condition.
- Later authorize the precise five-callback native case matrix and supporting bootstrap/create/read operations. No native execution is authorized by this design document.

Security constraints: no HMAC substitute; no development mock; no fake sessions or injected request identity; no weakened ownership/access checks; no production secret reuse; no permanent auth artifacts; no production/schema/executor edits. Retain rate limits and error precedence rather than disabling them to simplify a test.

No evidence currently supports readiness classification A, or the claim that fixture-only code can resolve all dependencies. Production changes are not inherently required by the proposed path.

The external authorization must name the environment, custodian, permitted lifecycle operations, verification channel, credential custody, finite user/session ceiling, expiry, cleanup deadline, independent readback method and uncertain-outcome recovery authority. Subsequent fixture authorization must name the private launcher/import closure, isolated DB and observer/tracing interface. A final separate execution authorization must list the five callbacks, supporting setup/read requests, negative cases, deadlines and stop conditions. No approval is implied by this design.

The independent technical-support thread remains pending as directed by the owner. Its exact ticket status and contents were not queried; no authoritative answer was supplied here. The narrower need for authoritative deletion/recovery semantics remains unresolved from the preceding research. Do not conflate the unsent draft with a submitted ticket, discard the independent thread, or claim that a support answer alone qualifies ID56.
