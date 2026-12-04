# Phase 4D — resolution decision and integrity

**READ-ONLY DESIGN · NO IMPLEMENTATION · NO RUNTIME QUALIFICATION**

## Decision

**B — R1 STILL REQUIRES MORE DESIGN**

The proposed owner-before-raw-receipt moves cut the originally identified maintenance/sync same-owner R1 schedule and the corresponding maintenance/raw-ride P/I schedule. They **do not** make the complete checked application-writer graph acyclic.

* `garage.ts:299–313`: mounted motorcycle create still claims `motorcycle-create:<op>` before O.
* `garage.ts:874–888`: mounted compatibility ride create still claims `ride-create:<op>` before O; its preflight owner transaction already ended.
* A proposed owner-first raw issuer can claim either complete key while holding O, opposed by the unchanged I→O issuer: **R2a/R2b**.
* `account.ts:96–117` bootstrap U→O, against ordered empty-account deletion O→U at 583/591, leaves **non-I R3**.
* Literal unconditional movement changes replay's owner initialization/availability footprint; domain suffix preservation alone does not prove complete semantic equivalence.

These are source-derived writer-to-writer counterexamples. Health does not participate in them; no stale Health write, runtime deadlock victim or SQLSTATE was observed in this phase.

## Exact next boundary — design, not authorization

Include both additional garage claim transaction callbacks, the existing-versus-new user/owner bootstrap/delete choreography, and affected committed-receipt/replay behavior. Rebuild that expanded graph before deciding whether a source-level resolution is sufficient. Keep maintenance keys/authority, official mileage, transfer privacy, clearEpoch, authentication and the H4 Health protection order unchanged.

No implementation scope is authorized here. No timeout, retry, lock manager, global setting, namespace/key rewrite or migration is proposed. The H4 Health-local order still has its original candidate status; Health must not acquire receipt/proposal/credit/workshop/outbox resources. Option B identity and independent C0→detached calculation→protected C* equality/access/E→atomic X/C→COMMIT remain unchanged requirements, not a result of owner-first.

## Baseline recorded before additions

HEAD: `f44647ffd72a34f902d9e34436b8d0a6be68315c`.

Tracked-file count: **2,659**. Baseline SHA256 inventory: **2,687 existing files** (tracked files plus existing documentation files, deduplicated). The full per-path SHA256 map was captured in the durable read-only comparison baseline before editing. It covers all prior H4 protected paths, calculator, routes, schema/tests, previous documentary packages, tracked memory files and all six H4 documents. No protected source was changed.

### H4 six-document entry SHA256 values

Paths relative to parent `writer-contract-closure/`:

| Document | SHA256 |
|---|---|
| HEALTH-APPLICATION-WRITER-CONTRACT.md | `0ffaf2175675b7d49f03aff32e6f8022a3eb66fcf2c9adde02f19b6a4b4dd416` |
| HEALTH-CANONICAL-LOCK-ORDER.md | `5016a5c2e8f4cbc83422a7a9f34cb545444eb42aa57a4b7f71d75467e4c1fcfd` |
| HEALTH-LOCK-CYCLE-CUTSET.md | `f02029c7d2ccb575373c4fd7150a51633dfc30172d787f9cd4504e1c4194846b` |
| HEALTH-WRITER-CONTRACT-ADVERSARIAL.md | `ffffdeb5e3e8a56359583abbd9748ec04503bc61fddc017d34acf37cf19e9fde` |
| HEALTH-WRITER-CONTRACT-IMPLEMENTATION-GATE.md | `68aacb9b6c684421cd6c9071ade075beb4cd19652bf2dcd6eb2745a4dee34c9e` |
| HEALTH-WRITER-CONTRACT-CLOSEOUT.md | `303fa6de6fe6cc401f1c9a0f93a08fade1a4fe22d356fc7604b80b7fc505dd84` |

Prior H4 reports remain immutable. Corrections to their aggregate garage/ride/initializer interpretations are confined to this new package. No “updated H4” claim is made.

## Output and action accounting

Only seven new Markdown files are permitted:

1. R1-RECEIPT-ISSUER-INVENTORY.md
2. R1-BEFORE-AFTER-GRAPH.md
3. R1-SYNC-CLEAR-SEMANTICS.md
4. R1-RIDE-MAINTENANCE-COMPATIBILITY.md
5. R1-CROSS-OWNER-AND-CLEANUP.md
6. R1-ADVERSARIAL-REVIEW.md
7. R1-RESOLUTION-DECISION.md

| Action | Count |
|---|---:|
| Production files changed | 0 |
| Test files changed / product tests executed | 0 / 0 |
| Schema/migration files changed | 0 |
| Database connections / SQL execution | 0 / 0 |
| PostgreSQL or application starts | 0 / 0 |
| Health qualification/execution | 0 |
| Population/catalog campaigns | 0 / 0 |
| Provider/provisioning access | 0 / 0 |
| Commits / Main apply | 0 / 0 |
| Prior H4/other document edits | 0 |
| Memory/profile edits | 0 |

Only source/file reads, search and documentary integrity checks were performed. SQL text was inspected, not executed. The seven documents are deliverables for review; they are not a completed Health closure or permission to resume qualification.

### Final documentary integrity check

| Measurement | Before | After |
|---|---:|---:|
| Tracked files | 2,659 | 2,659 |
| Inventoried tracked/documentation files | 2,687 | 2,694 |
| New files in required directory | 0 | 7 |
| Baseline files changed or missing | — | **0** |
| Prior H4 files changed | — | **0 of 6** |
| Unexpected added files in inventory | — | **0** |

All **2,687** pre-existing per-path SHA256 values matched the entry baseline. All six printed H4 hashes were independently checked against current file bytes. HEAD matched the recorded entry value. Exactly the seven named Markdown files account for the inventory increase. Header, filename, final decision, newline and whitespace checks were documentary checks, **not product tests or native qualification**.

No unexpected change was detected. An unexpected change, missing file or additional filename would instead be an integrity failure and would stop delivery.

## Preserved status

```text
Health V9 = OPEN
Freshness defect = OPEN
H4 writer contract = DECISION B
Population = STOPPED
Catalog = NOT STARTED
Final adversarial = NOT STARTED
H5 = NOT STARTED
H5 implementation = NOT AUTHORIZED
Provider selection = NOT FINAL
Provisioning = NOT AUTHORIZED
```

B — R1 STILL REQUIRES MORE DESIGN
