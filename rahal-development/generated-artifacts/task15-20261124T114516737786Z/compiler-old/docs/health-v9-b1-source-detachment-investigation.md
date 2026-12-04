# Health V9 — B1 source-detachment blocker investigation

2026-10-25 · **READ-ONLY INVESTIGATION — no remedy implemented**

**B1 remains PARTIAL. One-Shot Guard V2 remains PASS within its bounded local qualification only. B2 remains separate and unauthorized. Health V9/H4 remain OPEN; H0–H20 are unchanged.**

## 1. Finding and evidence boundaries

The failure is a direct conflict between the purge workflow and the manufacturer-source invariant: permanent deletion attempts to set an attached source's `motorcycle_id` to NULL, while the final source-defined immutability function explicitly prohibits changing that field. It is not an error in B1's new O→T lock or final parent-delete check.

There is **no existing authorized source-detachment exception found in the committed migration chain or named application writers**. The foundation, component and Health purge markers authorize their respective trigger behavior, not manufacturer-source mutation. Nullability and an applicability validator accepting NULL do not override a separate immutability trigger.

Evidence labels:

- **SOURCE:** current files and ordered committed migrations, not a database inspection.
- **PRIOR LOCAL OBSERVATION:** preserved B1 test/log evidence read during this investigation; no tests were rerun.
- **PROPOSAL / DECISION:** future policy or implementation, not existing behavior or permission.

Scope: the uploaded read-only brief, `attached_assets/Pasted--RAHAL-HEALTH-V9-B1-SOURCE-DETACHMENT-BLOCKER-READ-ONLY_1792929915004.txt`. Paths below are workspace-relative; line ranges refer to the current inspected files. The 64-entry migration journal ends at `0063_credit_retained_value`. No deployed schema, installed privileges, trigger catalog or runtime configuration was queried.

## 2. Exact rejecting definitions and migration history

### Final source-defined function

**SOURCE:** `lib/db/migrations/0029_canonical_fact_evidence.sql:30–65`. This replaces the existing function; it does not create a new trigger or remove the older triggers:

```sql
CREATE OR REPLACE FUNCTION prevent_manufacturer_source_evidence_mutation()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.motorcycle_id IS DISTINCT FROM OLD.motorcycle_id
    OR NEW.source_type IS DISTINCT FROM OLD.source_type
    OR NEW.title IS DISTINCT FROM OLD.title
    OR NEW.url IS DISTINCT FROM OLD.url
    OR NEW.document_url IS DISTINCT FROM OLD.document_url
    OR NEW.manufacturer IS DISTINCT FROM OLD.manufacturer
    OR NEW.model IS DISTINCT FROM OLD.model
    OR NEW.model_year IS DISTINCT FROM OLD.model_year
    OR NEW.engine_size IS DISTINCT FROM OLD.engine_size
    OR NEW.variant IS DISTINCT FROM OLD.variant
    OR NEW.market IS DISTINCT FROM OLD.market
    OR NEW.language IS DISTINCT FROM OLD.language
    OR NEW.document_identifier IS DISTINCT FROM OLD.document_identifier
    OR NEW.publication_date IS DISTINCT FROM OLD.publication_date
    OR NEW.retrieved_at IS DISTINCT FROM OLD.retrieved_at
    OR NEW.provenance_type IS DISTINCT FROM OLD.provenance_type
    OR NEW.legal_use IS DISTINCT FROM OLD.legal_use
    OR NEW.content_checksum IS DISTINCT FROM OLD.content_checksum
    OR NEW.checksum_algorithm IS DISTINCT FROM OLD.checksum_algorithm
  THEN RAISE EXCEPTION 'manufacturer source evidence is immutable' USING ERRCODE = '23000';
  END IF;
  IF NEW.verification_state IN ('OFFICIAL_SOURCE','VERIFIED')
    AND (NEW.provenance_type NOT IN ('URL_RETRIEVED','MANUFACTURER_PORTAL')
      OR coalesce(NEW.url, NEW.document_url) IS NULL)
  THEN RAISE EXCEPTION 'verified source requires official provenance and locator' USING ERRCODE = '23514';
  END IF;
  IF NEW.verification_state = 'MANUALLY_VERIFIED' AND NEW.provenance_type <> 'MANUAL_UPLOAD'
  THEN RAISE EXCEPTION 'manual verification requires manual upload provenance' USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END $$;
```

### Both UPDATE bindings remain relevant

**SOURCE:** `lib/db/migrations/0028_exact_knowledge_identity.sql:133–137`:

```sql
DROP TRIGGER IF EXISTS manufacturer_source_evidence_immutable
  ON "motorcycle_sources";
CREATE TRIGGER manufacturer_source_evidence_immutable
  BEFORE UPDATE ON "motorcycle_sources"
  FOR EACH ROW EXECUTE FUNCTION prevent_manufacturer_source_evidence_mutation();
```

**SOURCE:** the earlier binding in `lib/db/migrations/0005_cuddly_boom_boom.sql:277–279` is not dropped by 0028, 0029 or any later committed migration:

```sql
CREATE TRIGGER "motorcycle_sources_append_only_trigger"
BEFORE UPDATE OR DELETE ON "motorcycle_sources"
FOR EACH ROW EXECUTE FUNCTION "prevent_manufacturer_source_evidence_mutation"();
```

Both bindings therefore resolve to the 0029 replacement function on a database faithfully migrated through this chain. For UPDATE, PostgreSQL's alphabetical ordering of same-kind triggers places `manufacturer_source_evidence_immutable` first; it raises before the older binding can run. This trigger-name attribution is **source-derived**, not a trigger-name field captured by the focused test.

### Source deletion is separately prohibited

**SOURCE:** `lib/db/migrations/0028_exact_knowledge_identity.sql:91–95,138–142`:

```sql
CREATE OR REPLACE FUNCTION prevent_manufacturer_evidence_delete()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'manufacturer evidence is append-only' USING ERRCODE = '23000';
END $$;

DROP TRIGGER IF EXISTS manufacturer_source_delete_immutable
  ON "motorcycle_sources";
CREATE TRIGGER manufacturer_source_delete_immutable
  BEFORE DELETE ON "motorcycle_sources"
  FOR EACH ROW EXECUTE FUNCTION prevent_manufacturer_evidence_delete();
```

Deleting the source instead of detaching it is consequently not an authorized workaround.

### Origin and later changes

| Migration/source | Exact consequence |
|---|---|
| `0000_baseline.sql:102–112,202` | Originally motorcycle-bound source; motorcycle FK is `ON DELETE NO ACTION ON UPDATE NO ACTION`, not automatic SET NULL or CASCADE. |
| `0005_cuddly_boom_boom.sql:79–95,96–162` | Makes association nullable, backfills source applicability/provenance, adds metadata constraints and indexes. This permits initially unassociated sources structurally. |
| Same migration, `163–190` | Defines `validate_motorcycle_source_applicability`; lines167–169 return NEW immediately for NULL. Trigger runs BEFORE INSERT or UPDATE OF association/applicability fields. It validates applicability, not permission to detach an existing source. |
| Same migration, `251–279` | Original immutability function explicitly includes `NEW.motorcycle_id`/`OLD.motorcycle_id` in row comparison, forbids DELETE, and permits only lifecycle status/updatedAt changes. Thus the association prohibition predates 0029. |
| `0028_exact_knowledge_identity.sql:18–19,103–142` | Adds legal-use metadata; replaces the source guard with explicit comparisons including association and verification fields; adds named UPDATE and DELETE guards without dropping the older append-only binding. |
| `0029_canonical_fact_evidence.sql:30–65` | Intentionally permits auditable verification review while retaining association/content/applicability/provenance comparisons. The blocker remains. |
| Ordered migrations0030–0063 | No later definition replaces these source guards, removes their source bindings, changes the root-source FK, or adds a source-detachment policy/cleanup exception. `0034_curated_motorcycle_catalog.sql:126–128,139–165` references sources to preserve applicable configuration identities; it does not mutate sources or authorize detachment. |

The final function is an explicit field guard, not a literal whole-row equality check. For example, it does not compare `id` or `created_at`, although the original 0005 row comparison did. Do not infer universal immutability or propose additional hardening from its name; neither omission is the cause of the observed association rejection.

## 3. Source representation, writers and indirect effects

**SOURCE:** `lib/db/src/schema/rahal.ts:348–390` describes one source record with optional motorcycle association, source/document locators, denormalized applicability, retrieval/provenance/checksum/legal-use metadata, verification and lifecycle. It is not merely a private owner attachment or a many-owner association table.

Shared downstream references include knowledge-profile/source links (`schema/rahal.ts:321–335`; `0023_motorcycle_knowledge_library.sql:30–37`, source FK RESTRICT), version records (`schema/rahal.ts:393–414`), facts (`458–470`) and maintenance schedules (`706`; `0000_baseline.sql:201`). A source row's physical deletion can damage or violate those references; detachment preserves the source ID and their references.

The repository-wide named-reference inspection covered raw SQL, ORM calls, table aliases and migration references, including these mutation families:

| Writer or mutation | Source and effect |
|---|---|
| Operator source creation | `artifacts/api-server/src/routes/manufacturerKnowledge.ts:465–487`: authenticated configured knowledge operator, claimed operation, applicability validation for an optional live motorcycle, INSERT, saved response and audit. Operator allowlist check is at41–48. Creation with NULL is not subsequent detachment. |
| Verification review via aliased table | Same file, `561–598`: locks source/version; validates review; updates source verification state, `isVerified`, `verifiedAt`; saves operation/audit. 0029's exception supports this specific review, not association mutation. |
| Lifecycle status via aliased table | Same file, `600–622`: locks source/version, checks lifecycle transition, updates status and optionally supersession timestamp. It never nulls `motorcycle_id`; retirement leaves the FK association present. |
| Version/child creation | Same file, `490–536,625–637` and child-write implementation after633: version allocation locks the source, inserts versions/children and uses source evidence. A parent-row lock/read is not source detachment. |
| Owner permanent purge | `artifacts/api-server/src/routes/garage.ts:789–886`, especially835: UPDATE source association to NULL for exact target motorcycle. |
| Retention purge, comparison only | Same file, `156–217`, especially184: raw UPDATE association to NULL for candidate motorcycle. Same source guard conflict is predicted from source; no retention runtime test was run here. |
| Account deletion | `artifacts/api-server/src/routes/account.ts:511–523,549–592`, especially567: deletion-plan callback DELETEs associated sources, not detaches them. Existing ownership-history check can block earlier. This is another source-policy conflict if reached, not an alternate authorized lifecycle path or an observed account-deletion failure. |
| Migration/backfill DML | 0005 updates/backfills sources before installing its guards; 0028 reads sources while backfilling versions. These one-time migration steps confer no application cleanup permission. 0034 only reads sources while deciding which configuration identities to retain. |
| Disposable tests and local projections | Source fixtures occur in phase integration tests, calculation-metadata/oracle fixtures and `lib/db/src/phase2.ts:344–382`. `artifacts/api-server/src/test/health-local-lab/fixture.ts:50–52,100` defines/truncates a simplified test projection, not an installed-source authorization path. None is a production remedy. |

Evidence of deliberate content protection also exists in `artifacts/api-server/src/test/motorcycleKnowledge.integration.test.ts:292–296`, which attempts a source-title rewrite and expects rejection. This test source was read, not executed.

No additional named production source-detachment function, SECURITY DEFINER source-cleanup entry point, source-specific cleanup marker or source-specific RLS permission was found in this inspection. This is a source-search result, not proof of installed roles, arbitrary dynamic SQL behavior, database-owner powers or external writers.

## 4. Exact failure sequence and preserved local observations

**SOURCE sequence — current B1 owner handler:**

1. Authenticate; reject protected odometer input; require exact `DELETE` confirmation; validate expected revision (`garage.ts:789–795`).
2. Inside `t.db.transaction`, lock the existing owner-state row, then the owned motorcycle; require deleted state and matching revision (`796–816`).
3. Collect private paths and enqueue cleanup jobs in that transaction (`817–818`). Enqueue can INSERT or shorten an existing PENDING deadline (`artifacts/api-server/src/lib/privateObjectCleanup.ts:34–66`).
4. Set transaction-local foundation/component markers; remove earlier dependent rows; set Health purge marker and delete category/snapshot rows (`garage.ts:819–832`).
5. At835, ORM emits `UPDATE motorcycle_sources SET motorcycle_id = NULL WHERE motorcycle_id = target`.
6. For every matched attached row, nonnull OLD motorcycle ID and NULL NEW motorcycle ID make the first `IS DISTINCT FROM` condition true. The source guard raises **SQLSTATE `23000`**, message **`manufacturer source evidence is immutable`**, directly in this UPDATE. This is not a root DELETE FK failure or a downstream source/version/fact mutation.
7. The thrown error exits the transaction; teardown after835 and the final checked DELETE are not completed. The outer handler returns503, not204 (`garage.ts:861–885`). No catch-and-continue or automatic retry is added.

**PRIOR LOCAL OBSERVATION — no rerun:**

- `/tmp/rahal-b1-test-run-3.log` retains failures with the above message and a driver trace ending in source UPDATE followed by `rollback`. Its SHA-256 is `034262aee71df2b031923fbed1a0cbcec10fac6b723f711d839375d7062cee4f`.
- `/tmp/rahal-b1-test-run-4.log` records 27 passing tests, runner exit0, private PostgreSQL17.11 target, and cleanup confirmation. Its SHA-256 is `a96a3e30b6cc1d9f9a2977fe74d34b47a44b796c7813e8ce3226c12710e7b98c`.
- The final dedicated attached-source test is `artifacts/api-server/src/test/b1-permanent-delete.integration.test.ts:217–225`. It seeds an attached source, asserts503, exact diagnostic, terminal ROLLBACK, independent before/after equality and absence of final root DELETE. It does **not** inject a source failure: no fault is selected for this test (`fault`/driver interception at20,43–59; request reset at122–131).
- Its independent PostgreSQL observer and state queries are at41–42,110–119. Compared state includes motorcycle, snapshots/categories, maintenance record, document, source, target-path cleanup jobs, owner state and identity reservation. This attached-source case had no existing cleanup-job deadline; the separate injected failure cases at238–254 cover existing-deadline/new-path rollback. Do not extend one fixture's coverage to every possible child or external object.
- Authentication in this suite is a route fixture (`7–10`), not Clerk or full middleware qualification. Passing no-attached-source cases at190–215 prove those cases only; they are not successful source-detachment evidence.
- The test captures the error message, not an explicit SQLSTATE or database trigger name. `23000` and the first rejecting trigger attribution above are **SOURCE** conclusions. No deployed database equivalence is asserted.

## 5. Existing cleanup context and why it does not authorize detachment

| Context before source UPDATE | Current recipient rule | Manufacturer-source effect |
|---|---|---|
| `rahal.foundation_purge = on`, transaction-local | `0047_phase1_garage_data_foundation.sql:182–199`: `rahal_reject_foundation_mutation` permits designated foundation event/correction/profile-change mutation. | 0029's source function does not read it. |
| `rahal.component_cleanup = on`, transaction-local | `0058_component_lifecycle_hardening.sql:235–276`: specified component-record cleanup exceptions; other component rules remain applicable. | No source-function recognition or delegation. |
| `rahal.allow_health_snapshot_purge = on`, transaction-local | `0036_authorized_health_snapshot_purge.sql:5–15`: `reject_health_snapshot_mutation` returns OLD for the Health purge exception. | No source-function recognition or delegation. |

B1 establishes all three before835 (`garage.ts:819–824`); retention establishes the corresponding markers before184 (`169–176`). None is a shared manufacturer-evidence capability. Account deletion similarly sets foundation/component markers (`account.ts:517–518`) but that does not grant DELETE permission for sources.

The source applicability validator's NULL early return (`0005:163–190`) would accept detached applicability structurally; it neither nulls the association itself nor overrides the BEFORE UPDATE guard. Source-status changes cannot release a NO ACTION FK. The existing reference action will not detach a source automatically when the root is deleted.

These markers are application-set execution context, not evidence of a trusted actor, purge family, target binding, one-shot lease or installed ordinary-role exclusion. Adding a new unrestricted marker check, or repurposing one of these checks, is not a defensible authorization remedy.

The full application also has a separate non-Health garage-access preflight transaction (`artifacts/api-server/src/middlewares/garageAccess.ts:53–62`; mounted in `app.ts:218–219`). The focused test mounts only the garage router. Do not claim the whole real HTTP request is covered by one transaction or mutation-free before the handler.

## 6. Intended treatment versus enforced invariant

Two explicit source-backed policies conflict:

1. **Deletion contract:** Stage A, `docs/health-v9-stage-a-owner-delete-retention-contract.md:128–143,179–189`, explicitly retains shared canonical sources while detaching the target motorcycle association. Current owner and retention handlers both attempt that transition.
2. **Database evidence invariant:** the source association has been included in protected evidence since0005, remains protected in0028 and0029, and has no purge exception. The nullable table design permits initially global/unassociated sources, not all transitions between associated and global states.

The evidence establishes the conflict, not which policy may be weakened. Preserve the following distinctions:

- **Motorcycle association:** one nullable FK on a source. Proposed nonnull→NULL detachment would release the root relationship while retaining source identity/content. It is currently prohibited.
- **Canonical source facts/applicability/provenance:** title, locators, source type, applicability dimensions, retrieved/publication/document/checksum/legal-use metadata. A detachment permission must not permit changing these.
- **Evidence records:** source versions, chunks and facts are separately immutable/append-only (`0028:57–101,144–159`; `0029:67–87`; earlier bindings in0005). Detachment must not delete, reparent or rewrite them or recreate source IDs.
- **Shared knowledge:** profile/source links and shared profiles/catalog must remain associated with the same canonical source. Source rows do not have an owner column authorizing arbitrary owner-wide rewrites.
- **Other owners/targets:** permission for one owned deleted motorcycle cannot authorize changing a source attached to another target or clearing unrelated associations.
- **Root/children:** source detachment and complete root/dependency teardown are separate predicates. Skipping the UPDATE leaves a NO ACTION FK; deleting source evidence is not an equivalent solution.

Source retrieval visibility depends on association: `artifacts/api-server/src/routes/manufacturerKnowledge.ts:145–154` imposes no motorcycle-ownership check on an unassociated source, while an associated source requires a currently owned, nondeleted motorcycle. Other endpoint authentication/operator checks still apply; this is removal of the helper's motorcycle-specific gate, not proof that every source becomes public. Therefore detachment can change visibility of source metadata and linked evidence; retaining bytes/rows is not automatically privacy-safe publication. Any exception needs an explicit decision that retained locators and evidence are appropriate for shared knowledge, including private-upload cases. This investigation does not approve declassification.

## 7. Candidate approaches and risks — proposals only

| Approach | Trigger/function, authority and transaction implications | Regression/risk assessment |
|---|---|---|
| Preserve current immutability; reuse an already-authorized detach lifecycle | Would require an existing operation allowed by both source UPDATE bindings to perform nonnull→NULL before parent deletion. No such committed path was found. Operator verification/status routes do not qualify. No workflow-only fix is supported by current evidence. | Do not misuse retirement, insert a replacement source, reparent facts, omit the update or delete the source. Each either leaves the FK or changes shared/historical semantics. |
| Explicit narrow association-only purge exception | Requires separately approved semantics and a trusted operation-specific authority boundary, then an additive migration for `prevent_manufacturer_source_evidence_mutation` shared by both UPDATE bindings. Must allow only the authorized target's nonnull→NULL association, with all other fields preserved; keep source DELETE prohibition and all version/chunk/fact protections. Keep change in the same authorized root-purge transaction. | Viable direction only after approval, not an available bypass. Simply removing the first comparison would allow reassignment/detachment by unrelated source writers. A caller-set GUC, soft-deleted-row check alone, knowledge-operator status or authenticated owner alone is not proof of trusted purge authority at the DB boundary. Shared visibility/private locators, source-row waits, both bindings, rollback, concurrent creation and unrelated targets need regression evidence. |
| Retain current rejection | No trigger/schema/authority change. Existing request fails503 and rolls back; attached-source motorcycles remain undeletable through this operation. Retention's analogous failure remains a source-predicted issue. | Safest immediate fail-closed disposition while policy/authority is unresolved, but not product completion. B1 must remain PARTIAL. Requires an explicit accepted operational limitation or a separately authorized remedy. No exception suppression or partial204. |

For a future authorized exception, tests must reject ordinary DML, wrong actor/family/target, live root, stale revision, association reassignment, NULL→target reattachment and mixed association/content updates. They must prove both existing UPDATE bindings accept only the intended operation, DELETE remains prohibited, canonical/child/profile content and unrelated owners remain unchanged, visibility/privacy policy is enforced, and trigger/cleanup/dependency/final-parent failures restore association and all relational/job state. Native contention, transport/disposition and installed privilege qualification remain separate; none was executed here.

## 8. Smallest defensible recommendation and necessary owner decision

**Recommendation now:** retain the existing rejection and B1 PARTIAL. Approve the association-versus-evidence policy and its authorization contract before authorizing code. No source-supported one-line workflow correction or already-authorized detach bypass exists.

If the owner confirms that Stage A's detachment intent governs:

1. Explicitly approve that only a validated permanent purge may clear this one association while retaining canonical source and shared evidence, and decide which retained source/private-upload data may become unassociated/shared.
2. Approve a concrete trusted, target-bound DB authorization design. The selected API trust-root/controlled-function direction in Stage A is a proposal, not an installed source-detachment capability. This investigation does not authorize production One-Shot Guard work, privilege installation, a new session-marker bypass or a universal gateway.
3. Only after that design is accepted, authorize the smallest additive migration affecting the source guard and dedicated focused tests, with only necessary operation integration explicitly named. Do not edit historical migrations or remove one of the duplicate bindings merely to avoid the current rejection. Merely modifying 0029 in place is not an upgrade path for already-migrated databases.
4. Scope owner purge separately from retention/account deletion. A shared function change could otherwise affect every source writer and both purge families; no B2/account change is authorized by B1.

If association identity must remain permanently immutable instead, explicitly accept that current hard deletion cannot complete for an attached source or separately design a different product/data-model contract. Do not silently reinterpret that as permission to delete evidence or retain a root while reporting successful deletion.

No remedy implementation is authorized by this report. Owner selection of policy and authority boundaries remains necessary; approval to investigate is not approval to weaken the trigger.

## 9. Read-only execution and integrity

Only this new report was added to the project. No application code, B1 patch, tests/assertions, schema, migrations, triggers/functions/roles/grants, project memory, previous report, log, manifest or failure evidence was modified. No database connection, service start/restart, live runtime experiment, test rerun, dependency installation, deployment, publish, Main application, Git operation or rebase manipulation was performed.

Read-only filesystem searches and hashes, plus temporary analysis indexes/baseline under `/tmp`, were used. No database credentials or secret values were read. A pre-report baseline covers **1,511 existing files**, including API source/tests, DB source/migrations, existing reports, project memory, B1 logs and the earlier B1 protected manifest. Its file is `/tmp/rahal-source-detachment-review-baseline.json`, SHA-256 `c41de52c31b025294f2b319dcb0f966045df883a6233d5acc10ca57f3c364b35`. Delivery verification checks those existing files after report creation; the new report is the only intended addition under those roots.

Key preserved B1 file digests:

| File | SHA-256 |
|---|---|
| `artifacts/api-server/src/routes/garage.ts` | `cc29cf981708df62fb3162f9ffed2f57f0842a3cb499a66c917da09c2f3086f7` |
| `artifacts/api-server/src/test/b1-permanent-delete.integration.test.ts` | `0d379c1226b7f7c75dc76365124dc4c88cbc5611bed5b8294e712cf25ba1446f` |
| `artifacts/api-server/src/test/b1-permanent-delete/run.mjs` | `76aceefd38ea845668b5f01a6f78b27592f09b2a17a59c3c55a3cf945977f33a` |

Prior local evidence remains prior evidence, not a fresh qualification. No gate is closed. The pending rebase remains outside authorization.

## 10. Report identity and final status

Report path: `docs/health-v9-b1-source-detachment-investigation.md`.

The final report's SHA-256 is computed after writing and supplied with its delivery rather than embedded in the hashed document, avoiding a self-referential digest.

**Investigation complete; remedy not implemented. B1 remains PARTIAL, including the unresolved attached-source case. B2 remains separate and unauthorized. Production activation is unauthorized. Health V9/H4 remain OPEN; H0–H20 are unchanged.**
