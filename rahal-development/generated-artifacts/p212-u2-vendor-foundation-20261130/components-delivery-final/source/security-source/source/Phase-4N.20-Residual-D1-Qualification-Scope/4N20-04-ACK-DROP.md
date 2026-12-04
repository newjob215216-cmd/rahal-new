# ACK-DROP UNKNOWN scope decision

**Historical ACK-DROP stays UNKNOWN. Historical ACK overall stays UNKNOWN.**

## Four separate facts

1. **Caller knowledge:** missing COMMIT completion; COMMIT_UNKNOWN.
2. **Database truth:** independently visible committed marker.
3. **Connection disposition:** affected client removed, old backend absent, replacement healthy.
4. **Uncertainty-preservation qualification:** the original Phase 16 trace establishes no caller upgrade, retry or resumed transaction.

Basis: IC-03/05 expressly require ambiguous COMMIT to be terminal and represented independently. Phase 4N.8 report 04 states: “Caller stays unconfirmed even if observer later resolves DB outcome”; and “A successful server COMMIT plus caller UNKNOWN is expected for the deliberate lost-ACK case.”

Thus **making the historical caller outcome known is NOT REQUIRED FOR D1**. It would contradict the declared model, not complete it.

This is an intentionally valid terminal infrastructure state, not unresolved client ownership like R1. The scoped Phase 16 trace itself supplies preservation/removal evidence. Phase 17 supplies an independently authorized COMMIT-contract qualification; it neither retroactively qualifies every ACK case nor relabels Phase 16 PASS.

The Phase 19 caution against ACK overall PASS remains intact. Its implication that historical missing caller knowledge necessarily requires a separate closure decision is narrowed here by tracing the actual contract: a suite label is not an additional normative requirement to make ambiguity disappear.

What remains mandatory is all applicable ACK/loss safety coverage, not elimination of uncertainty. COMMIT drop evidence does not by naming alone cover lost ROLLBACK acknowledgement, failed BEGIN, indefinitely live loss, or all callback-specific continuation behavior. K1-02 states C/D/G/I and IC's acceptance families retain their respective obligations.

No new native case is needed solely to change ACK-DROP's outcome; such a retry is forbidden. Distinct uncovered loss properties, if applicable, require separate authorization and evidence. No owner waiver is needed to honor the existing valid-UNKNOWN semantics; removing another mandatory safety property would require OWNER DECISION REQUIRED.
