# D10 final internal adversarial engineering review

## 1. Scope

This is the expressly requested adversarial review of D10, not D11 or a production
compatibility release. The supplied final-review brief and D10 closure audit govern
the work. Actual counterexamples were added before fixes. Existing D01–D09,
production readers, V9, schema, migrations and mobile caches are not edited.

Only bounded internal software behavior can PASS. Production compatibility remains
OPEN; API approval, shipped-binary behavior, lawful replay and privacy/security
approval are NOT_ESTABLISHED. No production V2 is activated.

## 2. Files reviewed

All four original D10 files were read: `src/lib/healthCompatibilityClosure.ts`,
`src/test/healthCompatibilityClosureFixtures.ts`,
`src/test/healthCompatibilityClosure.test.ts` (under `artifacts/api-server/`), and
`docs/health-v2-d10-compatibility-versioning-closure.md`.

The relevant current dependencies/readers were inspected directly, not assumed
from historical audit line numbers:

| Dependency | Observed boundary |
| --- | --- |
| `artifacts/api-server/src/routes/healthIntelligence.ts:168–208,231–256,299–343` | Current V9 filter differs from newest current-epoch Passport/history selection; categories/explanation omit calculation version |
| `artifacts/api-server/src/routes/passport.ts:192–218,263–266,468–498` | Read-only persisted Health adapter; restricted projection; JSON and HTML are separate |
| `artifacts/api-server/src/routes/saleListing.ts:158–186` | Passport composition and independent HTML inspection wording |
| `artifacts/api-server/src/routes/ai.ts:212–258` | Current-epoch newest Health selection omits calculation version from selected context |
| `artifacts/rahal/context/HealthContext.tsx:53–57,66–122,182–225` | Account/generation isolation, bike-keyed hydration, stale cache |
| `artifacts/rahal/lib/healthPhase9.ts:1–46` | Bike identity check and stale flags, not a future semantic cache identity |
| `lib/api-spec/openapi.yaml:4602–4627` | Literal V9 snapshot contract, ten categories |
| `lib/api-client-react/src/generated/api.schemas.ts:4491–4515`; `api.ts:11617–11630` | V9 literal TypeScript and unversioned operation |
| `lib/api-zod/src/generated/api.ts:7486`; `types/healthSnapshot.ts` | V9 literal Zod/TypeScript; not proof mobile invokes a runtime parser |
| `artifacts/api-server/src/lib/healthManifestClosure.ts:66–152` | Replay type, canonical pin binding, source scope/time and dependency guards; digest has no authority |
| `artifacts/api-server/src/lib/mileageEvidenceBoundary.ts:60–70,119–155,186–203` | Exact evaluation binding, time/epoch checks, no current/historical conflation or physical truth |
| `artifacts/api-server/src/lib/healthResearchLeakage.ts:18–24,43–78` | Microsecond-preserving time normalization and bounded descriptor-safe data guard |

D10 directly imports D09 and D08 helpers; D07 is a historical-context contract
dependency, not a newly wired production call. None of these dependencies changed.
The repository-only conditional reader risks are not evidence of an existing V2
deployment. Generated line numbers have shifted since the original audit.

## 3. Trust boundaries

`NODE_ENV=test` gates simulator creation; it is not an authorization sandbox.
The fixture issuer, registration metadata and simulated clock are trusted test
setup. Local WeakMap handles separate caller requests from registered frozen
metadata; a digest, row ID, copied handle or client claim is not authorization.

Grants restrict account, motorcycle, epoch, calculation, reader, purpose and
exclusive expiry. Cached reads recheck the grant and invalidation. Saved exact
configuration and historical pins are distinct from request convenience.
Replay/sufficiency and correction labels remain synthetic assumptions, not real
D09 approval or D07 adjudication. Public projections contain no raw manifest,
score or private source reference. History is an authorized internal reader and
now retains complete modeled historical context; it is not a public DTO.

## 4. Attack classes

All brief categories were considered; testing is bounded, not exhaustive:

| Brief category | Evidence / disposition |
| --- | --- |
| 1 Version identity | Every version dimension mutated and omitted/null/oversized; strict schemas; unknown/colliding selectors denied |
| 2 Selector | R5 exposed hidden manifest ambiguity; now denies rather than tie-breaking conflicting bundles |
| 3 History | R1 exposed identity loss/duplicate output; complete pins and idempotent handles now retained |
| 4 Passport | Positive scoped projection; wrong labels/claims/epoch denied; no real consent assertion |
| 5 Sale | Independent JSON/HTML/Sale claim attacks reject inspection/condition/verified/healthy |
| 6 AI | R2 exposed equal-request/different-evidence conflation; distinct handles now incomparable |
| 7 Mobile cache | Every request identity dimension attacked, copied token denied, stale/generation/refresh rules tested |
| 8 Rollback | Existing rollback, partial, interrupted and failed-refresh attacks retained; no actual binary migration |
| 9 Configuration | Saved/request mismatches, null/partial/unknown, engine/generation/severe and order checks |
| 10 Epoch/ownership | Account/bike/epoch mismatches and transfer invalidation; no prior-owner reauthorization |
| 11 Replay | R3 exposed redacted representation/unredacted replay label; blocked; D09 unavailable/deleted tests retained |
| 12 Generated contracts | All five layers independently attacked with semantic/category/enum/null/extra/missing field mutations |
| 13 Old client | Synthetic LEGACY_V9, candidate denial, omission review-required, unknown versions; binaries NOT_TESTED |
| 14 Public projection | Independent five-reader labels/claims checked; no manifests or generic-title field accepted |
| 15 Research/production | Literal/status search and import search: no production caller, no approval parameter or production writer |
| 16 Security | Restricted-grant reader/purpose positive and negative controls, forgery/clones/cross-simulator/expiry retained |
| 17 Ordering | Reversed keys, source/category order and equal timestamps; R4 duplicates now fail; history deduplicates handles |
| 18 Concurrency | Promise microtask interleaving: valid read, transfer, denied cache read; exact expiry; no distributed claim |
| 19 Test quality | Five red reproductions demonstrate original 105-test gap; every added admission test has positive controls |
| 20 Resource/DOS | Huge ID, depth, category/history/AI/layer/reader bounds attacked; no production sizing claim |
| 21 Cross-gate | D09 manifest and state checks, D07 exact historical pin mismatches; neither gate overridden |
| 22 V9 | Five direct frozen hashes and unchanged production paths |
| 23 Classification | Severity table below; not a blanket NO ISSUE declaration |
| 24 Fix policy | Four HIGH and one MEDIUM fixed narrowly; all failing attack assertions retained |
| 25 Report | This report has exactly the requested 14 sections |
| 26 Verification | Fresh focused/regression/typecheck/build and owning-agent startup/health checks passed |

## 5. Findings

**R1 — History identity loss and duplicate inflation.** The old history output
omitted schema/projection/target/domain, configuration ID/dimensions, historical
authority/correction and availability. Different registered meanings could produce
indistinguishable history entries, and repeated handles duplicated rows. The fix
preserves complete modeled versions, configuration and historical context plus row
identity and availability, and deduplicates handles without creating comparability.

**R2 — AI request equality was mistaken for identical evidence.** Two admitted
candidate rows with the same request pins but different D09 parameter manifests
returned `READ_ONLY_IDENTICAL_CONTEXT`. The fix requires both exact request and
same issued row identity. Different rows remain incomparable, even if their inputs
could ultimately be scientifically comparable; no such comparison is approved.

**R3 — Redacted representation advertised plain replay.** Registration accepted
`availability=REDACTED` with `replay=REPLAYABLE`; replay admission would accept
that pair. It now rejects `D10_REDACTION_STATE`. Explicit
`REPLAYABLE_WITH_REDACTION` remains a positive path subject to unchanged source
checks and synthetic sufficiency assumptions.

**R4 — Duplicate schema entries were silently normalized.** A malformed generated
shape with duplicate categories matched the row after set normalization. Strict
bounded semantic sets now reject duplicate categories/enums in rows and shape
layers, and duplicate public label categories. Reordering unique entries remains
valid; malformed duplicates are not silently repaired.

**R5 — Selector ambiguity hidden behind request pins.** Two individually admitted
rows can have equal request pins but different D09 parameters. The old selector
chose one by row ID. It now compares complete registered row content (excluding
only row ID) and returns no selection on conflicting bundles. Exact identical
content with distinct row IDs can retain deterministic ordering; none becomes
authorization or scientific preference.

## 6. Severity

| Finding | Severity | Final disposition |
| --- | --- | --- |
| R1 | HIGH | Fixed — lost per-row meaning invalidated the internal history contract |
| R2 | HIGH | Fixed — major AI context conflation despite no numerical score output |
| R3 | HIGH | Fixed — replay/redaction state disagreement |
| R4 | MEDIUM | Fixed — bounded fail-closed parser weakness |
| R5 | HIGH | Fixed — unrequested evidence choice hidden by deterministic tie-break |
| External binary/API/privacy evidence | OBSERVATION | Unresolved external gate, not classified away as an engineering defect |
| Trusted fixture issuer and clock | OBSERVATION | Explicit simulator premise, not production authentication/concurrency |
| Existing unversioned/newest readers | OBSERVATION | Conditional future integration risk; no V2 production importer exists |

No demonstrated production escalation is classified BLOCKER. No HIGH or MEDIUM
finding above is left unresolved. LOW/NO ISSUE are not substituted for missing
evidence.

## 7. Evidence

`src/test/healthCompatibilityClosure.test.ts` now contains named R1–R5 attack
reproductions and nine additional grouped adversarial tests, alongside all original
105 tests. Reproductions are not mock failure expectations: they asserted desired
safe behavior against the original implementation and failed.

- `/tmp/d10-review-reproductions.log`: **4 failed /105 passed /109 total**,
  **exit 1**. History duplicated a handle, AI returned identical context, redaction
  mismatch did not throw, duplicate shape did not throw.
- `/tmp/d10-review-selector-reproduction.log`: **1 failed /109 passed /110 total**,
  **exit 1**. After R1–R4 fixes, R5 returned an issued row instead of no selection.
- `/tmp/d10-review-focused-final.log`: all retained attacks and additional coverage
  pass; actual completed footer recorded below.

R1's retained assertion also checks full context after its duplicate-length
assertion. The original code visibly lacked those fields. No claim is made that
the first failed assertion executed subsequent assertions.

## 8. Fixes

Only D10 source/tests and its report are changed; this final-review report is new.
Fixtures were reviewed but required no edits.

Code evidence in `artifacts/api-server/src/lib/healthCompatibilityClosure.ts`:

- `semanticSet` at lines 12–13, row/shape schemas and projection label: reject
  duplicate semantic entries without widening types.
- `register` at lines 137–165: reject redacted/plain-replay contradiction.
- `select` at lines 205–219: complete-content ambiguity guard before sorting.
- `history` at lines 241–265: deduplicate issued handles, stable comparator,
  preserve complete pins and availability; all rows remain noncomparable.
- `compareForAI` at lines 278–287: same issued row and same request required.

No failing assertion was removed, weakened, reclassified away or changed merely
to pass. Original expected outcomes remain intact. No dependency or production
reader was modified to make the simulation pass.

## 9. Remaining limitations

Actual shipped clients, offline device stores, rollback binaries, provider
retention and deployed public pages are NOT_TESTED. EXTERNAL_DATA_REQUIRED.
The simulator cannot establish real consent, authorization, saved-configuration
truth, replay sufficiency, clock integrity or correction adjudication.

Synchronous calls execute without awaits. Promise tests model ordered
same-process interleavings, not mid-instruction races, multi-process workers or
distributed consistency. An already returned frozen result is not retractable.
No test asserts erasure of external copies after invalidation.

Inputs are data objects, not a public JSON transport. Duplicate raw JSON keys
already discarded by a caller's parser cannot be reconstructed; strings are
rejected here. A future wire parser needs its own API/security review. Unique
category order is modeled as set semantics, not a final display-order policy.
Resource limits are bounded test budgets, not production throughput/DoS assurance.
All trust setup can be controlled by code that owns the test issuer.

## 10. D09/D07 cross-gate status

D09 canonical manifests bind full content, scope, as-of, configuration, profile,
catalog and odometer pins. R2/R5 prevent omission of additional manifest parameters
from silently creating equivalent AI context or selector preference. R3 preserves
redaction labeling. Source deletion invalidates replay, purge/transfer revoke rows,
and no current-data fallback is added.

D07 historical mileage/authority/anchor/correction/as-of mismatches remain explicit;
today's mileage/configuration cannot replace a pinned historical request. D10
does not invoke D07 to create adjudication or recover unavailable history.

D09 production/policy remains OPEN. RETENTION_POLICY_REQUIRED,
PRIVACY_REVIEW_REQUIRED, SECURITY_REVIEW_REQUIRED, LEGAL_REVIEW_REQUIRED,
PROVIDER_VERIFICATION_REQUIRED, DEVICE_COPY_VERIFICATION_REQUIRED and
REPLAY_PRODUCTION_AUTHORIZATION_NOT_ESTABLISHED remain unresolved.

## 11. Production compatibility limitations

**D10_PRODUCTION_COMPATIBILITY_OPEN.** No public API/version negotiation, wire
shape, HTTP decision, migration, persistent candidate result, cache migration,
old-client support guarantee or legal/privacy approval exists.

The original readers' conditional future risks are preserved rather than silently
rewritten: history/Passport/AI may select newest within epoch without a future
version predicate; category/explanation and public HTML lack full future meaning;
mobile cache identity and literal generated V9 schemas require coordinated review.
Actual API negotiation, reader semantics, saved configuration authority rules,
generated/mobile/public/AI reconciliation and release evidence remain
API_REVIEW_REQUIRED / PRIVACY_SECURITY_REVIEW_REQUIRED / EXTERNAL_DATA_REQUIRED.

## 12. Test reruns

| Command/scope | Actual executed result |
| --- | --- |
| `NODE_ENV=test LOG_LEVEL=silent pnpm --filter @workspace/api-server exec vitest run --no-cache src/test/healthCompatibilityClosure.test.ts` | **1 suite /119 tests passed**, 20:35:46 UTC, 1.25 s, exit 0; `/tmp/d10-review-focused-final.log` |
| Relevant D01–D09, exact expanded 62-path command | **62 suites /2,238 tests passed**, 20:35:48 UTC, 266.72 s, exit 0; `/tmp/d10-review-d01-d09-regression.log` |
| `pnpm --filter @workspace/api-server run typecheck` | PASS, explicit exit 0; `/tmp/d10-review-typecheck-final.log` |
| `pnpm --filter @workspace/api-server run build` after source fixes | PASS, exit 0; `/tmp/d10-review-build-final.log` |
| Fresh API restart and health | PASS; port 5000 listening, `{"status":"ok"}`, exit 0; `/tmp/d10-review-health-final.log` |

The owning agent restarted the existing API workflow once after the fresh build.
Startup at 20:43:58.282 UTC reported port 5000 listening in
`/tmp/logs/RAHAL_API_20261001_204409_443_b28a2901.log`. The proxied health
request returned the response above with an explicit numeric exit; a fresh browser
capture confirmed it. Historical pre-review startup evidence is not substituted
for these checks.

The regression command is copied exactly from the prior authoritative
`/tmp/d10-d01-d09-regression.log` command, executed anew; the fully expanded paths
are recorded in the new log. Both final runners have zero failures/skips/expected-
failure exemptions and explicit exit 0. Counts are actual runner counts, not
arithmetic aggregation. Focused D10 and D01–D09 are separate runs.

## 13. Integrity

The five established V9 SHA-256 constants are unchanged; pre-review capture is
`/tmp/d10-review-v9-before.sha256`. The focused test independently checks the
same established constants. No V9 source/test, D01–D09 source/test, current reader,
schema, migration, mobile or generated-client file changed. No historical data
was rewritten. Regression integration tests use their existing disposable harness.

Final scope/whitespace/migration/hash verification is recorded in
`/tmp/d10-review-integrity-final.log`. Import search finds the D10 module only in
its tests/fixtures, not a production path. No app workflow is run by this reviewer;
the owning agent performs fresh startup/build verification.

## 14. Final D10 engineering status

**D10_ENGINEERING_REVIEW_PASS_WITH_REMAINING_NONBLOCKING_OBSERVATIONS.**
All five reproduced internal findings are fixed. Final focused/regression,
typecheck, fresh build and API startup/health checks passed. No identified HIGH
or MEDIUM finding remains unresolved. The limitations in §§9–11 remain; this is
not production approval, exhaustive assurance or independent external review.

**D10_PRODUCTION_COMPATIBILITY_OPEN. STOP AFTER D10 ADVERSARIAL REVIEW.**
No D11, production V2, public version negotiation, migration, cache migration or
public exposure.