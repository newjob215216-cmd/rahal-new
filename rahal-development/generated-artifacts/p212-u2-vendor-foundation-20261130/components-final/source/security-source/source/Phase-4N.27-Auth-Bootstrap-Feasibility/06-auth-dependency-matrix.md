# Authentication dependency matrix

| Dependency | Status | Basis / unresolved obligation |
|---|---|---|
| Clerk package versions | KNOWN | Installed Express 2.1.64, backend 3.16.13, shared 4.30.2 |
| Actual Clerk middleware/order | KNOWN | app.ts:181–219 and SDK adapter source |
| Environment lookup and defaults | KNOWN | Express utils loadClientEnv/loadApiEnv |
| Whitelist disposable child configuration | REQUIRES DISPOSABLE CONFIGURATION | Not implemented for full app |
| Publishable configuration lookup/host derivation | KNOWN | shared keys.js:49–54 |
| Genuine dedicated-instance publishable configuration | REQUIRES DISPOSABLE CONFIGURATION | Must not reuse workspace or invent issuer |
| Secret assertion before processing | KNOWN | backend:7484–7498,3952–3955 |
| Genuine isolated secret configuration | REQUIRES EXTERNAL SERVICE | No approved dedicated issuer provisioned/identified |
| Disposable account/environment lifecycle | REQUIRES EXTERNAL SERVICE | Availability, creation, retention and revocation not verified |
| Token/session source | REQUIRES EXTERNAL SERVICE | Genuine disposable session required for strict Clerk-derived ownership |
| Bearer/cookie parsing and auth context creation | KNOWN | Backend token dispatch; Express req.auth installation |
| Signed test-header path | KNOWN | authenticatedUserId test branch; insufficient for strict Clerk-derived identity |
| Request headers/Host/origin isolation | REQUIRES DISPOSABLE CONFIGURATION | Real request shape, no inherited cookies/forwarded host |
| Optional JWT public-key verification | KNOWN | SDK source supports local verification; does not remove secret/issuer requirements |
| Exact permitted runtime network behavior | REQUIRES DISPOSABLE CONFIGURATION | Cache/JWK/handshake/telemetry paths must be constrained and later observed |
| Production authorization/access middleware | KNOWN | Existing source; not runtime-qualified here |
| Garage access middleware | KNOWN | Actual pre-router owner-lock/access path |
| Route dispatch and five callback paths | KNOWN | Production router composition and actual handlers |
| Current reduced qualification composition | NOT FEASIBLE UNDER CURRENT SCOPE | Cannot claim production middleware fidelity unchanged |
| Existing local disposable Clerk issuer | NOT FEASIBLE UNDER CURRENT SCOPE | No repository-supported implementation found |
| Native/private DB bootstrap | NOT FEASIBLE UNDER CURRENT SCOPE | Explicitly prohibited to execute in this phase |

No unresolved source question is silently marked runtime-proven. KNOWN means source-known, not successful execution. External account provisioning details remain unknown rather than inferred from general Clerk knowledge.
