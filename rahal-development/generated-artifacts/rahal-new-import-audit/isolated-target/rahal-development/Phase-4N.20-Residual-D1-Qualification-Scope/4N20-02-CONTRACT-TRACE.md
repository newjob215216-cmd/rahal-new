# D1 contract trace

References resolve through report 01. Quotations below are operative statements, not new requirements.

| Obligation / kind | Origin and exact statement | Closure role and existing evidence |
|---|---|---|
| Terminal proof / implementation and evidence | IC-03, lines 21–23: “Require expected BEGIN/T before invocation”; “A rejected/ambiguous COMMIT is terminal” | Mandatory behavior. Known COMMIT and ambiguity-preservation proved in scoped cases; no requirement to turn lost ACK into known success |
| Disposition / implementation and native accounting | IC-04, lines 27–29: “Set a local release-attempted latch before invoking the method”; “Any release exception is terminal infrastructure failure” | Mandatory. Source latch and one public exception evidenced; safe handoff/removal for R1 not established |
| Independent outcome domains / implementation | IC-05, lines 33–35: “Represent execution phase, known outcome, and disposition independently”; “Do not export a ‘cleaned up’ result for the last two states” | Mandatory. Existing UNKNOWN outcomes satisfy this representation requirement, not every disposition-closure obligation |
| Unresolved ownership / closure stop | IC-09, lines 53–55: “Do not ... label DISPOSITION_UNCONFIRMED as acceptable qualification”; “Gate closure remains withheld” | Mandatory blocker; existing R1 cannot close it |
| F2 / native adversarial qualification | F2 correction documents post-acknowledgement requireLive; 4N.8 report 03: “executor has acknowledged BEGIN, then observes a fatal event, then reaches callback admission without running the callback” | Mandatory residual native gate under 4N.8 report 08; source correction is not native proof |
| PI / qualification cases | K1-03 normative basis: “Every row below is an acceptance requirement, not an executed proof”; K1-06 §1 adds PI-01–10 to original gate §5 | Mandatory applicable matrix; no PI execution exists |
| Five callbacks / functional and native evidence | K1-03 lines 45,49: “one cannot substitute for the other”; “Exercise the applicable PI outcomes for each actual claim form” | Mandatory actual callback coverage plus appropriately labeled primitive coverage, not SELECT controls |
| Broader acceptance families / qualification evidence | IC required-evidence table: “Failed BEGIN/setup/capability”; “Commit ambiguity / COMMIT with ROLLBACK tag”; “Release exceptions before/after disposition” | Narrow N10 results do not prove every family; applicability and evidence coverage must be reconciled before closure |
| Runtime prerequisites / evidence | DG §5: “Effective owner/op unique constraint, users FK, actual isolation and node-postgres/Drizzle version” | Mandatory for target environment. Private executor evidence does not certify all domain constraints |
| Activation drain / operational evidence | DG §4: “Activation is permitted only after admission to every old implementation ... has been disabled” and old contexts/transactions definitively ended | G6 before activation, not permission to deploy after G5 alone |
| Production activation / authorization | DG §1 G7: “Separate activation approval after required source, qualification and drain gates” | Separate mandatory activation gate |

K1-06 §1 expressly preserves original route, lifecycle, privacy, constraint, wrapper and activation rows. Executor-only qualification cannot replace them.

Changing any mandatory obligation, substituting source-only evidence for a required native property, or allowing unresolved ownership at closure is **OWNER DECISION REQUIRED** and requires an explicit contract/scope decision. This report makes none. DG §6 additionally forbids using semantic exceptions to cure listed contract failures.

Existing evidence can satisfy only its own proven properties. A scope decision must not manufacture historical caller knowledge or erase an actual counterexample.
