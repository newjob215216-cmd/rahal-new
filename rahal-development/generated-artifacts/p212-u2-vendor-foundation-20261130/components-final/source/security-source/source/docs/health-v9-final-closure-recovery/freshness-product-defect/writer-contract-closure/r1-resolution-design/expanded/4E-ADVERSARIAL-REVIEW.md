# 4E — adversarial design attack

**READ-ONLY DESIGN · NO IMPLEMENTATION · NO RUNTIME QUALIFICATION**

This is the requested source-derived adversarial document, not a runtime campaign. Candidate is A+D+L; alternatives are named explicitly. “NOT REACHABLE” means the stated acquisition schedule is excluded under the fully applied candidate assumptions, not that the endpoint can never reject. SQLSTATE/victim/timing are not observed here.

| # | Required attack / concrete schedule | Classification and result |
|---|---|---|
| 1 | Sync holds O, waits motorcycle-create I; old create holds I waits O | **PROVES DESIGN DEFECT** in three-route-only/partial rollout; **NOT REACHABLE** for that fresh prefix once both actual create callback and sync are O-first |
| 2 | Sync O waits legacy ride-create I after compatibility preflight commits | Same classification; preflight is no protection. Full A changes the actual callback |
| 3 | Clear O waits motorcycle-create I | Same R2b defect in partial proposal; exact pair cut in complete A |
| 4 | Clear O waits legacy ride-create I | Same R2a defect; raw clear key can contain full prefix and has no client-epoch prerequisite |
| 5 | Raw ride holds I waits P | **PROVES DESIGN DEFECT** in old/partial order; **NOT REACHABLE** as pre-O fresh reservation in complete A/D |
| 6 | Maintenance O/P waits I reserved by raw issuer | Original R1 **PROVES DESIGN DEFECT**; new fresh issuer cannot reserve before same O. Maintenance current checks unchanged |
| 7 | Bootstrap owns existing U update waits O | Old R3 **PROVES DESIGN DEFECT**; **NOT REACHABLE** for L existing branch because initial DO NOTHING is not existing profile update |
| 8 | Delete O waits bootstrap U | Completes R3 before; same-owner L existing branch serialized O-first. U-first deletion replacement instead **PROVES DESIGN DEFECT N1** with ordinary writer's later UF |
| 9 | Committed replay, missing O | Literal A/C **SEMANTIC INCOMPATIBILITY**: initializes/waits owner; D stable hit preserves no-new-O. Legacy preflight exception remains |
| 10 | Same key/different body | Visible D hit returns old mismatch; pending/late row may follow O failure: **SEMANTIC INCOMPATIBILITY** until error contract adjudicated |
| 11 | Two fresh duplicates both read miss | Double domain execution **NOT REACHABLE** if O then atomic I claim/recheck enforced; exact late-replay availability **SOURCE-ONLY UNRESOLVED** |
| 12 | Failure after new I but before domain/response commit | Partial successful I **NOT REACHABLE** in one atomic fresh tx; separately committed placeholder/probe would **PROVE DESIGN DEFECT** |
| 13 | Transfer commits while old I is replayed | Historical early replay is source-established for raw paths; bypassing legacy/maintenance earlier checks would be **SEMANTIC INCOMPATIBILITY**. D redaction timing remains unresolved |
| 14 | A→B→A and old A I | Same owner key can return old response, not new epoch acceptance. Silent epoch-key rewrite is **SEMANTIC INCOMPATIBILITY** |
| 15 | Concurrent bootstrap/delete, empty account | Original R3 defect; L cuts held-existing-U edge, but deletion after initial conflict probe can remove parent: **SOURCE-ONLY UNRESOLVED** response contract |
| 16 | Transfer versus bootstrap | Sorted owner locks retained; rejected C-U can produce N1 through UF: **PROVES DESIGN DEFECT**. L does not introduce recipient-first O; global U uniqueness still unresolved |
| 17 | Deletion versus legacy create | Existing preflight may pass then release O before delete; candidate must recheck fresh target. New authorization bypass is **NOT REACHABLE** if suffix preserved; D stale receipt visibility **SEMANTIC INCOMPATIBILITY** |
| 18 | Treat completed compatibility preflight as retained lock | **PROVES DESIGN DEFECT** in any proof that omits actual callback. Transaction boundary at `garage.ts:874` is decisive |
| 19 | Shortcut replay before partial validation | **SEMANTIC INCOMPATIBILITY**: sync immutable/evidence precedence, ride authority/recordedAt, legacy access/payload, maintenance target/state must remain in their original order |
| 20 | Receipt issuer outside five changed callbacks | Knowledge I→K, photo/history/component/transfer I positions and account/ride I mutations are enumerated. Not inherently defective merely because unchanged; omitted enabled issuer would be **SOURCE-ONLY UNRESOLVED/C blocking**, not external |
| 21 | D probe while account delete owns O and has uncommitted I deletion | **SEMANTIC INCOMPATIBILITY**: SELECT can return old committed response; original unique claim waits deletion outcome |
| 22 | D probe misses pending I, then original commits before delete wins O | **SEMANTIC INCOMPATIBILITY**: candidate waits O despite now-available old receipt/mismatch; current I-first path need not wait O |
| 23 | D-lock before replay versus concurrent replay/purge | **SOURCE-ONLY UNRESOLVED** availability equivalence; terminal hit requests no O, but adds tuple blocking |
| 24 | D-probe-rollback then other command fills key before O | **SOURCE-ONLY UNRESOLVED** second-claim/validation timing; committing placeholder would **PROVE DESIGN DEFECT** |
| 25 | Two eligible username updates swap occupied handles | **SOURCE-ONLY UNRESOLVED for closure**: concrete R4 tuple/unique wait schedule in U graph survives candidate; no native observation asserted. Cannot certify acyclic by omitting B participant |
| 26 | Parent-first C/deletion versus normal O→I UF check | **PROVES DESIGN DEFECT N1** without same I text: exclusive U held while waiting O, peer O held while waiting U FK |
| 27 | Infer S→P from ride audit motorcycleId | **NOT REACHABLE** via asserted FK: schema/migration have none. Does not prove every session batch safe |
| 28 | Infer J→O across outbox claim and provider callback | **NOT REACHABLE** as one retained tx; claim ends before callback |
| 29 | Arbitrary DBA SQL/REINDEX competing with design | **OUTSIDE CONTRACT**, not an exemption for mounted admin/catalog writers |

## Findings and decision

**HIGH:** plain committed-replay probe is not equivalent under concurrent receipt deletion or late visibility; the point at which replay is allowed to return needs an explicit contract.

**HIGH:** parent-first U coordination is not a narrow universal remedy; it introduces N1 against existing child-FK writers.

**HIGH:** the complete U graph includes cross-account username uniqueness. R4's source-derived candidate index-wait schedule remains untreated by A+D+L. Email uniqueness is also not reduced to the U PK.

**MEDIUM:** L has a useful conditional R3 cut but changes the bootstrap/delete race outcome boundary; missing-parent handling and error precedence need explicit adjudication without retry or resurrection.

No missing required source or specific unclassified enabled issuer forces BLOCKED. Lack of runtime qualification is not the reason for B. The reasons are identified source-level graph/semantic boundaries.

Next design must decide replay versus pending claim/delete/redaction, adjudicate split bootstrap's deletion race, and address the existing user-key collision subgraph while preserving auth/username/email rules. Then reconstruct the complete candidate graph; do not merely remove cycle labels.
