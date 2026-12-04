# Phase 4D — before/after application-writer graph

**READ-ONLY DESIGN · NO IMPLEMENTATION · NO RUNTIME QUALIFICATION**

## Resource and version discipline

O = owner-state initialization/row; I = owner/operation receipt uniqueness; U = user parent; P = motorcycle; M = maintenance; E = ownership epoch; H = manual history; S = ride session; R = saved ride; K = catalog predicates (configuration/source/version/fact/conflict); Q = transfer credential; W = workshop/QR; BIL = billing; CR = credits/proposals; Y = sync entity/change state; J = cleanup outbox; X/C = Health snapshot/category.

Arrows are **branch-qualified acquisition prefixes**, not claims that all resources are simultaneously exclusive in every route. Plain SELECT is a read/metadata dependency, not a conflicting tuple lock. INSERT includes actual unique/FK work before any later explicit lock. Locks release at transaction end; arrows must not span committed preflight/provider/job phases.

“AFTER” changes **only** live sync mutate, sync clear and the ride command to acquire O before raw I. It does not silently move any garage or account call. Current Health production remains unchanged. The previously proposed H4 Health order is a separately identified overlay, not an implemented writer.

## Complete contracted actor-family graph

The issuer inventory supplies individual receipt branches and classifications. This table adds source/access/output/cleanup actors, including B dependencies capable of blocking A.

| Actor, current evidence | BEFORE acquisition/effect graph | AFTER the three proposed moves |
|---|---|---|
| Live sync mutate `sync.ts:152–515` | Authority checks/read → I → O → access/all-owner P → child M/R/evidence/Y; legacy R write may precede P mileage UPDATE | Checks stay first → O → I/replay → original epoch/dispatch/access/child/mileage/Y |
| Sync clear `sync.ts:540–575` | I → O → selected P UPDATE → shares/listings/Q/evidence → Y → I response → O epoch | O → I/replay → same selection/cleanup/output/epoch order |
| Ride command `ride.ts:140–476` | I → existing P → S → R INSERT → P mileage → S → I response; START has S INSERT/P FK rather than existing-session locks | O → I → unchanged command-specific P/S/R/mileage suffix |
| Maintenance `maintenance.ts:348–418` | O init[unique/U FK] → access P effects → optional W→QR → P → I → M/audit/Y | Unchanged |
| Motorcycle create `garage.ts:299–423` | **optional I → O** → BIL/access P → permanent identity/P INSERT/E/mileage/asset → response | **Unchanged I→O** |
| Compatibility ride create `garage.ts:874–926` | **optional I → O** → access P → R INSERT → conditional P mileage → I/Y. Separate preflight already ended | **Unchanged I→O** |
| Photos `garage.ts:611–697` | O → bike read → I → claim/asset/P → response | Unchanged |
| Garage edit/state/restore/mileage/resource CRUD `garage.ts:479–838,931–1051` | O → access P → target P/resource/M/evidence/mileage/claim/Y/J; resource updates use authority-command wrapper | Unchanged |
| Garage owned preflight/list helpers `garage.ts:45–65`; access helper `garageAccess.ts:60–100` | O → ordered owner classification P updates; transaction-local; reads can be A through helper | Unchanged |
| Component commands `components.ts:143–157,452–617` | O → access P → P/E → I → component/profile/transition/evidence/M dependencies | Unchanged; mechanical payload alone is not V9 score input |
| History `history.ts:334–371` | O → access P → P → I → optional correction H → H INSERT/Y/audit | Unchanged |
| Confirm OCR `aiReceipt.ts:227–251` | O → proposal → scanner/access P → P → authoritative M → proposal/CR | Unchanged |
| Other AI/OCR/media phases `ai.ts:121–124,807–1035`; `aiMedia.ts:186,300,471`; `aiReceipt.ts:102–167` | Separate txs: O → access/CR/conversation/claim/proposal. Pure OCR result finalization takes proposal, updates status, **does not later acquire O** | Unchanged; no false provider-spanning tx |
| Passport/sale management and public consumption `passport.ts:305–448,485–491`; `saleListing.ts:196–327,359–365` | O/access → P/E/share/listing/own receipt resources. Public discovery is ordinary SELECT → O → access/compose | Unchanged; public reads can reconcile P, but discovery is not share/listing FOR UPDATE |
| Storage `storage.ts:23–29,44–74,88–114,131–156` | O → access/claims; cleanup: discovery reads → sorted original owners O → reference reads/provider delete | Unchanged |
| Transfer credential create/revoke `ownership.ts:239–351` | O → I → Q → P/access; issuing owner only | Unchanged |
| Transfer confirm `ownership.ts:415–543` | I **read only** → routing read → sorted O(A),O(B) → Q → P/access/BIL → E → I(recipient) → E/listing/private/component/P/Y/Q | Unchanged |
| Account bootstrap `account.ts:96–117` | **U upsert → O INSERT** (no owner FOR UPDATE in this bootstrap) | Unchanged; new A initialization actor |
| Live account import `account.ts:233–406` | O → epoch-0 validation → identity/access/BIL → P/E/mileage/asset/R/schedule/M; existing imported M UPDATE | Unchanged, not migration exemption |
| Account deletion `account.ts:511–592`; `privateHistory.ts:258–270` | O → retained-ownership denial → J/workshop cleanup → dependencies/catalog/M/R/etc → I DELETE → Y/O DELETE → BIL/P/**U DELETE** | Unchanged |
| Billing/app notifications `billing.ts:200–202,296–300,344–346` | O → provider purchase/event/subscription/entitlement uniqueness/FKs → access/all-owner P | Unchanged; external verification and application DML separated |
| Knowledge administration `manufacturerKnowledge.ts:133–143,262–786` | Iknowledge → configuration/profile/source/version/chunk/fact/conflict; source lock before version allocation; optional new source FK→P; no O | Unchanged; branch-specific prefixes in inventory |
| Admin config `admin.ts:596–629` | Configuration INSERT/status UPDATE → separate audit statement | Unchanged; no I/O |
| vPIC executable `vpicCatalogImporter.ts:136–169,195–284` | Task/run/source statement phases; task tx configuration INSERT/UPDATE → source/spec/image links → task; retirement tx bulk configuration UPDATE/DELETE | Unchanged; no I/O |
| Motorcycle purge `garage.ts:156–214` | P FOR UPDATE → J/AI cleanup → C DELETE → X DELETE → share/listing/Q/source unlink/children/M/H/E/P deletes; no O | Unchanged |
| Saved-ride purge `ride.ts:554–604` | R FOR UPDATE → Y payload redaction → existing I response redaction → R DELETE; no O | Unchanged; newly uncommitted receipts are not automatically visible to response SELECT |
| Discard worker `ride.ts:511–539` | Batch candidate read → conditional S UPDATE → attempt-audit INSERT; no O | Unchanged; attempt audit has **no P FK** (`schema/rahal.ts:878–893`, migration 0053), so do not fabricate S→P FK cycle |
| Credit recovery `creditRecovery.ts:9–20` | Candidate read ends → per-owner tx O → credit operation/account → proposal UPDATE | Unchanged |
| Media/private-object workers `aiMediaCleanup.ts:7–35`; `privateObjectCleanup.ts:78–106` | Outbox claim statement with SKIP LOCKED ends → callbacks/sorted owner cleanup → later token-conditional job/result statement | Unchanged; no retained J→O edge across statements |
| Current Health `healthIntelligence.ts:173–223,325–340` | Detached load/calculation → output tx O/access/E → X uniqueness/P FK → C; history/access helper can write P | **Unchanged production**, still unimplemented freshness remedy |
| H4 proposed Health, separate overlay | U KEY SHARE NOWAIT → O relation/row gates → C then X relation gates → K gates → source preclaims → U UPDATE NOWAIT → all-owner P/target E,M,H/BIL NOWAIT → protected reconcile → C* equality/access/epoch → identity try → X/C → COMMIT | Exactly unchanged from H4. **No I/proposal/credit/workshop/outbox acquisition** |

## Exact current R1

Use one initialized owner `u`, active bike `p`, valid maintenance request with short operation `a`, and raw key `k = maintenance-complete:p:a` within 256.

1. Maintenance initializes/locks O(u) at 349, passes workshop/target/state/mileage/context checks and holds P(p) at 369. Pause before I INSERT 382.
2. Sync mutate passes its preclaim checks, inserts I(u,k) at 181 through helper 80/86. Pause before owner acquisition.
3. Sync's owner INSERT can conflict-do-nothing on committed O; its explicit FOR UPDATE at 193 waits for maintenance.
4. Maintenance INSERT 382 waits for sync's uncommitted same-key I.

```text
maintenance: holds O(u)[and P(p)] → waits I(u,k)
sync:        holds I(u,k)         → waits O(u)
```

An authenticated well-formed sync envelope with current clearEpoch and benign authority fields reaches the claim. It can be a normal valid mutation. Hash disagreement is checked only after resolution of the pending claim; it does not erase the wait edge. Sync clear has the same direct I→O prefix at 541–544, without a clearEpoch input precondition.

Ride differs: **it has no O today**. Its exact analogous schedule is maintenance holding P(p) then waiting for raw I, with a ride command on an existing session holding I then waiting P at 159–164. Do not rewrite today's ride prefix as I→O. Both are writer-only schedules; Health is not a participant. No runtime schedule was executed; SQLSTATE/victim are not observations.

## What the three moves eliminate — and what remains

For the original same-owner maintenance key, AFTER sync/clear/ride wait at O **without owning I**, or acquire O first and make maintenance wait before its I request. This cuts the known R1 pair, assuming the semantic constraints in the other reports.

### R2a — compatibility ride-create counterexample AFTER

Let `k = ride-create:a` (short, within raw 256).

1. Compatibility ride route completes its ownedMotorcycle preflight transaction.
2. Proposed sync acquires O(u), pauses before I claim.
3. Compatibility ride actual tx claims I(u,k) at `garage.ts:878`; waits O at 888.
4. Proposed sync claims raw I(u,k), waits compatibility ride.

```text
proposed sync/clear/raw ride: O(u) → waits I(u,"ride-create:a")
unchanged compatibility:    I(u,"ride-create:a") → waits O(u)
```

Both are mounted legitimate owner requests. Valid ride payload/startedAt/clientRequestId and current sync epoch can be supplied. Compatibility hash/replay validation does not run soon enough to prevent the pending wait. The completed preflight O lock is irrelevant. No Health transaction participates.

### R2b — motorcycle-create counterexample AFTER

Substitute `k = motorcycle-create:a` and the mounted create branch at `garage.ts:299–313`. It reserves I before owner lock. A valid configuration/capacity can be present; later capacity/configuration rejection would still not prevent the acquisition prefix. The three proposed changes leave this cycle too.

### R3 — non-receipt account bootstrap/delete counterexample

Choose an initialized account with **no retained ownership**, so delete's guard at `account.ts:519–523` permits it.

1. Deletion holds O.
2. Bootstrap upserts the existing U at 97–113, retaining its tuple write lock; pause before O INSERT 114.
3. Deletion deletes O at 583. The ordered plan explicitly puts that before U (`privateHistory.ts:258–270`); pause before user DELETE.
4. Bootstrap's O INSERT/ON CONFLICT waits on the uncommitted deletion of the same O uniqueness key.
5. Deletion's U DELETE at 591 waits for bootstrap's existing U tuple update.

```text
bootstrap: holds U write → waits O unique deletion
deletion:  holds/deletes O → waits U write
```

This is not I, not a conjectured FK on an unrelated column, and not dependent on bypassing the ownership retention guard. It is reachable for an empty legitimate account. Merely moving O ahead of U in bootstrap is **not** a complete remedy: a new account requires U to exist for O's FK. An existing-versus-new initialization/delete design is still required.

## Required non-I pair search

| Requested family | Source result, reachability limit, AFTER disposition |
|---|---|
| O↔P | Ordinary access/root writers O→P; ride gains O; transfer sorted required O before P; purge P-first **never later O**. Public passport/sale discovery is not tuple locking. No demonstrated O↔P-only cycle from these prefixes; R2/R3 independently remain |
| O↔M; P↔M | Maintenance/OCR use O/P before authoritative M. Generic resource/sync/import M mutations hold O. Retention P→M deletes. Generic sync R→P mileage suffix is real, but same-owner O serialization is necessary before declaring conflicts benign; do not infer a standalone M→P lock from an ordinary SELECT |
| P↔H | Dedicated create/correct is O/P before H target/new H; sync refuses H writes; purge P before H deletes. Correction sibling lookup is a read, not H→P locking. No exact reverse pair established in these branches |
| O↔billing/access | Owner-prefixed billing/access operations, including entitlement initialization, hold O before access writes. Shared provider keys introduce cross-account contention; cross-account association denial is not itself a blanket no-deadlock theorem |
| Catalog↔source/version/fact | Knowledge source allocation explicitly source FOR UPDATE before new version; lifecycle/review locks the edited source **or** version; fact/chunk/conflict insertion has parent FKs; vPIC bulk/batch writes do not use O. No invented version→source FOR UPDATE edge. Batch/unique/FK native schedules remain future qualification, not runtime PASS |
| Transfer↔receipt | Sorted both owners before recipient claim. Initial receipt read does not reserve I. Raw issuers AFTER are owner-first; **garage R2 issuers are not**. Per-owner text uniqueness does not impose epoch authorization |
| Cleanup↔output | Motorcycle purge P→C→X; H4 candidate Health C/X gates before later source NOWAIT remain as proposed. Current Health is not thereby fixed. Outbox claim release precedes owner cleanup, so no artificial retained J→O cycle |
| Owner initialization↔FK/uniqueness | O INSERT happens before explicit row lock; later FOR UPDATE does not retroactively make INSERT nonwaiting. Bootstrap/delete **R3 is reachable**. H4 Health-local initialization gate is not an application-wide fix |
| Session/ride/batch cleanup | Saved purge R→Y→existing receipt updates; discard worker S→audit. Audit motorcycleId has no FK, refuting one apparent S→P cycle. Do not turn unordered multi-row batches into a claimed acyclic global theorem |

## Resulting graph

```text
CURRENT COMPLETE CHECKED ACTOR GRAPH
    R1 O→Imaintenance / Imaintenance→O   (+ ride Imaintenance→P)
    garage Icreate→O and Iride-create→O
    bootstrap U→O / delete O→U
    other source/output/cleanup families as tabled
          |
          | ONLY three proposed owner-before-raw-claim moves
          v
CHANGED GRAPH
    original R1 pair cut
    R2a O→Iride-create / Iride-create→O REMAINS
    R2b O→Icreate / Icreate→O REMAINS
    R3 U→O / O→U REMAINS
    H4 Health-local gates unchanged, separate proposal
          |
          v
NOT ACYCLIC — B
```

This is a disproval of sufficiency, not a claim that the listed cycles exhaust every native batch/index execution schedule. A complete source roster and counterexamples can establish B without asserting a global absence theorem. A requires subsequent changed-graph proof and later native qualification; no generic global lock manager, timeout or receipt rewrite is proposed.
