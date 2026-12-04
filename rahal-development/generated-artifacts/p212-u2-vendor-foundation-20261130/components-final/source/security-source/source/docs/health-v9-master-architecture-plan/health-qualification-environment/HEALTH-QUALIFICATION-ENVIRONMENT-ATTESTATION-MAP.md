# Health Qualification Environment — pre-entry attestation map

**Requirements mapping only; all actual new-environment evidence remains unprovided.**

**NO NATIVE ACQUISITION IS AUTHORIZED BY THIS DOCUMENT.**

Normative retained contract: `../h4-native-pre-entry-attestation/PRE-ENTRY-ATTESTATION-DESIGN.md` (ten domains), its ADVERSARIAL-REVIEW and CLOSEOUT. This map supplements that contract; it does not weaken, replace or claim fulfillment of it.

## Evidence producers and acceptance

All artifacts need an authenticated issuer/operator, observation time/window, acquisition mechanism/authority, target scope, fixed content digest/reference, limitations and invalidation condition. Named producers are future responsibilities, not appointed people or provider capabilities.

| Required evidence | Future environment evidence / responsible producer | Existing attestation domain | Acceptance and invalidation |
|---|---|---|---|
| Target identity | Infrastructure owner supplies nonproduction designation and distinct project/service/runtime boundary, independence from Development/Beta/Production | §1 three identities; §2 Stage A | No labels alone; replacement, wrong environment or unknown resource blocks |
| Database identity | Database/operator receipts for instance/database/routing/server/storage identity and restore lineage, or justified equivalent instance binding | §§1–2 | Proxy hostname or credential name is insufficient; stale/restored/replica ambiguity blocks |
| Installed schema identity | Authorized schema operator's target-bound revision ledger/checksums plus installed object/dependency manifest, differences and collection interval | §2 | Source migrations alone cannot attest installation; drift invalidates |
| Source/build association | Release owner binds workspace/dirty tree, candidate manifest, actual build artifact, running processes and storage | §1; §6 | Commit/folder alone insufficient; missing edge/old release blocks applicability |
| Effective read-only proof | Security/database owner supplies role/membership/ownership/function/process capability graph and approved visibility scope | §3 | Superuser/owner or indirect writes fail; changed privileges invalidate |
| Startup safety | Collector maintainer supplies source/import/dependency/launch review; actual execution-mechanism owner independently supplies hook/capability evidence | §4 | No application bootstrap, migrations or write-capable hooks. No unapproved rehearsal to obtain this proof |
| Writer inventory | Runtime/job/admin/provider owners supply scoped actor/capability/version/storage roster, schedules, state and visibility limits | §5 | KNOWN QUIESCENT distinct from NOT OBSERVED/UNKNOWN; old/idle actors included; drift stops |
| Immutable acquisition manifest | Collection lead and evidence custodian fix scope, reviewed queries/mechanisms, population definition, approved bounds, handling, hashes, abort and closure procedures | §6 | Approvals bind exact immutable contents; truncated/changed manifest fails, not auto-repaired |
| Execution authorization boundary | Accountable owner/reviewer supplies eligibility decision, then a distinct scope/window-specific execution approval | §2 Stages B/C; §§8–10 | Eligibility alone permits no connection; expired/missing approval blocks |

## Remaining domains mapped explicitly

| Existing domain | Qualification specification realization |
|---|---|
| §7 immediate stops | SECURITY abort matrix; STOP/BLOCKED on every mismatch, side effect, privilege/writer/route drift or evidence failure |
| §8 narrow collector contract | Standalone exact artifact, approved mechanisms only; no app import, target discovery, arbitrary query, fixture, repair, concurrency or R3/R5/R6/R7 execution |
| §9 exact operator evidence | Nine rows above plus legitimate population/visibility, topology differences, raw provenance and completeness |
| §10 stop rule / retained status | No state beyond design reached; all six documents retain blocked/open/not-started statuses and no protection architecture selection |

## Noncircular evidence sequence

1. **Separate future provisioning/preparation authorization.** Owner/operator may later establish resources, roles, schema, accepted release and legitimate population using separately scoped administrative procedures. Nothing here authorizes those actions.
2. **Stage A: independently supplied prerequisites.** Use legitimately acquired authoritative records with exact provenance. If installed state/startup/role facts are unavailable, obtaining them requires its own explicit permission; an unapproved collector cannot query to establish its own permission.
3. **Stage B: reviewed eligibility.** Evaluate complete associations, actual capability/writer/startup proofs, consistency/privacy/bounds and the fixed manifest. Unresolved prerequisites remain BLOCKED.
4. **Separate execution authorization.** Approval names target, collector/dependencies/launch, manifest digest, R scope, principal/operator, observation window and abort/closure rules. No authorization by implication from purchase, provision, successful build or eligibility.
5. **Stage C: later minimal binding verification.** Only now may the approved collector launch, validate approved transport/route identity and perform the exact permitted native identity/session/schema checks. Mismatch stops before substantive observations. No alternative target is adopted.
6. **Bounded R1/R2/R4 acquisition.** Only after binding success. Append linked receipts with types/results/completeness/limitations; do not overwrite prerequisite claims. Controlled qualification still needs new permission.

The current state is DESIGN ONLY, not PREREQUISITES SUBMITTED or REVIEWED ELIGIBLE.

## Frozen manifest minimum

Include UTC creation/approval/observation windows and clock provenance; nonproduction/environment/provider/resource/database/instance/routing lineage; schema/revision evidence; workspace/candidate/build/running associations; collector/dependency/launch hashes; effective role/access proof; startup proof; per-actor writer states; exact R/query/mechanism/parameter scope; legitimate population and visibility definition; evidence fields/redaction/custody; justified resource/time/result bounds with completeness-aware pagination; identity checks, drift/stop/owned-resource closure rules; immutable manifest ID/digest; authenticated eligibility and separate execution references.

No numeric timeout/TTL, query script, provider diagnostic or native probe is selected. Required boundedness must be justified by the later scope and actual mechanism, not invented here. R1 metadata coverage includes correct decoding of catalog types; strings are not silently treated as arrays or missing constraints.

## R-specific acceptance limits

- **R1:** installed structural receipt includes transitive constraints/indexes/triggers and effective session assumptions. Source or manifest agreement does not prove behavior.
- **R2:** accepted actual target population, full denominator/exclusions/unknowns and consistent observations. Do not create state or call reconciliation. Synthetic fixtures cannot fill missing provenance.
- **R4:** actual process/job/admin/external/old-release roster with storage capability and compatibility; source route list is not runtime exclusivity. No cutover mutation within read-only inventory.
- **R3/R5/R6/R7:** retain prerequisites in `../h4-protection-readiness/H4-R1-R7-EVIDENCE-MATRIX.md`; controlled mutation, maintenance, transport faults or constructed expiry are separate campaigns, never collector follow-ons.

Even successful future qualification receipts remain bound to this target and observed release/window. Production adoption requires its own binding and applicable evidence/authorization, not relabeling qualification receipts.

```text
Qualification Environment = DESIGN ONLY
Infrastructure = NOT PROVISIONED
R1 = BLOCKED
R2 = BLOCKED
R4 = BLOCKED
Native Acquisition Eligible = NO
Health V9 = OPEN
H5 = NOT STARTED
G22 = NOT EXECUTED
G23 = NOT EXECUTED
AP01 = BLOCKED
```
