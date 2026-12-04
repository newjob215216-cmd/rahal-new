# Health V2 D10 — internal compatibility/versioning closure contract

## 1. Current V9 preservation

Governing source: [D10 closure audit](health-v2-d10-compatibility-versioning-closure-audit.md), read in full. D08 and D09 engineering contracts remain closed and unchanged; D09 production/privacy policy remains OPEN. This is an internal contract and synthetic simulation, not a production selector, wire format or release decision.

Current repository facts (audit §§1–4, 12): `9.0.0` is the maintenance/service/history proxy, not measured physical condition. `healthIntelligence.ts:168–208` selects current calculation by exact version, fingerprint and current ownership epoch. DB uniqueness already includes calculation version; the fingerprint is not a complete historical manifest. Saved catalog configuration determines V9 identity dimensions; severe-use remains caller-supplied (`maintenance.ts:44–97`). History does not reconstruct absent original context from today's configuration. None of these behaviors, factor/status meanings or stored rows is altered.

Classification vocabulary throughout: **PASS** means executed bounded software checks only; **OPEN** is unresolved production readiness; **NOT_ESTABLISHED** means no supporting approval/guarantee; **NOT_TESTED** denotes real operational/binary behavior not exercised; **EXTERNAL_DATA_REQUIRED** denotes release/provider/device evidence; **API_REVIEW_REQUIRED** denotes negotiation/reader/wire decisions; **PRIVACY_SECURITY_REVIEW_REQUIRED** denotes disclosure, authorization and D09 policy.

**Status:** PASS — immutable-file checks; OPEN — production coexistence; NOT_ESTABLISHED — unchanged deployed behavior by observation; NOT_TESTED — live history inventory; EXTERNAL_DATA_REQUIRED — deployment inventory; API_REVIEW_REQUIRED — future coexistence; PRIVACY_SECURITY_REVIEW_REQUIRED — future disclosure.

## 2. Version identity

`healthCompatibilityClosure.ts` defines separate calculation, schema, projection, semantic-target/domain, configuration and profile dimensions. Scope separately pins account, motorcycle and epoch. Historical row identity, replay state and complete cache identity are separate concepts. Future input uses `FUTURE_CANDIDATE_INTERNAL_ONLY`, not `10.0.0`, a production name or a measured-condition claim.

Future rows bind the full D09 canonical manifest representation, not a caller-supplied digest. Manifest version, scope, as-of, saved configuration, profile, catalog, odometer authority/value/anchor and target/domain must match. Canonical equality does not authorize access; local issued grant identity is also required. No manifest is exposed by the projection.

**Status:** PASS — distinct pins and mismatch tests; OPEN — final identifiers; NOT_ESTABLISHED — version registration authority; NOT_TESTED — deployed negotiation; EXTERNAL_DATA_REQUIRED — client version inventory; API_REVIEW_REQUIRED — identifiers; PRIVACY_SECURITY_REVIEW_REQUIRED — identity linkability.

## 3. Version selection contract

Typed internal request schemas distinguish explicit selector, omitted selector, legacy, future-simulation and unknown client. Outcomes include `UNSUPPORTED_VERSION`, `VERSION_REQUIRED`, `LEGACY_CONTRACT_REVIEW_REQUIRED`, `CLIENT_UNKNOWN`, `CLIENT_SCHEMA_MISMATCH`, `VERSION_MISMATCH`, `INCOMPATIBLE_PROJECTION_OR_SEMANTICS`, `UNAVAILABLE_HISTORICAL_VERSION` and denial. These are internal labels, not HTTP codes or a public error shape.

Omission deliberately yields a review-required state even for the synthetic legacy adapter; it does **not** change the existing omitted-version V9 endpoint. `select` admits exact scoped identities first, then orders only admitted candidates; it never chooses arbitrary latest across versions. Historical exact-time comparison is microsecond-preserving. Equal timestamps sort deterministically by row identity, not scientific comparability. Unknown calculation identities cannot be registered as either known semantic meaning.

Adversarial-review fix: admitted candidates whose full registered content differs
(apart from row ID) yield no selection. A row-ID tie-break cannot choose different
D09 parameter/evidence bundles hidden behind equal request pins.

**Status:** PASS — selection/omission/tie tests; OPEN — reviewed legacy default; NOT_ESTABLISHED — production selector; NOT_TESTED — traffic negotiation; EXTERNAL_DATA_REQUIRED — external consumers; API_REVIEW_REQUIRED — omission/failure behavior; PRIVACY_SECURITY_REVIEW_REQUIRED — nonrevealing denial.

## 4. Reader firewall

The following matrix is **repository inventory plus proposed internal admission**, not a claim that current readers already execute the simulation. Every modeled reader requires scoped epoch, version visibility, configuration, replay state and source availability. Explicit candidate support is test-only; no production reader is future-capable. Unknown versions deny and unavailable versions are classified rather than replaced.

| Reader | Present repository behavior (governing audit) | Internal modeled rule |
| --- | --- | --- |
| `/health` | V9-filtered current calculation; version returned | Exact selected identity |
| `/recalculate` | Same V9 filter; immutable reuse possible | Exact identity; no version conversion |
| `/categories` | Same current V9 path; projection omits version | Require version/projection label |
| `/explanation` | Same current V9 path; projection omits version | Require version/category meaning |
| `/history` | Current epoch, newest rows, no version predicate | Labeled scoped rows; no continuous trend |
| Passport | Current epoch newest row, JSON version, HTML lacks version | Explicit identity and separate JSON/HTML labels |
| Sale | Passport composition; HTML “inspection” label lacks version | No inspection or measured-condition claim |
| AI | Current-epoch newest row; Health projection omits version | Exact read-only semantic context |
| HealthContext | Account generation guards; bike-keyed entries | Full semantic scope |
| Durable cache | Phase9 account key; inner bike key | Account/bike/epoch/version/schema/projection/config/time |
| Health trend/history | Date/score points lack per-point version | No connected incompatible trend |
| Old cached V9 | Stale display may survive failed refresh | V9-only adapter, no future interpretation |
| Hypothetical future cache | No production implementation | Candidate-only exact request identity |
| OpenAPI | Literal V9 calculation version | Independent shape agreement required |
| Generated TypeScript | V9 literal follows spec | Independent shape agreement required |
| Generated client | Current unversioned operations | Explicit modeled request identity |
| Generated Zod | V9 literal schema | Independent shape agreement required |
| Mobile model | Local V9 types, runtime parse not established | Independent shape agreement required |
| Public JSON / HTML | Distinct rendering paths | Independently match version, meaning and categories |

Current facts are supported by audit §§1–10 and cited `healthIntelligence.ts`, `HealthContext.tsx`, `healthPhase9.ts`, OpenAPI and generated sources. `readerContract.currentProductionV9Only` expresses the **existing supported contract**, not that unfiltered history/Passport/AI selectors are proven future-safe. Their conditional future risk remains unchanged. No V2 rows are inserted to trigger that risk.

**Status:** PASS — all 20 modeled readers tested; OPEN — per-reader rollout; NOT_ESTABLISHED — existing future-safe selectors; NOT_TESTED — shipped readers; EXTERNAL_DATA_REQUIRED — release inventory; API_REVIEW_REQUIRED — reader plan; PRIVACY_SECURITY_REVIEW_REQUIRED — projections.

## 5. Mixed history

The synthetic history model keeps per-row calculation meaning, epoch, configuration/profile, exact time and replay state. Unknown/forged handles disclose no row; deleted/transfer-revoked rows disappear from the authorized simulation. Existing unavailable source is labeled unavailable for replay rather than recreated. Candidate rows between V9 rows never create one continuous trajectory; even same-version numerical comparability is not granted without a reviewed comparison model. No aggregate score or chart is produced.

Adversarial review found that the original projection omitted full identity pins.
It now retains complete modeled versions, configuration/historical context,
availability and row identity. Duplicate handles are idempotent. This is the
authorized internal history view, not a public history wire contract.

V9 → candidate → V9 chronology and equal-time ordering are explicit fixtures. Unknown future versions are rejected, not labeled V9. No production history row is rewritten.

**Status:** PASS — chronology and no-trend tests; OPEN — presentation policy; NOT_ESTABLISHED — cross-version comparability; NOT_TESTED — production mixed history; EXTERNAL_DATA_REQUIRED — old trend behavior; API_REVIEW_REQUIRED — history contract; PRIVACY_SECURITY_REVIEW_REQUIRED — old-epoch visibility.

## 6. Passport / Sale / AI

Read-projection simulations accept only issued row/grant handles and a version/meaning/projection/category-bound label. They emit no raw manifest, source identity, private input, snapshot ID or score. Replay state does not become proof. Sale cannot submit an “inspection” claim; candidate meaning is `UNVALIDATED_CANDIDATE`. AI is read-only; numerical comparability is never granted.

This models a minimum safe boundary, not a replacement public DTO. Current Passport, Sale and AI routes remain unchanged; their unfiltered-newest conditional risk remains OPEN.

**Status:** PASS — bound projection tests; OPEN — approved public fields; NOT_ESTABLISHED — lawful disclosure; NOT_TESTED — current production V2 rendering; EXTERNAL_DATA_REQUIRED — public consumers; API_REVIEW_REQUIRED — projection formats; PRIVACY_SECURITY_REVIEW_REQUIRED — disclosures.

## 7. Mobile cache

The in-memory cache model binds account, motorcycle, epoch, every version dimension, saved configuration, historical authority/time, reader, client, purpose and selector. Generation and exclusive expiry are checked on read; grant expiry and row invalidation are checked again. A cache token is a local WeakMap identity; forged keys and clones deny.

V9 cannot satisfy a candidate request or vice versa. Account/bike/epoch switches, stale generation, expired entries, failed refresh, partial sync, interrupted migration and rollback fail closed. No cache mutation/relabel/overwrite primitive exists. This restrictive model does not implement offline migration or replace today's stale-V9 display policy.

**Status:** PASS — cache switch/stale tests; OPEN — release/offline plan; NOT_ESTABLISHED — device erasure; NOT_TESTED — real device cache; EXTERNAL_DATA_REQUIRED — released storage; API_REVIEW_REQUIRED — future identity; PRIVACY_SECURITY_REVIEW_REQUIRED — account/epoch cache scope.

## 8. Configuration authority

Future rows require explicit `SAVED_EXACT` configuration and non-null variant, market, language, engine and generation. Null remains unknown and cannot be supplied by request convenience. A partial applicability triple rejects. Complete or partial requested fields must equal saved fields, including severe-use; mismatches do not create another authoritative calculator. Configuration ID/version and profile version are independently pinned.

This is a conservative internal future admission model, not a policy amendment to V9. Current V9 continues using saved identity dimensions and caller-supplied severe-use. Saved catalog authority is not proof of exact physical fitment. Same fingerprint cannot establish original request context.

**Status:** PASS — unknown/partial/dimension/severe tests; OPEN — future mismatch policy; NOT_ESTABLISHED — physical fitment; NOT_TESTED — production configuration changes; EXTERNAL_DATA_REQUIRED — actual configuration evidence; API_REVIEW_REQUIRED — errors/context; PRIVACY_SECURITY_REVIEW_REQUIRED — authority disclosure.

## 9. D09 replay firewall

D09's `ReplayState` is reused: `STORED_RESULT`, `REPLAYABLE`, `REPLAYABLE_WITH_REDACTION`, `UNAVAILABLE_TO_REPLAY`. V9 may only register as stored-result with no V2 manifest. Replay requests require the two replayable states plus admitted availability. Deleting a source invalidates replay monotonically; display of an issued stored representation does not imply fresh proof. Purge/transfer revocation cannot be undone by later source invalidation.

Review hardening rejects `REDACTED` representation with plain `REPLAYABLE`;
the explicitly redacted replay state remains distinct.

The fixture issuer supplies trusted replay/sufficiency assumptions. The D10 model is not the D09 authorization engine, a real recomputation or legal approval. Binding to full canonical manifest plus local grant does not promote hash equality into authority.

**Status:** PASS — D09 pins/states/deletion tests; OPEN — D09 production policy; NOT_ESTABLISHED — lawful replay; NOT_TESTED — providers/recomputation; EXTERNAL_DATA_REQUIRED — retained-source evidence; API_REVIEW_REQUIRED — replay presentation; PRIVACY_SECURITY_REVIEW_REQUIRED — redaction sufficiency.

## 10. D07 mileage / historical context

Historical context pins exact as-of, mileage value, authority decision/version, dated-anchor identity, correction state and manufacturer source version. Request disagreement yields `HISTORICAL_CONTEXT_MISMATCH`, never current-data substitution. Manifest binding verifies the corresponding D09 odometer/as-of pins; the correction label is a separate trusted fixture assumption, not recomputed D07 adjudication.

Future-recorded clock use is rejected by D09 manifest admission; simulation time cannot precede row as-of. Historical context unavailable in V9 is not recovered from a fingerprint. Synthetic V9 contexts in fixtures are explicit test setup and are not claims that real V9 rows retain them.

**Status:** PASS — historical mutation tests; OPEN — production historical resolution; NOT_ESTABLISHED — real retained context; NOT_TESTED — historical recomputation; EXTERNAL_DATA_REQUIRED — source availability; API_REVIEW_REQUIRED — unavailable context; PRIVACY_SECURITY_REVIEW_REQUIRED — historical rights.

## 11. API / OpenAPI contract

The internal envelope models calculation semantics, schema, projection, compatibility, scoped epoch, configuration applicability, replay and availability. It is deliberately not a wire format. No URL/header/query negotiation, HTTP status, public error representation or final JSON shape is chosen. Production boundary always denies and returns review requirements; there is no production approval parameter.

**Status:** PASS — production-deny boundary; OPEN — all wire decisions; NOT_ESTABLISHED — approved API; NOT_TESTED — negotiated traffic; EXTERNAL_DATA_REQUIRED — API consumers; API_REVIEW_REQUIRED — entire wire contract; PRIVACY_SECURITY_REVIEW_REQUIRED — envelope minimization.

## 12. Generated client / Zod boundary

Review hardening rejects duplicate category/enum entries in every modeled shape
and row, plus duplicate public category labels. Reordering unique entries remains
set-equivalent; malformed duplicates are no longer silently normalized.

Five synthetic shapes represent server DTO, OpenAPI, generated TypeScript, generated Zod and mobile model. Exact calculation/schema/projection/semantics, category set, enum set, nullability and replay presence must agree. Reordering canonical sets is harmless; added/removed categories, expanded enums, nullability changes, missing version/replay and changed schema/projection fail closed.

This uses explicit Zod data admission, not regeneration or runtime tests of installed clients. A declared TypeScript/Zod type alone is not evidence that mobile validates every network response.

**Status:** PASS — each of five layers independently mutated; OPEN — coordinated generated contracts; NOT_ESTABLISHED — shipped parsing; NOT_TESTED — old binary; EXTERNAL_DATA_REQUIRED — binary inventory; API_REVIEW_REQUIRED — reconciliation plan; PRIVACY_SECURITY_REVIEW_REQUIRED — parser disclosure boundaries.

## 13. Old client safety

The synthetic `LEGACY_V9` adapter accepts explicitly identified, compatible V9 and denies candidate/unknown semantics. Omitted selector is legacy-contract-review-required, not an invented production default. Missing replay/version fields reject the internal shape. Stale offline tokens do not supply a fresh result.

Audit fixture 7 requires a shipped binary: only its **synthetic adapter counterpart** is exercised. The actual old-client acceptance criterion remains NOT_TESTED. No binary was provided; no installed-client compatibility claim is possible.

**Status:** PASS — synthetic old adapter; OPEN — released-client safety; NOT_ESTABLISHED — backward binary compatibility; NOT_TESTED — shipped binaries; EXTERNAL_DATA_REQUIRED — actual binaries/telemetry; API_REVIEW_REQUIRED — minimum support/defaults; PRIVACY_SECURITY_REVIEW_REQUIRED — old caches.

## 14. Offline / rollback

New/old server-client-cache combinations are modeled through explicit requested semantics and issued cache scope. `FAILED_REFRESH`, `PARTIAL`, `INTERRUPTED`, `ROLLBACK`, account switch, generation change and transfer are denial cases. Rollback cannot relabel candidate as V9. No stale cache can overwrite or satisfy incompatible newer semantics.

There is no production cache migration, synchronization, eviction schedule, backup restore or offline deletion guarantee.

**Status:** PASS — interruption/rollback matrix; OPEN — release rollback plan; NOT_ESTABLISHED — offline deletion; NOT_TESTED — device migration; EXTERNAL_DATA_REQUIRED — real offline copies; API_REVIEW_REQUIRED — rollout protocol; PRIVACY_SECURITY_REVIEW_REQUIRED — restoration/erasure.

## 15. Public JSON / HTML

JSON and HTML are distinct reader identities, independently tested against calculation, meaning, projection and categories. V9 label with candidate data, candidate label with V9 data, candidate “inspection,” V9 category names around candidate explanation, missing/unknown version and arbitrary added fields reject.

No HTML renderer was changed. A version-bearing internal DTO does not establish that existing public HTML displays that meaning safely; current HTML limitations from audit §8 remain.

**Status:** PASS — independent JSON/HTML validation; OPEN — public rendering design; NOT_ESTABLISHED — production semantic rendering; NOT_TESTED — live future pages; EXTERNAL_DATA_REQUIRED — public consumers; API_REVIEW_REQUIRED — approved display; PRIVACY_SECURITY_REVIEW_REQUIRED — minimized labels.

## 16. AI compatibility

Review hardening requires the same issued row as well as exact request equality
for `READ_ONLY_IDENTICAL_CONTEXT`. Distinct registered evidence/parameter bundles
remain incomparable even when their request pins match.

Admitted context includes calculation, semantic meaning, replay, configuration applicability, epoch and availability. `compareForAI` requires AI reader requests and exact pinned context agreement. Different versions, ages or historical authority contexts return incomparable; even identical context returns read-only identity, never score comparability or physical truth. No fill-from-V9, invented version or latest fallback path exists.

AI routes, prompts and provider calls are untouched; no LLM compliance test or provider retention claim is made.

**Status:** PASS — incompatible AI context tests; OPEN — approved AI projection; NOT_ESTABLISHED — model adherence; NOT_TESTED — real AI outputs; EXTERNAL_DATA_REQUIRED — provider/release evidence; API_REVIEW_REQUIRED — AI context contract; PRIVACY_SECURITY_REVIEW_REQUIRED — provider exposure.

## 17. Adversarial matrix

Exact audit §15 numbering is retained in `healthCompatibilityClosureFixtures.ts`; all 40 cases have individual tests and a successful scoped positive control before the adversarial branch.

| # | Synthetic checked boundary |
| --- | --- |
| 1 | Newer V9 and older candidate still explicitly select V9 |
| 2 | Newer candidate does not silently switch Passport's explicit V9 request |
| 3 | V9 → candidate → V9 dates never form continuous trend |
| 4 | Unsupported selector is not coerced |
| 5 | Legacy omission needs reviewed contract, not candidate default |
| 6 | Legacy parser cannot request candidate |
| 7 | Synthetic old shape rejects candidate; real binary remains NOT_TESTED |
| 8–10 | Variant, market and language mismatches separately reject |
| 11 | Unknown saved dimension stays unknown |
| 12 | Different request triple does not override saved authority |
| 13 | Severe-use mismatch is explicit |
| 14 | Equal supplied digest cannot prove original context |
| 15–16 | V9-to-candidate and candidate-to-V9 caches cannot substitute |
| 17–19 | Account, motorcycle and epoch switch separately deny |
| 20 | Offline purged row cannot rehydrate as current |
| 21 | Passport candidate selection must be explicit |
| 22 | JSON and HTML separately bind labels |
| 23 | Sale rejects inspection claim |
| 24 | AI retains version/meaning/replay/config/epoch/availability |
| 25 | AI versus cached older/different semantics is incomparable |
| 26 | V9 current selection is not overwritten by latest candidate |
| 27 | Explanation cannot use wrong category set |
| 28 | Categories projection missing version rejects |
| 29 | Guessed snapshot handle gives no access/existence data |
| 30 | Wrong epoch denies |
| 31 | Replay profile/version mismatch rejects |
| 32 | Deleted source distinguishes stored display from replay |
| 33–34 | Candidate and V9 purge never resurrect through history/cache/projection |
| 35 | Public status/meaning/category cross-version mix rejects |
| 36 | Five-layer contract mismatch rejects |
| 37 | Tampered selector and cloned cache token deny |
| 38 | Equal-time stable ordering grants no comparability |
| 39 | Profile revision invalidates same-bike cache compatibility |
| 40 | Manufacturer revision rejects fallback; V9 stays labeled |

**Status:** PASS — 40 synthetic cases; OPEN — audit acceptance including binaries; NOT_ESTABLISHED — deployed guarantees; NOT_TESTED — actual old binary/provider; EXTERNAL_DATA_REQUIRED — shipped artifacts; API_REVIEW_REQUIRED — reviewed expectations; PRIVACY_SECURITY_REVIEW_REQUIRED — adversarial approval.

## 18. Property / metamorphic tests

P1 V9 remains V9; P2/P3 no cross-version lookup; P4 omission is not arbitrary latest; P5 unsupported has no fallback; P6 configuration mismatch denies; P7 epoch mismatch denies; P8 bike alone is not cache identity; P9 replay is mandatory; P10 public semantics cannot mix; P11 AI cannot equate versions; P12 Sale cannot create inspection truth; P13 history cannot create continuity; P14 generated mismatch fails closed; P15 rollback cannot relabel; P16 stale cache cannot replace incompatible semantics.

Additional tests mutate every version dimension and historical pin, each of five schema layers, cache generations/expiry and every modeled reader. Ordering metamorphisms preserve exact selection. These are bounded tests, not exhaustive proof.

**Status:** PASS — 16 named properties; OPEN — production acceptance; NOT_ESTABLISHED — formal proof; NOT_TESTED — arbitrary deployed inputs; EXTERNAL_DATA_REQUIRED — release corpus; API_REVIEW_REQUIRED — compatibility semantics; PRIVACY_SECURITY_REVIEW_REQUIRED — independent approval.

## 19. Security

Issuance/registration are trusted fixture setup guarded by `NODE_ENV=test`. Registered/granted metadata is copied and deeply frozen; requests cannot mutate prior authority. Forged/cloned/cross-simulator handles, guessed snapshot, wrong owner/epoch/purpose, altered versions/config, stale cache and expired grant deny. Caller booleans and digests are not accepted authorization inputs. Before schema access, D08's unchanged bounded descriptor guard rejects getters/proxies/cycles/custom prototypes/symbols and over-budget data without executing accessors. Handle arrays are guarded too.

This is not authentication, a sandbox or protection against code controlling the test issuer. Grants do not leave the process or authorize real objects. No independent security approval is inferred from tests.

**Status:** PASS — bounded attack tests; OPEN — independent security gate; NOT_ESTABLISHED — real auth/compromise resistance; NOT_TESTED — deployed penetration test; EXTERNAL_DATA_REQUIRED — deployment threat model; API_REVIEW_REQUIRED — nonrevealing failures; PRIVACY_SECURITY_REVIEW_REQUIRED — least privilege.

## 20. D09 integration

Unchanged D09 canonicalization and replay-state type are imported internally. Full manifest semantic equality and pin checks are independent of grant identity. Source unavailability cannot become replayability; redacted replay remains explicit; purged/transferred handles remain denied. Display is distinct from recomputation.

Trusted fixture claims about replay sufficiency, redaction approval, source availability and correction state are assumptions. The model does not call providers, recover deleted evidence, establish retention rights or replace D09's approval requirements. D09 code/tests/report are untouched.

**Status:** PASS — D09 integration and regression; OPEN — D09 production/policy; NOT_ESTABLISHED — replay authorization; NOT_TESTED — external deletion; EXTERNAL_DATA_REQUIRED — provider/device evidence; API_REVIEW_REQUIRED — state disclosure; PRIVACY_SECURITY_REVIEW_REQUIRED — retention/legal/redaction.

## 21. V9 integrity

The five established SHA-256 constants are directly checked by the focused suite and pre/post commands:

| File | SHA-256 |
| --- | --- |
| `artifacts/api-server/src/lib/healthEngine.ts` | `38f65673e54cd06d4bcb0fe8b2d5211910a5bb59bcb2e35b5a45015dd029524b` |
| `artifacts/api-server/src/lib/healthEngine.test.ts` | `ca5aad70582caed842ec89c0fd514c792de65ac68253d4d65e25b7b82bfc78a2` |
| `artifacts/api-server/src/routes/healthIntelligence.ts` | `d9d8f2f9b78e904310dd256ffa3cb01ed82aeb92ff6799111363ea317595b026` |
| `artifacts/rahal/context/HealthContext.tsx` | `0d3c932d0ed64d247317ce5bffa291a68367f1919db754fbdf5b8a94c1d446ab` |
| `artifacts/rahal/lib/healthPhase9.ts` | `1234e5730b4e48103e607d5057df61bf229d70a1884f4d166c8da60c490530b1` |

Original pre-work hashes: `/tmp/d10-v9-before.sha256`; adversarial-review capture:
`/tmp/d10-review-v9-before.sha256`. No production DB access is added. Regression
integration suites use their established disposable harness. No historical rewrite,
score change, V9 schema change, migration or backfill is made. Review fixes modify
only D10 source/tests/reports, not any earlier gate or production file.

**Status:** PASS — direct hashes/regression; OPEN — future rollout integrity; NOT_ESTABLISHED — live DB inventory; NOT_TESTED — production rows; EXTERNAL_DATA_REQUIRED — deployment evidence; API_REVIEW_REQUIRED — future coexistence; PRIVACY_SECURITY_REVIEW_REQUIRED — historical access.

## 22. Performance / scale

The focused suite streams a bounded 256-row mixed-version matrix and reverses input order to verify selection/history invariance. Admission bounds each row to 32 categories/enums, each five-layer shape set to five entries, handle collections to 2,048, AI comparison to 32 and simulator registrations to 8,192. D08 descriptor limits remain unchanged (64 depth, 250,000 visits, 8 MiB aggregate key/string bytes).

No production latency, throughput, storage, old-client capacity or provider SLA is inferred. No numerical score or cross-version average is computed.

**Status:** PASS — bounded synthetic matrix; OPEN — production sizing; NOT_ESTABLISHED — throughput; NOT_TESTED — load/deployment; EXTERNAL_DATA_REQUIRED — workload/release data; API_REVIEW_REQUIRED — payload bounds; PRIVACY_SECURITY_REVIEW_REQUIRED — resource-abuse model.

## 23. Deliverable, verification and closure status

Original implementation introduced these four D10 files:

- `artifacts/api-server/src/lib/healthCompatibilityClosure.ts`
- `artifacts/api-server/src/test/healthCompatibilityClosureFixtures.ts`
- `artifacts/api-server/src/test/healthCompatibilityClosure.test.ts`
- `docs/health-v2-d10-compatibility-versioning-closure.md`

**No V2 production route, selector, migration, persistent result, cache migration or production wire contract. No old-client compatibility claim. No D11.**

Original implementation verification evidence (historical, not the final review run):

| Check | Result |
| --- | --- |
| First focused run | 1 suite /105 tests passed, 1.38 s, exit 0; `/tmp/d10-focused-first.log` |
| Relevant D01–D09 regression, one command | 62 suites /2,238 tests passed, 279.45 s, exit 0; `/tmp/d10-d01-d09-regression.log` |
| Initial backend typecheck | Exit 2: test mutation indexed union needed explicit correction-state narrowing; fixed without changing assertion |
| Final focused D10 | 1 suite /105 tests passed, 20:25:24 UTC, 1.32 s, exit 0; `/tmp/d10-focused-final.log` |
| Final backend typecheck | PASS, exit 0; `/tmp/d10-typecheck-final.log` |
| Integrity | Five before/after V9 hashes match; no tracked changes, empty migration diff, whitespace pass; `/tmp/d10-integrity-final.log` |
| Fresh backend build | PASS, exit 0; `/tmp/d10-build-final.log` |
| API startup/health | PASS; port 5000 listening; `{"status":"ok"}`, exit 0; `/tmp/d10-health-final.log` |

The owning agent ran `pnpm --filter @workspace/api-server run build` after
the final source, then restarted the existing API workflow once. The server
reported listening on port 5000 at 20:27:18.676 UTC in
`/tmp/logs/RAHAL_API_20261001_202729_308_2a3941a8.log`. The proxied health check
and explicit exit are recorded in `/tmp/d10-health-final.log`; a fresh browser
capture confirmed the same response. No D10 public endpoint was created.

The regression command is the exact 61-path command from `/tmp/d09-d01-d08-regression.log` plus `src/test/healthManifestClosure.test.ts`; its fully expanded command and successful footer/exit are recorded in `/tmp/d10-d01-d09-regression.log`. Counts are from that completed runner, not arithmetic addition. Focused D10 is a separate run, not a combined D01–D10 claim.

Both final test commands have zero failures, skips and expected-failure exemptions.
The regression completed before final D10-only chronology/descriptor/source-label
refinements; no source or test in that regression scope changed, and none imports
the D10 module. Final focused and typecheck cover those refinements. Initial
typecheck failure is retained in `/tmp/d10-typecheck-first.log`; it was test-only
TypeScript index narrowing, not a failing assertion. No assertion was removed.

Focused command: `NODE_ENV=test LOG_LEVEL=silent pnpm --filter @workspace/api-server exec vitest run --no-cache src/test/healthCompatibilityClosure.test.ts`.
Typecheck: `pnpm --filter @workspace/api-server run typecheck`.

**Original engineering contract: D10_ENGINEERING_CONTRACT_PASS.
D10_PRODUCTION_COMPATIBILITY_OPEN.**

All required bounded engineering checks completed. This is not D10 DECIDED,
production compatibility approval or evidence about shipped binaries.

Final adversarial review is documented separately in
`health-v2-d10-final-adversarial-review.md` (14 sections). It reproduced four HIGH
and one MEDIUM internal defects, then fixed them only in D10 source/tests.
The fixture file and all D01–D09/production files remain unchanged. This report is
reconciled, and the final-review report is the only new file for this review.

| Review verification | Actual result |
| --- | --- |
| Initial R1–R4 reproductions | 4 failed /105 passed /109 total, exit 1; `/tmp/d10-review-reproductions.log` |
| Subsequent R5 reproduction | 1 failed /109 passed /110 total, exit 1; `/tmp/d10-review-selector-reproduction.log` |
| Final focused D10 | 1 suite /119 tests passed, 1.25 s, exit 0; `/tmp/d10-review-focused-final.log` |
| Fresh D01–D09 regression | 62 suites /2,238 tests passed, 266.72 s, exit 0; `/tmp/d10-review-d01-d09-regression.log` |
| Fresh backend typecheck | PASS, exit 0; `/tmp/d10-review-typecheck-final.log` |
| Fresh build after review fixes | PASS, exit 0; `/tmp/d10-review-build-final.log` |
| Fresh API restart/health after review fixes | PASS; port 5000 listening; `{"status":"ok"}`, exit 0; `/tmp/d10-review-health-final.log` |

Final review status is
**D10_ENGINEERING_REVIEW_PASS_WITH_REMAINING_NONBLOCKING_OBSERVATIONS**.
The owning agent completed the fresh build and restarted the API once; startup
at 20:43:58.282 UTC is recorded in
`/tmp/logs/RAHAL_API_20261001_204409_443_b28a2901.log`. A fresh browser capture
also confirmed the health response. **D10_PRODUCTION_COMPATIBILITY_OPEN** remains.
All original attack assertions are retained. No shipped-binary or external policy
approval is inferred from 119 synthetic tests.

Audit closure requires approved API negotiation and per-reader semantics, saved-configuration authority rules, cross-layer reconciliation, actual shipped-client/rollback evidence, D09 policy-safe replay/deletion, D07 historical compatibility and actual old-binary/cross-owner testing. Internal tests do not satisfy missing release/API/privacy/security approvals. Retention, lawful basis, consent, provider/device/backup erasure and scientific validity are not decided.

**Status:** PASS — recorded completed checks only; OPEN — production compatibility; NOT_ESTABLISHED — production/scientific/legal approval; NOT_TESTED — shipped binary/provider/device; EXTERNAL_DATA_REQUIRED — release inventory and copies; API_REVIEW_REQUIRED — negotiated rollout; PRIVACY_SECURITY_REVIEW_REQUIRED — D09 and disclosure. **STOP AFTER D10.**
