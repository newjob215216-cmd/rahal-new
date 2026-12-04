# F2 owner-scope analysis

F2 requires this same-invocation order:

```text
real lease and active error ownership
→ executor completes expected BEGIN/T acknowledgement
→ genuine fatal client event observed
→ admission guard prevents callback execution
→ terminal knowledge and client/backend disposition independently established
```

BEGIN frames are not executor acknowledgement. PostgreSQL transaction state is not JavaScript admission state. Zero callback calls alone may indicate pre-ACK failure. A replacement backend alone does not establish old-client safety.

At transactionDisposition.ts:152–158, awaited acknowledgement precedes requireLive and synchronous callback admission. Existing public fixtures do not expose the required internal continuation interval.

| Candidate | Classification | Fact exposed / remaining gap | Semantic boundary |
|---|---|---|---|
| Existing source, protocol and native observer correlation | FEASIBLE WITHOUT SCOPE CHANGE | Guard exists; public command/native outcomes known | Cannot establish exact F2 interval |
| Passive PostgreSQL diagnostics/state alone | NOT SUFFICIENT | Server ACK, PID, transaction and waits | Cannot directly observe executor acknowledgement/admission, regardless of log detail |
| Additional fixture-side protocol/event correlation | FIXTURE-ONLY | Better public command/client correlation | No supported barrier at executor interval; does not close F2 alone |
| Passive internal event records at acknowledgement completion, fatal handler and admission decision | OBSERVABILITY-ONLY PRODUCTION SCOPE CHANGE | Could expose causal order and identifiers when events genuinely occur | Design candidate only; no awaits, externally invoked handlers, new guards, SQL or altered errors. No guarantee that exact schedule occurs |
| Synchronous public diagnostic event with arbitrary subscribers | OWNER DECISION REQUIRED | Could publish boundary records | Subscribers can throw/re-enter; “diagnostic” does not prove semantic neutrality |
| Test-only barrier that awaits an external signal between ACK and admission | PRODUCTION SEMANTIC CHANGE | Creates controllable scheduling opportunity | Adds an execution yield and changes the tested path; not evidence of unchanged native timing |
| Hook inside callback body | NOT SUFFICIENT | Callback entry already happened | Too late to prove forbidden admission |
| Native loss after relay forwarding | NOT SUFFICIENT | Genuine loss after wire delivery | Does not establish after executor acknowledgement; race is not proof |
| Broader observation-boundary review | OWNER DECISION REQUIRED | May determine whether passive record points suffice without new scheduling | No feasibility guarantee or implementation authorization |

No mechanism is selected. The smallest *candidate* production observation scope is limited records at the existing three relevant boundaries with immutable invocation/client correlation. Source review would have to establish that these records cannot affect control flow, error handling or ownership. Even then, native qualification must actually establish the interval without timing assumptions or retry.

Passive recording is needed for potential evidence, not established as needed for product correctness. If a proposal needs a yielding hook to manufacture the interval, it is no longer observability-only and cannot silently substitute for the frozen F2 requirement.
