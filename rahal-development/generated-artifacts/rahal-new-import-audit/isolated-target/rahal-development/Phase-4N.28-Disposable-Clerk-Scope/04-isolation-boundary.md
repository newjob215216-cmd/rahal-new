# Isolation boundary and security stops

Mandatory proposed separation:

- A new dedicated issuer with no production/workspace Clerk configuration, shared users, sessions or imported account data.
- A private disposable app process using only whitelisted configuration and the unchanged production app. No shared browser session or inherited credential environment.
- A separately approved loopback/private database identity, schema and synthetic data, verified before application loading. No production DB endpoint, credentials, backup or motorcycle/account data.
- No production application registration/trust change, DNS change, callback URL change or user import. Dedicated issuer authority must not be added to production.
- Constrain fixture requests to the private app and approved issuer services; block production application and database destinations. Do not test isolation by sending disposable tokens to production.

Non-secret issuer and instance identifiers, source hashes, private target identity, child-configuration key inventory with values redacted, and network-boundary evidence must demonstrate separation. A different environment name alone is insufficient.

Production trust remains unchanged. No arbitrary issuer acceptance, custom signing authority or fixture administrator privilege is introduced. If isolation cannot be demonstrated without touching production, stop; do not claim the new environment cannot grant production authority solely because it is called “test.”

## Hard stops

Stop before setup if it requires production Clerk credentials, real-user credentials/session, workspace secret reuse, production DB access, permanent authentication infrastructure, committed secrets, middleware bypass, production middleware edits or changed auth semantics.

Also stop for wrong issuer/configuration, an unapproved destination, absent destruction capability, unclear provider ownership, unknown cost commitments, or a request to extend the resource ceiling. Obtain a revised owner decision rather than silently expanding scope.

The operator's external account requirements remain unverified. Do not create a permanent account to make this disposable plan appear feasible. No external service or credential store was contacted in this phase.
