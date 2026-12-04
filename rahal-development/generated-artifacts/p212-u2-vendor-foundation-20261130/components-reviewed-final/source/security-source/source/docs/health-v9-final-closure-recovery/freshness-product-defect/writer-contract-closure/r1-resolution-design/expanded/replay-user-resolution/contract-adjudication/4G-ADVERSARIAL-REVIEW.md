# 4G — Adversarial contract review

**READ-ONLY DESIGN · NO IMPLEMENTATION · NO RUNTIME QUALIFICATION**

This attacks proposed guarantees and decision completeness, not running software. No owner option is selected.

| Challenge | Contract consequence requiring owner understanding |
|---|---|
| Pending I invisible to ordinary SELECT | All A options must distinguish absence observation from no concurrent command; none approves duplicate fresh execution |
| Delete removes I uncommitted, probe sees old row | A1 retains original arbitration target, not arbitrary shortcut; A2/A3 need defined current/safety decision |
| Redactor changes response after a replay read | A1 permits existing observation semantics; A2 access alone does not ensure sanitized payload; A3 must bind its redaction safety meaning |
| Late I commit after miss while O unavailable | A1 compatibility remains hard; A2/A3 may intentionally deny before replay only if accepted |
| Same ID/different body while deletion wins | Existing mismatch may become parent/access failure under stronger policy; owner must accept precedence, not just payload equivalence |
| HTTP response already delivered | No option can revoke it; “before delivery” cannot promise network-time authority |
| Transfer away and return | A1/A3 may deliver permitted old historical receipt; A2 current access cannot relabel it as a new command or epoch |
| Username reciprocal transition | B1 keeps native contention; B2 cuts only observed occupied attempts; B3 needs complete discovery |
| Target released just after occupied precheck | B2 intentionally rejects even if B1 could succeed; table explicitly retains this cost |
| Two claimants observe free target | B2 does not reserve it; DB invariant and possible failures remain |
| Cooldown caller targets occupied name | B2 must preserve own-account cooldown/no-op precedence; moving rejection earlier is another policy |
| Verified email differs from stored email | All B/C options retain trusted verification; provider assumptions do not erase database waits |
| Discovery misses newly created claimant | B3 lacks complete proof; no silent global gate, retry or fallback |
| Bootstrap waits U deletion then inserts | C1 demands overlap failure; C2 admits clean creation; C3 defines committed insertion boundary. These are not equivalent |
| L observed existing U then loses parent | No option invents retry or success-without-profile; error/lifetime contract must be explicit |
| Same external ID after deletion | C2/C3 restore no old I, ownership, username or private state merely because identity text matches |
| New O starts epoch zero | C2/C3 do not make old local queued commands trustworthy; later design must preserve current authority rather than assume generation separation |
| Account retains historical E | Deletion remains denied for all C options; bootstrap policy cannot bypass retention guard |
| C1 needs state absent from schema | Package labels feasibility unresolved; it does not secretly add a tombstone |
| B1 selected while graph must be acyclic | Product choice may retain graph blocker; package readiness is not graph closure |
| Mixed old/new behavior rollout | Contract selection does not qualify a mixed deployment; old I→O/new O→I risk remains a later design issue |
| Health offered as coordinator | Rejected for every combination, even if it would simplify an application graph |
| UNKNOWN after transport loss | No automatic re-execution, retry or claim that deletion/creation did not commit |

## Completeness findings

All three boundaries offer explicit alternatives. Each distinguishes present source from proposed policy and lists concurrency, availability, error, privacy and historical effects. The combined matrix includes all A1–A3/B1–B3/C1–C3 families and expressly names contradictions. C1/B3 infeasibility risk is visible rather than silently removing those choices.

Remaining items are **owner decisions and later engineering proof**, not missing source preventing this contract package. No new implementation pattern, schema, source edit or runtime claim follows from this review.
