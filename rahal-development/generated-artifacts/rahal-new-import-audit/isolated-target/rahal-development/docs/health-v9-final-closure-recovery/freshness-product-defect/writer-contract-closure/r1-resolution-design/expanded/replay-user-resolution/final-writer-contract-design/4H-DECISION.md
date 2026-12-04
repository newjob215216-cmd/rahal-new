# Phase 4H — final design decision

**READ-ONLY DESIGN · NO IMPLEMENTATION · NO RUNTIME QUALIFICATION**

## B — FINAL WRITER CONTRACT STILL REQUIRES DESIGN

A1, B1 and C2/C3 are fixed inputs. The result is **not** a request to reopen those owner decisions.

## What is resolved

* Exact historical replay is tied to route-specific committed response observation after its established arbitration/prechecks; it is not current motorcycle authority or a delivery-time guarantee.
* Database uniqueness retains authority, username no-op/cooldown and verified-email rules. No new uniqueness coordinator is selected.
* A real new-U insertion committed after deletion is permitted clean creation. The earlier blanket “post-delete insertion is prohibited resurrection” concern is superseded.
* No deleted history, ownership, receipts, private data or Health authority may be restored; no automatic retry or receipt-key redesign.
* Smallest identified application boundary is **four source files and six callbacks**, documented without applying edits.

## Why implementation-gate readiness is not established

1. **D1 — A1 replay/fresh separation:** owner-first fresh claims cut the known inversions only if no I reservation survives before O. Releasing a probe introduces a concrete late-result/winner/error interval. A fully bounded, route-compatible final choreography has not been established. Necessary changes are explicitly listed, not silently accepted.
2. **D4 — no-U Health separation:** the older H4 proposed order uses U KEY SHARE, relation preclaim and FOR UPDATE fencing. The latest owner rule forbids Health U coordination. Its access/insertion proof must be reconciled without merely deleting locks or inventing new global coordination.

B1's R4 native schedules are **not** an undecided product policy and are not the sole reason for B. They remain real source-derived qualification obligations; B1 does not prove them acyclic.

## R1/R2/R3/R4 disposition

| Item | Final status here |
|---|---|
| R1 | Present in current source; conditional fresh-O cut needs D1 resolution |
| R2a/R2b | Present in partial/mixed owner-first proposals; require both actual garage callbacks |
| R3 | Present in current U-upsert/O versus deletion ordering; L existing-branch cut and D2 failure boundary identified; post-delete clean insertion approved |
| R4 username/email | Retained B1 native uniqueness graph; email requires trusted-input preconditions; no observed runtime result asserted |
| N1 | Rejected alternative, not introduced |

No application-writer cycle is asserted to include Health. Separately, the Health protection proposal cannot be called compliant with the new no-U constraint.

## Exact next design boundary

Finish D1's historical replay/fresh transaction contract, including the released reservation interval and precisely bounded precedence changes. Separately reconcile protected Health admission/access with **no U coordination**, preserving full C0/C* and authorization-predicate protection. Do not introduce a global lock manager, gateway, timeout, retry, generation field or namespace rewrite.

No broad source-discovery restart or new owner A/B/C choice is required. Native work waits for a coherent design and separate authorization.

## Integrity and deliverables

Entry HEAD: `bf29e586995ff02665a9894864d2f7273e45bac4`.

Entry working tree clean. Tracked count **2,690**. Baseline inventory **2,731**, covering tracked files plus existing docs and project-memory files. Per-path SHA256 baseline captured before edits. This inventory deliberately includes project memory; it is not directly the older docs-only count.

Deliverables are six new Markdown reports in this directory. A separate project-memory entry records the owner's fixed policies and no-U Health restriction so later work does not reopen them; its index update is an intentional documentary change, not a production change. No prior H4/4D/4E/4F/4G report is amended.

### Verified exit accounting

| Measurement | Result |
|---|---|
| HEAD | Unchanged from entry |
| Tracked file count | 2,690 → 2,690 |
| Inventory including project memory | 2,731 → 2,738 |
| New reports | Exactly six 4H Markdown files |
| Other new file | One project-memory topic containing approved owner rules |
| Existing file changed | Only `.agents/memory/MEMORY.md`, adding its topic pointer |
| Other baseline hashes | All 2,730 unchanged |
| Prior H4/4D/4E/4F/4G package files | All 37 unchanged |
| Unexpected changes/additions | None |
| Documentary checks | Six exact report names, required banners, whitespace/newlines, exact B decision |

No production, test, schema, migration or prior report was edited. No SQL/database connection, application/Health run, native qualification, population/catalog run, provider access, provisioning, manual commit or Main apply occurred. Documentary integrity checks are not product qualification.

Health V9 = OPEN. Freshness defect = OPEN. H5 = NOT AUTHORIZED.

B — FINAL WRITER CONTRACT STILL REQUIRES DESIGN
