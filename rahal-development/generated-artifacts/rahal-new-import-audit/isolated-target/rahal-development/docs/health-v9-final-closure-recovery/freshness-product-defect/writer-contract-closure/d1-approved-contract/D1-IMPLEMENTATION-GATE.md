READ-ONLY DESIGN · NO IMPLEMENTATION · NO RUNTIME QUALIFICATION

# D1 implementation-gate package

## 1. Current gate ledger

| Gate | Current status | Evidence needed to pass later |
|---|---|---|
| G0 bounded semantic decision | **APPROVED** | Owner's attached nine-point decision; includes recreation timing and EX10 not waived |
| G1 source-level implementation contract | **ISSUED** | Companion `D1-APPROVED-IMPLEMENTATION-CONTRACT.md`; previous pending reports retained historically |
| G2 permission to modify source | **CLOSED — NOT AUTHORIZED** | Separate explicit owner implementation authorization for bounded three-file/five-callback surgery |
| G3 implemented source conformance | **NOT IMPLEMENTED / NOT REVIEWED** | Implementation against the contract, then source/concurrency review without expanding scope |
| G4 permission for tests/native/runtime qualification | **CLOSED — NOT AUTHORIZED** | Separate explicit authorization for exact test/harness/native scope and target environment |
| G5 qualification result | **NOT RUN** | Completed, recorded native/functional qualification against actual constraints, wrapper and isolation; no inferred passes |
| G6 mandatory activation predicate | **UNPROVEN — CLOSED** | Admission-fence and request/transaction drain evidence below, and all five new callback orders checked |
| G7 production activation authorization | **CLOSED — NOT AUTHORIZED** | Separate activation approval after required source, qualification and drain gates |

Semantic approval is not permission to edit, test, deploy, migrate, change Health, work on D4 or start H5. This gate order does not demand implemented-code runtime evidence before permission to write code; implementation and qualification permissions are distinct.

## 2. Implementation authorization scope

A future implementation authorization must expressly cover:

* Sync mutate and clear in `artifacts/api-server/src/routes/sync.ts`, including explicit claim insertion evidence.
* Raw state in `artifacts/api-server/src/routes/ride.ts`, including new final O acquisition.
* Motorcycle create and **actual** legacy ride-create in `artifacts/api-server/src/routes/garage.ts`, including optional-no-I paths and unchanged earlier preflight.
* Planned full probe rollback, invocation-specific continuation proof and one final transaction.
* Original validation/replay/error/response compatibility and no new ownership/generation gates.

It must not silently include migrations, public API response redesign, account lifecycle changes, maintenance gate changes, vendor transaction wrapper changes, AI/subscription/UI/odometer changes, Health/D4 or a universal gateway. A separately reviewed tiny internal helper cannot expand those boundaries.

## 3. Source-conformance checklist for later review

1. Same original request keys and canonical hashes; no new receipt namespace/status/schema or stripping of authority fields.
2. Original router/auth/envelope/time/immutable/evidence/odometer/measurement/Health-authority order retained.
3. Every matching initial committed probe result remains terminal; no new O follows it. Legacy earlier preflight remains in its original position.
4. New-probe continuation proves **actual INSERT success**, not a null/false/empty response sentinel. Existing JSON null/malformed payload never becomes new claim or fresh suffix.
5. Probe contains no O/P/S/domain/Y/mileage/initial-service/response-success work. Its new row never commits.
6. Invocation-private planned abort exits the full wrapper only after acknowledged rollback. Actual/unknown errors never match it or cause final continuation.
7. Final BEGIN precedes O; no earlier completed O transaction. Final claim/domain/response share the same transaction and O lifetime.
8. Final matching hit runs original replay-specific evidence checks and original wrapper, but not fresh motorcycle/access/epoch/state gates. Final mismatch keeps original mapping, including missing-row differences.
9. Final new claim preserves original live suffix. P-before-existing-S, one clearEpoch increment, successful-insert-only legacy mileage, initial-service and Y effects remain.
10. Optional-no-I create/legacy requests do not acquire a synthetic probe/key. Generated legacy IDs and recordedAt are not resampled after rollback.
11. Existing route-specific HTTP statuses/messages preserved. No generic UNKNOWN-as-fresh response handling or blanket contention 409/503 normalization.
12. No automatic transaction retry, failure lookup repair, cached historical fallback or account bootstrap.
13. Every affected old fresh branch is replaced in the authorized package; partial conversion is not advertised as activation-safe.

All checklist items remain future review obligations, not current passing code results.

## 4. Exact activation precondition — mandatory, not waived

> **Activation is permitted only after admission to every old implementation of sync mutate, sync clear, raw ride state, motorcycle creation and the actual legacy ride-create callback has been disabled across every serving instance and request-entry path; every already-admitted old request context capable of starting or resuming an affected transaction has definitively ended or has been prevented from any further database entry; and every affected old database transaction has authoritatively COMMITted or ROLLBACKed/terminated with all its locks released. At activation, no affected old transaction may remain in flight, pending, queued for later start, or of UNKNOWN termination, and no old request/instance may re-enter these callbacks while the new ordering is authoritative. All five new callbacks must satisfy the specified probe-termination and final-O-before-I order together, including raw/prefixed receipt collisions and the legacy actual callback, not just its preflight.**

This is the exact Phase 4J.1 activation predicate accepted as mandatory by the owner. It remains an operational proof requirement, not a claimed current feature.

### Why it is required

Old I→O and new O→I can form O↔I on the same actual key. Old raw I→P and maintenance O/P→I can form P↔I under raw/prefixed collision. Identical/different bodies both wait before hash comparison. B1 uniqueness and eventual deadlock abort do not certify acyclicity.

Source edges: `routes/sync.ts:181–196,541–545`; `routes/ride.ts:142–164`; `routes/garage.ts:300–315,875–914`; `routes/maintenance.ts:349–388`. The shared index is `lib/db/src/schema/rahal.ts:262–271`.

### Mechanically reviewable evidence packet

Before any authorized activation, require:

| Evidence | Required assertion | Insufficient substitute |
|---|---|---|
| Version/entry inventory | All old implementations and all five entry paths identified, including serving instances, delayed/deferred requests and any proven alternate invocation path | “Newest build deployed” or one callback diff |
| Admission fence | No old path can accept new work; fence remains effective for the whole new-authoritative interval | Low traffic or removing one instance from routing |
| Request-context drain | Every admitted old context ended or cannot start/resume DB work, including legacy contexts between preflight and actual callback | Earlier preflight committed, HTTP request disconnected or current receipt count zero |
| Database drain | Every affected old DB transaction authoritatively terminated and locks released, including server continuation after connection loss | Assumed rollback after generic error, no visible receipt or old process no longer serving |
| New source conformity | All five fresh orders and probe release proofs checked together; raw/prefixed collision cases included | One route works with its ordinary prefix |
| Re-entry prevention | Old implementation cannot be readmitted while conflicting new work remains. Any reversal requires equivalent fencing/draining of new work | Live rolling rollback to old order |

No counter, traffic controller, deployment gateway, SQL observer or cohort router is built here. Later operations must prove these assertions through separately authorized existing capabilities or seek further scope authorization; inability to prove them keeps activation closed.

Fleet-wide affected-path admission stop → complete drain → new-path activation does **not** require globally simultaneous binary replacement or stopping unrelated functions. Unrestricted rolling coexistence is unsafe to certify. A version switch alone does not terminate old database work.

Bounded cohorts remain unproved: raw keys alias prefixed keys; O/P are shared beyond a key; transfer connects owners. Current transfer confirmation participates via sorted owner locks and target before claim (`ownership.ts:34–37,428–464`). For the fleet-wide affected-path drain, maintenance/transfer need not be rewritten; no old affected writer remains to reintroduce its edge. This is not global acyclicity proof or authorization to redesign them.

## 5. Future qualification matrix — no tests executed

The following is a proposed acceptance matrix for separately authorized tests/runtime qualification. Product tests, fixtures, harnesses and native SQL are **not implemented or run now**.

| Scope | Required future scenario/evidence | Expected invariant |
|---|---|---|
| Actual DB/driver prerequisites | Effective owner/op unique constraint, users FK, actual isolation and node-postgres/Drizzle version; statement snapshots and wrapper errors | Source assumptions match qualification environment, not inferred from local text |
| Probe new path | Pause after actual INSERT, verify no domain/O/P work; deliberate rollback acknowledgement and lock/FK release | Only confirmed no-effect new probe enters F |
| Probe hit | Each route existing matching result with O missing/busy and applicable earlier/replay prechecks | Initial replay stays terminal; no post-hit O. Legacy earlier preflight remains |
| Explicit outcome encoding | Matching stored JSON null, empty object or malformed receipt versus new insertion; absent-after-conflict | No payload value causes fresh fall-through. Original missing-row/shape error paths, no silent repair |
| Known failures | Validation/hash/authority/immutable/replay-check error; probe insert/rollback error; final O/claim/domain error | No final continuation except distinguished planned new-probe abort |
| Probe connection loss | Before/after insert, during rollback, wrapper release/transport ambiguity | UNKNOWN stops; no broad catch/automatic retry |
| Final connection/commit loss | After final claim, during response persistence, COMMIT with lost ACK, commit failure followed by rollback attempt | No duplicate automatic execution; ambiguous outcome remains UNKNOWN |
| Same-body same-key | Peer wins in released interval; concurrent initial/final claims across all five | One final committed effect per retained key; late replay, proper wrapper/status |
| Different-body same-key | Peer h′ wins before original final C/R | Original mismatch, no fresh suffix; exact route message/status |
| Raw/prefixed aliases | Raw state/sync text equals maintenance, motorcycle-create or ride-create key, same/different bodies | One database index controls; no route namespace assumption |
| O contention | Missing O, FK parent loss, owner wait/definite failure before late match/mismatch | Approved late precedence; sync/create/legacy generic 503 versus raw 400 retained |
| Epoch/clear | Peer clear succeeds, original late replay, fresh epoch mismatch, unknown final clear | One fresh epoch increment, no replay increment, no new clear caller-epoch gate |
| Ride state/domain | P-before-existing-S, session/official ride duplicates, invalid transitions, delete/restore time windows, mileage | Original command state machine and domain-time checks, no resampled request-time acceptance |
| Motorcycle create | Capacity/configuration/identity conflicts, same supplied ID, initialService evidence, opId and no-opId branches | No duplicate initial service/Y; original 201/200/error mappings |
| Legacy ride | Pause after preflight before actual transaction; generated ID reuse; clientRequestId same/different payload; no-opId | Preflight not a retained fence or retry; insertion-only mileage; duplicate 200 versus inserted 201 |
| Deletion | Eligible deletion commits between phases; retained ownership blocks; deletion rolls back | No blanket deletion guarantee, no old receipt/private-data resurrection |
| Clean recreation | Actual clean new-U insertion commits between phases; empty/new account, independently new receipt, equal numeric epoch | Ordinary new fresh decision only under original checks; no generation or old-authority inference |
| Transfer | A→B and A→B→A during interval, private journals/evidence cleanup and historic receipt replay | No ownership-epoch restoration; fresh state reread; no added historical ownership gate |
| Redaction | Peer receipt then committed redaction before late R; rolled-back redaction; redaction after R | Actual statement-time image, no cached pre-redaction fallback or delivery guarantee |
| Source mappings | All six prospective transitions per callback and original wrappers/messages | No homogenized error status; no literal replacement of already terminal hit |
| Mixed activation | Old I→O/new O→I counterexample, raw I→P/maintenance P→I, delayed legacy context, late old transaction start | Gate excludes unsafe overlap; one converted callback or stopped process insufficient |
| Reversal/re-entry | Old version readmitted while new F in flight; interrupted drain/unknown backend | No live mixed rollback; gate remains closed without proven termination |
| Scope/isolation | Static diff/call-graph review for Health U/I, global locks, key/generation/retry/gateway additions | None introduced; D4/Health/AI/subscription/odometer rules not redesigned |

Capture runner completion and actual scope/result, not just individual passing bodies. Missing later runtime proof is a qualification gate, not a reason to reopen the owner's already-approved semantic decision.

## 6. Non-waivable stop conditions

Stop future implementation/activation review if:

* A newly inserted probe cannot be distinguished from an existing response.
* Any probe effect/lock survives into O, or normal callback return commits its placeholder.
* Any ordinary/UNKNOWN error opens the final branch.
* Final O is not retained in the same transaction as I/domain/response.
* Any route's replay checks/wrapper/key/error semantics drift beyond the approved exception.
* One old affected branch/request/backend can remain or re-enter at activation.
* Clean recreation restores old state, receipt or Health authority, or a generation field is added.
* Implementation scope expands into Health/D4/global coordination or unauthorized tests/deployment.

An owner semantic exception cannot cure these contract failures. Do not invent a workaround or silently amend the approved scope.

## 7. Integrity and current delivery

Entry: clean working tree; HEAD `87e5e4d57264b72273070c25dd800ac64404359a`; 2,720 tracked files; 3,155 tracked/docs/project-memory/attached-asset files hashed before edits.

Deliverables: two new Markdown files in `d1-approved-contract/`. One existing project-memory topic is updated only to preserve the owner's explicit approved semantic decision and still-closed implementation/runtime gates. Earlier reports, the owner attachment, production code, tests, schemas and migrations are protected.

Verified exit: exactly two new requested-package Markdown deliverables and one approval-only update to the existing project-memory topic. All other 3,154 baseline hashes unchanged, including all 67 prior writer-contract reports, owner attachment and production/test/schema/migration files. Inventory 3,155 → 3,157; HEAD and tracked count 2,720 unchanged. Filenames, first-line banners, whitespace/newlines and required statuses checked.

No manual commit, SQL, native PostgreSQL, product tests, runtime qualification, code/schema/database change or Main/apply/push is authorized or performed. Integrity verification was documentary only.

Health = OPEN

H5 = NOT AUTHORIZED

**D1 semantic exception APPROVED; implementation contract ISSUED; implementation/runtime/activation gates CLOSED.**
