# Executor acceptance-family feasibility

Sources: K1-02 C/D/F/G/H/I; IC-01/03/04/06/09 and acceptance table; Phase 4N.8 report 04.

| Family | Current qualification | Exact missing evidence | Feasibility and prerequisite |
|---|---|---|---|
| Lost ROLLBACK ACK | Not qualified for this command | Actual rollback completion withheld/lost, caller stops with no final; independent backend truth and old-client disposition | FEASIBLE WITH FIXTURE-ONLY EXTENSION using existing command-aware control capability, not a new product hook; new explicit case/authorization required |
| Failed BEGIN | Not qualified as complete family | Whether command reached server, no callback admission, original lease/backend accounting for known failure and lost ACK | FEASIBLE WITH FIXTURE-ONLY EXTENSION for supported native loss boundary; exact known-failure applicability still needs evidence |
| Setup/capability failure | Source guard established; native failure family not qualified | Real supported setup/capability failure after checkout and safe terminal disposition; synthetic absent method is not native proof | OWNER DECISION REQUIRED for genuine applicability/evidence boundary; do not patch the production client or downgrade to a mock PASS |
| COMMIT carrying ROLLBACK tag | Not qualified | Genuine server-generated mismatched terminal command, actual executor rejection, no success/retry and safe disposition | FEASIBLE WITH FIXTURE-ONLY EXTENSION for a separately approved real aborted-transaction control; no forged server ACK, not already implemented |
| Late completion | Partially qualified | COMMIT hold/release proves no early completion; does not prove command-specific rollback/final continuation or indefinite-live loss | FEASIBLE WITH FIXTURE-ONLY EXTENSION for finite supported boundaries; indefinite silence remains NOT CURRENTLY FEASIBLE as finite terminal proof |
| Release-boundary accounting | UNKNOWN in R1; no positive ownership closure | Authoritative safe handoff/removal at exact fault boundary; unsupported post-removal synchronous boundary unproved | NOT CURRENTLY FEASIBLE for positive R1 closure, report 02; unsupported boundary requires owner decision |

COMMIT loss cannot substitute for ROLLBACK loss. A terminal rollback's backend truth must remain separate from lost caller acknowledgement and probe continuation eligibility.

Known native F1 removal and exact queryable rollback-failure K-POOL behavior stay closed within scope. They are prerequisites/reusable components, not a blanket proof of every failure.

IC-06 introduces no timeout. Configured supported timeout is conditional under K1-02 F and requires an applicability record before any timeout case. A finite observation interval can prove retained ownership during that interval, not eventual termination of an indefinitely silent connection.

No case, SQL choreography or implementation is supplied here. Proposed feasible extensions still require exact authorization, native proof and independent adjudication before accepting PASS.
