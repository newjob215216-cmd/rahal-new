# Workstream B — seven-binding Genesis / Recovery matrix

**Outcome:** no accepted positive seven-binding authority was recovered within
the stated corpus. Existing governing prohibitions and recovery requirements
remain accepted; the proposed anchor does not become approved by appearing in
an upload, source comment, signed-looking fixture or agent report.

Legend: **Constraint** = an accepted rule, not an instantiated authority record;
**Values** = source contains/cross-checks those values, not independently trusted
current authorization; **Proposed** = explicitly unapproved; **Missing** =
no positive accepted binding found for this purpose.

## The seven bindings

| Candidate / evidence family | 1. Trusted issuer + Owner authority | 2. Namespace | 3. Current generation + anti-rollback | 4. Source identity | 5. Storage identity | 6. Journal sequence + accepted checkpoint | 7. Authorized initial Genesis vs prior-run Recovery |
|---|---|---|---|---|---|---|---|
| ODR §6 Recovery / Copy / Restore / Clone | Constraint: explicit RECOVER and Repository Control; no concrete positive issuer/trust record recovered | Generic identity/lineage constraint; not the current namespace attestation | Constraint against uncontrolled restore/counter rollback; no independently fresh generation evidence | Generic identity constraint, not exact current build authorization | Clone/restore lineage constraint, not current backing-object attestation | No instantiated A403/A418 sequence or checkpoint authority supplied | Requires explicit Recovery; no positive first-initialization proof supplied |
| W4I §4 refusal lifecycle; §3 settlement | Constraint: independently accepted successor/recovery evidence; no new issuer appointed | Constraint for settlement §3, not a consumed initial-state proof | Constraint to preserve generation and refuse torn settlement; no external freshness proof | No new accepted initial/recovery source attestation | No new accepted initial/recovery storage attestation | Accepted pre-release checkpoints must survive; not an independently current checkpoint record for startup | Explicit negative rule: both absent is insufficient; does not prescribe the missing positive mechanism |
| W2/W3 metadata/control lifecycle | Real identity/reservation-before-effect requirements; no Genesis trust root selected | Lifecycle values/constraints | Lifecycle generation constraints, not anti-rollback currentness | Source-bound lifecycle evidence required | Exact root/object/custody controls required | Durable intent/checkpoint and charge-preservation rules | No new first-run authority or prior-run recovery grant |
| LOCKSTEP v1.0 | Governing sequence/qualification contract, not authority for a particular startup | Missing positive record | Missing positive record | Requires source-bound evidence; not startup permission | Requires real physical identities during qualification | Requires proper evidence, not a particular current accepted checkpoint | No markerless Genesis/recovery mechanism |
| Preceding SQL specification's initial-state matrix | Repository-issued permit identifiers and canonical initial reservations | Permit/session context, not independent native workspace namespace authority | Writer/permit state constraints, not native storage anti-rollback | SQL/spec identity, not attestation authorizing current native startup | Database record state, not proof of current filesystem lineage | Permit state machine, not accepted current A403/A418 checkpoint | Initial `RESERVED` permit is not first-ever authorized workspace Genesis |
| Proposed terminal/recovery record, Decision8 | Proposed “accepted first-run authorization”; issuer/trust source explicitly awaits Owner | Proposed initial namespace | Proposed generation/lineage; no approved freshness mechanism | Initial policy/format are proposed; not explicit accepted source-build binding | Proposed workspace/root/volume identity | Proposed prior lineage/terminal identity; no approved sequence representation | Explicitly proposes the distinction; **NOT APPROVED** |
| Actual `marker_present` / `engine_clear39` predicates | No accepted durable initial/recovery input | Does not consume accepted current namespace authority | No trusted freshness proof | Does not authenticate an initial/recovery source authorization | Current root/stat checks are not historical lineage authorization | No accepted current base/reference checkpoint is consumed by the absence check | Both ENOENT can clear the local marker predicate; not accepted evidence |
| Actual A27 marker / private supervisor channel | Current process peer authentication and marker-owner fields; not historical Owner recovery approval | Marker does not establish independently accepted current namespace | `ownerStart` and candidate fields; no independent latest-generation anchor | Current Source file identity values | Root/stage/lock/source device/inode values | Marker baseline is not an external accepted current journal checkpoint | A valid original/refusal marker can guide inventory; absence supplies no positive authority |
| Actual A403/A418 journals and readonly handoff | Source/provider/callback validation, but no recovered independent Genesis/recovery issuer record | Values compared | Values compared; cold expected tuple comes from candidate marker; coherent old pair is not independently current | Hash/site/Source values compared | Descriptor/device/inode/mount relationships checked | Slots/sequence/hash/reference coherence checked; positive decode remains quarantined inventory | Matching pair does not distinguish approved initial state or authorize new live issuance |
| Actual in-memory `recovery424` / retained checkpoints | Derived inventory/retained live evidence; not newly authenticated Owner capability | Imported tuple, not independently reissued authority | Exact pair identity may match; not independent anti-rollback | Imported source binding | Imported storage binding | Known-dimensional masks require matching pair/checkpoint; no default unknown→zero | No positive cold Genesis grant; decoded inventory does not become actor admission |
| F01/F02 ZIPs, raw receipts, source hashes and Git ledger | Auditor/platform-labelled evidence, not an Owner startup authorization | Source paths or reported values, not authority | Historical observations; no independent current generation authorization | Exact byte/commit identities | No live storage/lineage attestation performed | Reports describe checkpoints; they are not the accepted operational checkpoint | Prove source/observation continuity, not Genesis or Recovery permission |
| Other matching documents, reports, fixture traces and retained blobs | Approval for this specific mechanism not established | Not established | Not established | May identify bytes only | May identify fixture objects only | May contain internally consistent test data only | No positive binding promoted; every matched unique document is indexed separately |

## Candidate approval / provenance / consumption questions

| Candidate | Original source/provenance | Approval status | Issuer / trust provenance established? | Owner authority bound? | Production startup consumes it as an accepted positive binding before first physical create? |
|---|---|---|---|---|---|
| ODR §6 | Exact uploaded nested PDF member(s), matching independently recovered PDF and text; all observed paths/hashes supplied | Accepted governing decisions in current Owner context; document is not itself permission to implement or run | Requires RECOVER + Repository Control; missing concrete startup attestation/trust input | Governing Owner rule, not current per-start authorization | **No.** Actual marker/clear predicates do not consume a durable ODR-derived accepted startup proof |
| W4I | Exact original loose upload; matching historical/ZIP copies | Accepted specific prohibition and settlement requirements | No new trust source designated | Accepted Owner instruction, not positive initial-state proof | **No.** Existing negative requirement is not a consumed proof object |
| W2/W3 | Original uploads and byte-equal retained copies | Accepted lifecycle constraints | Actual provider provenance still required; no fabricated substitute allowed | Scope-specific requirements | **No positive seven-binding startup consumption found** |
| LOCKSTEP | Original handoff PDF members, independently extracted text and duplicate retained copies | Governing historical gate contract; later specific decisions/current state supersede historical status/runtime discrepancies | No Genesis issuer designated | Governing contract only | **No** |
| SQL fixture | Original preceding specification bundle, exact SHA-256 supplied | Historical exact fixture/reference; not a native authority artifact | Repository-issued permit identity is scoped to SQL contract | Not proof of markerless native initialization permission | **No** |
| Genesis/Lineage draft | Original uploaded terminal-settlement decision draft, lines7–13 and295–329 | **PROPOSED — AWAITING OWNER REVIEW** | Explicitly asks Owner to approve trust source/location | **No approval recovered; current directive explicitly says not approved** | **No** |
| Native markers/journals/checkpoints | Actual current production source and copied line-numbered excerpts; no runtime files opened | Source facts, not Owner decisions; values are conditional code semantics | Peer/source/provider predicates exist, but do not independently establish missing initial/recovery authority | Not the required positive durable binding | **No.** Inventory checks and independent refusal gates do not supply that missing connection |
| Signed/authenticated-looking fixture records | Textual candidate register; signature filename discovery separately recorded | Untrusted for this purpose unless approved provenance and verification root exist | No trusted Genesis/Recovery signer chain recovered | Not established | **No actual connected accepted startup consumption found** |
| Audit/report/Git checkpoint families | Exact local source/evidence/Git bytes | Evidence or agent claims, not Owner approval | Git actor labels/hash matches are not authentication | Not established | **No** |

## Connected production decision points

All persistence paths below are under
`artifacts/rahal/lib/rawEvidence/persistence/`.

1. `inspectionLeaseA27.node.c:134–139,164–167`: two marker existence/error
   observations bracket the retained acquire. No accepted initial/recovery
   authority is an argument or a consulted durable record.
2. `inspectionGuardianA27.node.c:411–428`: settlement refusal, volatile
   phase, legacy R39 inventory and current in-memory holds are checked.
   No independent current Genesis/Recovery input is established.
3. Guardian `182–231`: fresh path uses current ownerStart as epoch,
   namespace and generation for bootstrap provisioning, after resource
   policy/root hold. New namespace naming is not proof that prior obligations
   never existed.
4. `localMetadataA422.node.h:138–211`: provider readiness and all own R39
   admissions precede the first journal create; these checks remain necessary
   but do not prove absence of earlier lineage/obligations.
5. Guardian `680–691`: cold recovery derives expected epoch/namespace/
   generation from the old candidate marker's ownerStart. Any nonzero
   new-format decode returns78 with registry quarantine, even a coherent pair.
6. `bootstrapJournalA403.node.h:592–626`: recovery examines expected named
   slots, can report all absent, or returns quarantine inventory/refusal.
   A candidate's own internally consistent values are not independently
   accepted current authorization.
7. Guardian `643–652` remains an independent **source-level whole-profile
   refusal** before mode dispatch. No application startup was executed.
   This audit does not claim that current production startup succeeds or that
   a physical creation bypass was demonstrated.

**Conclusion:** no accepted binding was found that the actual startup consumes
and validates for the F02 absence branch. The precise missing mechanism is
recorded in `OWNER_DECISION_REQUEST.md`, not implemented or silently approved.
