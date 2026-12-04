---
artifact_id: G22-A0-A1-CROSSCHECK
version: 1
status: PROPOSED_OWNER_APPROVAL_REQUIRED
classification: BLOCKED
---

# G22 A0/A1 crosscheck

G22 OPEN. Documentary accounting only; no qualification, execution authorization or claim of historical recovery.

## Exact artifacts

- G22-RA-A0-v1.json: 44865 bytes; SHA-256 0fb303d1f464e1ada1d87be79c162d3752641ebf4d1ec847f47eae136eefb269.
- G22-RA-A1-v1.json: 600422 bytes; SHA-256 ce9c28356c39293700304df657ccc66f3c73e497c71cee635e8b5fddc6287156.
- G22-A1-DEPENDENCIES-v1.json: 799129 bytes; SHA-256 b7c10eb990b4bd8a53bcb4c56373e534507fe71bf0dfd2800a6e3141c4e012e8.

JSON uses UTF-8 without BOM, compact deterministic serialization, recursively sorted object keys, stable arrays and one final LF. Integrity records are detached to avoid self-hash/circular-reference ambiguity. No generation timestamp is included. Approval receipts must reference the unchanged proposed bytes externally.

## Universe accounting

All NP01-NP11, NC01-NC18 and B01-B30 are represented. The mapping below is the accepted conversation index for the NEW proposal, not a reconstruction of missing historical bytes. No Cartesian product is generated. Names in A0 are explicitly proposed navigation labels; exact missing semantics remain unresolved.

| Binding | Path | Family | Required strength |
|---|---|---|---|
| B01 | NP01 | NC01 | LIVE_NATIVE |
| B02 | NP01 | NC02 | LIVE_NATIVE |
| B03 | NP01 | NC03 | LIVE_NATIVE |
| B04 | NP01 | NC04 | LIVE_NATIVE |
| B05 | NP01 | NC05 | LIVE_NATIVE |
| B06 | NP01 | NC07 | LIVE_NATIVE |
| B07 | NP01 | NC18 | LIVE_NATIVE |
| B08 | NP02 | NC08 | LIVE_NATIVE |
| B09 | NP02 | NC18 | LIVE_NATIVE |
| B10 | NP03 | NC01 | LIVE_NATIVE |
| B11 | NP03 | NC04 | LIVE_NATIVE |
| B12 | NP03 | NC05 | LIVE_NATIVE |
| B13 | NP03 | NC06 | LIVE_NATIVE |
| B14 | NP03 | NC18 | LIVE_NATIVE |
| B15 | NP04 | NC02 | LIVE_NATIVE |
| B16 | NP04 | NC03 | LIVE_NATIVE |
| B17 | NP04 | NC04 | LIVE_NATIVE |
| B18 | NP04 | NC05 | LIVE_NATIVE |
| B19 | NP04 | NC07 | LIVE_NATIVE |
| B20 | NP04 | NC09 | LIVE_NATIVE |
| B21 | NP05 | NC10 | LIVE_NATIVE |
| B22 | NP06 | NC11 | CONTROLLED_QUALIFICATION |
| B23 | NP07 | NC02 | LIVE_NATIVE |
| B24 | NP07 | NC03 | LIVE_NATIVE |
| B25 | NP07 | NC12 | LIVE_NATIVE |
| B26 | NP08 | NC13 | LIVE_NATIVE |
| B27 | NP09 | NC14 | LIVE_NATIVE |
| B28 | NP10 | NC15 | LIVE_NATIVE |
| B29 | NP11 | NC16 | LIVE_NATIVE |
| B30 | NP11 | NC17 | LIVE_NATIVE |

- Binding IDs: 30 unique, each occurs once in the mandatory bindings array. Backreferences in path/family indexes are not new obligations.
- Valid paths: 11/11. Valid families: 18/18. Every binding references one of each.
- Extra bindings: zero. Missing index bindings: zero.
- Strengths: 29 LIVE_NATIVE; B22 alone CONTROLLED_QUALIFICATION. REFERENCE_FORMULA is expected-result support only.
- Variant child IDs retain their parent's strength and do not increase the 30 mandatory binding count. E/D/M, M/D/U/T, ACK/DROP/DELAY/POSTACK and PRE/BODY/LATE/DELIVERY remain separately addressable. Exact missing vectors/mechanisms/acceptance rules block execution.
- This establishes index completeness, not equivalence to unrecovered historical semantic bytes.

## Applicability accounting

- Complete physical candidate regular-file set: 350 files, each with exact path, byte length and SHA-256.
- Candidate aggregate: 5743fa8c104f6c21554e82ea8e626812946fc8bbe8bf95c693283438f899e5a8. A1 defines its exact serialization domain. It excludes symlink targets, which are accounted separately.
- Three node_modules links recorded with literal target and resolved workspace path. The mobile candidate link resolves to API-server node_modules; do not silently assume mobile-package resolution.
- Protected-source inventory: 1,775 existing files rehashed; no missing enumerated files. Current and historical hashes remain distinct.
- Three candidate/historical mismatches have both identities, claim impact and applicability requirements.
- Three additional protected baseline differences are listed in A1: oracle import audit, oracle tsconfig and DB bootstrap. These are pre-existing differences, not changes made for this task.
- Candidate/workspace byte differences are separately enumerated; they are neither historical authority nor an approval finding.
- Lockfile and workspace config hashes are exact. The companion dependency ledger records 80 packages and their file hashes for its stated roots. It does not claim full application dependency closure.
- Bare workspace DB/schema resolution points to workspace files. No undocumented overlay to the candidate schema is assumed.
- Migration identities and proposed schema contract are recorded. Applied state was not inspected.

**A1 exact physical identity: established. A1 complete executable applicability: NOT established.** The requested stronger crosscheck cannot honestly be certified.

## Blocking fields

### AP01: Complete resolved executable candidate graph

Physical candidate inventory is exact, but no approved runner/loader/alias manifest establishes which workspace fallbacks and dynamic imports execute.

Required next input: Owner-approved current runner/resolution contract and complete static dependency closure; no production changes authorized.

### AP02: Applicable schema state

Migration files are identified, not applied. Default @workspace/db/schema resolves workspace schema index, not the candidate schema file.

Required next input: Explicit approved schema/loader binding and separately authorized later native schema attestation.

### AP03: Environment/auth/database/transport

Only documentary host and disk resolution observed. No approved qualification environment, auth mode, PostgreSQL instance/version/settings or transport identity.

Required next input: Supply exact approved intended environment/transport/auth identity without secrets; later attestation requires separate authorization.

### AP04: Mechanisms and T1

No exact per-binding approved mechanisms or complete terminal policy.

Required next input: Separate documentary decisions; no inferred budgets or fault injection.

### AP05: Exact semantic/expected-result authority

Universe/index is preserved, but missing original bytes are not reconstructed. Exact predicates, vectors and independent expectations remain unbound.

Required next input: Explicit new owner-reviewed semantic definitions and independent specification/input/oracle identities.

### AP06: Approval linkage

This package has no separate owner approval receipt.

Required next input: Owner approval of exact completed pair and amendments; no automatic execution.


## Protected boundaries and exclusions

1. V9 calculation version remains 9.0.0; no calculator, formula, weight, rounding or authority change is authorized.
2. Option B canonical identity uses independently specified admitted inputs, ownership epoch, version and time rules; generic revision alone is not identity.
3. Preserve immutable admitted C0-to-current-C* freshness and private producer/admission correspondence; never forge captures or descriptors.
4. Preserve ownership, authorization, saved configuration applicability, subscription/access and history privacy boundaries.
5. Preserve immutable snapshot/category/history interpretation, LEGACY namespace separation, atomic root/category persistence and unique (snapshot_id, category_id). No constraint/trigger bypass.
6. Preserve odometer authority and original catalog, history, correction, evidence and provenance lineage. No synthetic history or manufacturer verification.
7. Preserve accepted COMMIT/ACK facts separately from delivery permission; later database state cannot upgrade UNKNOWN or erase accepted COMMIT.
8. No timeout, retry, lease or terminal policy value may be inferred from implementation constants, test delays or historical fixture settings.
9. No protected implementation modification merely to make qualification reachable.
10. Numerical/reference evidence cannot establish adapter, persistence, transport, authorization or provider behavior.
11. Each mandatory binding and each required variant retains independent required/bound/executed/observed/compared/terminal/accepted accounting.
12. No scope omission or evidence downgrade due to reachability difficulty; product-capability removal requires a separate explicit owner decision.

- G23 concurrency and competing-writer completeness
- G49 reopening (CLOSED)
- G11/shared-pool policy reopening (CLOSED)
- Population and multi-motorcycle campaigns
- Catalog qualification beyond documentary record identity
- Provider/deployment qualification and production equivalence
- Ordinary API/mobile verification campaigns
- Production or candidate source/test/calculator/oracle changes
- Schema/migration/configuration changes or activation
- Database operations, fixture creation, fault injection, qualification calculations or tests
- Commit, push, Main application or deployment
- Implementation or execution authorization

## Workspace and historical boundary

Initial git status was clean. Only six new documentary files under docs/g22-a0-a1-proposed-v1 are to be created. Existing tracked repository/source files modified: zero; production/candidate/test/schema/config/history files modified: zero. This statement is checked against git status after generation, not inferred from historical hashes. A pre-existing historical mismatch is not a modification during this task.

No tests, application evaluation, database operations, migrations, qualification, commit, push, Main application or deployment. Read-only metadata resolution did not import/evaluate application modules. Hashing files and checking document accounting are not Health qualification.

## Disposition

BLOCKED. These reviewable drafts preserve unknowns but do not meet the complete-applicability success criterion. Separate owner input and an approved resolution contract are needed; approval alone cannot establish reachability, authentic facts or successful qualification.
