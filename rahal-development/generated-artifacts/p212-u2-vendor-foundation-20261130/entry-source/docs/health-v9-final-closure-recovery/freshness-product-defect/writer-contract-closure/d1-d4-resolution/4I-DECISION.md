# Decision

**READ-ONLY DESIGN · NO IMPLEMENTATION · NO RUNTIME QUALIFICATION**

**D1-C — MORE DESIGN REQUIRED.**

The existing-hit path can be preserved by old arbitration, but fresh owner-first execution requires relinquishing I. That interval changes winner opportunity and late replay/mismatch versus owner-error order. Savepoints do not remove the interval. Ordinary SELECT additionally changes pending-deletion visibility. No such semantic exception is newly accepted here.

**D4 — MORE DESIGN REQUIRED.**

Existing-O coordination with reject-on-missing-O is a bounded useful candidate. It does not prove catalog predicate stability, all access-helper participation or output arbitration without the now-prohibited global relation gates. Even locking the saved configuration fails to fence a new matching source: that source has no configuration FK and Health's applicability query requires no profile/source link. C* equality is not protection from changes committed after it.

**B — D1 AND/OR D4 STILL REQUIRES MORE DESIGN**

Next boundary is narrowly:

1. Define and justify exact D1 released-reservation semantics and terminal choreography across all five callbacks without automatic retry or retained I→O.
2. Establish scoped catalog-predicate and output protection, complete access/population writer participation and coherent C* collection without U/global table locks. Reject missing O without hidden initialization.
3. Recheck mixed rollout and combined graph only after these mechanisms are specified.

The source is sufficient to characterize these gaps; BLOCKED is not justified. A1/B1/C2+C3 remain fixed. Four application files/six callbacks from the earlier candidate map remain only a potential surgical boundary, not implementation authorization. No new Health score, identity rule or historical rewrite is proposed.

Health = OPEN

H5 = NOT AUTHORIZED

No implementation occurred.

No runtime qualification occurred.
