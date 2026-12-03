# G22 — AP01 Dedicated Non-Destructive Qualification Entry: Design v1

## 1. Authorization and status

The owner explicitly selected **APPROVE_OPTION_A** from the AP01 Owner Decision Package v2: **DESIGN ONLY**.

This document is the design deliverable. It is not a runner, an executable specification, an implementation authorization or an execution authorization.

| Item | Status |
|---|---|
| Prepare this design | Authorized |
| Implement any entry, adapter, configuration or test | Not authorized |
| Execute any runner, test, qualification or application | Not authorized |
| Database operations, fixtures or migrations | Not authorized |
| Main/Git/deploy actions | Not authorized |
| G22 closure | Not authorized; G22 OPEN |
| Design feasibility | Not established; blockers below |

Separate explicit implementation authorization **and** separate explicit execution authorization are required later. Neither follows automatically from accepting this design.

The prior owner-decision package remains an unchanged historical document. This section records the subsequent decision; its earlier UNSELECTED field is not the current authorization state.

## 2. Accepted baseline and unchanged scope

This design accepts `docs/g22-ap01-entry-safety-resolution-v1/G22-AP01-ENTRY-SAFETY-RESOLUTION-v1.md` without reopening its investigation:

- No existing safe executable G22 entry was established.
- Native Vitest includes are fixture-backed.
- The focused temporal suite is controlled/reference evidence.
- `healthRuntime.ts` supplies callable operations, not a safe launcher.
- Server startup launches HTTP plus unrelated purge/recovery work.
- Existing scripts do not provide a legitimate G22 native entry.
- Runtime operations can write snapshots; bootstrap can insert state.
- Qualified policy installation, complete dependency closure, legitimate input origin and actual runtime identities remain unresolved.

Candidate root remains `docs/health-v9-final-temporal-implementation/b/`. No candidate bytes are changed.

The proposed entry may address only the already defined G22 obligations. It may not invent or substitute paths, comparisons, cases, expected results or temporal semantics. G49/G11 remain closed; G23 remains separate. AP02 schema attestation remains later-only, AP03 remains the local boundary, T1 remains proposed and AP05 remains independent expected-result authority. A0/A1 are not approved by this document.

## 3. Non-negotiable safety requirements

The future entry must be:

- limited to G22
- non-destructive by construction
- isolated from phase1Harness
- unable to create/drop disposable databases
- unable to run migrations
- unable to seed synthetic catalog/manufacturer evidence
- unable to install synthetic auth as native evidence
- unable to use synthetic clocks as native temporal authority
- unable to invoke G49/G23/G11 machinery
- unable to change production Health behavior
- unable to alter frozen Health source
- unable to elevate CONTROLLED_QUALIFICATION to LIVE_NATIVE
- unable to substitute local transport for production/provider transport
- auditable by exact source hashes
- supplied with an explicit dependency boundary
- supplied with explicit database/state mutation boundaries
- supplied with explicit legitimate-input origin requirements
- supplied with an independent expected-result authority requirement
- subject to a separate execution authorization after design review

These requirements are not claims that the mechanisms needed to enforce them already exist.

## 4. Proposed responsibility boundaries

This is a logical design, not a selection of executable files, a launcher or an invocation.

```text
Owner-reviewed G22 scope + frozen source identities + separate authorizations
                              |
                Documentary admission and identity checks
                              |
               Dependency / capability safety admission
                              |
        Legitimate state, principal, time and transport admission
                              |
          Unmodified candidate operation boundary, if admissible
                              |
          Observations with source/environment/provenance identity
                              |
    Independent AP05 expected-result authority and comparison record
```

Every transition is conditional. A missing fact stops progression; it does not select a fixture, bypass a check or silently narrow G22.

| Responsibility | May do in a future authorized implementation | Must not do |
|---|---|---|
| Documentary admission | Compare approved identities and scope against the exact proposed entry and inputs | Import application modules merely to discover their safety |
| Dependency admission | Resolve the complete declared graph under an explicit loader model and reject unauthorized capabilities | Treat filename checks or a denylist as complete closure |
| Origin admission | Bind independently established legitimate records, principal, time source and transport to the intended operation | Create missing authority or infer legitimacy from labels |
| Candidate invocation | Exercise only the approved, unchanged candidate boundary when all prerequisites hold | Patch functions, substitute mocks, bypass guards or reimplement Health |
| Observation | Record bounded, attributable evidence without feeding observations back as authority | Turn instrumented/controlled behavior into unqualified native evidence |
| Independent comparison | Apply separately frozen AP05 expectations | Derive the oracle from candidate output or accept a candidate mismatch as a new expectation |
| Resource release | Release only resources legitimately owned by the entry | Run fixture teardown, data restoration, compensating writes, purges or migrations |

No part of the entry may expose a generic SQL executor, arbitrary application callback, arbitrary module path or unrestricted setup/cleanup hook as a qualification input.

## 5. Dependency and loader contract

Before implementation can be reviewed as safe, the proposed contract must identify:

1. Entry source path and exact SHA-256; all direct/transitive source and package identities.
2. Launcher executable, version and identity; runtime/loader version and exact invocation.
3. Selected environment branch requirements, excluding secret values from evidence.
4. Exact aliases, regex substitutions, package export conditions and externalization behavior.
5. All static imports, literal/computed dynamic imports, re-exports, native modules, worker/child-process edges and `createRequire` anchors.
6. Top-level initialization, registered timers, hooks, background jobs and termination behavior.
7. Runtime-loaded identity attestation requirements, separately from the static manifest.

None of those fields is filled with a fabricated identity or executable command here. The implementation does not exist, so it has no source hash.

Proposed admission is **allowlisted complete closure**, not “everything except phase1Harness.” Unresolved edges remain blockers. Hash equality identifies bytes, not safety or actual consumption.

Mandatory exclusions include fixture harnesses and diagnostic suites; application/server startup that brings unrelated work; simulator scripts; migration and seeding paths; test-auth installers; mock clocks; fixture entitlement/policy installers; G49/G23/G11 machinery; terminal fault relays; and destructive cleanup.

The exclusion applies to indirect dependencies and initialization, not just top-level imports. If an unchanged candidate dependency reaches excluded behavior, the entry cannot patch or filter it away and still assert equivalent native behavior. That path remains blocked.

The native Vitest configuration is not selected as the new entry's runtime model. Its aliases are historical documentary evidence, not an automatically inherited contract. `createRequire` does not inherit them. A future loader choice requires an explicit contract; workspace and candidate resolution remain distinct.

## 6. Database and state mutation boundary

**No database operation is authorized now.** This section states requirements for a future design review, not an operational procedure.

| Effect | Proposed boundary |
|---|---|
| Create/drop databases; DDL; migrations; fixture setup | Prohibited |
| Seed, rewrite or manufacture catalog/manufacturer/auth/entitlement state | Prohibited |
| Purge/delete, destructive cleanup, restoration or compensating writes | Prohibited |
| User/bootstrap/account provisioning | Prohibited as entry setup or authority manufacture |
| Candidate snapshot/category persistence | Unresolved feasibility blocker; not silently permitted |
| Native transaction, lock and session behavior | Requires an explicit effect inventory and compatibility analysis; not assumed harmless |
| Reading existing legitimate data | Requires separate execution authorization, access scope and provenance; read-only permissions alone do not prove pipeline equivalence |
| Evidence files | Future bounded output only under explicit execution authorization; no credentials, tokens or unrelated personal data |

The design does **not** assume “transaction plus rollback,” a disposable clone, restricted SQL credentials or a local connection makes a run non-destructive. Those can alter behavior, omit committed effects or still create locks, provider effects and externally visible activity.

The accepted AP01 resolution states that current-phase candidate operations can insert snapshots/categories. There is presently no demonstrated way to combine the full unchanged G22 pipeline with a non-destructive boundary. This is the principal feasibility blocker.

The entry must not:

- replace current calculation with history-only calls;
- suppress writes through mocks or read-only errors and call the result native qualification;
- rely on previously matching snapshots to assert that no write branch can occur;
- create a clone or seed data to make the branch safe;
- clean up afterward and treat cleanup as proof that nothing destructive occurred.

If the unchanged G22 obligations require a mutation incompatible with these requirements, this design cannot proceed to a safe executable contract under the present approval. It must report the incompatibility, without broadening authority or proposing production changes.

## 7. Legitimate-input, identity and time requirements

| Input/authority | Required evidence before later execution | Missing evidence outcome |
|---|---|---|
| Motorcycle, configuration, ownership and history | Existing records with legitimate origin, permitted access and bound identity | Block; do not seed or infer ownership |
| Catalog/manufacturer evidence | Independently established source/version/provenance chain | Block affected obligation; labels alone are insufficient |
| Principal/authentication | Real applicable identity path and authorized access; no synthetic signed headers or mock principal | Block; no inferred auth equivalence |
| Entitlements/access | Legitimate existing state and actual applicable access boundary | Block; no test grant or subscription fabrication |
| Time/temporal evidence | Actual applicable clock source and provenance under unchanged G22/T1 requirements | Block; no mock/fixed clock as native authority |
| Qualified policy | Separately established authority, applicability and required identities | Block; no fixture installer or invented numerical values |
| Database/schema | Actual target/schema identity and access boundary, subject to AP02 and later authorization | Block; alias source selection is not installed schema proof |
| Transport | Actual required transport and identity evidence | Block; no local/provider equivalence inference |

Absence of legitimate input is not permission to generate it. Controlled/reference material may be documented in its own category but cannot satisfy LIVE_NATIVE requirements.

This design specifies no new numeric policy values, T1 semantics, authentication equivalence, manufacturer provenance or database isolation guarantee.

## 8. Independent expected-result authority

AP05 remains independent. Before any later comparison, the reference package must be independently approved, immutable for that attempt and identified by exact bytes/hash, applicable case and version.

The entry may read an approved expectation; it may not generate it from candidate output, candidate private helper behavior or a prior fixture receipt. Observed and expected values must remain separately attributable.

If a reference is incomplete, mismatched or not applicable, the result is an unresolved obligation, not a pass. Disagreement preserves both identities and observations; it does not rewrite the oracle.

This document adds no cases or expected values. The mapping to existing G22 obligations must be complete before an executable contract is accepted.

## 9. Fail-closed lifecycle and evidence

Proposed future lifecycle:

1. Verify scope, separate authorizations and documentary identities without starting the application.
2. Establish complete dependency/capability admission before any candidate module initialization.
3. Establish legitimate input, policy, principal, schema and transport prerequisites using only separately authorized mechanisms.
4. Proceed only if the full unchanged operation is compatible with the non-destructive contract.
5. Observe the authorized operation and compare against independent frozen expectations.
6. Release owned resources without data cleanup or unrelated jobs.

This is not an executable sequence or a command list. A mechanism needed to establish a runtime fact is itself execution and is not authorized by calling it “preflight.”

For a future attempt, evidence should distinguish:

- static identity evidence from actually loaded module identities;
- authorized scope from performed operations;
- native observations from controlled/reference material;
- expected results from observed results;
- resources acquired/released from state mutations;
- planned outcome from actual terminal outcome.

Failure, interruption or uncertain cleanup must not produce a success receipt. No unapproved recovery, retry mutation or destructive cleanup is allowed. Exact timeout/termination behavior remains subject to legitimate policy and runtime review; no values or guarantees are invented here.

## 10. Feasibility blockers and review requirements

| Blocker | Required design-review resolution | Current status |
|---|---|---|
| Non-destructive/full-pipeline compatibility | Demonstrate an unchanged complete G22 operation can satisfy the mutation contract | Not established |
| Safe dependency closure | Exact entry/loader graph without prohibited initialization or unresolved edges | No entry implemented; unresolved |
| Legitimate origins | Identify available applicable evidence without manufacturing it | Not established |
| Qualified policy/T1 | Separate legitimate authority, unchanged semantics and applicability | Not established |
| Authentication and transport | Applicable real identities without mock/local equivalence | Not established |
| AP02/AP05 dependencies | Schema and independent expectation requirements satisfied under their own boundaries | Not established |
| Runtime attestations | Review permitted mechanisms and their effects before executing them | Not authorized |

Design may conclude that the dedicated entry is infeasible under the present requirements. That is a legitimate outcome, not a reason to weaken LIVE_NATIVE or invent a runner contract.

Before **implementation**, the owner must separately authorize a reviewed, feasible specification with exact allowed changes. The present document does not assert that such a specification has been achieved.

After authorized implementation, source/closure review and separately approved prerequisite work, **execution still requires a separate explicit owner authorization**. Implementation approval cannot include execution by implication.

No later approval automatically closes G22.

## 11. Adversarial design review

| Attack | Design response / unresolved limitation |
|---|---|
| Hidden fixture through a dynamic import | Complete closure required; unknown edge blocks admission |
| `createRequire` bypasses aliases | Separate anchor/exports identities required |
| Environment activates synthetic auth | Selected branch and real principal evidence required; no blanket NODE_ENV inference |
| Safe-looking library initializes a DB or background job | Initialization effects are part of admission; filename is not evidence |
| “Read-only” connection changes candidate semantics | Cannot use rejection/suppression as proof of full native behavior |
| Normal snapshot writes are silently exempted | Explicit feasibility blocker; no exemption granted |
| Clone/rollback/cleanup is called isolation | No such guarantee assumed; setup/cleanup prohibitions remain |
| Observer instrumentation changes the subject | No patches/mocks; unresolved observer effects block native claims |
| Local TCP counts as provider transport | Transport applicability must be independently established |
| Hash manifest counts as qualification | Hashes bind bytes only |
| Expected values mirror candidate output | Independent AP05 authority required |
| Design receipt becomes approval | Implementation and execution remain separate explicit decisions |
| Narrowed case set masks missing coverage | Existing G22 obligations cannot be changed |
| G49/G23/G11 machinery is borrowed | Explicitly excluded, including indirect dependencies |

## 12. Accounting and delivery status

```text
source_changes = 0
production_changes = 0
database_operations = 0
tests_qualification = 0
fixtures = 0
runner_implementation = 0
configuration_changes = 0
commit_push_Main_deploy = 0
```

One documentary design artifact created. Prior AP01 artifacts remain unchanged. No application/runner/test execution, database operation, fixture creation, migration, source change or configuration change occurred.

**Design delivered. Feasibility not established. Implementation and execution remain blocked and unauthorized. G22 remains OPEN.**
