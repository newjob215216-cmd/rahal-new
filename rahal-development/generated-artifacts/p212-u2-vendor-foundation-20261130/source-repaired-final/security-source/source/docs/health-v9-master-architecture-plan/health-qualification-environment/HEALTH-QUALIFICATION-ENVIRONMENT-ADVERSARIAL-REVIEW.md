# Health Qualification Environment — conceptual adversarial review

**A–M conceptual attacks only; no execution, experiments or native observation.**

**NO NATIVE ACQUISITION IS AUTHORIZED BY THIS DOCUMENT.**

OPEN means a residual design/operational risk needs future evidence and review. BLOCKED means the missing evidence prevents the associated eligibility/conclusion. Neither label means a real attack was observed. Proposed controls below are not installed or proven.

| Attack | Concrete counterexample | Required control / later evidence | Residual disposition |
|---|---|---|---|
| A. Second production | Qualification accumulates customer traffic and authoritative records because its endpoints are convenient | Nonproduction purpose, no customer traffic/sync/fallback, separate identities/credentials, accountable lifecycle owner and renewal/decommission review | **OPEN** until operational boundaries and ownership are evidenced; no operational authority granted |
| B. Replit dependency | Collector relies on dev workspace gateway, shared credentials or local process | Independent runtime and managed PostgreSQL; portable artifacts/protocols; no development bootstrap or gateway; topology dependency review | **BLOCKED** until independent execution/access mechanism is attested |
| C. Historical Railway Beta reuse | Operator renames old Beta resource and treats it as new isolation | Distinct new project/service/resource/storage/access identity and provenance, historical Beta explicitly excluded | **BLOCKED** without new isolated binding; naming alone cannot pass |
| D. Provider assumptions leak into code | Health scoring or identity branches on provider IDs/SDK behavior | Standard PostgreSQL/application boundary; provider-specific administration/evidence outside business code; reject incompatible target rather than alter Health | **OPEN** for future artifact/config review; no code changed now |
| E. Superuser collector | “Read-only” session flag hides owner/superuser or inherited write privileges | Effective grants/memberships/ownership/function/process proof; separate observer principal and capability allowlist | **BLOCKED** until no forbidden effective capabilities are evidenced |
| F. Workers invalidate R2 | Worker creates state while separate pages/counts are read | Complete job/API/admin inventory, positive quiescence or approved active consistency, full denominator and visibility accounting | **BLOCKED** while writer/consistency completeness is unknown |
| G. Old releases connected | Idle old replica wakes with legacy storage credentials after deployment | Actual capable-issuer roster, all release/storage/grant associations and separately evidenced cutover/disablement | **BLOCKED**; silence or intended deployment cannot establish exclusivity |
| H. Restore produces stale proof | Restored cluster keeps DNS/database name and reuses old receipt | Instance/restore lineage and validity window, authenticated replacement evidence, fresh binding/approval | **BLOCKED** on ambiguous/replaced target; old receipt retained as historical only |
| I. False source/build association | Correct commit hash accompanies executable built from dirty overlay | Full source/candidate/build/process/storage chain, authenticated build and runtime receipts with digests | **BLOCKED** until all edges are evidenced; hashes alone prove no truth |
| J. Fixtures called population | Directly seeded synthetic motorcycles produce perfect missing-state counts | Supported workflow/import lineage, fixture separation, actual eligibility/full denominator; no reseeding or repair during observation | **BLOCKED** until legitimate deployment population/visibility is established |
| K. Provider maintenance changes identity | Proxy failover routes to another backend midway through acquisition | Provider scope/limits, route/instance binding, interval evidence and immediate stop on ambiguity/drift | **OPEN** provider visibility risk; **BLOCKED** for any conclusion requiring unavailable continuity/exclusion evidence |
| L. Undocumented permanent infrastructure | Temporary target keeps credentials/jobs after campaign ends | Named ownership/cost responsibility, registry/purpose, renewal triggers and separately approved retirement/evidence custody | **OPEN** until lifecycle accountability is established; no automatic destructive cleanup |
| M. Qualification promoted to Production proof | Same artifact label is treated as proof of Production data/permissions/locking | Every receipt carries environment/release/schema/window/population limits; separate Production binding and applicable qualification | **BLOCKED** for any Production claim based only on qualification receipts |

## Additional cross-cutting failures

- **Circular permission:** collector opens a connection to discover whether it may connect. Require independent legitimate Stage A records, Stage B review and separate execution permission. Missing records stay BLOCKED; obtaining them requires separate authority.
- **Hidden startup write:** standalone-looking command imports DB/application helpers or launch hooks. Require actual mechanism/dependency/capability evidence in addition to source review. BLOCKED if unavailable.
- **Silent denominator shrink:** RLS, pagination or result caps hide problematic owners. Require explicit visibility/completeness accounting; incomplete results remain BLOCKED, not a smaller passing population.
- **Approval substitutes for fact:** owner declares “safe” without privileges/identity/roster receipts. Approval cannot waive missing technical prerequisites; BLOCKED.
- **Infrastructure disposal erases proof:** only evidence copy lives in the dropped database. Require independent custody and retirement review; OPEN until configured and evidenced.
- **Read-only collection expands to experiments:** operator uses collector credentials for REINDEX, faults, state setup or expiry scenarios. Keep separate principal/campaign approval boundaries; BLOCKED without those approvals.
- **Provisioning smuggles a candidate fix:** installer edits schema or Health to make the target run. Stop and return the precise necessary change for separate review; BLOCKED, no silent implementation.

## Adjudication

The design defines a path for owner/operator provisioning and evidence preparation, not a safe available target today. All A–M uncertainties remain explicitly unresolved as above. No execution result, provider guarantee, gate PASS, protection-architecture choice or Health closure is inferred.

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
