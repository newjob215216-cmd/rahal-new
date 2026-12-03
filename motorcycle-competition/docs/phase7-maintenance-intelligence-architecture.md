# Phase 7 maintenance intelligence architecture

Phase 7 adds a server-authoritative, deterministic maintenance calculation
layer. Manufacturer maintenance rules remain `manufacturer_facts.value_json`
records (`fact_type` beginning with `maintenance_`). A rule is a strict
`{schemaVersion: 1, kind: "maintenance_rule", ruleKey}` object containing the item,
action, interval semantics, reset policy, service group, break-in/one-time
flags, and optional evidenced severe-use adjustment. Invalid values are
ignored (fail closed), and calculations retain fact, source, source-version,
source-chunk, applicability, and verification metadata.

`calculateMaintenance` is pure and takes an explicit `asOf` date. It uses
integer mileage arithmetic, calendar-safe month addition, exact seven
dimension applicability, stable `ruleKey` source-version ordering, append-only
completion history, OR-earliest semantics, completion/theoretical reset policy,
and explicitly configured warning thresholds. Theoretical recurrence requires
stored due-occurrence metadata after the first completion and fails closed when
that metadata is absent or corrupt. There is no implicit motorcycle
creation-date or 30-day warning. Variant/market/language omitted by the client
means exact UNKNOWN evidence; partial triples are rejected and engine size
remains required. Open or acknowledged manufacturer conflicts return
`CONFLICTING_EVIDENCE` only after exact applicability and active
source/version filtering. Independent source lineages are compared semantically
after source-local version selection; disagreement returns safe discrepancy
evidence containing both fact/source/version references, even without a
persisted conflict row. `nextMaintenance` first orders by status and warning
band, then nearest same-basis condition; incomparable mileage/time conditions
use a deterministic tie-break without inventing a km/day conversion, and each
item exposes `nextBy` (`MILEAGE`, `TIME`, or `EITHER`).
Recurring completion-reset events use bounded (occurrence 1 through 999999)
occurrence-unique event keys.
The next sequence is the maximum valid numeric occurrence for the stable
`ruleKey`, independent of completion-date ordering; its completion row supplies
the reset mileage/date anchor. Duplicate or malformed occurrence metadata fails
closed. Legacy keys map once to occurrence 1 without recursively embedding the
legacy key. Early completion therefore cannot reuse a numeric due mileage/date.
The engine exports one comparator used for overview and scoped upcoming/due
responses, so filtering cannot change presentation order.
Calculation loads do not materialize unbounded completion history: one indexed
rule-summary query returns occurrence cardinalities, ambiguity flags, and the
single needed anchor per applicable rule, while the separate history response
remains capped at 500 rows. Multiple legacy rows are sequenced by
completed-at/ID order in SQL; malformed numeric suffixes and collision/gap
ambiguity fail closed. Migration 0009 supplies the motorcycle/rule history
index.
Each calculated item also exposes the canonical, sorted and bounded
`supportedSevereUseConditions` from its validated manufacturer rule. Invalid
condition keys (including camelCase or corrupt values) invalidate that fact
rather than leaking arbitrary client-controlled strings; the field is
informational and does not grant clients authority over intervals.

Authenticated maintenance routes resolve the owned motorcycle and mileage
server-side. Completion uses a PostgreSQL transaction, an
owner/motorcycle/action/request-bound sync operation receipt for idempotency,
row locking, stale event
identity checks, expected motorcycle revision/state-token checks, append-only
`maintenance_records`, sync changes, and deterministic calculation metadata
captured from one transaction timestamp. Client status, interval, source,
verification, and provenance values are not accepted. Phase 7 completion
records are immutable through legacy garage and generic sync mutation paths,
while legacy pre-Phase 7 records retain CRUD compatibility.

Migrations `0007_wild_apocalypse` and `0008_clammy_silver_samurai` add nullable
completion linkage, stable rule-key, and calculation metadata columns plus
indexes. Existing schedules and records are preserved. No development or
production migration was applied by this change.