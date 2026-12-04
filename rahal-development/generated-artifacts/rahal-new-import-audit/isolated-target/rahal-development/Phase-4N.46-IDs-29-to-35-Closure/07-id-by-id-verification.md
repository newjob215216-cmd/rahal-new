# ID-by-ID verification

| ID | Cells | Assertions | Positive | Negative | False evidence | Missing | Status |
|---|---:|---:|---:|---:|---:|---:|---|
| 29 | 192 | 520 | 227 | 41 | 252 | 0 | CLOSED |
| 30 | 104 | 214 | 114 | 3 | 97 | 0 | CLOSED |
| 31 | 191 | 504 | 211 | 41 | 252 | 0 | CLOSED |
| 32 | 196 | 524 | 231 | 41 | 252 | 0 | CLOSED |
| 33 | 213 | 702 | 228 | 34 | 440 | 0 | CLOSED |
| 34 | 213 | 702 | 229 | 33 | 440 | 0 | CLOSED |
| 35 | 213 | 702 | 229 | 33 | 440 | 0 | CLOSED |

Source requirements are in Report 02, exact source mappings in Report 03, and previously missing/new cells in Report 05.

| ID | Input/field/state/composition coverage | Receipt/reservation/generated/response coverage |
|---|---|---|
| 29 | SAVE inputs, full ride/session/motorcycle fields, six states, mileage and late-failure composition | Claim/response transitions, generated SQL time, full wire fields; reservation not applicable; Y forbidden |
| 30 | Finalizer and 11 subsequent command outcomes, audit/session fields, saved-row conflict and restore ordering | Finalizer receipt absent, command receipt coupled, audit conflict and generated audit/time captures |
| 31 | Full ride/session codecs, metadata, microsecond ordering/equality and numeric representations | Persistence/response values independently checked; SQL default capture kept separate from event instants |
| 32 | Envelope/time/authority guard order, raw-body mismatch, no prior receipt and historical replay | Owner/operation key, original response, no fresh effects or epoch key; confirmed fixture rollback distinct from unknown termination |
| 33 | Exact catalog/default and explicit parent fields; generated and supplied private identity | Public/private/parent relationships, full response and wire fields; existing return suppresses creation effects |
| 34 | Bounded reservation conflict, public collision, insertion, existing-before/after, exhaustion | Reservation fields, parent Y/publication/result coupling, generated captures; exhaustion cannot become success |
| 35 | Full ownership defaults, table absence and conflict, parent/reservation composition | Generated ownership identity/time linked to created parent; no ownership write for existing-parent return |

Negative and false-evidence totals above are executed candidate evaluations, not counts of unique business scenarios. All seven IDs use independent expected rows and full boundary comparisons.

`evidence/continuation/adjudicated-runs.json` records **17 commands, all exit 0**: six selected retained regressions, combined gate, controls, isolation, source binding and seven per-ID gates. Earlier continuation logs remain separately preserved.

Retained results: reservation 12 checks; catalog 17; garage 10; generated values 10; Phase 4N.45 gate 1327 cells/24016 assertions; its isolation 11 checks. These are not counted as new coverage and do not reopen previous IDs.

New combined execution: **1322 cells/3868 assertions**. Per-ID reruns and control/isolation nested executions overlap; their counts are not summed into this total.
