# D1 attacks

**READ-ONLY DESIGN · NO IMPLEMENTATION · NO RUNTIME QUALIFICATION**

B and C below share a release interval; C additionally requires complete savepoint lock release. D is the source transfer-pattern analogy, not a selected protocol.

| Attack | A | B / C | D |
|---|---|---|---|
| Pending I INSERT | Miss cannot authorize domain work; final claim must arbitrate | Old probe arbitrates; fresh result must roll back before O | Transfer analogy cannot establish raw behavior |
| Visible committed replay | Earlier ordinary read differs from claim/read under concurrent deletion | Original hit path can be retained | Route-specific only |
| Same ID/different body | Visible mismatch immediate; late mismatch after O | Hit mismatch original; late mismatch may follow O failure | No universal precedence proof |
| Late claimant after miss | Winner window before final claim | Winner window after relinquishing reservation | Reread alone not claim |
| O unavailable after miss | New O error may precede old replay/mismatch | Same after released fresh probe | Transfer's current gates are not raw A1 |
| Uncommitted I DELETE | Can see/return old row instead of waiting | Probe preserves arbitration until released branch | Not resolved by early read |
| DELETE commits | No old receipt restored; missing U may fail final claim | Actual fresh branch must fail appropriately; no bootstrap fallback | No automatic lifecycle repair |
| DELETE rolls back | Final claim eventually resolves committed original row | Old probe behavior retained for hit | Current transfer logic only |
| Redaction commits | Early read may retain pre-redaction response in memory | Original hit read timing retained; later released-path read can differ | No retroactive revocation |
| Redaction rolls back | Original response remains; timing still different | Original hit path; final claim mandatory | Same limitation |
| A→B transfer | Historical replay not current mutation authority | Preserve earlier route checks and fresh authority checks | Do not transplant current transfer gates |
| A→B→A | Old A key unchanged; no new authority | Same; no epoch rewrite | Transfer is not key migration |
| Duplicate fresh requests | Final unique claim plus atomic response prevents double effect | Probe creates no durable effect; final unique claim mandatory | Early SELECT cannot prevent duplicate effect |
| Lost ACK | UNKNOWN; no automatic retry | UNKNOWN cannot enter planned next phase | Same |
| Mixed deployment | Old I→O versus new O→I still cycles | Same; all five callbacks must cut over coherently | Does not repair mixed graph |

R1/R2 fresh prefixes are cut only conditionally. All candidates retain raw/prefixed key collisions, deletion/privacy constraints and current wrappers. None is acceptable solely for deadlock avoidance. Final decision **D1-C — MORE DESIGN REQUIRED**, not missing-source BLOCKED.
