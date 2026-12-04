# 4F — Complete candidate graph and interactions

**READ-ONLY DESIGN · NO IMPLEMENTATION · NO RUNTIME QUALIFICATION**

## Graph status

GRAPH-4F-BEFORE is current source. GRAPH-4F-CANDIDATE evaluates five-callback O-before-fresh-I plus R-C/E replay probing and L bootstrap. No uniqueness option is selected. GRAPH-4F-AFTER is a **projection**, not changed source, and is not certified acyclic.

| Resource family / source | BEFORE source-derived | CANDIDATE / projected AFTER |
|---|---|---|
| U/O/I raw writers, `sync`, `ride`, `garage` | I→O or I→P/S; optional garage prefixes | Probe I/UF released before O→final I→domain; terminal existing replay |
| U bootstrap/delete/username, `account` | U→O; delete O→I/O/BIL/U; U→UN/UE | L branches; delete and UN/UE unchanged, unresolved |
| P/M/W, `maintenance.ts:348–418` | O/access→W/QR→P/state→I→M/Y | Unchanged; no early replay |
| P/E/component, `components.ts:143–157,223–239` | O/access→P→E→I→component/evidence | Unchanged |
| H, `history.ts:306–372` | O/access→P→I→H correction/new event/Y | Unchanged |
| S/R, `ride.ts:159–476,566–604` | P-before-existing-S; SAVE R/P; purge R→Y→existing I redaction | Original suffix and purge retained |
| Q/E transfer, `ownership.ts:415–543` | sorted O(all)→Q→P→E→recipient I→private/Y | Unchanged |
| BIL, `billing.ts:139–182,296–346` | O→BIL/UF→access P | Unchanged |
| K, `manufacturerKnowledge.ts:133–143,275–777` | Iknowledge/UF→K/source/version/facts; source can reference P | Unchanged; not isolated merely by prefix |
| K admin/importer | Configuration statements; importer task K batches | Unchanged; no O invented |
| Passport/sale, `passport.ts:340–448`, `saleListing.ts:196–327` | O/access→P/E/share/listing/separate operation receipt | Unchanged; not shared I |
| CR OCR/recovery | O→proposal/access/P→M/CR/Y on confirmation; recovery O→CR | Unchanged |
| J cleanup | Outbox claim ends before later owner callback; purge P→J/children | Unchanged; no fictitious retained J→O |
| X/C current Health | detached calculation→O/access/E→X→C | Production unchanged; not freshness fixed |
| H4 Health proposal | Existing parent/owner/output/catalog gates, source preclaims/NOWAIT, C0→C*, exact identity, terminal policy | Unchanged proposal; no I/CR/W/J or user-key coordination added |

U uniqueness/deletion rows carry their full cross-account graph from 4F-CROSS-ACCOUNT-GRAPH. Access reconciliation O→P remains unchanged. Ordinary reads, completed compatibility preflight and provider callbacks are excluded as retained-lock edges.

## Ten combined schedules

| Schedule | Result for evaluated design |
|---|---|
| Replay during username update | Existing-hit old claim/read normally needs no new UF/O; actual new probe insert can wait U FK. Never infer all replays lock U |
| Replay during email update | Same distinction; UE changes can hold U while old bootstrap later requests O |
| Delete during probe | Existing claim waits deleting I; fresh probe release permits subsequent parent disappearance |
| Redaction during probe | R-C/E old-hit claim/read preserves original arbitration, not delivery-time freshness; final branch has another observation point |
| Username collision during bootstrap | Same U serializes; cross-account UN/UE plus bootstrap O dependencies remain, not solved by receipt protocol |
| Bootstrap during deletion | L existing branch cuts old R3 edge but can lose parent; initial insert after deletion can recreate U/O |
| Replay after committed deletion | I/U gone; parent failure, not replay or implicit bootstrap |
| Replay after transfer | Original earlier route checks retained; raw historical replay differs from maintenance/component current access |
| Same raw ID old/new owner | Different I keys. A→B→A can encounter retained A I again; no epoch suffix introduced |
| Fresh after response redaction | Same key/hash replays observed redacted response; different key needs fresh domain authorization, not old-payload restoration |

## Residuals and rejected edges

R-C/E conditionally cut R1/R2 only with all five fresh callbacks changed and no retained probe I. Keeping probe I to close the release interval restores I→O. Mixed old/new writers retain inversions. R3 existing branch has a conditional cut; R4-UN/UE remain untreated. L resurrection/missing-parent and replay error precedence remain semantic failures of closure.

Sorted discovered U locking is rejected as a complete solution absent a stable complete participant set; parent-first U coordination demonstrably introduces N1. Unknown enabled relevant issuer would block; arbitrary DBA SQL/provider internals are outside-contract, not exclusions for mounted privileged routes.

Full checked graph cannot be called acyclic. No source-only inference here supplies runtime PASS.
