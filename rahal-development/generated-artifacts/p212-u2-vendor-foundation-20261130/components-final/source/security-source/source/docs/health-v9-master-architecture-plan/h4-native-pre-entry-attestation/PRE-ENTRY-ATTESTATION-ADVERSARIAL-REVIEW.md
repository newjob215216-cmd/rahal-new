# Pre-entry attestation — conceptual adversarial review

**Conceptual review only. No native tests, commands, connections or credential inspection.**

**NO NATIVE ACQUISITION IS AUTHORIZED BY THIS DOCUMENT.**

The companion design specifies controls; this review does not claim those controls are implemented or evidenced. All actual target/operator attestations remain missing.

| Attack | Counterexample | Required pre-entry evidence/control | Residual uncertainty and disposition |
|---|---|---|---|
| A Stale instance? | A genuine earlier receipt describes a replaced/restored database bearing the same name | Instance/resource identity, restore lineage, interval and invalidation evidence; later authorized binding verification | Name/hash of old receipt cannot establish current instance. BLOCKED without association |
| B Unexpected DATABASE_URL? | Environment variable overrides the documented endpoint | Fixed reviewed target binding, no variable-based target discovery/fallback; separately managed credential reference without values | Variable presence is not identity. No environment inspection here |
| C Superuser “read-only”? | Privileged principal changes session flag or invokes a privileged function | Effective role/membership/ownership/capability evidence; reject superuser/owner/write-capable principal, constrain functions and process paths | A SELECT-only intention or transaction flag is insufficient. BLOCKED |
| D External migrations? | Migration worker changes objects after attestation | Migration/administrative actor inventory, approved observation interval, drift detection and immediate abort | Collector read-only does not make the target immutable. Missing exclusion/consistency blocks dependent conclusions |
| E Concurrent row writer? | Root/state/epoch changes between denominator queries | Explicit actor scope and accepted observation consistency; complete denominator/exclusions, no quiet-window inference | No concurrency testing authorized; missing consistency blocks R2 |
| F Hidden provider maintenance? | Provider routing/restore/maintenance changes effective target or availability | Provider/operator scope evidence and documented visibility limitations; binding checks and stop on ambiguity | No universal maintenance exclusion invented. Unknowns remain where material |
| G Wrong installed release? | Workspace candidate hash is genuine but a different build runs | Independent running artifact/storage link, source/candidate/build association and old-release inventory | Candidate source alone never establishes installed authority |
| H Proxy routes elsewhere? | TLS-valid proxy serves a different database/replica | Proxy/routing/resource identity evidence; fixed target; separately authorized binding verification before substantive queries | Transport authenticity alone does not identify backend. No silent redirect/failover accepted |
| I Read helper writes? | Access reconciliation or GET Health inserts state/snapshots | Standalone collector, reviewed import/query/function dependencies; no app endpoints/helpers | Source review alone is not startup-runtime proof. Independent launch evidence required |
| J Genuine evidence, wrong environment? | Correct metadata from a disposable clone is labelled deployment evidence | Every artifact binds environment/database/instance/source/time and authenticated provenance | Hash integrity is not applicability. Reject mismatched or unlinked receipt |
| K No writers observed = absent? | Sampled logs miss idle-capable cron/admin/external actor | Per-class KNOWN QUIESCENT / NOT OBSERVED / UNKNOWN inventory with completeness limitations | No absence conclusion from silence; roster remains blocked |
| L Collector indirectly starts writer? | Driver hook/import/provider command boots migrations or worker | Exact launch/dependency/capability review plus independent mechanism/hook evidence; no startup rehearsal under this plan | Missing hook/runtime proof blocks start, not merely first SQL |

## Additional failure modes

- **Circular attestation:** requiring first-query results before permission to make that query encourages unauthorized probing. The design instead requires independently supplied legitimate pre-entry records, then separate authorization for minimal binding verification. If no records exist, obtaining them needs separate authorization; the collector cannot self-authorize.
- **Stale permissions:** an old role grant listing omits changed memberships/default privileges/security-definer access. Effective privilege evidence must share the relevant target/window and invalidate on change. No negative write probe is authorized.
- **Hidden rows:** row-level visibility creates a clean-looking R2 denominator. Privilege/read visibility and explicit unknown groups must be recorded; privileged access is not silently substituted to resolve missing visibility.
- **Read-only syntax escape:** a SELECT invokes an external or mutating function. Role and executable/query/function allowlists must close the path; a username, SQL prefix check or session flag is not proof.
- **Truncation masquerading as boundedness:** result caps omit problematic rows or issuers. Bounds require completeness-aware collection or explicit BLOCKED/incomplete results, not a reduced denominator.
- **Manifest auto-repair:** collector accepts new endpoint/schema/hash after mismatch. The approved manifest cannot be rewritten to match discovered state; stop and return to review.
- **Approval mistaken for fact:** owner approval cannot prove schema, privileges, actor completeness or runtime startup. Evidence and authorization remain separate requirements.

## Adjudication

The designed contract describes a legitimate conditional route to eligibility without weakening entry safety or inventing a gateway, provider or production binding. It does **not** establish an available safe collector today. All actual R1/R2/R4 entry remains BLOCKED until the exact evidence package is supplied and reviewed.

No numerical timeout/TTL, provider guarantee, new authorization model or protection architecture is selected. No controlled mutation or qualification is authorized to fill an attestation gap.
