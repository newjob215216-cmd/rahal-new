# 07 — Security assessment and exact authorization required

The code supplies genuine auth and self-deletion mechanisms, but not safe unattended disposable lifecycle completion. Security blockers are:

1. No approved qualification-only email verification channel.
2. Nonproduction credential/environment suitability not verified; secret availability is not authorization.
3. No established cleanup for pending signup, lost-session or post-local-deletion provider failure.
4. No independently verified provider deletion/session-invalidation procedure.
5. No reviewed private full-app launcher/import/startup isolation.

Needed owner authorization for a **later** phase:

- Name/approve the existing nonproduction Clerk environment to be used, without disclosing secret values in chat. A new tenant is not yet shown necessary.
- Approve a qualification-only identity/mailbox policy, bounds on users/sessions/lifetime and use of the existing genuine signup/email verification/sign-in paths.
- Establish supported provider permissions and methods for cleanup/readback, including incomplete setup and lost authentication; approve a bounded failure recovery/retention policy before creation.
- Approve secure configuration provisioning without production credentials and without changing production auth behavior.
- Authorize fixture-only lifecycle/launcher preparation and review separately from external resource creation.
- Only after those checks pass, explicitly authorize bounded external auth resource creation/deletion and the later native campaign/supporting operations.

No such permission is inferred from this planning request. No external Clerk APIs were called to discover capabilities. No secrets were requested or exposed, settings changed, external resources created/deleted, middleware modified, database started or callback executed.

The acceptable solution must use no real users or production credentials; no forged claims, direct identity injection, fake sessions or reduced HMAC; no persistent identities represented as successfully cleaned up. If cleanup guarantees cannot meet the approved policy, do not provision.
