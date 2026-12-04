# Health implementation authorization boundary

## 1. Current scope

**DECIDED:** This is documentation-only planning. No backend/client/test/configuration/schema/migration/candidate executable may change; no qualification, fixture, database mutation, commit, Main change or deployment is authorized. Future permission must be explicit, separately named and tied to exact reviewed scope. POWER/MAX below are recommendations, not grants.

**EVIDENCED:** Protected historical reference values come from `../health-v9-final-engineering-closure-report.md:442–451`. The post-fix route hash—not its superseded pre-fix hash—is the retained reference. These five values were observed to match at this turn's start:

| Protected asset | Established SHA-256 |
|---|---|
| `artifacts/api-server/src/routes/healthIntelligence.ts` | `226434980b5f1702acbc7d2e066943de3d22ca118770d2be109fb7e92f5cb7de` |
| `artifacts/api-server/src/lib/healthEngine.ts` | `38f65673e54cd06d4bcb0fe8b2d5211910a5bb59bcb2e35b5a45015dd029524b` |
| `artifacts/api-server/src/lib/healthEngine.test.ts` | `ca5aad70582caed842ec89c0fd514c792de65ac68253d4d65e25b7b82bfc78a2` |
| `artifacts/rahal/context/HealthContext.tsx` | `0d3c932d0ed64d247317ce5bffa291a68367f1919db754fbdf5b8a94c1d446ab` |
| `artifacts/rahal/lib/healthPhase9.ts` | `1234e5730b4e48103e607d5057df61bf229d70a1884f4d166c8da60c490530b1` |

**EVIDENCED:** The following are **observed current-turn preservation baselines**, not newly approved future implementation hashes or a substitute for an original accepted manifest:

| Option B asset | Observed SHA-256 |
|---|---|
| `artifacts/api-server/src/lib/canonicalHealthIdentity.ts` | `7c46bc34a80cc2c1c1760a7f83ee7273ca6058e11d73cc8672d7bea9cde87ff0` |
| `artifacts/api-server/src/lib/canonicalHealthIdentitySchema.ts` | `ff45a35923c88043e0fed918a9f6c7b44abc4426a9529d45517138cd92e0c989` |
| `artifacts/api-server/src/lib/canonicalHealthInputLoader.ts` | `e8211b669905ad484f20391fcb16bf72c48a86fbb3b9583e02f5e888c2e67ee3` |
| `artifacts/api-server/src/lib/canonicalHealthInputManifest.ts` | `c465645fd89594f75915239f030c9d39d18f7b06ee5de02207a451e3b807a64a` |
| `artifacts/api-server/src/lib/canonicalHealthIdentityEncoding.ts` | `c52136c67ba83e1ad99590b567077b75f022ea791f59ee098c4a79f28f90ef7e` |

**EVIDENCED:** The temporal candidate manifest records calculator hash above, patch hash `8c1d29d296fc47e4e3be54ff70aa5509dda45803fe8b7b52ae52702c63e87f6e` and 1,775 protected files (`../health-v9-final-temporal-implementation/manifest.json:175–184`). Those are historical candidate-reference facts, not a verified deployment or current-turn requalification of that entire older manifest. Its proposed after-hashes are not installed source baselines. The current turn compares all 2,567 tracked files before/after separately.

## 2. Future area-by-area change envelope

**INFERRED:** Every row describes only a possible later authorization. “Separate owner approval” is product/scope approval; implementation and execution are additional boundaries. Owner approval cannot establish a technical FK/ACK/clock fact.

| Area | Possible later changes / exact surfaces | Must not change under that permission | Model recommendation | Owner approval | Implementation authorization | Execution authorization |
|---|---|---|---|---|---|---|
| Backend implementation | Surgical `artifacts/api-server/src/routes/healthIntelligence.ts` admission/protection/finalization; reviewed helpers under `src/lib/` if exact design approved | Frozen engine/formulas/weights/evidence mapping, Option B membership/encoding, ordinary writer semantics by assumption, immutable history, hidden retries | MAX | Separate exact scope/design approval | Separate backend paths/regions/baselines | Separate native/API/campaign environment and commands |
| Client implementation | `artifacts/rahal/context/HealthContext.tsx`, `artifacts/rahal/lib/healthPhase9.ts`, actual active consumers for selected result/availability contract | Self-authorization, local calculator/uploader/outbox from an undecided policy, unproved server receipt, inferred legacy marker | POWER for bounded plumbing; MAX for authority/local admission | Q01–Q16 dependent choices and exact fields/classes | Separate named client approval; no duplicate absent `mobile/` implementation | Separate signed-in/native/web qualification |
| Cache lifecycle | `artifacts/rahal/lib/healthCacheLifecycle.ts`, `artifacts/rahal/lib/accountStorage.ts`, approved Garage/History/Maintenance notifications | Account generation promoted to epoch/access, invented TTL/lease/retention, unsafe loss of pending recovery, Passport weakening | POWER implementation after MAX race/privacy design | Retention/unknown/denial/transfer/delete semantics | Separate storage/cleanup/request-order diff | Separate actual AsyncStorage/crash/cleanup/race evidence |
| UI | `artifacts/rahal/app/health/[bikeId]/index.tsx`, related approved localization | Score truth/tier/verification by presentation, `'saved'` as storage certificate, stale content represented current | POWER; MAX reviews trust/privacy outcomes | Selected labels/fields/availability | Separate UI/localization scope | Separate legitimate signed-in UI/accessibility/localization checks |
| Schema | `lib/db/src/schema/rahal.ts` only if separately necessary/proven | New identity dimensions, full-T key or incompatible historical meaning silently introduced | MAX | Separate necessity, format and compatibility approval | Separate exact schema design; none selected now | Separate legitimate installed-schema verification |
| Migration | `lib/db/migrations/` only for a reviewed separately approved storage/cutover need | Editing applied migrations, retroactive history recalculation, coercing fixtures, unapproved identity activation or purge | MAX | Separate migration/cutover scope and data-risk approval | Separate new migration authorization; none proposed here | Separate migration execution, backups/recovery, issuer cutover and native receipts |
| Generated clients | `lib/api-spec/openapi.yaml`; any separately accepted temporal contract; `lib/api-client-react/src/generated/`, generator/export entry | Hand-edit generated output, expose private IDs/fingerprints automatically, infer account/epoch safety from current route-only query keys | POWER deterministic generation; MAX reviews authority DTO | Separate approved public contract/disposition/compatibility | Separate spec/generator/output baseline scope | Separate regeneration/static/full-consumer compatibility commands |
| HTTP transport | Health ingress/quota/middleware plus `lib/api-client-react/src/custom-fetch.ts` and relevant query consumers if required | Domain/quota truth changes, different-T coalescing, automatic failed-operation retry, delivery-time authorization extension, output on UNKNOWN | MAX for server terminal/ingress; POWER approved client plumbing | Separate error/release/trigger semantics where not already decided | Separate exact ingress/transport diff | Separate real HTTP/expiry/disconnect/duplicate receipts |
| Offline coordinator | Current Health/provider/lifecycle/sync surfaces; new module name only after design, not chosen now | Generic sync treated as permission or Health queue; local score upload by accident; implicit conflict resolution/last-write-wins | MAX design for auth/races; POWER bounded implementation | Reconnect trigger and Q02–Q06 choices | Separate selected coordinator branch approval | Separate platform/background/replay/reauthorization qualification |

**INFERRED:** Cross-area tests may later be added only with their own authorized scenario/fixture boundaries. `artifacts/rahal/tests/health-context.test.ts`, `health-cache-cleanup.test.ts`, server `src/test/phase9.integration.test.ts` and independent runtime qualification files are possible surfaces, not permissions. Existing protected `healthEngine.test.ts` is not the place to rewrite expected outputs to fit a new boundary.

## 3. Permission must name the layer

**DECIDED / EVIDENCED:** Three layers exist:

1. Active workspace source: existing protected route/provider/cache plus canonical libraries.
2. Documentary candidate: `../health-v9-final-temporal-implementation/b/`, reviewed separately and not Main. Its helper names such as `healthPhaseExecutor.ts`, `healthProtection.ts` and `healthEvaluationDto.ts` are not automatically installed production modules.
3. Deployment: running issuers/provider/schema not authenticated by this checkout.

**INFERRED:** A future authorization must identify which layer may change. “Apply the candidate” is insufficient while Phase 4C protection remains incomplete. An approved helper correction cannot silently expand into catalog/applicability/writer/schema changes. Additional transitive necessity returns to scope review before edits.

## 4. Non-negotiable exclusions and change triggers

**DECIDED:** Never under generic closure permission: numerical redesign, Health V2 wear implementation, historical recalculation, old-snapshot mutation, epoch bypass, owner-recorded evidence promoted to verification, premium truth, AI Health writes, bucket-start replacement for T, new exact-T fingerprint dimension, snapshot fallback after failed admission or success on UNKNOWN.

**INFERRED:** Reauthorize affected scope when:

- the proven narrow protection set requires ordinary-writer/coordinator/schema changes;
- installed constraints/trigger behavior or issuer cutover contradicts assumptions;
- source decoder/session/lineage changes would redefine canonical material;
- selected offline policy adds local calculation, queue, candidate upload, private retention or new access availability;
- an API/result/client contract change alters G22/G23/G24/G33/G34/G35/G37 correspondence;
- execution needs production data, new credentials/provider or a different environment/fixture population.

**DECIDED:** No guessed timeout, lease, clock margin, legal retention rule or encryption guarantee. Unknown quantities remain explicit prerequisites. G11/G49 are not reopened by convenience; affected contradictory evidence would need its own scoped adjudication.

## 5. Separate approval packets

**INFERRED:**

- **Owner/policy packet:** selected Q answers, exact target behavior, risks and exclusions; no technical waiver.
- **Implementation packet:** reviewed source proof, paths/regions/before-hashes, proposed diff, required public contract, unchanged assets, dependency/cutover/rollback limits.
- **Execution packet:** legitimate environment/schema/provider/issuer identity, authorized commands/cases/fixtures, per-operation settings, clocks, no-output/terminal rules, raw receipts/footer/exit and cleanup/disposal plan.
- **Population packet:** independently closed mandatory prerequisites and oracle plus exact seeds/stages/membership, no skipped scenarios.
- **Main/deploy packet:** separate later explicit owner action; absent here and not inferred from H20.

**BLOCKED:** Today there is only documentation permission. Technical design and selected policies are insufficient for H5; no executable patch, runner, fixture or command campaign is prepared.

## 6. Preservation and accounting

**EVIDENCED:** Only six Markdown outputs under this directory are created. Read-only file inspection, hashes and documentary consistency checks are not qualification. The before/after tracked comparison includes protected production source, tests, schema/migrations, configuration, existing reports and documentary candidates.

```text
source_changes = 0
production_changes = 0
database_operations = 0
tests_qualification = 0
fixtures = 0
runner_implementation = 0
configuration_changes = 0
commit_push_Main_deploy = 0
```

**DECIDED — FINAL STATUS**

HEALTH = OPEN  
OFFLINE HEALTH = POLICY INCOMPLETE  
IMPLEMENTATION = NOT AUTHORIZED  
EXECUTION = NOT AUTHORIZED

**DECIDED — NEXT AUTHORIZED TASK:** H2 — OFFLINE HEALTH OWNER DECISION PACKAGE REVIEW
