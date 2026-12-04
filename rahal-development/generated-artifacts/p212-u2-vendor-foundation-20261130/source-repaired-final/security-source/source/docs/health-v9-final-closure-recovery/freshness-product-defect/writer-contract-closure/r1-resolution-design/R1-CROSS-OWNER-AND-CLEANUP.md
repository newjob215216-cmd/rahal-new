# Phase 4D — cross-owner and cleanup analysis

**READ-ONLY DESIGN · NO IMPLEMENTATION · NO RUNTIME QUALIFICATION**

## Transfer boundary from actual source

`routes/ownership.ts:29–37` deduplicates and sorts **all** required owner IDs before owner initialization/FOR UPDATE. Confirmation (`415–543`) performs nonlocking receipt/routing reads, then locks both original issuer and recipient, credential Q, target P, current E and recipient capacity before claiming recipient I at 464. An initial committed-receipt SELECT is not an I reservation.

Changes to E, sale archival, session/attempt deletion, component evidence cleanup/redaction, P owner/classification, credential use/revocation, old/new owner sync publication and response/audit are in the **same transaction** (`466–541`). Partial cleanup cannot be committed as an independent success. Rollback retains prior E/P/private data; lost ACK is not evidence of rollback.

| Scenario | Source-derived result / narrow-move consequence |
|---|---|
| A→B | Both sorted O protect fresh confirmation; I belongs to B, not A. Proposed A-only or B-only command O before I cannot invert the sorted two-owner **owner** order by itself; raw one-owner commands never subsequently acquire a second O |
| B→A return | Fresh transfer retires B's E and creates a **new** A epoch (`460–469`). Do not reuse original A epoch or equate transfer with clearEpoch increment |
| Simultaneous opposite transfers | Both use sorted complete owner set. A one-owner command does not defeat that ordering by holding I first AFTER, **except unchanged garage R2 branches** |
| Credential create/revoke | `239–267,332–350`: issuing O → I → Q → P. Confirmation uses same issuer O before Q; shared-owner owner gate prevents ordinary credential/P inversion among these operations |
| Previous-owner I rows | Confirmation does not delete/rekey all sync_operations; source I references are helper claim/read/save only. Old owner rows remain under old owner key, with old response. Transfer redacts component **transition** operation_id fields at 498, not shared I keys |
| Old-owner key reuse | Old matching raw sync/ride receipt may return without fresh P/E check today. Moving O does not silently make it current-epoch authorized; preserve or separately adjudicate, not claim fixed |
| New-owner same text | `(owner_id,operation_id)` differs physically; no cross-owner I uniqueness collision merely from same text. A fresh recipient operation still must pass current target/authority checks |
| A returns and reuses old A raw ID | Same owner key can find an old response. Ownership epoch is absent from I. No new physical operation or mileage is reapplied on matching replay, but stale-response behavior remains; maintenance/component target/epoch checks have their own order |
| Clear versus transfer | Clear under issuer O tombstones eligible target and revokes Q. Confirmation rechecks Q/P after both owner locks; no partial transfer allowed. If transfer wins, old-owner clear does not select moved bike |
| Privacy | Component source/serial/reason/evidence and snapshots redacted at 478–510; sale archived at 473; private journals deleted at 476–477. Owner-first cannot replace these routines or authorize transferring private receipt payloads |

This proves only the scoped owner-order compatibility of the three moves, not the entire cross-owner graph's acyclicity. Shared catalog/provider/object/session uniqueness and different epochs remain separate resources.

## Receipt and source cleanup actors

| Actor | Actual boundary and retained ordering | Consequence |
|---|---|---|
| Motorcycle retention `garage.ts:156–214` | Candidate read → per-bike tx **P FOR UPDATE**, no O → outbox/AI → C/X purge → share/listing-operation/listing/Q → source unlink → component/foundation/M/H/sync/E/P delete | Old shared-I rows are **not** globally deleted here. Separate listing operation deletion is not shared-I deletion. H4 Health-local C/X gates precede source NOWAIT; keep that proposal unchanged |
| Saved-ride retention `ride.ts:554–604` | Per-R tx R FOR UPDATE → redaction Y → scan I responses by ride ID **without owner restriction** → update those I responses → R DELETE | Can rewrite retained previous-owner receipts for privacy. It does not claim new I or acquire O. A newly uncommitted I is not assumed visible |
| Account deletion `account.ts:511–592`; `privateHistory.ts:258–270` | O → retained-ownership guard → dependent deletion → all owner's I DELETE → sync/O DELETE → billing/P/U | Guard prevents deletion for any retained current/historical ownership. Legitimate **empty** accounts still expose R3 bootstrap U→O versus deletion O→U |
| Private object cleanup `storage.ts:131–156` | Discover claims/jobs by path (ordinary reads); collect/sort original owners; skip nonexistent users; O each owner → reference/liveness recheck → provider delete | No initial claim FOR UPDATE before O: do not invent claim→O inversion. It does not perform I mutation |
| Outbox reconciler `privateObjectCleanup.ts:78–106,112–160` | Job SKIP LOCKED claim is a completed db.execute statement; later ref checks/callback and token-conditional result statements | Do not draw a retained outbox-row-lock→O edge across commits. It is a real purge dependency but not universal writer admission |
| AI media cleanup `aiMediaCleanup.ts:7–35` | Media candidate read → cleanupObject own tx → later media status update | No retained media→O lock from candidate SELECT |
| Credit recovery `creditRecovery.ts:9–20` | Candidate read → each owner's tx O → refund credits → proposal expiry | Does not lock credit/proposal before owner; candidate SELECT is not a lock |
| Discard worker `ride.ts:511–539` | Multi-session conditional S UPDATE → attempt audit, no O or I | Audit has no P FK; no fabricated S→P parent edge. Batch/native behavior not runtime-qualified |

All six worker families are called/timed in `index.ts:32–99`; none was executed by this task. Provider deletion itself remains external F, while application reference/gate transactions retain their actual classifications.

## Non-receipt owner initialization/delete cycle

Account bootstrap (`account.ts:96–117`) upserts U before O insertion. Account delete's ordered plan deletes O before U. A legitimate initialized empty account permits the exact R3 schedule in R1-BEFORE-AFTER-GRAPH.md: bootstrap holds U update, deletion holds/deletes O, bootstrap waits O's pending unique deletion, deletion waits U update.

This does not rely on motorcycles surviving the ownership-retention denial. The three raw-command moves have no effect on it. The next narrow design boundary must cover **existing and absent user/owner initialization versus account deletion**. Swapping bootstrap to O-first blindly fails a new account's U-parent FK prerequisite. No new universal gateway or global configuration is justified by this localized counterexample.

## Future adversarial cases — not executed

Propose explicit before/after timelines for A→B, B→A, opposite transfers, pending old-owner command, fresh recipient command with same text, stale old-owner replay after return, clear before/after confirmation, private cleanup rollback, source unlink/purge, old receipt response redaction, deleted original object owner and multi-owner object scopes.

For I collisions include every unchanged garage prefix. For initialization include empty account bootstrap/delete with existing U/O, absent O and brand-new U. Record transaction release, actual row/index wait and rollback/commit outcomes later; do not infer privacy/idempotency PASS from these source-derived schedules.
