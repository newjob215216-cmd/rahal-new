# Freshness adversarial review — A–V

**Static attack analysis only. No scenario executed; no PASS or closure.** H/M/G/C source aliases are in `FRESHNESS-DEFECT-ANALYSIS.md`. “Required” describes future separately authorized proof, not a completed test.

| Attack | Current exposure / evidence | Required remedy proof and disposition |
|---|---|---|
| A. Mileage changes | H:174 precedes transaction; retained actual stale fingerprint witness. | Change authoritative mileage after capture and before current phase, and after final read. Changed C rejects with zero committed output on acknowledged rollback. **OPEN, demonstrated product defect in retained evidence.** |
| B. Maintenance changes | M:144–203 aggregates all matching records; H does not reload. | Insert/update/delete a selected anchor and out-of-display-limit occurrence; prove complete summaries and insertion protection. **OPEN.** |
| C. Evidence changes | H:24–29,103–120 consumes mapped verification and completion evidence, not arbitrary files. | Mutate verification/timestamp/mileage and selection ties; require canonical change rejection even when score rounds identically. Unconsumed OCR/document changes must not gain new authority. **OPEN.** |
| D. History changes | H:125–139 correction anti-join and top-200 ordering. | Insert correction/tombstone/new event, including hidden predicate rows. Reconstruct same active composition; prevent phantom entry after read. **OPEN.** |
| E. Applicability/configuration | M:63–134 uses persisted configuration and active matching catalog. | Reassign config; change tuple/source status/version/fact/conflict membership; include new matching rows. Same numerical output does not prove scope validity. **OPEN.** |
| F. Ownership epoch | H:188–193 checks epoch ID, not canonical start/material. | Recheck E0 with protected complete epoch row and admitted start representation; mismatch denies all reuse. **OPEN; partial source guard exists.** |
| G. Access loss | G:35–129 plus H:187; subscription expiry can occur without a row update. | Capacity/entitlement and time-expiry attacks before decision, during commit/delivery; deny protected output, preserve known committed outcome if delivery later denied. **OPEN.** |
| H. Deletion | H:187 uses owner/nondeleted resolution. | Delete before current phase and race after authorization; no snapshot insertion or winner exposure for absent bike. Native root protection and cooperating lock order need proof. **OPEN.** |
| I. Transfer A→B | H checks old owner and epoch under owner lock. | Exercise real transfer ordering, current ownership and no old-owner output. Do not promote source check into unrestricted-SQL protection. **OPEN.** |
| J. Transfer A→B→A | Owner string returns to A but epoch must differ. | Old C0/E0 cannot be reused under A's new epoch even with identical mileage/score. **OPEN.** |
| K. Generic revision changes | H:150 still hashes revision; Option B excludes it. | Cosmetic/revision-only mutation leaves approved canonical bytes unchanged; do not reject solely on revision. Necessary lock contention may still produce explicit availability failure, not identity change. **OPEN.** |
| L. Multiple-source mutation | Initial loader consists of multiple queries, H:80–160. | Interleave mileage, maintenance and catalog commits so hybrid reads cannot be admitted. Require coherent C0 and C*, not only eventual equal endpoints. **OPEN.** |
| M. Partial reconstruction | Current H has no C*; partial new guard risks skipping summaries/conflicts/history. | Coverage ledger for every material and predicate source, including excluded metadata proof. Deliberately omit one dependency; admission must fail, not silently default. **OPEN.** |
| N. False equality | Legacy JSON/digest; no byte comparison. Date coercion can lose precision. | Byte fixtures for order, absent/null/excluded, exact decimal/binary64 and source timestamp paths; same score/different C must reject. Mutating shared captures cannot alter original bytes/input. **OPEN.** |
| O. Stale transaction snapshot | Moving both reads into repeatable read can keep C* old. | Fresh current transaction and post-protection reads; demonstrate changed committed input is observed. No isolation-name-only proof. **OPEN.** |
| P. After final read, before persistence | Reread-only option leaves direct window. | Barrier at last source read; mutation cannot commit a material change before Health terminal boundary under accepted protection, or Health fails. Predicate/child inserts included. **OPEN.** |
| Q. Side effect before admission | G can reconcile classifications; H snapshot writes have no freshness guard; middleware can commit separately. | Inventory access/bootstrap versus Health outputs. No snapshot/category insert or lookup before equality; rollback transaction-local side effects on mismatch, never claim earlier middleware was undone. **OPEN.** |
| R. Duplicate identity / winner | H:194–206 uses old fingerprint; conflict lookup omits explicit epoch but final reread includes it. Unique index definition is in migration 0012:23. | Protect all lookup paths; exact admitted format/epoch/version/digest; complete categories; no legacy bridge or loser fallback after failed admission. Prove unique/FK waits and independent writer assumptions. **OPEN.** |
| S. LIVE_ONLY rejection | Absent in active H; candidate branch is after comparison and valid winner. | Mismatch must reject before branch. Unchanged current material + valid older same-bucket winner may reach approved LIVE_ONLY with no history rewrite; no falsely STORED exact T. **OPEN.** |
| T. Concurrent application writer | Owner-lock convention covers some operations; does not repair pre-lock load. | Real sync/ride/maintenance/catalog/transfer/delete/billing schedules and lock order, unrelated-bike control. Health must yield without unproved writer-victim safety; no automatic retry. **OPEN.** |
| U. Maintenance / REINDEX | Retained isolated report observes native timeout/rollback; candidate relation preclaims leave index races. | Before/after preclaim, implicit uniqueness/FK and commit cases; justify local bound and terminal evidence. No production timeout chosen; provider autonomy separately unknown. **OPEN.** |
| V. Commit acknowledgement loss | Active H's generic 503 cannot classify DB outcome. Candidate executor has explicit UNKNOWN. | Lose ACK after commit send and before receipt; no success, assumed rollback, replay or snapshot fallback; destroy/reject unsafe lease. Preserve acknowledged COMMITTED/ROLLED_BACK only when known. **OPEN.** |

## Counterexample discipline

Positive controls are necessary later: unchanged complete canonical material at same scope/T; revision-only mutation; distinct authorized motorcycle; existing complete winner; valid LIVE_ONLY. They prevent “reject everything” from masquerading as a remedy. None is executed here.

Separate concurrent changes that ultimately restore identical material from stale hybrid reads. The owner's invariant is endpoint canonical equivalence under valid protection, not a new generic change counter; intermediate mutation alone does not invent new identity, but a hybrid/unproved initial input must never be admitted.

Provider/autonomous or privileged direct activity that can bypass checked constraints remains **UNKNOWN / unsupported until proved**, not protected by assertion. Ordinary direct DML constrained by verified native locks is a narrower possible guarantee and still needs qualification.

```text
Health V9 = OPEN
Freshness defect = OPEN
Population campaign = STOPPED
Catalog campaign = NOT STARTED
Final adversarial = NOT STARTED
H5 = NOT STARTED
Cloud SQL = CANDIDATE
RDS = CANDIDATE
Provider selection = NOT FINAL
Provisioning = NOT AUTHORIZED
```
