# 04 — Credential custody and run separation

Proposed custody, not implemented: an approved custodian securely supplies only matching nonproduction configuration to the isolated child and cleanup controller. Secret values never pass through chat, source, reports, process arguments, unrestricted environment dumps or request logs.

Server provider access and independent cleanup credentials/capabilities must have an explicitly approved permission boundary. Existing secret names are not proof of suitability. Do not inherit workspace secrets wholesale. Prefer short-lived access where actually supported; if only a long-lived provider credential exists, its protected custody and temporary use need explicit approval. The fixture must not persist or create a reusable qualification credential.

Passwords, OTPs, bearer tokens and cookies remain transient in isolated process/browser storage; redact authorization and provider errors. Erase transient stores on teardown. Preserve only nonsecret custody references and operation evidence in the run ledger. Revocation/invalidation is separate from local erasure.

Each run has separate provider subjects/sessions, local accounts, motorcycles and operation IDs, isolated database/schema/resource ownership, transient credential stores, artifact directory and observer connection/state. No shared reusable qualification user. Provider infrastructure may be shared only within an approved nonproduction environment with verifiable run ownership; credentials must never be embedded in reusable fixtures.

Record provider-issued identities in a restricted ledger mapped to report aliases. Only genuine verified sessions from the reviewed run lifecycle may enter the launcher; free-form identity/authorization parameters and a caller's “disposable=true” declaration are insufficient.

Before app import, verify private database target and source/configuration hashes. No production/shared database, real-user data or unrelated cleanup target. The observer independently verifies the private target and actual persisted rows; its state must not be reused to claim observations for another run.
