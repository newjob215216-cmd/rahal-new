# Health Qualification Environment — security specification

**Controls required later, not controls verified today. NO NATIVE ACQUISITION IS AUTHORIZED BY THIS DOCUMENT.**

## Principal and capability separation

| Principal class | Future purpose | Forbidden conflation |
|---|---|---|
| Infrastructure administrator | Separately approved provisioning/access/lifecycle administration | Never collector identity |
| Object owner / migration principal | Separately authorized schema establishment and revision management | Not available to collector or ordinary application process by role inheritance |
| Application writer principal(s) | Accepted application operations against qualification only | No Production/Development/Beta credentials; no collector impersonation |
| Controlled qualification principal(s) | Future explicitly approved mutation, competition or fault scenarios | Not a read-only R1/R2/R4 role; no automatic escalation from collection |
| Dedicated collector principal | Narrow approved metadata/population SELECT visibility and safe observations | No ownership, DDL, DML, migration, repair/recovery, superuser or privilege escalation |
| Evidence reviewer/custodian | Review/custody of permitted receipts | Artifact access is not database execution authorization |

Effective permission proof must include inherited memberships, SET ROLE paths, PUBLIC/default privileges, column grants, schema/database CREATE and TEMP capabilities, relevant object/function ownership, role creation/replication/admin escalation, reachable security-definer functions, extensions, foreign/external access, large objects and server-side file/program paths. Deny or otherwise establish unreachability of forbidden indirect mutations; “SELECT only” syntax is not sufficient. No destructive negative permission probes are authorized.

Approved read-only session/transaction settings are defense in depth. They do not make a superuser/owner safe. Permission drift invalidates entry. Restricted row visibility must be reconciled with the R2 denominator, never resolved by silently switching to an owner role.

## Collector startup and process boundary

Future collector must be a reviewed standalone artifact with fixed source/executable/dependency hashes and launch identity. No imports from application bootstrap, shared DB bootstrap, Health/access/state helpers, migration tools, worker initializers, cache setup or repair paths. No Health endpoint or application startup.

Source inspection is necessary but insufficient: operator must independently attest actual launch hooks, injected runtime configuration, driver initialization statements, provider/proxy hooks and available capabilities. Missing proof blocks startup itself, not merely the first explicit query. No startup rehearsal is authorized here.

Process capabilities must restrict network destinations, executable paths, secret references and evidence output locations to the approved manifest. Database role restrictions alone cannot block an application-side write using another credential. No fallback environment-variable discovery, alternative database, arbitrary SQL/helper/function invocation, provider administration, lock experiment or automatic recovery. No collector code or role is created by this specification.

## Secret handling and target identity

Use the later selected operator-approved secret-management mechanism. Record reference IDs, environment/principal scope, authorized consumers and access/rotation procedures, never secret values. Credentials must be unique to qualification role classes; no Production/Beta/Development reuse. Do not send passwords, tokens, connection strings with credentials or private keys in chat.

Target manifests contain nonsecret identity and routing assertions, not discoverable credentials. Bind authenticated transport to the approved backend/project/database identity; TLS alone does not prove which database a proxy selects. Unauthorized redirect, replica routing, restored backend or ambiguous instance equivalence means STOP/BLOCKED.

Do not print environment variables, DSNs, driver connection objects or raw exception payloads that can carry credentials. No credential inspection occurs now. This document does not claim any available secret store or provider IAM feature is already configured.

## Evidence artifacts and data minimization

- Fix field/query/mechanism scope before collection; prefer counts and reason-coded groups over owner data. When row-level linkage is essential, use approved private identifiers or consistent pseudonyms with a separately controlled mapping, not public user identifiers.
- Do not infer that hashes anonymize low-entropy owner data. Keep private raw receipts access-controlled; publish minimized summaries with auditable derivation and completeness.
- Record authenticated provenance, UTC intervals, exact target/source/build/collector/manifest association, raw metadata types and decoding, result completeness, limits/errors and terminal acknowledgement/uncertainty.
- Content hashes establish integrity, not truth, origin, permission, completeness or target applicability. Preserve originals and append corrections/supersession records.
- Evidence custody must be independent of qualification database replacement/deletion. Define authorized readers/writers, approved storage protection, redaction and review/disposal policy before execution. No retention duration or encryption guarantee is invented here.
- Logs use nonsecret correlation IDs, scoped phase/status/SQLSTATE where approved and redacted diagnostics. No indiscriminate row dumps, tokens, full connection strings or private owner histories.
- Truncation, hidden rows, unreviewed export or unresolved redaction/completeness conflict makes evidence incomplete/BLOCKED; never silently reduce the denominator.

## Abort matrix

| Event | Required disposition |
|---|---|
| Wrong database/environment/resource or wrong replica | STOP/BLOCKED; reject association, no alternate target |
| Wrong schema/revision or schema drift | STOP/BLOCKED; no migrate, normalize, repair or regenerate manifest |
| Wrong build/release or old incompatible writer | STOP/BLOCKED; do not redeploy or disable issuer during collection |
| Unexpected writer/activity | STOP/BLOCKED; preserve interval limitations, no forced actor termination |
| Unexpected privilege/membership/capability | STOP/BLOCKED before further collection; no self-revocation or elevated fallback |
| Provider route ambiguity/failover or restored/replaced instance | STOP/BLOCKED; require fresh independent binding and approval |
| Application startup side effect, migration, repair or cleanup starts | STOP/BLOCKED; record possible effects without claiming rollback/no mutation |
| Collector, dependency, query, launch or manifest drift | STOP/BLOCKED; new review needed, no auto-accept |
| Missing/stale prerequisites, expired approval conditions | STOP/BLOCKED before startup/connection |
| Bounds exceeded, result truncation, incomplete visibility or unauthorized export | STOP/BLOCKED for affected evidence; no sampled PASS |

Record last acknowledged action, affected artifacts, suspected scope and unresolved effects; contact the responsible operator through the approved channel. Only the collector's own preapproved resource-close/disposal procedure is allowed. Do not automatically retry, repair, reseed, reroute, cancel others, destroy infrastructure or claim unobserved terminal outcomes. Resumption needs new review and separate authorization.

## Approval separation

Provisioning approval permits only its named administrative work. Population preparation, schema establishment, release deployment, read-only acquisition, controlled qualification and decommission have distinct scopes/principals. An owner signature is necessary but cannot waive missing technical evidence. Collector privileges are never broadened merely to make R3/R5/R6/R7 convenient.

G11/G49 remain CLOSED in retained scope; H3 remains CLOSED in retained scope; H4 remains CLOSED as design/readiness review. Pre-entry attestation remains DESIGNED. Security requirements here do not establish any new gate PASS.

```text
Qualification Environment = DESIGN ONLY
Infrastructure = NOT PROVISIONED
R1 = BLOCKED
R2 = BLOCKED
R4 = BLOCKED
Native Acquisition Eligible = NO
Health V9 = OPEN
H5 = NOT STARTED
G22 = NOT EXECUTED
G23 = NOT EXECUTED
AP01 = BLOCKED
```
