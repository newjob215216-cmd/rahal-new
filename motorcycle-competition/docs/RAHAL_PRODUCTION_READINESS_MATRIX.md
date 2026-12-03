# RAHAL production-readiness matrix

## Scope and interpretation

This is the System Integrity phase inventory of release prerequisites. It is
not a deployment approval, a statement that a provider is configured, or a
claim that a live environment has been verified. Repository controls and
runbook coverage are separated from external evidence.

The only statuses used in this matrix are:

- **READY** — the repository has a documented, bounded control or configuration
  with sufficient local evidence for this matrix item; this is not a live
  environment claim.
- **UNVERIFIED** — the intended control is described or partly present, but
  the required evidence is not recorded.
- **BLOCKED — EXTERNAL** — evidence depends on a provider, credential,
  account, store, device, or environment outside the repository.
- **NOT READY** — a known failure or explicit release gap prevents treating
  the item as ready.

## Report and asset chronology

`FINAL_PRODUCTION_E2E_VALIDATION_REPORT.md` is a **historic report dated
2026-09-19**. Its recorded result was NOT READY, including a non-square
727x754 Expo icon, an HTTP 503 readiness response, failed aggregate gates, and
missing physical-device/provider/account evidence. Those observations are not
recast as current observations.

The current repository icon at
`artifacts/rahal/assets/images/icon.png` is square (754x754), so the icon
dimension item below is tracked separately from that historic report. A square
asset does not by itself establish store validation or release readiness.
In this phase the **development** API returned HTTP 200 from both
`/api/healthz` and `/api/readyz` after the API restart. That does not replace
the missing current **production** readiness and applied-migration evidence.

Garage Phase 2 remains **READY FOR VALIDATION, NOT SIGNED OFF**. It is not
represented as READY in this matrix merely because source or focused checks
exist.

## Database

| Checklist item | Status | Evidence boundary / remaining requirement |
|---|---|---|
| Applied migration verification | UNVERIFIED | The historic report recorded `/api/readyz` as HTTP 503 and identified database connectivity or migration-ledger mismatch as possible causes. The runbooks define ordered migration and catalog checks, but no current external ledger evidence is recorded here. |
| Migration history and ordering contract | READY | `docs/database-operations.md` documents immutable ordered migrations, startup non-migration, advisory-lock ownership, and schema/catalog verification boundaries. |
| Backup | UNVERIFIED | Backup policy, encryption, checksum, retention, and access controls are documented; the repository does not prove an enabled hosted backup or a recorded backup artifact. |
| PITR / WAL archiving | BLOCKED — EXTERNAL | Requires a selected database provider, WAL archive, isolated restore target, retention, and provider evidence. |
| Restore drill | UNVERIFIED | The isolated restore procedure and integrity checks are documented; an observed restore result is not recorded. |
| RPO/RTO | BLOCKED — EXTERNAL | Targets are expressly not promised until a provider configures and observes a recovery drill. |
| Schema integrity, ownership, and sync invariants | READY | Runbooks specify read-only orphan, uniqueness, revision, catalog, foreign-key, and synchronization checks; this records the contract, not a live result. |

## Storage

| Checklist item | Status | Evidence boundary / remaining requirement |
|---|---|---|
| Private bucket/container | BLOCKED — EXTERNAL | The application uses a provider-neutral abstraction, while selecting and provisioning a private encrypted bucket is external. |
| IAM / least privilege | BLOCKED — EXTERNAL | Exact-object, signed-upload, idempotent-delete, MFA, and separate operator access are documented; provider identities and grants are not evidenced. |
| Signed access | READY | The storage runbook documents exact `/objects/uploads/<safe-token>` references, authenticated downloads, owner/motorcycle scope, expiry, MIME/size limits, and safe not-found behavior. |
| Retention and deletion policy | UNVERIFIED | Retention, legal holds, account cleanup, and preservation of immutable ownership/workshop evidence are described; selected provider retention evidence is absent. |
| Cleanup and retry | NOT READY | Upload-claim and AI-media cleanup have bounded paths, but Garage/account post-commit object deletion uses best-effort settlement without an evidenced durable reconciliation queue. A failed provider deletion can leave an untracked object. |
| Attachment/photo authority | UNVERIFIED | The ACTIVE primary asset now authorizes private download, while `image_url` is a legacy fallback only without an active primary. Focused disposable-DB regression covers asset-only, stale mirror and legacy fallback; production storage and real-data compatibility remain unverified. |

## Authentication and account lifecycle

| Checklist item | Status | Evidence boundary / remaining requirement |
|---|---|---|
| Clerk production configuration | BLOCKED — EXTERNAL | Production Clerk keys, instance configuration, email delivery, and an approved account are external and are not recorded as values here. |
| Social providers | BLOCKED — EXTERNAL | Provider applications, redirect configuration, consent, and delivery depend on external identity providers. |
| Server-side authorization | READY | API and Control Center contracts place authorization on the server; signed-out admin access was denied in the historic report, while ordinary/admin authenticated live journeys remain unverified. |
| Account lifecycle and deletion | UNVERIFIED | Current account code and runbooks cover database, motorcycle, history, private object, AI, workshop, and billing boundaries, but the complete Clerk-to-retained-record lifecycle is not signed off. |
| Ownership, transfer, and public-share separation | READY | Existing architecture documentation protects ownership epochs, transfer credentials, public share credentials, and privacy boundaries as separate systems. |
| Admin audit/privacy boundary | UNVERIFIED | Control Center operations document server authorization and audit expectations; controlled authenticated admin evidence is not recorded. |

## AI

| Checklist item | Status | Evidence boundary / remaining requirement |
|---|---|---|
| Production AI key | BLOCKED — EXTERNAL | Provider credential and account configuration are external; no secret or value is recorded. |
| Model availability and configuration | UNVERIFIED | The API capability registry now distinguishes implemented-but-unverified text, receipt, vision and transcription from unavailable document/sound and absent streaming. Live provider and model availability have not been checked. |
| Rate limits | BLOCKED — EXTERNAL | Provider quota and account limits require external configuration and evidence. |
| Quotas / credit accounting | UNVERIFIED | Credit ledger and deduction boundaries exist, but quota behavior and complete live entitlement evidence are not recorded. |
| Provider failure and refund | UNVERIFIED | The phase requires failure/refund and idempotency verification; no provider execution evidence is recorded. |
| Media authorization | READY | The documented architecture requires owner-scoped media access and private storage authorization; generic document and sound analysis are not treated as available. |
| Conversation persistence and motorcycle context | UNVERIFIED | Code paths and audit findings identify these capabilities, but authenticated environment evidence is absent. |
| Source citations and evidence trust | UNVERIFIED | Citation support exists; manufacturer evidence layers and downstream trust boundaries still require one authoritative, consistently consumed registry. |
| Streaming | NOT READY | Streaming was not established in the inspected chat path; it must not be implied by the existence of text AI. |

## Maps and navigation

| Checklist item | Status | Evidence boundary / remaining requirement |
|---|---|---|
| iOS key | BLOCKED — EXTERNAL | Restricted Google Cloud key, bundle restriction, billing, and native build evidence are external. |
| Android key | BLOCKED — EXTERNAL | Restricted key, package/signing restrictions, billing, and native build evidence are external. |
| Web key | BLOCKED — EXTERNAL | HTTPS referrer restriction and deployed web-provider access are external. |
| API/key restrictions | BLOCKED — EXTERNAL | Google Cloud project, enabled APIs, Map IDs, restrictions, quotas, and rotation ownership are not repository evidence. |
| Google Cloud billing | BLOCKED — EXTERNAL | Provider billing and quota alerts are external prerequisites. |
| Web map / nearby search / route preview | UNVERIFIED | Provider-neutral services and web map configuration exist in code, but configured provider access and an authenticated live journey are not evidenced. |
| Google native navigation | UNVERIFIED | The config plugin and generated native seams are documented; real restricted keys, compiled native builds, traffic, and device behavior are not evidenced. |
| Navigation fallback | UNVERIFIED | Fallback and failure contracts exist, but the required device/provider boundary is not signed off. |
| Location permissions | UNVERIFIED | Permission declarations and truthful degraded states are documented; physical iOS/Android observations are absent. |
| Background ride tracking | BLOCKED — EXTERNAL | Native builds and physical devices are required; the mobile report explicitly records both platform runs as blocked. |

## Billing

| Checklist item | Status | Evidence boundary / remaining requirement |
|---|---|---|
| Apple configuration | BLOCKED — EXTERNAL | Store products, agreements, signing/provider configuration, account binding, and notification destination are external. |
| Google configuration | BLOCKED — EXTERNAL | Play products, base plan, service identity, Pub/Sub/OIDC configuration, and notification destination are external. |
| Products and entitlement authority | READY | `docs/billing-production-readiness.md` defines API-only entitlement derivation, permanent garage slot, Plus capacity, and account-bound provider lineage without client-supplied claims. |
| Receipts / purchase verification | UNVERIFIED | Provider verification routes and opaque-token contract are documented; live store receipt evidence is unavailable. |
| Renewals | BLOCKED — EXTERNAL | Requires Apple/Google sandbox or controlled provider events and external product setup. |
| Expiry and refund/revocation | UNVERIFIED | Locking access without deleting motorcycle history is specified; provider lifecycle evidence is not recorded. |
| Restore | BLOCKED — EXTERNAL | Requires native store clients, configured products, test accounts, and physical release-grade devices. |
| Notifications | BLOCKED — EXTERNAL | Apple Server Notifications V2 and Google RTDN delivery/authentication depend on external provider setup. |
| Promotion codes / Pro representation | NOT READY | The System Integrity brief records Plus-code creation as 501, incomplete promotion codes, and no current Pro representation; this phase does not claim a commercial completion. |

## Infrastructure

| Checklist item | Status | Evidence boundary / remaining requirement |
|---|---|---|
| Domain | UNVERIFIED | A deployment origin appears in the historic report, but ownership, DNS control, and release-domain evidence are not established by this matrix. |
| TLS | UNVERIFIED | HTTPS was observed for the historic origin; certificate lifecycle and current deployment evidence are not recorded. |
| CORS | UNVERIFIED | Server CORS/auth boundaries exist in code; environment-specific allowlists and current deployment evidence are not recorded. |
| Monitoring | BLOCKED — EXTERNAL | Provider observability configuration and retained service telemetry are external. |
| Alerts | BLOCKED — EXTERNAL | Alert routes, thresholds, ownership, and delivery require external operations configuration. |
| Logging and redaction | READY | Runbooks prohibit secrets, private object paths, and full connection strings in evidence; application readiness responses are intentionally redacted. |
| Readiness endpoint | UNVERIFIED | The historic 2026-09-19 report recorded `/api/readyz` HTTP 503 with `not_ready`; this is not a current measurement. The present deployed endpoint has not been checked in this phase. |
| Build/config validation | UNVERIFIED | Repository build and type checks were recorded in historic/focused reports, but those checks do not establish provider, store, device, or deployment readiness. |

## Mobile

| Checklist item | Status | Evidence boundary / remaining requirement |
|---|---|---|
| iOS signing | BLOCKED — EXTERNAL | Signing identity, provisioning, native build, and installable-device evidence are external. |
| Android signing | BLOCKED — EXTERNAL | Keystore/signing, native build, and installable-device evidence are external. |
| Permissions | UNVERIFIED | Location/background declarations and truthful denial handling are present; physical-device validation is absent. |
| Deep links | UNVERIFIED | Web/deep-link server tests and route handling exist; store-installed native link handling is not evidenced. |
| Store metadata | UNVERIFIED | Current square icon is distinct from the historic non-square report, but store listing, screenshots, metadata, and review requirements are not evidenced. |
| Privacy disclosures | UNVERIFIED | Privacy-sensitive ownership, location, private-object, AI, and billing boundaries are documented; store disclosures and current platform declarations are not signed off. |
| Native purchase and navigation modules | BLOCKED — EXTERNAL | `expo-iap` and Google Navigation SDK require signed native builds, provider configuration, and physical devices; web/Expo Go evidence is insufficient. |
| Background GPS continuity | BLOCKED — EXTERNAL | `PHASE17_MOBILE_TESTING.md` records iOS and Android physical validation as blocked and does not promise force-quit continuity. |
| Garage Phase 2 | NOT READY | READY FOR VALIDATION, NOT SIGNED OFF; source inspection and focused checks do not convert this phase into a sign-off. |

## Overall matrix conclusion

The matrix contains documented READY controls, but external prerequisites and
known gaps remain. It does not declare RAHAL production-ready. The historic
2026-09-19 report remains a dated record, not current evidence; the current
square icon is only one corrected repository condition. No migration, test
execution, provider configuration, production-data mutation, or release action
is asserted by this document.

## Sources

- `attached_assets/Pasted-RAHAL-SYSTEM-INTEGRITY-LAUNCH-FOUNDATION-This-is-a-new-_1790134367850.txt` — System Integrity objectives, protected systems, required checklist, status vocabulary, and Garage Phase 2 boundary.
- `docs/production-recovery-storage-runbook.md` — database recovery, private storage, IAM, signed access, retention, and cleanup contracts.
- `docs/database-operations.md` — migration ordering, backup/PITR limits, restore procedure, integrity checks, and explicit non-claims.
- `docs/billing-production-readiness.md` — entitlement authority, Apple/Google contracts, receipt lifecycle, and external sandbox prerequisites.
- `docs/control-center-operations.md` — Control Center authorization, audit, and privacy operations.
- `docs/phase1-garage-foundation-signoff.md` — focused Garage evidence and distinction between focused verification and aggregate readiness.
- `artifacts/rahal/docs/google-maps-navigation-setup.md` — map keys, restrictions, billing, native builds, and physical-device boundaries.
- `artifacts/rahal/PHASE17_MOBILE_TESTING.md` — mobile permission/background architecture and blocked physical-device evidence.
- `artifacts/rahal/app.config.js` and `artifacts/rahal/app.json` — current mobile/web configuration seams.
- `FINAL_PRODUCTION_E2E_VALIDATION_REPORT.md` — historic 2026-09-19 report, its NOT READY verdict, and its explicitly external-blocked evidence.
- `artifacts/rahal/assets/images/icon.png` — current square 754x754 icon asset.