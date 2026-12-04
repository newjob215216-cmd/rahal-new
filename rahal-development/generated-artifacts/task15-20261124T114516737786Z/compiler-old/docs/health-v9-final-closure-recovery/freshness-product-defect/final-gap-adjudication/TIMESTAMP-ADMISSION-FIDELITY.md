# Gap A — active timestamp admission fidelity

**TIMESTAMP FIDELITY = OPEN.** Source analysis only; no timestamp experiment or database access.

## Source anchors

H = `artifacts/api-server/src/routes/healthIntelligence.ts`; M = `artifacts/api-server/src/routes/maintenance.ts`; ME = `artifacts/api-server/src/lib/maintenanceEngine.ts`; S = `artifacts/api-server/src/lib/canonicalHealthIdentitySchema.ts`.

Installed dependency source: `node_modules/.pnpm/drizzle-orm@0.45.2_@types+pg@8.20.0_pg@8.22.0/node_modules/drizzle-orm/`. Its `node-postgres/session.js:20–92` installs identity parsers for PostgreSQL TIMESTAMP/TIMESTAMPTZ/DATE in raw query configurations. Its `pg-core/columns/timestamp.js:30–35` maps typed-column values through `new Date(...)`. These are **different paths**. `lib/db/src/index.ts:14` constructs the pool; no active Health phase sets a timestamp display profile.

Types below are declared by `lib/db/src/schema/rahal.ts` (ownership around 208, maintenance 770, snapshots 1605–1608) and corresponding migration source. No deployed schema/settings are attested.

## Timestamp ledger

| Boundary/value | PostgreSQL source/type; returned/application type | Parsing, precision, zone and equality | Identity, serialization/storage and C* |
|---|---|---|---|
| Exact T0 / `asOf` | Server `new Date()`, H:174; no database source | JS epoch milliseconds, ISO UTC via calculator; exact original instant retained, not database `now()` | Numerical time; exact result calculatedAt. Not a new Option B identity member. Must reuse original T for C*, never a new clock reading |
| UTC bucket | H:143,159 derives floor(T/900000) | Integer millisecond floor to 15 minutes, ISO UTC | Included identity; does not permit changing exact T or stored calculatedAt |
| Ownership start | `motorcycle_ownerships.started_at`, timestamptz; H:85–90 raw `execute` returns string under installed Drizzle | No route Date conversion; server-rendered zone/precision retained. PostgreSQL can retain six fractional digits, JS Date only three | Active JSON fingerprint includes string. Insert into snapshot ownership_started_at reparses string to timestamptz. Adopted Option B must preserve proven raw-path identity, not force Date as S:72 currently requires |
| Direct maintenance history completion | `maintenance_records.completed_at`, timestamptz; M:135–142 raw string | Number conversion affects mileage only; timestamp passed through. Display history and calculation aggregate are distinct | Display rows are not a substitute for aggregate anchors; direct service branch below contributes identity |
| Direct service recordedAt | Same completed_at, H:115–120; raw string | Calculator may parse for age; representation retained in safeEvidence. Microsecond differences can collapse in numerical Date arithmetic yet remain canonical distinctions | H:156 fingerprints raw string. S:89 accepts decoded/captured forms but does not establish raw-query producer fidelity. C* must use same proven path without truncation |
| Numeric/legacy aggregate anchor completedAt | Same SQL timestamptz inside `jsonb_build_object`, M:180–200; JSON timestamp string | PostgreSQL JSON representation, not necessarily raw query spelling. JS JSON parse/stringify preserves string contents; ME parses for dates/order | Included maintenance history/lastCompletion and completion evidence. Preserve JSON origin separately; same instant with different approved source representation is not automatically identical bytes |
| Synthetic malformed-summary completion | M:192–195 `new Date(0).toISOString()`; no source timestamptz | Exact epoch ISO milliseconds; distinguish generated sentinel from service evidence | Reconstruct exactly under identical summary selection. Do not reinterpret as verified historic work |
| Theoretical anchor dueDate | `maintenance_records.calculation_metadata` JSONB string at interval.dueDate | ME:320–340 may parse it; admitted schema demands approved source grammar and dependency proof. Null/absent/excluded/value remain distinct | Retained Option B admitted anchor; no arbitrary timezone normalization. C* repeats dependency admission, not full opaque metadata hashing |
| Manufacturer anchorDate | `manufacturer_facts.value_json.interval.anchorDate`, JSONB source | ME:328–340 parses then adds months according to existing engine | Indirect via maintenance result, not a newly added root identity timestamp. Raw rule changes can affect derived state; same T/context required |
| Derived dueDate | ME:337–364, in-memory Date then ISO string | Frozen arithmetic; millisecond UTC ISO. Original microseconds already absent from Date arithmetic, not permission to erase raw canonical source precision | Included derived item; exact producer ISO requirement S:29–32 |
| Maintenance asOf | ME:214 original T ISO | Milliseconds UTC | Explicitly excluded from active fingerprint H:155; Option B uses bucket and separate exact-T binding. Do not add it back |
| History created_at | `motorcycle_history_events.created_at`, timestamptz; H:125–130 SQL ordering only | PostgreSQL full precision determines selection/order; not returned to JS | Only ordered event types enter identity. No extra timestamp field. C* must preserve predicate/order including correction anti-join |
| Fact/source creation/update timestamps | Not timestamp inputs in M's selection; version_number/order/activation are used | Do not substitute updated_at for content equivalence | Not identity merely because rows possess timestamps |
| Motorcycle created_at | M:64 raw string; loaded but not used as numerical date in H | No Health normalization | Not an independent canonical member; do not invent one |
| Snapshot calculated_at / ownership_started_at | `health_snapshots`, timestamptz; H:197–198 writes result ISO / raw ownership start | PostgreSQL stores instants, not original source spelling; result T already millisecond precision | `persisted` H:167–171 raw selects; DTO H:55–68 returns calculated_at unchanged. A lookup string can have different formatting from original ISO even for same instant; compare exact T semantically with admitted precision where required, not arbitrary string equality |
| Category timestamps | Category DTO H:69–76 exposes no timestamp; lookup orders category_id | No additional timing authority | No timestamp should be added to category identity |
| Access expiry / current authorization time | `billing_subscriptions.current_period_ends_at`, timestamptz (`rahal.ts:1463`); `garageAccess.ts:46–54` typed select then `new Date(value) > now` | ORM Date mapping, milliseconds; default now is server Date. Entitlement query at 35–44 uses status/quantity, not an expiry timestamp | Separate current-access predicate, not fixed-T identity. Same T must not freeze subscription authorization |
| Access ordering/deletion time | `motorcycles.created_at,deleted_at`, timestamptz; `garageAccess.ts:64–78` SQL created_at/ID ordering and deleted_at-null filter | SQL order uses database precision; existence of deletion rather than its lexical timestamp controls access | No new identity timestamp. Earlier created_at can change classification assignment across all owner's bikes. Current access must be re-evaluated |
| Purge eligibility time | `motorcycles.purge_at`, timestamptz; `routes/garage.ts:156–168` compares with SQL now() | Database transaction clock, not numerical T; used by independent deletion writer | Not canonical; its writer must be protected against. Do not equate DB now() with calculation or delivery time |
| COMMIT acknowledgement / delivery time | Protocol/client event, not a source database timestamp | No authoritative timestamp generated by active Health for ACK; response time is not authorization | Never add client delivery time or transaction clock to Option B identity |

## Active sequence and exact unresolved seam

H:174 loads at T0 → ME and Health calculate → legacy JSON hash H:149–160 → H:184 transaction → owner/access/epoch check → snapshot lookup → category lookup → conditional insert/category inserts → Drizzle COMMIT → HTTP DTO.

**Canonical admission and C* reconstruction/comparison are absent from that sequence.** Therefore there is no active exact-equivalence claim to validate. S describes a nonactivated canonical seam, not evidence that the active route invokes it.

Adopted path-specific policy is retained: real decoded-Date producers serialize their already-decoded millisecond value; JSON producers retain approved captured spelling; raw query producers must retain proven raw precision/representation. The review-only executor's Date receipt cannot attest the raw active paths. A matching raw-origin receipt/schema/adapter integration is still required; changing the identity policy is not the remedy.

Drift assessment:

- Driver conversion: raw queries avoid Date precision loss; typed mapping does not. Never silently interchange them.
- Zone/display conversion: raw timestamps and JSON timestamp strings can depend on session settings; no active pair-of-phases session profile is bound. Different strings are not proof of different instants; equal parsed milliseconds are not proof of equal canonical sources.
- Serialization: JSON preserves strings but Date serialization loses submilliseconds already discarded by decoding. Snapshot timestamptz storage does not preserve original lexical spelling.
- Clocks: numerical T is server-authoritative and fixed; DB defaults/order/expiry are separate. New T at final capture is forbidden.
- Separate reads/snapshots: active loads are outside a common protected capture. Representation fidelity alone cannot repair mixed versions.

Narrow remaining work is a producer-bound admission plan covering raw/JSON/decoded origins, exact session representation assumptions, original T and the actual route. Runtime settings remain unattested by this deliberately read-only task. No new identity fields or policy changes are proposed.
