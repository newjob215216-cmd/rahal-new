# Complete relevant writer graph

**READ-ONLY DESIGN · NO IMPLEMENTATION · NO RUNTIME QUALIFICATION**

## Scope and notation

Current source was re-searched for I and U mutation, owner helpers, mounted routes and scheduled writers. Serving mounts are `routes/index.ts`; scheduled workers are `index.ts:32–102`. No new uncharacterized enabled issuer was found in that boundary. This is not an attestation of deployed binaries or arbitrary external SQL.

O = owner state, U = user parent, I = shared operation receipt, P = motorcycle, M = maintenance, E = ownership epoch, H = history, S = ride session, R = saved ride, K = catalog/knowledge, Q = credential/share/listing, W = workshop, BIL = billing, CR = credit/proposal, Y = sync state, J = cleanup jobs, X/C = snapshots/categories. UN/UE are global username/email unique keys. UF means actual U FK checking, not every read or conflict no-op.

Classes: A application writer; B nonmutating to Health material in isolation but graph-relevant; C unknown capable issuer, blocking if found; D guarded development/test; E migration/operator repair; F external; G documentary. Ordinary SELECT and completed transactions are not retained-lock edges.

## GRAPH-4H-BEFORE — source-derived roster

All source references below are under `artifacts/api-server/src/`.

| Actor/class | Transaction acquisition/effect dependency | Source |
|---|---|---|
| Sync mutate/clear A | prechecks→I/UF→O→P/children/Y→I response; clear increments O once | sync.ts:135–198,533–579 |
| Raw ride A | I/UF→P before existing S→R/P mileage→I response; no current O | ride.ts:140–168,438–476 |
| Motorcycle create A | optional prefixed I/UF→O→capacity/config/identity/P/E/Y | garage.ts:295–423 |
| Mounted legacy ride A | completed O/access preflight; actual optional I/UF→O→P access/R/mileage/Y | garage.ts:45–65,856–927 |
| Maintenance A | O/access→W/QR if supplied→P/current state→I→M/Y/audit | maintenance.ts:348–418 |
| History A | O/access→P→I→H correction/new H/Y | history.ts:334–371 |
| Components A | O/access→P→E→I→component/evidence/profile transitions | components.ts:143–157,223–239,452–621 |
| Photos/garage state/resources/mileage A | O/access→P/resource; photo I after O; claims/evidence/Y/J | garage.ts:479–838,931–1051 |
| Access reconciliation and sync pull A | O→classification P updates/Y read; not pure read when reconciliation acts | garageAccess.ts:60–110,178–182; sync.ts:104–128 |
| Bootstrap A | U UPSERT/PK/UE→O INSERT | account.ts:96–117 |
| Username B graph participant | own U FOR UPDATE→UN transition | account.ts:178–214 |
| Account import A | O→epoch-zero guard→capacity/identity/P/E/R/M/BIL | account.ts:233–406 |
| Account deletion A | O→retained-E denial→children/J→I/Y/O deletion→BIL/P→U deletion | account.ts:511–592; privateHistory.ts:258–270 |
| Transfer credential issue/revoke A | O→I→Q→P/access | ownership.ts:239–272,332–353 |
| Transfer confirmation A | ordinary early I read; sorted all O→Q→P/access→E→recipient I/UF→privacy/P/Y | ownership.ts:29–63,415–543 |
| Billing A | O→BIL provider/event/purchase/entitlement uniqueness and UF→access P | billing.ts:200–258,296–300,344–346 |
| Passport/sale A | O/access→P/E→share/listing/separate receipt; public routing read is not pre-O lock | passport.ts:305–491; saleListing.ts:196–365 |
| OCR confirm A | O→proposal/current scanner authority→P→M/CR/Y | aiReceipt.ts:227–249 |
| Other AI/media B or A through access | O/access/CR/claims in distinct phases; provider/finalization not one held transaction | ai.ts:121–124,807–1035; aiReceipt.ts:102–167; aiMedia.ts |
| Storage A/B | O/access→claim; cleanup discovers then sorted O and rechecks | storage.ts:23–90,131–156 |
| Knowledge A/B | Iknowledge/UF→K source/version/fact/conflict; optional source P FK; no O | manufacturerKnowledge.ts:133–143,275–777 |
| Catalog admin A | configuration INSERT/status UPDATE and separate audit; pure list reads B | admin.ts:596–630 |
| vPIC importer A | catalog/task/source K batches, distinct retirement transaction, no O | vpicCatalogImporter.ts:136–169,195–284 |
| Catalog request B | request INSERT/UF, not approved catalog fact | motorcycleCatalog.ts:70 |
| Workshop B dependency | W→QR/admin/audit/UF; completion uses W before P | workshops.ts:104–155 |
| Motorcycle retention A | P→J/AI→C/X purge→sources/M/H/E/P deletion; no O | garage.ts:156–214 |
| Ride retention B dependency | R→Y→existing I response updates across owners→R deletion | ride.ts:566–604 |
| Discard recovery B | S conditional update→audit uniqueness; audit has no P/U FK | ride.ts:511–539; schema/rahal.ts:878–893 |
| Credit recovery A/B | discovery read; per-owner O→CR/proposal | creditRecovery.ts:9–20 |
| Object/media cleanup B | completed J claim; later owner callback/provider; separate final J status | privateObjectCleanup.ts:78–106; aiMediaCleanup.ts:7–35 |
| Admin provisioning E, retained U actor | existing U FOR UPDATE→admin principal/audit; no O continuation | provisionAdmin.ts:10–40 |
| Guarded mock setup D | U INSERT DO NOTHING→O→development credit setup; deployed predicate excludes it | developmentMockAuth.ts:9–40 |
| Simulator/test D | guarded HTTP delegation, not separate serving receipt authority | scripts/registerSimulatorMotorcycle.ts |
| Current Health A, separate | detached load/calculate→O/access/E→X/C; history separate access tx/read | healthIntelligence.ts:173–223,325–340 |
| H4 protected Health proposal G | U KEY SHARE, O/output/catalog gates, U preclaim/upgrade, source rows, C0/C* and X/C | HEALTH-CANONICAL-LOCK-ORDER.md:steps 1–13; **incompatible with latest no-U rule** |

The shared-I source search returned exactly the eight claim families (sync, ride, garage, maintenance, history, components, ownership, knowledge), plus account deletion and admin read-only activity. Ride also redacts responses. Distinct prefixes do not isolate raw callers; different owners do isolate I keys, but not UN/UE.

U mutation is bootstrap/username/deletion, guarded mock creation and existing-U operator locking. Authentication/provider calls, public discovery and user existence reads add no U row lock by themselves. Immediate parent/index behavior still matters for actual inserts.

## GRAPH-4H-CANDIDATE — proposed delta only

* Five **fresh** command callbacks become O→I→original domain suffix, only after an A1-compatible replay decision. That replay/fresh choreography is not fully proved.
* Bootstrap new-U winner remains new U→O; existing branch becomes O→U profile update with explicit failure if the parent disappears.
* B1 username/email native arbitration remains unchanged.
* Sorted transfer owner set, current route gates, cleanup and all other roster rows remain unchanged.
* No valid final replacement Health order is supplied by merely deleting U from H4; Health separation is mandatory and its proof must be reconciled.

## Cycles and reconciliation

| Cycle | Reachable source-derived schedule | Fixed-policy disposition |
|---|---|---|
| R1 O/I | Maintenance owns O/P, waits I; raw sync/clear owns same I, waits O | A1 does not resolve order. Five-path fresh prefix could cut it only with correct replay split |
| R1 P/I | Maintenance owns P then needs I; raw ride owns I then needs P | Fresh O-before-I conditional cut; preserve ride P-before-session |
| R2a | Proposed raw O→Iride-create versus old actual legacy callback Iride-create→O | Both callbacks must change together; completed preflight is no cut |
| R2b | Proposed raw O→Imotorcycle-create versus old create Imotorcycle-create→O | Same; optional no-I branch not falsely made a receipt issuer |
| R3 | Eligible empty-account bootstrap holds existing U update then waits O; deletion holds O then waits U | L cuts that existing-U prefix. C2/C3 now permits actual post-delete clean insertion, not fallback restoration |
| R4-UN | A own U updating toward B's unique name; B own U updating toward A's; index checks can wait reciprocal transaction outcomes | Retained under B1, not proved absent. Legitimate requests need not intend successful swap to reach the wait |
| R4-UE | Same reciprocal email structure if verified profile values reach local updates | Conditional native schedule retained; provider behavior not an exclusion proof |
| N1 rejected | Parent-first U coordinator waits O while ordinary O holder inserts I/E/BIL and waits UF | No generic U-first repair or automatic retry |

These schedules do not require Health. Their source reachability is not a runtime observation of a victim/SQLSTATE. A mismatching hash is evaluated too late to avoid a pending unique wait.

## GRAPH-4H-AFTER — honest projection

Actual source is unchanged. Conditional five-path and L deltas cut the stated R1/R2/existing-U R3 prefixes only in a fully migrated writer set. D1 replay feasibility and the no-U Health protection proof remain unresolved. R4 remains present as the B1 native-qualification obligation.

No global acyclicity statement is made. No unknown issuer is invented to justify BLOCKED. External DBA/provider/migration activity is separately scoped, not an excuse to omit mounted privileged writers.
