# ID-by-ID verification

Original evidence remains under `evidence/`; it correctly records BLOCKED. Final continuation commands and process exits are in `evidence/continuation/adjudicated-runs.json`, with per-cell results in `adjudicated-gate.json`. The separate per-ID logs execute each full ID inventory independently.

| ID | Required / executed | Missing | Assertions | Positive | Negative | False evidence | Final status |
|---|---:|---:|---:|---:|---:|---:|---|
| 22 | 213 / 213 | 0 | 4320 | 211 | 3341 | 768 | CLOSED |
| 23 | 128 / 128 | 0 | 1935 | 133 | 1378 | 424 | CLOSED |
| 24 | 220 / 220 | 0 | 4421 | 230 | 3521 | 670 | CLOSED |
| 25 | 166 / 166 | 0 | 2681 | 168 | 2005 | 508 | CLOSED |
| 26 | 222 / 222 | 0 | 4788 | 242 | 3823 | 723 | CLOSED |
| 27 | 189 / 189 | 0 | 2761 | 200 | 2056 | 505 | CLOSED |
| 28 | 189 / 189 | 0 | 3110 | 200 | 2368 | 542 | CLOSED |

The combined gate executes 1327 cells and 24016 manifest assertions. Vector counts are candidate evaluations, not unique business scenarios; equal canonical mutations count as positive, not fabricated negative cases.

| Verification scope | Checks | Assertions |
|---|---:|---:|
| Manifest/state subset | 139 | 139 |
| Field/source/optional-input subset | 946 | 19282 |
| Authority/identity subset | 42 | 42 |
| Dimension separation subset | 63 | 63 |
| Generated-value subset | 58 | 479 |
| Oracle independence subset | 7 | 21 |
| Full combined gate | 1327 | 24016 |

These scopes and the seven per-ID runs overlap. Their counts are not summed into a fictional combined run. Control outer assertions and nested executions are separately identified in their raw runner summaries. Isolation checks the static fixture import graph and actual loaded cache without hooks.

Final controls: 78 outer assertions and 240111 nested manifest assertions; each broken matrix is rejected and each restored ID is CLOSED. Final isolation: 11 top-level checks and a separate 24016-assertion nested execution. A supplemental full-boundary check executes eight lowercase-command/historical-timestamp assertions after command normalization was corrected; it is not included in the 1327-cell total.

| ID | Generated-value coverage | Persisted-field coverage | Response coverage | State cells | Oracle independence |
|---|---|---|---|---:|---|
| 22 | Audit ID/time, cursor/time, receipt time | Session/audit/Y/event dimensions checked | Tombstone, session, motorcycle, wire/receipt separation | 6 | Independent expected rows; alias rejection |
| 23 | Current acknowledgement times and receipt time; no fresh publication | Empty ride/Y effects enforced | Tombstone acknowledgement and compatible sessions | 6 | Independent expected rows; alias rejection |
| 24 | Cursor, publication/Y/receipt clocks | Full ride fields, event, Y and publication | Persisted ride and decorated response | 6 | Independent expected rows; alias rejection |
| 25 | Receipt time; original Trash deadline retained | Empty write sets and persisted row retained | Full original saved row | 6 | Independent expected rows; alias rejection |
| 26 | Cursor and publication/receipt clocks | Full restored ride, event removal, Y | Full restored response; missing-return error | 6 | Independent expected rows; alias rejection |
| 27 | Defaults and server STOP time; receipt capture | Full session fields and numeric encoding | Session response and no official Ride | 24 | Independent expected rows; alias rejection |
| 28 | Overlay/finalizer times, audit identity/time | Session/audit fields and forbidden Ride effects | Command responses; finalizer receipt absent | 18 | Independent expected rows; alias rejection |

For each ID, source requirements are transcribed in Report 02 and mapped in Report 03; literal field/state/capture coverage is exported in the matrix. Negative, false-evidence, generated-value, persisted-field, response, state, and oracle checks execute through the intended manifest boundary. All mandatory cells execute; no remaining cell is reported missing.

All 55 retained regression commands are reproduced. The final index selects 72 completed commands, all with exit code zero: the 55 regressions, six named subsets, full gate, controls, isolation, seven per-ID gates, and supplemental command normalization. Intermediate continuation logs remain preserved. Historical BLOCKED text from older regression runners is retained as historical scope, not reinterpreted as closure. No native/database/HTTP checks run.
