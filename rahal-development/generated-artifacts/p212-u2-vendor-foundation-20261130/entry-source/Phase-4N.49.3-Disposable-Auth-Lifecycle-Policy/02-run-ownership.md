# 02 — Run ownership and evidence model

Use a qualification-only crash-durable restricted ledger, not a production schema.

Minimum fields:

- Run ID, approving scope/revision, controller version/source hashes, permitted cases, creation time, resource ceilings, explicit cleanup deadline and approved readback limits.
- Provider environment identity and independently verified nonproduction designation; dedicated qualification mailbox locator and creation intent ID recorded before provisioning.
- Provider-issued user ID and actual session IDs when observed; provider operation/request references if available; action intents, attempts and results.
- Authenticated subject ↔ local account ID mapping, bootstrap transaction evidence and prior-absence evidence.
- Database host/port/role/database/schema/data-directory identity; observer identity; process/resource ownership and isolation checks.
- Lifecycle state/substates, cleanup owner and escalation owner, outstanding obligations, explicit approvals for repeat operations.
- Evidence/artifact paths and hashes, request/case correlations, observation timestamps and independent confirmation references.

No password, OTP, bearer, cookie, private key or reusable API credential belongs in the ledger or repository. Actual mailbox/subject/session mapping is sensitive: store it in an approved restricted ledger outside public reports; reports use aliases and evidence hashes. Credentials use temporary secure capabilities, not ledger values.

The mapping must survive browser/session loss, local account deletion and runner termination. Writing an intent and its result must be durably distinguishable; a restart never assumes an unrecorded response succeeded.

Before creation, establish a supported way to find **only this run's** potentially created identity after a lost response, using the pre-recorded locator. Provider metadata may help only if actually supported and independently validated. If safe scoped discovery is unavailable, provisioning is forbidden.

No ledger deletion before all cleanup obligations are confirmed. Nonsecret audit evidence may be retained under an approved retention policy; retention does not permit keeping reusable credentials or live qualification identities.
