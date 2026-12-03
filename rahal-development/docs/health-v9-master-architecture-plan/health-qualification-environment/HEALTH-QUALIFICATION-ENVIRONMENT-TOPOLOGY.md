# Health Qualification Environment — topology and lifecycle

**Proposed topology, not provisioned infrastructure. NO NATIVE ACQUISITION IS AUTHORIZED BY THIS DOCUMENT.**

## Environment sequence and evidence authority

```text
Development -- reviewed source/artifact --> Health Qualification
Health Qualification -- scoped evidence + reviewed artifact --> Beta
Beta -- separately approved release --> Production

No shared database, credentials, writer population or automatic promotion.
Evidence never changes its original target/version/window.
```

| Environment | Purpose and trust boundary | Database role and expected persistence | Writer population | Deployment relationship | Evidence authority |
|---|---|---|---|---|---|
| Development | Iteration in the existing development context; unqualified as this new native evidence target | Development data supports engineering, not qualified history; persistence/reset policies are environment-specific and not newly attested | Developers, local API/tools/jobs; actual roster not investigated here | Produces reviewable source/build inputs, not proof of deployment elsewhere | Source and development-scoped observations only |
| Health Qualification | Dedicated isolated nonproduction evidence target, independent from Replit Development, historical Beta and Production | Real managed PostgreSQL, stable during each campaign; retained for declared review window; infrastructure may later be retired under approval | Separately registered API/jobs/schedulers/migrators/admin/test/provider actors; dedicated observer separated | Accepted artifact/schema installed only by later authorization; promotion is artifact review, not data movement | Exact native target/schema/release/population/window only; limitations travel with evidence |
| Beta | Preproduction product/integration acceptance; historical Beta / Competition remains a distinct existing purpose, never reused as qualification | Separate beta data/lifecycle; actual historical retention and database topology not asserted | Beta testers, deployed services, jobs and operators; actual roster requires its own inventory | Separately approved deployment after qualification review; no automatic cutover | Beta-specific behavior; not qualification or Production proof |
| Production | User-facing operational authority, separate high-trust boundary | Operational persistent records and protected history; retention/recovery policies need their own governance | Production authorized writers/operators/provider actors; not observed here | Separate release approval and target-specific validation | Actual Production facts only; cannot be inherited from a clone |

The arrow does not authorize deployment or imply that every historical environment already matches this model. Qualification is not a second production: no customer traffic, production credentials, authoritative record synchronization, operational dependency or unattended production fallback.

## Isolation acceptance requirements

- Distinct resource/database/runtime identities, service endpoints, credential scopes and access policies with owner/operator receipts.
- No Development or historical Beta secret reused; no cross-environment database grants, shared writer route or inherited old release connection.
- Application runtime may be any compatible separately managed mechanism; no Replit workspace gateway, dev process or dev credential may be required to operate or attest qualification.
- Match the intended future production major version, driver/runtime, transaction/pool/proxy and storage topology as closely as evidenced and reasonable. List each difference, affected conclusion and further proof needed. No topology is invented to claim equivalence.
- If Railway is later chosen, a **new isolated project/service** must establish these boundaries independently. Historical Railway RAHAL Beta / Competition is expressly excluded, even if it appears convenient or has spare capacity.
- Retain independently accessible evidence outside the database's deletion/restore boundary; infrastructure disposal must not destroy the only qualification receipts.

## Writer-state model

Every entry has an authenticated owner, runtime/artifact/storage/capability identity, time window, evidence source and completeness limits. Desired state is not an observed state.

| Writer class | Desired condition during future read-only R1/R2/R4 | Positive evidence and limits |
|---|---|---|
| Application API, all replicas | KNOWN QUIESCENT for relevant mutators; KNOWN ACTIVE / IN-SCOPE only if explicitly approved | Process/release/storage roster, ingress/jobs/capability condition and consistent observation contract; no Health HTTP call to discover routes |
| Background jobs | KNOWN QUIESCENT unless specifically accepted as active | Scheduler/queue/worker inventory, paused/disabled/drained condition and queued/in-flight work accounted for; silence is not proof |
| Schedulers / cron | KNOWN QUIESCENT unless accepted active | External as well as application schedules, invocation rights, next-trigger/in-flight visibility, interval controls |
| Migrations | KNOWN QUIESCENT throughout installed-schema observation | Deploy hooks, migration runners and administrative launch capability accounted for; ledger alone does not prove no future runner |
| Administrative operations | KNOWN QUIESCENT for mutators | Named administrative capability inventory and scoped operator controls; idle credentials still belong in R4 |
| Test/compatibility tooling | KNOWN QUIESCENT; no constructed scenarios in fact acquisition | CLI/CI/manual runners, legacy serializers and database capability inventory; excluded from production-intended set but not from actual connected capability roster |
| External/provider actors | KNOWN QUIESCENT only with sufficient positive scoped evidence, or approved KNOWN ACTIVE / IN-SCOPE | Provider maintenance/routing/replacement scope and limits; lack of visibility is UNKNOWN, never manufactured universal quiescence |

**NOT OBSERVED** means only that a defined observation found no activity. **UNKNOWN** means required identity/activity/visibility is not established. Both block conclusions requiring absence. KNOWN ACTIVE / IN-SCOPE must name permitted effects and observation consistency; it is not a quiescence certificate.

For R1 account for schema/replacement actors; for R2 account for every root/eligibility/state/epoch/source mutator and result consistency; for R4 include inactive-capable, old-version and external issuers. No permission to stop actors is granted by this design.

## Population and observation windows

Separate a future authorized population-preparation/write interval from a later read-only collection interval. Use traceable supported workflows/imports, not direct fixture insertion as a denominator shortcut. The full eligible/unknown/excluded accounting must survive filtering, RLS, pagination and schema-version differences. Define an approved coherent observation mechanism; transaction snapshots cannot establish external process-roster simultaneity by themselves.

Changes between receipts require explicit time association and consistency reasoning. If actors cannot be excluded or observed sufficiently, affected conclusions remain BLOCKED rather than invoking a fictional global fence.

## Provisioning, ownership and retirement

Owner/operator must designate infrastructure owner, data steward, release owner, security reviewer, collection operator, evidence custodian and retirement approver; one person may hold multiple roles only with explicit accountability. No actual people or infrastructure are assigned here.

Provision → schema establishment → candidate deployment → source/build association → writer registration → evidence attestation → native acquisition eligibility → separate execution authorization → binding verification → R1/R2/R4 → separately authorized R3/R5/R6/R7.

Before future provisioning, record purpose, campaign scope, resource ownership/cost responsibility, review/renewal trigger, approved persistence and evidence custody, plus eventual decommission authority. Do not invent a calendar TTL or legal retention period. Owner reviews continued need after campaign completion, suspension, target change or loss of accountable ownership. Long-lived use requires explicit renewal and current registry entries, not silent permanence.

Restore/rebuild/replacement creates a new association and invalidates affected receipts. Preserve historical receipts with supersession/limitation notices; do not rewrite them or pretend their hashes prove the new instance. Retirement is a separate destructive action requiring explicit approval and evidence-preservation review, not a collector cleanup step.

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
