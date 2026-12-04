# Health V9 — U1 + U2 Production Binding Evidence Acquisition

## 1. Scope

**U1 = UNKNOWN. U2 = UNKNOWN. Gate: BLOCKED.**

Brief: `attached_assets/Pasted-RAHAL-HEALTH-V9-NEXT-GATE-U1-U2-PRODUCTION-BINDING-EVID_1791016892473.txt`.

Only actual API deployment identity and its explicit database configuration binding are in scope. No U3–U6 investigation, fence design, controls, schema redesign, migration or activation. H4 remains PASS; H5 remains BLOCKED; `health-v9-option-b-1` and the selected future format-column/two-partial-index direction are unchanged.

## 2. Sources inspected

**VERIFIED:** Current read-only provider calls:

- Replit deployment metadata.
- Railway all-accessible-projects inventory.
- Railway project service/environment inventory.
- Railway environment description, including live/staged service states.
- Railway project-wide recent deployment list, requested limit 50.

**VERIFIED:** Repository searches for provider names, API origins, database configuration references and deployment manifest filenames; current runtime Pool and Drizzle configuration; provider-neutral deployment-mode function. Existing `.replit` development workflow and mobile/EAS configuration evidence does not contain a proven production API binding. No source change since the preceding inspection supplies one.

**ABSENT:** No project-owned Railway/Vercel/Render/Fly API manifest or CI deployment binding was identified in the inspected repository/configuration scope.

**NOT APPLICABLE:** Test URLs, supported production flags and mobile build configuration are not evidence of a deployed API artifact-to-provider relationship.

No provider variable-value endpoint, raw connection string or credential was fetched. No SQL was executed.

## 3. U1 evidence

**ABSENT, scoped:** Replit returned `success=true`, `isDeployed=false` for this project. This is not a claim that no external deployment exists.

**VERIFIED:** Railway returned one accessible project and this resource inventory:

| Resource | Observed identity |
|---|---|
| Project | RAHAL Beta — `31f2459d-f8f5-40b6-aaeb-549745ceb4bd` |
| Environment | beta — `fdb4ba38-22c6-45bd-9ca9-fe6b8c597d04` |
| Service | Postgres — `8988bf8a-e742-4674-88c4-8ca37806caba` |
| Service state | live |
| Returned deployment | `9ff04fde-6480-477c-a941-400fb1cfd2dd`, SUCCESS, linked to the Postgres service and beta environment |

**ABSENT, scoped:** No API service was listed in either the service inventory or the environment description, including staged states.

**ABSENT, scoped:** The project-wide recent-deployment request returned only the Postgres deployment; no API deployment was returned. This is not an exhaustive historical claim beyond the provider response.

**UNKNOWN:** The actual production API may be elsewhere or outside current access. Neither source identifies its artifact/revision, service/environment or controller.

The search therefore extended beyond “Railway has Postgres”: it checked the API-side live/staged service inventory and project deployment history, and independently checked Replit plus repository references.

## 4. U1 classification

These fields refer to the **actual production API**, not the candidate database:

| Required field | Classification | Reason |
|---|---|---|
| A. Provider | UNKNOWN | No actual API deployment observed |
| B. Project | UNKNOWN | Database project's name/ID does not identify API project |
| C. API service | UNKNOWN | No service relationship identified |
| D. API environment | UNKNOWN | Observed beta is the database environment only |
| E. API deployment/revision | UNKNOWN | Returned deployment belongs to Postgres |
| F. API source commit/artifact | UNKNOWN | Repository source does not prove a deployed revision |
| G. Provider-linked API origin | UNKNOWN | No API service record links an origin |
| H. Authoritative deployment owner/controller | UNKNOWN | Accessible DB project ownership is not proof of API control |

**U1 = UNKNOWN**, not ABSENT.

## 5. U2 evidence

**VERIFIED:** `lib/db/src/index.ts` creates the runtime Pool using the DATABASE_URL configuration key. `lib/db/drizzle.config.ts` references that key for migrations.

**NOT APPLICABLE:** These source references do not identify a deployed environment, secret handle or database target. No runtime/migration principal conclusion is drawn.

**UNKNOWN:** No concrete API environment was identified in U1. Consequently, there is no authoritative API-side configuration record against which to inspect a DATABASE_URL resource relationship.

U2 inspection stopped at that prerequisite rather than retrieving database-side secret values or promoting the known Postgres service into a presumed target.

## 6. U2 classification

| Required link | Classification |
|---|---|
| Identified API environment | UNKNOWN |
| Its DATABASE_URL configuration/secret-reference ID | UNKNOWN |
| Reference-to-database resource relationship | UNKNOWN |
| Bound PostgreSQL service/resource ID | UNKNOWN |
| Bound database environment ID | UNKNOWN |

**U2 = UNKNOWN**, not ABSENT. The database service in §3 remains an observed resource with no proven API binding.

## 7. API deployment → database relationship

**UNKNOWN:** No provider-native variable/reference metadata, explicit service dependency, deployment manifest relationship or owner-supplied redacted binding connects an API environment to the observed database.

**NOT APPLICABLE:** A shared project name, mobile URL, successful public health check, variable name or same-project database would not close that relationship. No endpoint probe or hostname inference is substituted for it.

No credential value was retrieved, printed, hashed or compared.

## 8. Evidence chain

Every required arrow remains explicitly UNKNOWN:

```text
API artifact/revision [UNKNOWN]
        ↓ UNKNOWN
Provider project/service/environment for the API [UNKNOWN]
        ↓ UNKNOWN
API deployment [UNKNOWN]
        ↓ UNKNOWN
API environment [UNKNOWN]
        ↓ UNKNOWN
DATABASE_URL configuration/secret reference [UNKNOWN]
        ↓ UNKNOWN
Bound PostgreSQL resource [UNKNOWN]
```

Separately, the provider does verify:

```text
RAHAL Beta project
        ↓ VERIFIED
beta environment / Postgres live service
        ↓ VERIFIED
returned successful Postgres deployment
```

There is **no VERIFIED arrow** connecting that separate database-only chain to the required API chain.

## 9. Remaining unknowns

1. Which provider resource actually runs the production API, including its source artifact/current revision.
2. Which API environment owns the relevant configuration.
3. Which configuration/secret-reference handle supplies DATABASE_URL there.
4. Which specific PostgreSQL resource/environment that handle resolves to, established without revealing its value.
5. Which deployment owner/controller can authoritatively supply or expose this mapping.

These are U1/U2 evidence gaps only. U3–U6 have not been pursued.

## 10. Minimum owner evidence required

Provide a redacted provider metadata export, provider-backed configuration relationship, or an authorized read-only inspection channel exposing exactly the following non-secret fields.

### U1 packet

- Provider.
- Project ID/name.
- API service ID/name.
- Environment ID/name.
- Current deployment/revision ID.
- Source commit or built artifact ID.
- Provider-linked API origin, if available.
- Authoritative deployment owner/controller identifier or confirmation of responsibility for that service.

The packet must link these fields to the **same actual API deployment**. A collection of unrelated IDs or a public URL alone is insufficient.

### U2 packet, for that identified API environment

- API environment ID matching U1.
- DATABASE_URL configuration or secret-reference ID/handle, **not its value**.
- Database resource/service ID.
- Database environment ID.
- Explicit provider relationship showing that this reference resolves to that database; if an indirect secret store is used, its owner-confirmed reference-to-resource mapping.

No passwords, tokens, private keys, raw DATABASE_URL, connection strings or secret values. No role/grant/session metadata is requested yet.

If the provider's current tooling cannot expose reference-only relationships safely, an authorized deployment owner's redacted metadata or a suitably scoped inspection channel is the next evidence source. Do not retrieve a secret to reconstruct a missing relationship.

## 11. Gate decision

**BLOCKED — U1 + U2 PRODUCTION BINDING EVIDENCE ACQUISITION.**

**U1 = UNKNOWN:** current Replit metadata reports no active deployment; Railway live/staged inventory and returned project deployment history identify only Postgres; repository evidence identifies no actual production API artifact-to-service binding.

**U2 = UNKNOWN:** no concrete API environment exists in the observed evidence from which to establish its DATABASE_URL reference-to-PostgreSQL mapping.

The exact missing links are the U1 deployment identity packet and the U2 explicit reference relationship in §10. The controls gate **may not proceed** on current evidence.

Only this requested report is added. No runtime/schema/deployment/runner modification, migration creation/execution, roles/grants, privileged SQL, terminated session, canonical activation or H6/H7/H8 work occurred.

Verification: `git diff --check` PASS; migration journal verifier PASS (64 ordered/journaled migrations, exit 0); document whitespace and exactly 11 numbered sections PASS. Repository comparison confirms only this new report, with all tracked files unchanged. Provider calls were read-only metadata inspections; no SQL or privileged operation was executed.