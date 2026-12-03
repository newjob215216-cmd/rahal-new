# 4E — decision and integrity

**READ-ONLY DESIGN · NO IMPLEMENTATION · NO RUNTIME QUALIFICATION**

## Exact decision

**B — EXPANDED WRITER GRAPH STILL REQUIRES MORE DESIGN**

The smallest evaluated basis is **A+D+L**:

* Five actual fresh-command callbacks O-before-I, including both omitted garage branches.
* Route-position-preserving committed-replay probe, with atomic I recheck on a fresh miss.
* Bootstrap distinguished by actual U INSERT/DO NOTHING result: newly inserted U→O; existing O→U profile update.

This is **not an approved implementation**. The basis conditionally cuts R1/R2 and the existing-U R3 prefix, but fails the full closure criteria below.

## Exact unresolved boundaries

1. **R4 — user unique-key collision graph:** two cooldown-eligible username updates can own their respective U tuples while each unique-key check depends on the other's in-progress handle change (`account.ts:181–200`; `lib/db/src/schema/rahal.ts:46–62`). This source-derived candidate native schedule remains unaddressed, not runtime demonstrated. Email uniqueness requires corresponding analysis with trusted identity retained.
2. **D-delete/D-late/D-redaction:** a plain SELECT replay probe can return an old committed receipt during uncommitted account deletion, or miss a pending receipt and encounter O failure before a later replay/mismatch; saved-ride response redaction adds another visibility boundary. Exact historical error/availability/privacy equivalence is not proved.
3. **L deletion race:** U can disappear after an existing-key DO NOTHING decision but before O/FK/final update. No silent user recreation or retry is permitted; response precedence remains unadjudicated.
4. **Rejected N1:** U-exclusive-first coordination or deletion introduces U→O versus ordinary O→UF child insertion. It is not included in the selected basis, but disproves that alternative.

Actual source remains unchanged: current R1/R3 and the 4D partial-overlay R2 counterexamples therefore remain as before. A projected design cut is not an applied fix. No cycle here is claimed to demonstrate stale Health output or to include Health.

## Next exact design boundary

Design only the **receipt replay lifecycle** across pending claim, account deletion and private response redaction; the **existing/new U bootstrap-deletion outcome contract**; and the **cross-account U username/email uniqueness collision boundary**. Preserve route-specific validators, hash/key/wrapper behavior, username cooldowns, trusted email/authentication and all domain atomicity.

Evaluate the documented locked-hit or rolled-back-probe refinements rather than silently selecting one. Rebuild the whole graph with those decisions. Do not add a gateway, universal manager, global PostgreSQL setting, timeout, retry policy, receipt namespace, epoch key or Health resource.

H4's Health protection order, C0→C* freshness, Option B exact canonical identity, immutable history and terminal policy are untouched. Graph design approval would still be separate from implementation/native qualification.

## Entry baseline

HEAD: `69151f052f76b1efd02f90b4c62488fe6a8a46bb`.

Tracked files: **2,666**. Inventoried tracked/existing-documentation files: **2,694**. Entry git status was clean. The full per-path SHA256 baseline was captured before edits. The six H4 and seven 4D files were present without working-tree changes; H4 hashes match the prior recorded package. The new HEAD differs from the earlier phase's entry HEAD; this phase uses its own entry baseline and did not create a commit.

### Protected H4 and 4D package hashes

| File (under writer-contract-closure; R1 files under r1-resolution-design) | Entry SHA256 |
|---|---|
| HEALTH-APPLICATION-WRITER-CONTRACT.md | `0ffaf2175675b7d49f03aff32e6f8022a3eb66fcf2c9adde02f19b6a4b4dd416` |
| HEALTH-CANONICAL-LOCK-ORDER.md | `5016a5c2e8f4cbc83422a7a9f34cb545444eb42aa57a4b7f71d75467e4c1fcfd` |
| HEALTH-LOCK-CYCLE-CUTSET.md | `f02029c7d2ccb575373c4fd7150a51633dfc30172d787f9cd4504e1c4194846b` |
| HEALTH-WRITER-CONTRACT-ADVERSARIAL.md | `ffffdeb5e3e8a56359583abbd9748ec04503bc61fddc017d34acf37cf19e9fde` |
| HEALTH-WRITER-CONTRACT-IMPLEMENTATION-GATE.md | `68aacb9b6c684421cd6c9071ade075beb4cd19652bf2dcd6eb2745a4dee34c9e` |
| HEALTH-WRITER-CONTRACT-CLOSEOUT.md | `303fa6de6fe6cc401f1c9a0f93a08fade1a4fe22d356fc7604b80b7fc505dd84` |
| R1-RECEIPT-ISSUER-INVENTORY.md | `e083b05aa175705ef89e09911b9feaf1db80c31e80717fb8fc32aa1c9a08e415` |
| R1-BEFORE-AFTER-GRAPH.md | `75da3f7146146f70715e4ee405a50d248610ac996580a1073631b593a164c375` |
| R1-SYNC-CLEAR-SEMANTICS.md | `1eecfa4fd5aff18f847d397aa70b81a72ceca6e6172329372cbbe98e422ace37` |
| R1-RIDE-MAINTENANCE-COMPATIBILITY.md | `7fffa4d510455cc4cd0f4b4d42f421c0d70650668d5106dbce87d3f7d2ace839` |
| R1-CROSS-OWNER-AND-CLEANUP.md | `9bf61beb4470f3f68105c3a397f9c5da1016530463fe8bf5d32672d3f286d4f2` |
| R1-ADVERSARIAL-REVIEW.md | `2c14cf82e1ec8dabb2a7402bfd6261e783d9bb5b4e17ad302d59042c70abf2a5` |
| R1-RESOLUTION-DECISION.md | `40c06a4fbafd8510004c795f501ba8e14c7e6a4965fc9312d8c2bb9791c5fbb5` |

## Exit integrity

The documentary integrity comparison returned:

| Measurement | Entry | Exit |
|---|---:|---:|
| Tracked files | 2,666 | 2,666 |
| Inventoried tracked/documentation files | 2,694 | 2,702 |
| Requested expanded/ Markdown additions | 0 | 8 |
| Baseline files changed or missing | — | **0** |
| Protected H4/4D files changed | — | **0 of 13** |
| Unexpected additions in inventory | — | **0** |

HEAD is unchanged. All 2,694 baseline per-path SHA256 values matched, and all 13 printed H4/4D hashes were independently verified against file bytes. The eight exact filenames, document headers, final decision, whitespace and newlines were checked. No integrity failure occurred. Any unexpected change would require stopping, not silently repairing source.

Only the eight requested expanded/ Markdown files are deliverables. No production/test/schema/migration/prior-document edits, SQL/database connection, application start, Health execution, native qualification, population/catalog campaign, provider/provisioning access, commit or Main apply was performed. Checks are file-content/integrity checks, not product tests.

## Preserved product status

Health V9 **OPEN**; freshness defect **OPEN**; H4 and 4D conclusions unchanged; H5 **NOT STARTED / NOT AUTHORIZED**. No runtime PASS, implementation authorization, provider choice or provisioning follows from this document.

B — EXPANDED WRITER GRAPH STILL REQUIRES MORE DESIGN
