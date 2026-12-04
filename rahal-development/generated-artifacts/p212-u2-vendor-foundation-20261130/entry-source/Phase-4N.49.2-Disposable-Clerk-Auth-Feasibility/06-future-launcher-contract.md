# 06 — Minimum future launcher contract

Design only. Fixture-only preparation can be separately authorized; it is not implemented or authorized to execute by this report.

The launcher should consume a **trusted run-owned authentication capability**, a verified private database handle and a reviewed case descriptor. The authentication capability must originate from a reviewed lifecycle controller that observes genuine provider provisioning/verification/sign-in and records cleanup ownership. A caller-supplied JSON assertion that a user is disposable is not authority.

Required properties:

- No free-form account ID, user ID, authorization flag, HMAC signature, bypass token or direct handler callback parameter.
- The user identity is derived from genuine verified provider/session state and matched to the run-owned creation record; the local bootstrap account must match it.
- Credentials/session tokens are transient secret material, never report fields. A provenance digest/alias is not itself a bearer credential or native proof.
- The real application receives its genuine session through normal transport and all existing middleware. Only the expected private origin/host, provider environment and isolated DB are permitted.
- Signed test authentication and development mock paths remain inactive. No SDK verification mocking or request-auth injection.
- Setup creates genuine local account/ownership/domain state by reviewed source paths, preserving optional receipt behavior and all legacy ride access checks.
- Independent DB observer records actual persisted cursor/row/outcome separately from client assertions in a later campaign.
- Before any external creation, require an approved cleanup capability and recovery plan for partial provisioning, lost sessions and provider outages.
- Keep an auditable restricted lifecycle record of only campaign-created resources; never enumerate or delete unrelated users as cleanup.
- Terminal success requires auth cleanup and DB cleanup verification separately. Otherwise report the exact remaining resource and block completion through a secure channel, without publishing credentials/PII.

Full-client reuse also needs isolation review: auth activation can trigger account/bootstrap and other startup work (`_layout.tsx`). Do not point the normal workspace app at production/shared data or count incidental requests as qualification. A bounded reuse of existing supported auth flow must be reviewed before implementation.
