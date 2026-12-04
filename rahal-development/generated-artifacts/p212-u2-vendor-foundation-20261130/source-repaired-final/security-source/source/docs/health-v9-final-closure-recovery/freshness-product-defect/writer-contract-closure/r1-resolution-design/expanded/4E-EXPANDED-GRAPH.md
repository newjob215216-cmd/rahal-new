# 4E — expanded graphs and cycle search

**READ-ONLY DESIGN · NO IMPLEMENTATION · NO RUNTIME QUALIFICATION**

## Graph interpretation

Resource symbols and actor lifecycle profiles are in 4E-WRITER-ROSTER.md. Graphs are branch-qualified acquisition/effect dependencies; U parent KEY SHARE is distinguished from U tuple UPDATE. PK/unique/FK work is included. Plain SELECT, already committed preflight, provider callbacks and nonexistent FKs produce no retained-lock edge.

GRAPH-4E-BEFORE includes live source plus the explicitly marked 4D three-route overlay necessary to exhibit residual R2. GRAPH-4E-CANDIDATE applies A+D+L to the stated callbacks only. GRAPH-4E-AFTER is the **candidate's projected graph**, not the repository after an implementation: actual production source is unchanged.

## Actor-complete graph delta

| Actor / source | BEFORE actual prefix | CANDIDATE / projected AFTER |
|---|---|---|
| Sync mutate `sync:152–198` | prechecks → I[UF] → O → P/M/R/Y | prechecks → terminal replay probe; miss O→I→same suffix |
| Clear `sync:540–575` | I→O→P/Q/private/Y→I/O epoch | terminal replay probe; miss O→I→same clear suffix |
| Ride `ride:140–187,438–476` | I→P→S→R→P→I; START S INSERT/P FK | terminal probe; miss O→I→same branch suffix |
| Motorcycle create `garage:299–423` | optional I→O→BIL/K/identity/P/E/Y | optional probe; miss O→I→same suffix |
| Legacy ride `garage:856–926` | committed O/access preflight; actual I→O→R→P/Y | same committed preflight; probe; miss O→I→same suffix |
| Bootstrap `account:96–117` | U UPSERT→O INSERT | U INSERT DO NOTHING decision: NEW U→O; existing O→U UPDATE; no existing U update before O |
| Username `account:181–200` | U own tuple→global username unique | **Unchanged R4** |
| Account delete `account:516–591` | O→guard→J/children→I/Y/O deletes→BIL/P/U | Unchanged |
| Maintenance `maintenance:348–418` | O/access→W/QR→P→I→M/Y/audit | Unchanged |
| History `history:334–371` | O/access→P→I→correction H/new H→Y | Unchanged |
| Components `components:143–157,452–621` | O/access→P→E→I→transition/evidence/profile | Unchanged |
| Photos/resource/mileage/state `garage:479–838,931–1051` | O/access→P/Iphoto/resource/M/claim/Y/J | Unchanged |
| Access/pull `garageAccess:60–100`; `sync:104–128` | O→P classification/Y reads | Unchanged |
| Import `account:233–406` | O→epoch guard→identity/BIL/P/E/R/M | Unchanged |
| Transfer create/revoke `ownership:239–351` | O→I→Q→P | Unchanged |
| Transfer confirm `ownership:415–543` | I read only→sorted all O→Q→P/access→E→Irecipient→private/P/Y | Unchanged |
| Billing `billing:139–182,296–300,344–346` | O→BIL[UF]/provider uniqueness→access P | Unchanged |
| Passport/sale `passport:305–491`; `saleListing:196–365` | O/access→P/E/share/listing/separate receipt | Unchanged; public discovery remains ordinary read |
| OCR confirm `aiReceipt:227–249` | O→proposal→access→P→M→CR/Y | Unchanged |
| Other AI/media/storage | O→access/CR/claim in their txs; independent provider/finalization phases | Unchanged, no callbacks converted into retained edges |
| Knowledge `manufacturerKnowledge:133–143,275–777` | Iknowledge[UF]→K source/version/fact/conflict; optional new source P FK | Unchanged; no O. Not automatically outside graph |
| Admin/vPIC K | configuration statement or task/retirement K batch | Unchanged |
| Workshop `workshops:104–155` | W→QR/admin/UF/audit | Unchanged |
| Motorcycle purge `garage:156–214` | P→J/AI→C→X→source/children M/H/E/P | Unchanged |
| Ride purge `ride:566–604` | R→Y→existing I response UPDATE→R delete | Unchanged |
| Discard worker `ride:511–539` | S conditional update→audit uniqueness | Unchanged; no P FK on audit |
| Credit recovery `creditRecovery:15–20` | O→CR→proposal | Unchanged |
| Object/media cleanup | completed J claim; later sorted O callback; later J status | Unchanged; no fictitious retained J→O |
| Admin provision / catalog request | U→admin/audit; respectively request FK | Unchanged; no O/I continuation |
| Current Health `healthIntelligence:173–223` | detached load/calculate→O/access/E→X→C | Unchanged production, not freshness fixed |
| H4 Health candidate | Existing U KEY SHARE NOWAIT; O relation/row gates; C/X gates; K gates; source preclaims; U upgrade/source rows NOWAIT; guarded reconcile; C* compare; identity try/X/C; terminal commit | **Exactly unchanged proposal**; no I/CR/W/J, no implementation inferred |

## Exact cycles and candidate cuts

| Cycle | Actors and legitimate schedule | Candidate result |
|---|---|---|
| R1 O/I | Maintenance owns O/P then waits Imaintenance; current sync/clear owns same raw I then waits O (`maintenance:349,369,382`; `sync:181–193,541–544`) | Five fresh commands now wait O without I; specific pair cut. No Health participant |
| R1 ride P/I | Maintenance holds P then waits same I; current ride holds raw I then waits P (`ride:142,159–164`) | Fresh ride acquires O before I; maintenance's O serialization cuts. Replay hit is terminal, no P request |
| R2a | 4D owner-first raw issuer O→Iride-create; garage actual tx Iride-create→O (`garage:878,888`) after completed preflight | A/D puts actual garage claim after O; cut only if all five migrated, no old callback retained |
| R2b | Same with Imotorcycle-create (`garage:303,313`) | Same cut; optional no-I branch creates no I edge |
| R3 | Empty-account bootstrap U update→O pending-delete unique; deletion O→U (`account:98–116,583,591`) | L removes existing-U update before O; new-U branch distinguished by successful insertion/FK. Conditional cut, deletion-race errors not adjudicated |
| N1, introduced by C-U or parent-first delete | Ordinary writer holds existing O; C-U/deleter holds U FOR UPDATE then requests O; ordinary writer inserts I/E/BIL and waits that U parent via FK | **PROVES DESIGN DEFECT** in rejected variant. Same owner, different I keys suffice; no Health. KEY SHARE-only variant does not supply exclusive serialization |
| R4 retained U uniqueness | Two eligible username requests each own their U and update toward the other's current unique handle; each index check can wait the other's in-progress tuple update (`account:181–200`, schema username unique) | A/D/L do not touch it. Source-derived candidate native cycle, not runtime observed. Must resolve before claiming full checked graph acyclic |

R1/R2 hash disagreement does not remove the wait: mismatch is checked after unique arbitration. R3 must use an empty eligible account. R4 may ultimately result in uniqueness denial/deadlock, but authenticated valid requests can reach the relevant UPDATEs before error mapping.

## Candidate-induced and transitive search

* A introduces O before raw I but eliminates both remaining I→O garage prefixes only when both callbacks change. An old/new mixed build retains R2; no silent grandfathering.
* D terminal read hit requests no later O/P. Miss cannot be treated as a reservation. D-delete/D-late are semantic defects even if not lock cycles. D-lock terminal hits avoid an I→O continuation but introduce replay-row blocking; D-probe-rollback must actually release its transaction before O.
* L existing-user path retains O→U; it does not introduce deletion U→O. Its new-user U→O branch cannot simply be combined with an existing-user schedule without establishing parent/row visibility. Email/username uniqueness remains in the graph; no parent-PK-only proof.
* Maintenance/history/component work holds O before P/M/H/E/I. Ordinary reads of catalog/attachments do not create inverse row locks. Same-owner access helpers serialize; cross-owner parent/index resources are not thereby globally ordered.
* Knowledge is still I→K and can take a new-source P FK. Source/version/fact edits and importer batches remain explicit K dependencies; no invented version→source FOR UPDATE from metadata SELECT. No claim that different I prefix isolates it from raw requests.
* Transfer holds sorted complete owner set before target Q/P/E; recipient-only pre-gate is not added. Public passport/sale discovery is not a pre-O lock.
* Purge retains P→C/X and source cleanup. H4 Health cuts its own inverse with early output gates and later NOWAIT, not by making purge owner-first. This is not proof of the current Health body.
* Saved-ride purge modifies existing I; account delete retires I. Their interaction with replay is in the semantic graph, not erased because they do not claim new receipts.
* Attempt-audit motorcycleId has no FK. Outbox claim ends before owner callback. Neither supplies a valid extra cycle edge.
* U username locks and email unique checks are real additional participants; their collision schedules cannot be dismissed as non-health presentation when making a claim about the complete relevant writer graph.

## GRAPH-4E-AFTER result

```text
A+D+L projected, not implemented:
  five fresh command families: O → I → original domain suffix
  stable replay: terminal I read, no new O
  bootstrap existing: O → U update
  bootstrap new: newly inserted U → O
  transfer: sorted O(all) → Q/P/E → Irecipient
  other rows above unchanged

Specific R1/R2 and existing-user R3 prefixes have conditional cuts.
R4 unique-key exchange remains unaddressed.
Replay/delete/redaction/late-result equivalence remains unadjudicated.
Full checked graph is NOT certified acyclic.
```

There is sufficient source to reject A without inventing an unknown issuer or treating unrun qualification as BLOCKED. The result is B. Native qualification is later and cannot substitute for deciding these source-level semantics.
