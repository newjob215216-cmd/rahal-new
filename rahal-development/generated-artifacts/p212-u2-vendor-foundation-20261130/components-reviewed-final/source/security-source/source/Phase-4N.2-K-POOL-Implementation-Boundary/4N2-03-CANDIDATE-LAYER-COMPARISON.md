PLAN / SCOPE FREEZE · READ-ONLY · NO IMPLEMENTATION · NO QUALIFICATION

# Candidate-layer comparison

The matrix evaluates **possible corrected designs**, not existing production safety. “Conditional” always means the declared supported API contract plus later qualification, never an observed PASS.

| Required classification | A: existing three-route boundary | B: corrected Drizzle wrapper | C: pg-pool alone | D: pg driver alone | E: targeted shared-DB executor | F: instrumentation |
|---|---|---|---|---|---|---|
| Observe required failure? | Receives error after release; too late | Yes, before release | Sees supplied release reason and client; lacks command intent unless more machinery added | Sees protocol errors/status, not D1 intent | Yes, owns command and lease | Can observe/inject evidence only |
| Guarantee non-reuse? | No for proven model | Conditional with error release and BEGIN guard | Not from existing plain release; state-only check can be stale | Not with existing driver alone | Conditional: unsafe path only destroys/removes; never normal release | No production guarantee |
| Distinguish rollback from callback failure? | Private identity distinguishes route continuation, not disposition phase | Yes with explicit phases | Not without caller context or transaction tracking | Protocol context, not arbitrary callback exception | Yes with separate callback/rollback outcomes | Can classify evidence, cannot enforce |
| Preserve normal transaction behavior? | Yes but unsafe path remains | Yes if complete correction | Broad impact, phase information still needed | Broad protocol impact | Yes, same SQL/order/mapping through bound adapter | Production unchanged |
| Preserve D1 semantics? | Already source-reviewed | Possible; route choreography unchanged | Cannot own full D1 contract alone | Cannot own full D1 contract alone | Yes, explicit five bindings and frozen callbacks | Cannot implement semantics |
| Prevent unsafe final continuation? | Caller stops in proven case, but shared reuse fails | Conditional phase/error precedence | Does not own route continuation | Does not own route continuation | Yes, private abort only after clean rollback AND disposition | No |
| Outside approved prior scope? | No changes if unchanged; raw lease logic would expand scope | Yes, vendor transaction layer | Yes, shared pool/vendor | Yes, driver/vendor | Yes, exactly two additional production files plus five existing bindings | New qualification requires separate authority; not remediation |
| Portable? | Existing code portable, invariant fails | On supported patched ORM/pg stack | On declared pool contract | On declared driver contract | PostgreSQL/pg based; no platform dependence | Evidence only, if actual stack preserved |
| Undocumented vendor dependence? | Already depends on unsafe wrapper behavior | Requires maintained vendor implementation/patch contract | Inferring pending state via private flags is unacceptable | Private protocol hooks unacceptable as app API | Public APIs plus pinned/source-audited completion semantics; explicit version contract, no private state fallback | Must label native versus modeled observations |
| Production-safe now? | No for the proven fault | Not implemented/qualified | No standalone solution demonstrated | No standalone solution demonstrated | Not implemented/qualified; selected minimum enforceable authority | No remediation |

## Why E rather than B

The wrapper is a valid authority location, but editing installed Drizzle is not a reproducible app change: it entails a maintained patch/fork, packaging and wider transaction impact. The application can instead own one lease using the existing exported pool. DD:50–76 constructs Drizzle on an explicitly supplied client without creating a second pool. This confines adoption to the five D1 producers.

## Why C/D changes are not established necessary

P:392–397 already removes on error-bearing release. G:730–732 exposes `getTransactionStatus()`. G:368–390 and Q:136–149 establish the relevant successful-query completion sequence in the installed implementation. No private-field assignment, monkey patch or pool-wide reset is needed to distinguish “we proved idle” from “we did not.”

That conclusion is bounded. A supported failure that defeats error-bearing removal/accounting requires a new lower-layer decision; it must not be hidden by a broad try/catch. The executor cannot prove correctness against arbitrary vendor code corruption or forged successful protocol messages.

## Smallest safe engineering scope

E adds only transaction lifecycle authority. It does not add business orchestration, retries, global locks or schema. Its file count is larger than a one-line vendor patch but its responsibility and adoption scope are smaller and explicit. Qualification instrumentation is separate and never a production fallback.
