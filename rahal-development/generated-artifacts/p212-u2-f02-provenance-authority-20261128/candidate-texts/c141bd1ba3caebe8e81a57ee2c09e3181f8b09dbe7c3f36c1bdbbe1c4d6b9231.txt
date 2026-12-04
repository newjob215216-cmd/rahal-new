# Health V2 D09 — internal manifest/privacy/replay closure contract

## 1. Scope

**D09 remains OPEN. Production V2 implementation remains BLOCKED.**

Governing source: [D09 closure audit](health-v2-d09-manifest-privacy-replay-closure-audit.md),
read in full, especially its §§12–16. The new user brief authorizes internal
contracts and synthetic simulations, not the production implementation which
that audit expressly withholds. D08 engineering closure is not reopened.

| Classification | Meaning here |
| --- | --- |
| PASS | Executed bounded software checks, not privacy or scientific approval |
| OPEN | D09 decisions and production readiness |
| NOT_ESTABLISHED | Legal compliance, scientific authority, global erasure, production replay |
| NOT_TESTED | Real device/provider deletion, backup restoration, deployed privacy behavior |
| POLICY_REQUIRED | Per-field retention/access/disclosure, purpose, cross-epoch use and display |
| EXTERNAL_VERIFICATION_REQUIRED | Provider/deployment/device evidence outside this repository |

New files only: `artifacts/api-server/src/lib/healthManifestClosure.ts`,
`artifacts/api-server/src/test/healthManifestClosureFixtures.ts`,
`artifacts/api-server/src/test/healthManifestClosure.test.ts`, and this document.
The pure helper reuses unchanged D08 descriptor/resource and exact-time guards.
There is no production import, route, schema, worker, persistence or provider call.
The simulation factory refuses execution outside `NODE_ENV=test`; this is an
accidental-use guard, not a sandbox against arbitrary code execution.

## 2. Current V9 reality

Repository fact: V9 remains `9.0.0`; its outputs are service/compliance proxies.
The fingerprint contains selected current inputs and a coarse time bucket, not
all historical source/version/authority proofs. The snapshot writer stores
generic `PHASE7_MAINTENANCE` / `PHASE8_HISTORY` references, not an input manifest
(`routes/healthIntelligence.ts:144–205`). Current history filters ownership epoch,
not calculation version (`healthIntelligence.ts:333`). The governing audit
§§1, 4, 5, 10 remains the detailed source inventory.

**Explicit source reconciliation, not a silent policy reinterpretation:** audit
§§4–5/11 describes a then-missing Health key in account cleanup. The current
checked-in `artifacts/rahal/lib/accountStorage.ts:49–75` now includes
`healthCacheKey(accountId)`, invalidates synchronously and drains Health writes;
`healthCacheLifecycle.ts` supplies per-account epochs/locks, and `HealthContext`
uses them. Those existing changes are not part of D09. They do not prove released
client, OS share target or device-wide erasure. Audit fixture #5 remains necessary.
Likewise, the audit's “absent” future contracts now have **test-only** representations
below, not a production manifest system. The governing audit itself is unchanged.

These distinctions are enforced by the absence of any V9 adapter/write surface:

- V9 snapshot ≠ V2 replay manifest.
- V9 fingerprint ≠ complete historical input proof.
- Stored output ≠ replayable calculation.
- Digest ≠ authorization, retained source, or deleted-proof recovery.

No V9 repair, reinterpretation, backfill or historical snapshot rewrite is made.

## 3. Future manifest contract

`ClosureManifest` is a strict, data-only, synthetic representation, not a
production wire format or retention schema. Unknown fields reject. All modeled
pins are mandatory; unknown factual inputs must be represented as unavailable
or policy-required rather than defaulted to today's value.

| Semantic dependency | Contract representation |
| --- | --- |
| Calculation, candidate/model, parameters | Separate ID/version/content-identity pins |
| Normalization, transform, deduplication, eligibility | Explicit versions |
| Target/domain/contribution schema | Explicit identifiers/version, checked against ledger |
| Configuration, profile/override, catalog and rule selection | Independent ID/version/content-identity pins |
| Component | Instance, generation, slot, transition and override-representation pin |
| Ownership and motorcycle | Owner, bike, original epoch and epoch-start time |
| Odometer | Authority decision/version, selected decimal mileage, dated effective/recorded anchor |
| Maintenance/history/inspection/evidence/reference | Typed selected sources, source version/content identity, causal group |
| Verification | Decision/version/verifier reference; physical authority fixed NOT_ESTABLISHED |
| Exact as-of and source chronology | Microsecond-preserving normalized UTC strings, not Date/millisecond truncation |
| Corrections and unavailable proof | Correction/tombstone, availability and field disposition |
| Eligibility/conflict/selection | Explicit pinned decision references, not newly interpreted science |
| Canonical identity | Domain-separated digest plus retained canonical bytes within the ephemeral test process |

An opaque parameter/configuration/profile content identity denotes a candidate
approved minimal representation; it is **not** proof that its content is retained,
authorized or computationally sufficient. Detailed physical parameters and raw
documents are deliberately not encoded. A future approved implementation would
need an exact resolver and sufficiency check. No such resolver exists here.

All timestamps must satisfy the conservative modeled boundary:
effective ≤ recorded ≤ exact as-of; epoch start ≤ as-of. Future-recorded evidence
is rejected even if its observation is old. This admission restriction is not
a legal policy about how scheduled or corrected records should be retained.

| Disposition | Meaning; never permission to retain indefinitely |
| --- | --- |
| PINNABLE | A versioned semantic value can be identified |
| REFERENCE_ONLY | Opaque protected reference, not proof its target survives |
| PROTECTED_VALUE | Representation would require approved protected processing |
| NOT_RETAINED | Representation absent; no recovery from digest |
| UNAVAILABLE | Necessary content/version cannot be supplied |
| POLICY_REQUIRED | Approval has not been established |

The last three reject an attached representation. A policy-required/unavailable
field prevents simulated replay. IDs, digests and reason codes are still linkable,
sensitive metadata; their storage/exposure/retention needs approval.

## 4. Contribution ledger

Each `ClosureManifest.contributions` record pins source ID, evidence/reference
IDs, target/domain, original scope, component/generation/slot, configuration,
effective/recorded time, transform, verification decision, privacy scope and
inclusion/exclusion/undecided reason. Foreign/missing sources, scopes and references
reject. Contradictory duplicate IDs reject; identical duplicates canonicalize once.

Directed dependency references must resolve and be acyclic. A dependent entry
requires a parent. Source causal-group identity survives different row IDs.
The contract only admits `DEPENDENT` or `UNKNOWN`: it cannot confer scientific
independence. It deliberately does not count contributions as independent
observations or calculate a score. No workshop/source label becomes physical truth.

## 5. Canonical identity

Strict schema validation occurs after the unchanged bounded descriptor guard:
getters/proxies/custom prototypes/symbols/hidden fields/cycles reject without
invoking attacker accessors. Canonicalization sorts object keys, source and
contribution identities, evidence/dependency sets and named fields. Identical
duplicates are idempotent; conflicting duplicate identities reject. Ordering
uses deterministic code-unit comparisons, not locale collation.

Tests establish intended invariance for object/key/source/contribution/dependency/
set/duplicate order, and non-invariance for owner epoch, configuration revision,
component generation, candidate/calculation version, target/domain, exact as-of,
selected source version, odometer authority, profile, parameters and transforms.
Absent required fields, null substitutions, noncanonical numeric mileage,
malformed time and unknown schema fields reject.

The digest is SHA-256 over a contract-domain prefix plus canonical bytes.
`equivalentManifests` compares full canonical semantics, **not a supplied hash**.
No digest parameter is admitted as authorization or claimed source availability.
A supplied equal digest on differing input rejects as an unknown field.
No cryptographic collision was generated or claimed; semantic equality is
tested independently of hashes. Digest/key choice and linkability still require
security review before any production exposure.

## 6. Replay states

The brief's `STORED_RESULT` corresponds to the audit's `STORED_RESULT_ONLY`,
not a new approval to retain or display a result.

| State | Synthetic contract boundary |
| --- | --- |
| STORED_RESULT | Stored output exists and fixture display approval exists, but no claim of fresh proof or computation |
| REPLAYABLE | Same scoped issued capability; all exact pins/required source versions available; fixture sufficiency and output comparison succeed |
| REPLAYABLE_WITH_REDACTION | Same requirements plus explicit synthetic redaction approval; calculation-relevant loss still rejects |
| UNAVAILABLE_TO_REPLAY | Unauthorized, wrong scope, purged, unavailable without display approval, or unapproved |

Each outcome is `simulationOnly: true` and `productionAuthorized: false`.
Observations (`outputMatches`, source status, algorithm availability and
representation sufficiency) are **trusted synthetic scenario assumptions**, not
verified provider facts or a real calculator. A replayable outcome proves the
state-machine conjunction under those assumptions, not actual reproduction.

Deletion of required evidence, changed source/catalog/profile/mileage or missing
algorithm yields stored-only/unavailable; there is no current-data fallback.
Public output, current data, old cache, backup and stored output are all invalid
input origins. Purge always denies. Explicit simulation invalidation is monotone:
input removal cannot be undone by a later “AVAILABLE” observation; transfer or
purge cannot be downgraded by later input-removal events.
Result availability, computational feasibility and requester permission remain
distinct; display approval cannot be inferred from the existence of a result.

## 7. Authorization

Production boundary has no “approve” parameter and always returns
`authorized: false`, `productionReplay: false`, `POLICY_REQUIRED`.
Authentication integration and approved disclosure policy are absent.

Trusted test fixture setup issues opaque, private-WeakMap capability handles
scoped to requester, owner, motorcycle, epoch, purpose, protected source set,
disclosure and expiry. Request scope must exactly match both capability and
registered manifest. Every selected protected source must be covered.
Expiry is exclusive at the deadline. Clones/deserialization, guessed IDs,
guessed digest and caller `authorized: true` objects do not reproduce identity.
Another simulator cannot accept the original simulator's handles.

The fixture issuer is **not** a production authentication service or delegated
policy authority. Arbitrary code controlling the issuer can choose simulation
assumptions; that grants no application access. Current ownership alone, public
QR, checksums, object paths and snapshot IDs are never authorization inputs.
No cross-epoch exception is implemented; any future exception is POLICY_REQUIRED.

## 8. Transfer

Existing `routes/ownership.ts:460–511` retires the old epoch, creates the new
epoch, removes component evidence links, redacts private transition attribution/
overrides and rebinds surviving mechanical instances. Existing transfer behavior
is untouched. Mechanical lineage and transfer-safe maintenance labels do not
authorize previous-owner invoice or component attribution retrieval.

Synthetic fixtures 1–5 and 21 reject recipient access to old scope and stale
cache use. Required proof removed by transfer prevents replay. Old-scope
capability invalidation also denies the prior request, without guessing what a
future lawfully approved historical access exception might allow.
Approved transferable assertions and rights to display old outputs remain OPEN.
These tests are not new end-to-end transfer guarantees.

## 9. Deletion

`DeletionState` separates database rows, attachment, cleanup job, queue, server
cache, device storage, Passport export, QR PNG, GPX, AI media, provider, CDN,
object storage, backup, replica, restore, OS share target and released client.
All are initially UNKNOWN in synthetic fixtures.

`advanceDeletion` models scoped local progress: unknown/present → pending or
blocked; pending → failed/terminal/blocked/local removal/worker-reported completion;
failed → pending/terminal/blocked. Terminal/blocked/completed/local-removed states
do not silently resurrect through this helper. Local removal is only admitted
for database/server-cache/queue; provider/device “DELETED” is never accepted.
Worker-reported completion still does not establish global erasure.
This is a future propagation simulation, not a replacement for existing cleanup.

Existing account deletion explicitly blocks while ownership history remains
(`routes/account.ts:516–526`). Existing bike purge removes result/input DB rows
and queues private-object cleanup; current queue reference/lease/retry behavior
is described in governing audit §§5/11 and `lib/privateObjectCleanup.ts`.
Job queued ≠ attempted ≠ object operation completed ≠ all copies erased.
The simulation cannot claim deleted evidence became false, or regenerate it from
an old digest/snapshot/cache. Restoring a backup is a separate approved policy
and authorization gate, never the inverse of a local state transition.

## 10. Provider/device boundary

Backups, replicas, CDN, object storage, AI provider copies, OS shares, exported
QR/PNG/GPX and released-client storage remain UNKNOWN unless externally verified.
Synthetic `PRESENT` or `WORKER_REPORTED_COMPLETE` states describe test assumptions,
not real inventory or erasure evidence. All summaries return
`globalErasure: NOT_ESTABLISHED`, `PROVIDER_VERIFICATION_REQUIRED` and
`DEVICE_VERIFICATION_REQUIRED`. Checked-in cleanup code cannot establish
provider-wide deletion or deployed-device behavior.

No provider contract, retention period, backup duration, legal basis, deletion
SLO or consent semantics was invented. No external provider/device operation ran.

## 11. Least privilege

Future worker scope includes owner, motorcycle, epoch, opaque object reference,
purpose, operation and lease. The test-only worker receives issued job handles,
not arbitrary paths. Owner/bike/epoch mismatch, unknown handle, cloned handle,
live references, nondeleted entity, unknown provider, expired/stale/replaced lease,
and completed duplicate all deny. Reclaim invalidates the prior handle.
The first successful simulated operation consumes the job; repeats cannot run.

This tests logical lease/idempotence semantics in one synchronous process, not
distributed storage transactions or a real race/compromise drill. The production
job must validate trusted resolved object scope and lease atomically; this helper
does not provide unrestricted storage credentials or perform deletion.
No real compromised worker isolation guarantee is asserted.

## 12. Audit envelope

Minimized synthetic audit contains actor reference, owner/bike/epoch scope,
operation, resulting replay state, time, bounded reason and authorization label.
It always includes `retention: POLICY_REQUIRED`. Even these opaque references
can be identifying and are not authorized for persistent logging by this gate.

Only a locally issued replay outcome for the same issued grant and request can
produce an audit; callers cannot forge/clone the outcome or submit status text.
Input scope is strict, with no invoice contents, OCR, private notes, raw prompts,
URLs, credentials or secrets. The helper returns data in memory only; it does
not create a new log, retention copy or audit database.

## 13. Mixed-version firewall

The pure contract projection lists V9, history, Passport, AI, Sale, mobile cache
and old-client readers. Unknown/future versions return unsupported/unavailable,
no private manifest and no replay permission. `9.0.0` is explicitly a stored
service proxy, not measured physical condition. Unknown readers reject.

This projection is **not wired into current readers**. Audit §10's history/
Passport/AI mixed-version selector risks are future implementation requirements.
No future production row is created that those existing selectors might see.
D10 compatibility is not implemented; a future reader migration requires its
own version-aware contract and authorization/disclosure approval.

## 14. Adversarial fixtures

All 34 audit §15 scenarios are explicitly named and individually executed by
the numbered synthetic acceptance matrix. Their numbering is unchanged.

| # | Governing scenario / checked invariant |
| --- | --- |
| 1 | B cannot request A's manifest using bike identity |
| 2 | Wrong/current B epoch cannot expose A result (simulated scope selection, not new history API) |
| 3 | Removed component links invalidate required proof |
| 4 | Retained maintenance is not an invoice path capability |
| 5 | Stale prior-owner cache cannot override requester scope |
| 6 | Deleted document plus pending attachment cleanup blocks source use |
| 7 | Unlinked evidence yields historical stored-only, not fresh verification |
| 8 | Deleted evidence is unavailable, not “claim false” |
| 9 | Purged bike/result denies replay |
| 10 | Account ownership-history BLOCKED is not complete erasure (modeled repository fact) |
| 11 | Database local removal and provider UNKNOWN remain separate |
| 12 | Failed/retry/terminal cleanup is not global erasure |
| 13 | Live reference denies simulated cleanup |
| 14 | Expired/replaced lease denies old job; completed duplicate denies |
| 15 | AI media pending survives database removal as separate scope |
| 16 | Unavailable external source prevents replay |
| 17 | Changed selected source version rejects |
| 18 | Revised profile cannot replace pinned profile |
| 19 | New catalog cannot replace old selected version |
| 20 | Changed mileage/authority cannot replace pinned value |
| 21 | Same bike with wrong epoch denies regardless of digest |
| 22 | Calculation-relevant redaction cannot be labeled redacted replay |
| 23 | Cache/backup/current/public/stored-output origins cannot restore proof |
| 24 | V9/future history meanings are distinct |
| 25 | Passport rejects future-version interpretation/disclosure |
| 26 | AI rejects future-version interpretation/disclosure |
| 27 | Sale proxy is not measured condition |
| 28 | Guessed snapshot/digest/authorization shape denies |
| 29 | Arbitrary owner path cannot become a worker object reference |
| 30 | Equal supplied digest does not make unequal input equivalent |
| 31 | Reordered semantics compare independently of hash |
| 32 | Public projection contains no source/private reason fields |
| 33 | QR PNG/GPX presence after purge does not become device deletion |
| 34 | Backup presence cannot authorize application replay |

Fixtures remain synthetic and ephemeral. Real approved per-field expectations,
real devices/providers, deployed access and actual legal rights are NOT_TESTED.
Every scenario first checks a valid synthetic replay positive control, so denial
tests are not satisfied merely by an always-denying replay stub.

## 15. Properties

P1–P12 each have a named test: digest never authorizes; no current-data fallback;
no deleted-proof resurrection; transfer cannot widen access; epoch mismatch
denies; source/version/content mismatch denies; redaction needs approval and
sufficiency; stored output does not imply replayability; provider UNKNOWN does
not become DELETED; cache cannot override authorization; V9 has no mutation
surface; public/legacy projection omits private internals.

Additional metamorphic/adversarial cases cover identity-bearing pins, ordering,
identical/conflicting duplicates, precise microseconds/timezones, malformed Date/
local timestamps, proxies/getters/custom prototypes, cycles/depth/oversize arrays,
cross-simulator handles, caller mutation, scope mismatch, expired capabilities,
deletion transitions, duplicate leases, audit-result provenance, and refusal
of test issuance outside the test process. These are bounded examples, not
exhaustive fuzzing, formal proof or independent security approval.

## 16. Security

The implemented attack surface is data DTO admission plus synthetic capabilities.
Wrong owner/epoch/bike/purpose/protected set, guessed IDs/digest/path, stale lease,
cloned/forged manifest or authorization, missing source, changed verifier/source,
redacted/deleted evidence, wrong pinned configuration/profile/mileage, cache and
backup fallback are rejection paths. Strict pins bind verification decisions;
no supplied status can promote physical/scientific authority.

Resource bounds: unchanged D08 guard bounds expanded trees to 250,000 visits,
64 depth, 8 MiB cumulative key/string bytes and 1 MiB single strings. D09 also
bounds sources/contributions/sets to 256, fields to 128, each dependency list to
64, and each simulator to 4,096 registrations. Dependency traversal is visited/
active-set bounded. These are rejection ceilings, not production capacity.

Observations and issuance remain controlled by the synthetic fixture authority.
The gate does not authenticate real users, verify raw artifacts or provider
availability, recompute scientific results, or survive arbitrary in-process
code compromise. Production access remains denied regardless of test outcomes.

## 17. Privacy/legal boundary

Required, not approved:

- `POLICY_REQUIRED`: retained minimal fields, purpose, display, transfer-safe use,
  sensitive digest/metadata exposure, erasure propagation and restoration.
- `LEGAL_REVIEW_REQUIRED`: lawful basis, notice/consent, jurisdiction, rights,
  lawful exceptions, actual retention periods and backup/provider obligations.
- `PRIVACY_REVIEW_REQUIRED`: minimization, redaction sufficiency, per-field access,
  encryption, linkability, worker isolation and audit retention.
- `PROVIDER_VERIFICATION_REQUIRED`: deployed object/AI/CDN/backup/replica contracts,
  deletion and restore behavior, inventory and operational evidence.
- `DEVICE_VERIFICATION_REQUIRED`: released clients, real storage cleanup,
  exported files, OS share targets and recipient copies.

There is no selected period, legal conclusion, privacy promise or encoded lawful
exception. Scientific calibration, validation, held-out/external validation,
independent scientific review, model selection and production authorization
remain separate and unapproved.

## 18. Implementation restrictions

Implemented: pure strict schemas, canonicalization/equality, typed ledgers/
states, no-authority production boundary, in-memory test-only simulation,
scope/lease/audit validation, synthetic fixtures/tests and this contract document.

Not implemented/authorized: V2 production tables, migration, persistence,
retention/replay worker, public/replay API, external ingestion, device sync,
V2 production history, mobile/public exposure, legal policy, scientific scoring
or a new long-lived copy of private evidence. No production import references
the new module. No invoice/image/OCR/private notes are copied. No source is
silently substituted. Existing transfer/purge/cleanup/readers are untouched.

## 19. V9 preservation

Direct frozen-file hashes before and after must match the established D08 values:

| File | SHA-256 |
| --- | --- |
| `artifacts/api-server/src/lib/healthEngine.ts` | `38f65673e54cd06d4bcb0fe8b2d5211910a5bb59bcb2e35b5a45015dd029524b` |
| `artifacts/api-server/src/lib/healthEngine.test.ts` | `ca5aad70582caed842ec89c0fd514c792de65ac68253d4d65e25b7b82bfc78a2` |
| `artifacts/api-server/src/routes/healthIntelligence.ts` | `d9d8f2f9b78e904310dd256ffa3cb01ed82aeb92ff6799111363ea317595b026` |
| `artifacts/rahal/context/HealthContext.tsx` | `0d3c932d0ed64d247317ce5bffa291a68367f1919db754fbdf5b8a94c1d446ab` |
| `artifacts/rahal/lib/healthPhase9.ts` | `1234e5730b4e48103e607d5057df61bf229d70a1884f4d166c8da60c490530b1` |

The implementation has no database access. Regression integration suites use
their existing disposable SQL/API harness, not production historical data.
No live historical-snapshot inventory or deployed data erasure inspection is
claimed. No schema/migration/backfill is added and no existing tracked file
is modified.

**PASS:** `/tmp/d09-integrity-final.log` records all five before/after hash checks
and independent direct-file/HEAD equality against these constants, empty migration
and tracked-file diffs (exit 0), exact 20 report sections, only four new D09 files,
test-only imports, verified final runner footers/exits and integrity exit 0.
The pre-regression hash capture is `/tmp/d09-v9-before.sha256`.

## 20. D09 closure status

**D09_ENGINEERING_CONTRACT_PASS — TECHNICAL_CONTRACT_PASS.**
**D09 production/policy gate remains OPEN — PRODUCTION_V2_BLOCKED.**

Unresolved gates remain `RETENTION_POLICY_REQUIRED`,
`PRIVACY_REVIEW_REQUIRED`, `SECURITY_REVIEW_REQUIRED`, `LEGAL_REVIEW_REQUIRED`,
`PROVIDER_VERIFICATION_REQUIRED`, `DEVICE_COPY_VERIFICATION_REQUIRED` and
`REPLAY_PRODUCTION_AUTHORIZATION_NOT_ESTABLISHED`. Engineering verification
does not approve retention, lawful basis, consent/notice, transfer disclosure,
redaction sufficiency, external source availability, production persistence or
replay. No provider, backup, CDN, AI-provider or device-cache erasure is established.

Final source verification:

| Check | Executed result |
| --- | --- |
| Focused D09 | **1 suite /78 tests passed**, 19:45:28 UTC, 0.703 s, exit 0 |
| Relevant D01–D08, one executed command | **61 suites /2,160 tests passed**, 19:41:19 UTC, 247.73 s, exit 0 |
| Backend typecheck | PASS, exit 0 |
| Fresh backend build | PASS, exit 0; `/tmp/d09-build-final.log` |
| API restart / health | PASS; listening on port 5000; `/api/healthz` returned `{"status":"ok"}`, exit 0 |

The owning agent executed `pnpm --filter @workspace/api-server run build`,
then restarted the existing API workflow once. Startup at 19:48:38.357 UTC is
recorded in `/tmp/logs/RAHAL_API_20261001_194846_208_48cdd9ae.log`. The proxied
health request and numeric exit are in `/tmp/d09-health-final.log`; a fresh
browser capture confirmed the same health response. This is application startup
verification, not production replay or privacy approval. An unrelated mobile
DevTools shared-library warning appeared in existing mobile workflow logs;
mobile was not changed or verified by this gate.

**Final verification reconciliation (2026-10-01):** the existing final test logs
were inspected and have complete passing footers, zero failures/skips/expected-
failure exemptions and explicit exit 0. No suites were rerun for reconciliation.
Fresh `pnpm --filter @workspace/api-server run typecheck` and
`pnpm --filter @workspace/api-server run build` both passed with explicit exit 0,
recorded in `/tmp/d09-reconcile-typecheck.log` and
`/tmp/d09-reconcile-build.log`. The existing API workflow was restarted once;
at 20:07:05.968 UTC it reported listening on port 5000 in
`/tmp/logs/RAHAL_API_20261001_200718_412_be8b9ceb.log`.
`curl --fail --silent --show-error https://$REPLIT_DEV_DOMAIN/api/healthz`
returned `{"status":"ok"}`, exit 0 (`/tmp/d09-reconcile-health.log`).

The committed D09 implementation contains exactly the four intended additions
listed in §1. No D01–D08, V9, migration, public API, mobile or unrelated product
file changed. All five current on-disk hashes were directly compared again with
§19 and match. `git diff --check` passed; the migration diff is empty. The
working tree was clean before reconciliation; this reconciliation changes only
this report's verification/status wording, not source or tests.

Focused command:

```sh
NODE_ENV=test LOG_LEVEL=silent pnpm --filter @workspace/api-server exec vitest run --no-cache src/test/healthManifestClosure.test.ts
```

Typecheck command: `pnpm --filter @workspace/api-server run typecheck`.
Full expanded commands, completion footers and numeric exits are retained in
`/tmp/d09-focused-final.log`, `/tmp/d09-d01-d08-regression.log` and
`/tmp/d09-typecheck-final.log`. Both successful test commands have no failed,
skipped or expected-failure cases. D09 focused is a **separate scope**; no combined
D01–D09 execution/count is claimed. No real device/provider test was run.

Initial focused run: 74 passed, one failed out of 75, exit 1,
`/tmp/d09-focused-first.log`. The failure was a fixture alias: grant and request
shared their scope object, so a caller-grant mutation also modified the outgoing
request. The registered copies were isolated correctly. The fixture now copies
grant/request scope independently; the assertion was retained. Subsequent work
adds monotone invalidation, deletion transitions and issued-outcome audit binding.
No failing assertion was removed to make the gate pass.

The old ephemeral `/tmp/d08-review-combined-final.log` is absent in this session.
The relevant 61-path D01–D08 regression command is reconstructed from the durable
D04 full command, four D05 paths, four D06 paths, four D07 paths, two D07 precision
paths and four D08 paths. Its own executed footer/exit, not historical counts or
arithmetic addition, determines the reported result. D08 is not reopened or edited.
An attempted detached launch ended before the test runner started (empty log,
no completion evidence); it is not a verification run. The recorded regression
above was rerun synchronously and completed successfully.

Successful synthetic checks establish only this bounded internal contract.
D09 cannot be DECIDED until privacy/security/legal reviewers approve field,
purpose, transfer/redaction, retention/deletion/replay rules and actual supported
provider/device evidence validates the contract. No missing approval is supplied
by code or by this report. **STOP here. Do not start D10.**
