# H3 — Offline authority boundary

## 1. Meaning and proof scope

This is a **policy-level non-promotion argument**, conditional on the selected rules being enforced. It proves which transitions the selected contract permits, not that current code/devices/provider enforce them. All enforcement dependencies remain in the companion register. No serializer, schema, UI state machine, locking design, clock margin, retry or authorization model is selected.

Authority is the H3 brief and `../h2-offline-owner-policy/H2-OFFLINE-OWNER-DECISION-RECORD.md`. The categories below are distinct dimensions, **not a total hierarchy**: history can be authoritative about a past result without being a current result; LIVE_ONLY can be an authorized current result without persistence; copying either does not copy current authorization.

## 2. Eight distinct boundaries

| Boundary | What it means | Required authority / meaning | What it cannot establish |
|---|---|---|---|
| SERVER CURRENT AUTHORITY | Authority of a specific successful current server operation under the approved temporal/access contract | Fresh authorization/epoch, exact server T, admitted C0/protected C*, full canonical equivalence, complete finalization and acknowledged terminal outcome; STORED or LIVE_ONLY only | Permanent permission, arbitrary later-T currency or client delivery extending authorization |
| SERVER STORED HISTORY | Original eligible persisted Health snapshot/history, not a device journal | Acknowledged eligible server persistence establishes stored authority; historical meaning immutable; a history read requires its own authorized acknowledged successful read transaction under the retained master boundary | Current access, a new evaluation T or permission to rewrite original context |
| SERVER LIVE_ONLY RESULT | Successful current server result that is not persisted history | Same current-operation admission/terminal requirements; honest LIVE_ONLY disposition | Stored-history existence; later device persistence cannot create it |
| CACHED SERVER-AUTHORED INFORMATION | Informational copy of server-authored data admitted under the later storage/lifecycle contract | Original provenance, T, version and classification preserved; known access/epoch/deletion state governs availability; forged markers are not certification | New current authorization, new T, acknowledged persistence from cache presence or fabricated missing lineage |
| OFFLINE INFORMATIONAL PRESENTATION | Approved last-known content shown truthfully while not asserting current server authority | Selected Q01/Q07/Q08/Q09/Q10/Q11/Q15 availability and origin/time distinctions; uncertainty is not a lease | Newly evaluated/current labels, private display on known denial or old-epoch currentness |
| LOCAL MOTORCYCLE/EVENT UTILITY | Approved local factual/event functionality, including pending information, separate from a Health score | Existing applicable command/provenance/access boundaries govern eventual factual acceptance; no fabricated verification | Locally canonical Health score, server history, cross-epoch authority or generic last-write-wins policy |
| LOCAL CALCULATION (DEFERRED) | Deliberately unimplemented/unapproved local Health calculator, output class and Option B mapping branch | Q02/Q03/Q14 select deferral and separate future MAX review | Present feature permission, canonical identity disclosure for hypothetical equivalence or permanent product prohibition inferred from deferral |
| UNKNOWN TERMINAL STATE | Insufficient acknowledged evidence to classify an operation as successful under the contract | Preserve uncertainty; actual write may or may not exist; no inferred rollback or success | Automatic retry, STORED/LIVE_ONLY success, persistence certificate, changed history or permission from a later unrelated response |

## 3. Non-promotion proof under selected policy

Define **current-operation authority** as satisfaction of the independent server admission/temporal/finalization/acknowledgment requirements above; **stored-history authority** as eligible acknowledged server persistence. These are names for existing requirements, not newly designed runtime predicates.

1. **Copying does not satisfy missing server requirements.** Q04 permits storage, not authorization; Q01/Q07/Q15 require original time/classification. Copying or displaying bytes performs no fresh server admission and no eligible server persistence. Therefore cached/presented information alone cannot create current or stored-history authority.
2. **Metadata assertions are not certificates.** Q07 rejects “saved,” cache presence and stale=false as persistence proof; Q08 rejects session/generation as current ownership/access. A forged envelope cannot logically discharge a required server fact merely by asserting it. Actual authenticity/validation remains unproved E10–E14.
3. **Local score promotion is explicitly excluded.** Q02/Q03/Q14 authorize no local calculator/class/mapping now. Independently, Q06 forbids direct offline-result promotion and local-score certification. Hence neither a numerical match nor a hypothetical future local computation supplies current admission or server history.
4. **A fresh server operation is not a promotion transition.** Q06/Q13 require independent server authorization, T, C0/C*, equivalence, finalization and acknowledged outcome. If those are satisfied under an allowed trigger, authority arises from that new operation, not its cached/local precursor. Merely changing a request ID or time is insufficient; P1 and E16 remain unresolved.
5. **Factual utility has a separate acceptance boundary.** A local event may later be legitimately accepted as a server fact through its actual command/access/provenance rules. That does not make a local score authoritative. A later Health operation must still admit canonical server inputs independently. This allows useful facts to affect later Health without directly promoting client Health output or mutating old snapshots.
6. **Time and epoch cannot be manufactured by presentation.** Q09/Q11/Q13 and core rules preserve authoritative epochs/original T. A→B→A is a new epoch. Local clock advance, account generation, generic revision or request order cannot establish server T, full equivalence or current access.
7. **Stored meaning is not perpetual currentness.** A genuine STORED result remains evidence of its original history, not an evaluation at a different T or a continuing access grant. Same-T reuse still requires full canonical equivalence and current authorization; different T requires independent calculation.
8. **LIVE_ONLY cannot become history by local persistence.** Its server disposition excludes historical storage. An approved informational copy retains that meaning. Only a separately eligible acknowledged server persistence event could create history; the device's copy operation does not do so.
9. **UNKNOWN cannot be converted through reconnect.** Q05/Q06/Q12 prohibit automatic retry/resumption; core rules deny success without required acknowledgment. Later independently authorized evidence may describe persisted rows or a separate operation, but mere reconnect/later success does not certify the original attempt or authorize repair/replay.

Thus, **no copying, rendering, time advance, local sequencing, event journaling, score equality, reconnect or relabelling edge is an authorized implicit promotion into server current authority or stored history**. Only the expressly independent server boundaries can establish those authorities. This is a logical contract proof; it does not certify actual enforcement.

## 4. Explicit transition obligations

| Proposed transition | Policy-level disposition | Missing proof / restriction |
|---|---|---|
| Genuine server result → informational cache | Within Q04 only under later approved storage/lifecycle contract; retain original class/T/provenance | Exact permitted classes/fields, authentic lineage, privacy and legacy handling unresolved |
| Cache → offline presentation | Within approved informational scope under selected known/unknown/epoch/deletion states | No grant, no newly evaluated label; actual UI/lifecycle enforcement unqualified |
| Cache/presentation/local score → current server authority | No direct transition | Independently admitted new server operation required; P1 trigger unresolved |
| Cache/local score/LIVE_ONLY copy → server stored history | No direct transition | Only eligible acknowledged server persistence creates new history |
| Local event utility → accepted server fact → new Health operation | Separate actual command and Health admissions; not direct Health promotion | No fabricated verification, new conflict algorithm, cross-epoch bypass or history retrofit |
| UNKNOWN → automatic replay/success | Not authorized | Real terminal evidence cannot be replaced by a retry, a new UUID or connectivity recovery |
| Observed denial/transfer/deletion → stale presentation exception | Not authorized | Selected withholding/revocation/eviction applies; failed removal is not completed eviction |
| Future local representation need → present calculator/Option B mapper | Not authorized | Selected deferral; separate future review, not identity disclosure by convenience |

## 5. Isolation and limits

The policy does not require numerical changes to frozen 9.0.0: informational storage/presentation and guarded server admission are outside its deterministic formula. It does not require a new epoch definition, exact-T policy, successful server disposition or historical interpretation. Adequate representation/API fields may require future changes, but necessity and exact scope are unproved; no field/schema/serializer is selected here.

Known denial and observed invalidation do not imply omniscient offline detection. Backup retention, process death, compromised storage and cleanup failure prevent any present claim of universal confidentiality or completed physical erasure. The selected lifecycle must be technically reviewed and evidenced; this document does not weaken it to “best effort,” promise guaranteed erasure, or call withheld-but-unremoved bytes evicted.

AI explanations and premium status cannot manufacture factual truth. Existing legitimate access and factual-command authority must still be honored; user-confirmed event paths cannot promote provenance simply because AI was involved.

All current-operation protection, server history-read protection, device/API/ordering/privacy and actual terminal/clock claims remain engineering dependencies. No protected source changes, native proof, H4 design or implementation authorization results from this boundary argument.
