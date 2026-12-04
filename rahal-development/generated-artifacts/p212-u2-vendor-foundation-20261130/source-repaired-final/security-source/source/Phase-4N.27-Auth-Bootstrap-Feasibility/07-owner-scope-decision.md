# Owner-scope decision

**REQUIRES EXTERNAL DISPOSABLE AUTH INFRASTRUCTURE**

The repository does not establish a legitimate purely local disposable Clerk issuer or a credential-free full authenticated middleware path. Installed source requires a secret before request processing. Host-derived publishable configuration and permissive secret-format checks do not authorize fake credentials.

The smallest defensible full-fidelity design is a dedicated disposable Clerk development environment, actual disposable session identity, and a later fixture-only bootstrap loading the unchanged app. No production scope change is recommended.

This decision describes the required dependency; it does not assert that an external environment is available or authorize creating one. The owner must separately decide whether to authorize a dedicated environment, credential/session lifecycle and exact external-service boundary. This phase does not solicit credentials.

After that decision and setup design, separately authorize resuming F-01 through F-07 corrections. Then perform the mandatory separate source review. Authentication feasibility does not approve a native campaign or resolve RELEASE/F2.

No implementation, credential provisioning, source correction, production authentication/security change, PostgreSQL/native execution or historical rerun is authorized by this report.

F-01–F-07 remain uncorrected. D1 INCOMPLETE. RELEASE unresolved. F2 unresolved. Native execution NOT AUTHORIZED. Health remains OPEN; activation and H5 remain unauthorized.
