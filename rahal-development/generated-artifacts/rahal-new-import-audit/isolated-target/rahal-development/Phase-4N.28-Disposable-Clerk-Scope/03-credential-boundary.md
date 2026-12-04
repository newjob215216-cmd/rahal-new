# Credential boundary

No values are requested, accessed or created here.

| Value | Classification | Later permitted placement |
|---|---|---|
| Instance/issuer identifier, publishable configuration | Public authentication configuration; not an authority-bearing secret | Approved isolated child configuration; reports should prefer non-secret identifiers/fingerprints rather than complete configuration |
| CLERK_SECRET_KEY | Secret, confined to the dedicated disposable instance | Approved non-committed credential store and minimum-lived process environment of the disposable child |
| Disposable session bearer/cookies/refresh material | Secrets | Memory or an explicitly approved ephemeral session store only; never report/command-line arguments |
| Optional issuer JWT public verification key | Public cryptographic verification material | Dedicated child configuration after verified provenance; not a substitute for session issuance or the middleware secret requirement |
| Disposable user ID | Non-secret subject identifier | Approved synthetic DB account mapping and restricted evidence; no real-person attributes |
| PHASE1_TEST_AUTH_SECRET | Not part of this design | Must be absent, not populated as an alternative to Clerk |
| Provider operator credentials | Outside fixture scope | Managed only by an authorized owner/operator through approved provider tooling; never supplied to the application/fixture |

Forbidden locations include repository files, committed .env files, fixture literals, reports, screenshots, shell history, process arguments, shared logs, artifact cards and task text. Do not dump the environment or session objects.

The store/tool selection and permitted injection mechanism require approval before provisioning; nothing here changes workspace secrets or introduces a new secret.

## Revocation and erasure

Require provider-supported session revocation and invalidation/removal of dedicated secret material, with non-secret acknowledgements. Then stop the child, remove ephemeral stores, destroy the dedicated resources and retain only redacted lifecycle evidence.

Session revocation is not automatically proof that every issued JWT is instantly unusable. Installed SDK verification can use a public key/cache without a fresh revocation lookup. Record issuer-supported semantics, token expiry bounds and shutdown/isolation evidence; do not claim instant invalidation without proof. No auth request retry or executor recovery is authorized as disposal.
