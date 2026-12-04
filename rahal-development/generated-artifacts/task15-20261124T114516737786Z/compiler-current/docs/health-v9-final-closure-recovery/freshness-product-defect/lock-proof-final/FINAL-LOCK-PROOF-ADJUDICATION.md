# Final lock adjudication

**B. LOCK PROOF INSUFFICIENT — MORE DESIGN REQUIRED.**

The source work identifies actual constraints and two targeted ways to remove previously generic implicit-lock concerns. It does not demonstrate that the complete transitive combined graph is covered.

| Question | Answer |
|---|---|
| 1 Can current architecture establish complete application-writer protection? | A narrow native approach remains plausible; not established by the present complete-graph evidence |
| 2 Can owner-state initialization participate safely? | The specific unique/FK reversal has a local gate remedy; compatibility of its retained locks with the entire phase remains to prove |
| 3 Can implicit FK/index/unique acquisition be covered? | Several explicit pairs can be covered by row plus targeted relation exclusion; transitive trigger/cascade and later implicit acquisitions remain unresolved |
| 4 Can output arbitration be covered? | Output relation gates can exclude ordinary competing output DML before unique reservation; not a universal index/maintenance fence, nor complete integration proof |
| 5 Every in-contract writer serialized/excluded/detected before stale persistence? | Not yet proved for the full declared set; production-capable utility/cascade/access-write dependencies may not be excluded from the claim |
| 6 Is any remaining race material? | Yes: incomplete source predicate protection allows post-C* mutation; incomplete combined ordering allows implicit cycles and unintended writer victimhood |
| 7 Does closing the graph require broader architecture? | Not demonstrated. Targeted owner/output gates are available; selecting C would overstate the evidence |

## Proven versus unresolved

Proven at source-semantic level: owner-state is a PK/FK insert before row lock; catalog sources have a motorcycle FK; maintenance invoice uniqueness is global; active snapshot identity uniqueness excludes epoch; categories have both PK and snapshot/category uniqueness. FK checking and uniqueness can introduce wait edges before a later NOWAIT request.

Specific conditional remedies: owner-state preparation gate, output relation gates, complete existing-child plus parent insertion protection, and explicit nonwaiting acquisition. Neither an advisory lock among Health callers, UUID generation nor a positive timeout proves coverage.

Unresolved: complete transitive trigger/cascade graph and exact combined acquisition sequence, all qualified schema/constraint assumptions, and accepted issuer roster. This document explicitly does **not** claim exhaustive runtime coverage or a complete proved graph. No stale-persistence invariant is certified while these edges remain open.

The absence of runtime experiments is not itself a reason to reject a design proof. The reason for B is that the isolated gate arguments have not established one complete no-uncovered-edge sequence for all declared writers and Health's own access/source/output work. Known plain-SELECT scope triggers and the nonquerying Health immutability trigger are not counted as fictitious tuple-lock blockers. Nor is a declared invoice unique index treated as a Health wait merely because Health reads maintenance records.

No implementation authorization. No timestamp/terminal/identity redesign. Health 9.0.0, exact T, Option B, history/epochs, STORED/LIVE_ONLY, AI boundary and G11/G49 remain unchanged.

## Accounting

Only six requested Markdown documents added under `lock-proof-final/`. Code/test/schema/migration changes, tests run, database connections, SQL execution, provider access, provisioning, application/Health/population/catalog execution, commits and Main apply: **zero**. SQL text was read as source, never executed. Earlier documents and memory/profile were not edited.

Documentary verification confirmed the exact six filenames, seven decision answers, final decision and whitespace. All **2,675** pre-existing inventoried files remain SHA256-identical and HEAD is unchanged. These are file-integrity checks, not runtime lock proof.

```text
Health V9 = OPEN
Freshness defect = OPEN
Population = STOPPED
Catalog = NOT STARTED
Final adversarial = NOT STARTED
H5 = NOT STARTED
Provider selection = NOT FINAL
Provisioning = NOT AUTHORIZED
```

LOCK PROOF INSUFFICIENT — MORE DESIGN REQUIRED
