# Combined graph

**READ-ONLY DESIGN · NO IMPLEMENTATION · NO RUNTIME QUALIFICATION**

O owner state; I receipt; U user; P motorcycle; K catalog; X/C Health outputs; E epoch; BIL billing. Arrows denote retained-resource dependency, not ordinary reads.

## Before

* Raw sync/clear/create: I→O→domain.
* Raw ride: I→P; maintenance: O→P→I. R1 survives.
* Actual legacy/create I→O against partially migrated raw O→I: R2 survives.
* Bootstrap existing U→O against deletion O→U: R3 source inversion.
* Own U→global username/email key versus reciprocal user transition: B1 native R4 remains.
* Catalog: Iknowledge→K, independent of O.
* Current Health: detached calculation→O/access/E→X/C, not C0/C* protection.

## Conditional proposal

Terminal historical replay leaves no later O dependency. A fully rolled-back fresh probe owns no I when final O→I→domain begins. All five callbacks must adopt a proven compatible split together. New bootstrap insertion may establish clean U/O; existing continuation needs O before profile U update and explicit lost-parent failure.

Health: existing O without initializer, scoped P/E/complete children/access rows, complete current frame, compare C*, then output. Missing O rejects. No U/I/proposal/credit/workshop/outbox acquisition.

## Unclosed edges and mutation windows

1. Released D1 probe changes reservation continuity and late result/error ordering; no accepted complete choreography.
2. Mixed deployment retains I↔O/P cycles; a proposed final order is not rollout proof.
3. Existing-O does not fence new K predicate membership. K commit after equality and before X persists can invalidate freshness.
4. Removing H4 global X/C gate leaves implicit output uniqueness/FK/purge interactions requiring qualification of a complete source protocol, not a guess.
5. B1 native R4 remains visible and separate; no acyclicity claim.

No alternative global relation gate, timeout, retry, schema version or universal gateway is introduced. Full combined mandatory protection is not established.
