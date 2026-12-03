READ-ONLY DESIGN · NO IMPLEMENTATION · NO RUNTIME QUALIFICATION

# Release interval proof

Let key k=(ownerId, unchanged operationId), body hash h. Probe executes INSERT(k,h), obtains a new uncommitted row at T1, with no domain effects. T2 confirmed rollback removes row/reservation/FK effects; T3 k is claimable. At T4 a peer may reserve/commit k with h or h′. T5 O/U/access/epoch may change. T6 original final transaction acquires/initializes O or fails. Only after success does T7 final claim/read resolve new I, replay or mismatch.

T4 and T5 may occur in either order or not at all. Continuous original reservation excludes another committed claim on k until its own termination; candidate B/C deliberately removes that exclusion. The probe is therefore **not** a successful command linearization.

| Newly possible outcome | Classification | Proof / consequence |
|---|---|---|
| Peer h wins after original probe reserved k | REQUIRED BUT UNRESOLVED | Releasing exclusivity permits it; original becomes replay if final O succeeds |
| Peer h′ wins, original later mismatches | REQUIRED BUT UNRESOLVED | Different successful winner relative to uninterrupted claim; request start does not itself promise first-arrival priority, but old actual reservation did constrain schedule |
| O/parent failure precedes discovery of committed replay | REQUIRED BUT UNRESOLVED | T6 terminates before T7; cannot promise REPLAY dominance without another observation change |
| O failure precedes late hash mismatch | REQUIRED BUT UNRESOLVED | Same; HTTP status/content may change by route |
| Deletion completes while probe no longer holds U FK/I | REQUIRED BUT UNRESOLVED | Final parent may be absent; no bootstrap fallback |
| Clean external bootstrap recreates U/O before final claim | REQUIRED BUT UNRESOLVED | C2/C3 permits clean account, not authorization of this queued original command. No generation proof in I key; fresh route checks remain essential |
| Later response image after redaction between phases | REQUIRED BUT UNRESOLVED | T7 SELECT is later; preserve redacted value, but do not assert old observation equivalence |
| Phantom probe placeholder becomes externally committed | UNACCEPTABLE SEMANTIC CHANGE | Forbidden protocol; no normal commit of new probe |
| Probe causes mileage/domain effect then is continued | UNACCEPTABLE SEMANTIC CHANGE | Probe must contain no domain action |
| Two same-key committed effects while same final receipt remains authoritative | NOT ACTUALLY POSSIBLE under atomic unique-claim assumptions | Only final new claimant executes; loser replays/mismatches. Does not extend across deletion |
| Release itself grants current ownership | SOURCE-UNSUPPORTED | Original fresh target/epoch checks, not receipt phase, establish command authority |
| HTTP delivery revokes earlier response | SOURCE-UNSUPPORTED | No retroactive delivery mechanism |
| Failed/UNKNOWN probe silently proceeds final | UNACCEPTABLE SEMANTIC CHANGE | No proven release/no-effect boundary |
| Planned, confirmed rollback with no domain effect followed by final attempt | REQUIRED AND ACCEPTABLE as a control-flow distinction only | Not automatic retry of failed/unknown work; this does **not** accept the winner/error deltas above |

These classifications apply to the released-probe family, not a claim that release is the only imaginable protocol. Savepoint rollback creates the same claimable interval. Adding an ordinary read between T5/T6 merely adds a different response observation; it cannot atomically bind a future O acquisition.

## Necessity versus acceptance

Within this family, preserving new I continuously while waiting for O recreates R1/R2. Thus release is necessary for its proposed cycle cut, and the listed alternative schedules follow. Necessity is not product acceptance. The narrow undecided exception is **loss of provisional claim priority and owner-error precedence before late replay/mismatch**; it is not permission to alter existing-hit route prechecks or introduce current ownership for historical replay.
