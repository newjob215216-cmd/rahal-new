READ-ONLY DESIGN · NO IMPLEMENTATION · NO RUNTIME QUALIFICATION

# B — D1 REQUIRES EXPLICIT OWNER EXCEPTION

## Adjudication

Engineering design is complete enough to submit one bounded product decision. It is **not implementation-ready or approved**.

The released-probe family can preserve initial historical replay, final unique-claim/domain/response atomicity, mismatch rejection, original prechecks, original privacy observation rules and UNKNOWN stop. It does not inherently contradict those fixed A1 guarantees, so rejection under A1 is not established. But losing an actual provisional reservation, adding raw-ride O, changing late error precedence and allowing clean-account timing to intervene are genuine behavioral changes. Absence of a first-arrival or generation guarantee is not acceptance.

The exact owner approval language is in `D1-4J1-EXCEPTION-DECISION.md`, covering EX01–07 only after a confirmed **new** no-effect probe rollback. EX08/09 preserve hard UNKNOWN/no-retry prohibitions. EX10 cannot be waived: activation must exclude unsafe old/new overlap.

## Exact conditional protocol

Original preconditions and original probe arbitration/read → initial matched historical replay remains terminal; mismatch/actual error remains terminal. Only new uncommitted I with no domain effects may deliberately and definitively roll back. Then new final BEGIN → O **inside that same transaction** → unchanged key/hash final C/R → original replay-specific checks on hit, original mismatch mapping on mismatch, or unchanged fresh suffix on new final claim → domain/response atomic COMMIT → original route delivery.

Do not commit the provisional probe row. Do not retry or continue failed/UNKNOWN work. Do not acquire/release O in a separate completed transaction. Freeze request-derived hashes, normalized IDs and already evaluated recordedAt inputs; no repeated legacy preflight or request-time sampling as hidden retry.

## Exact activation gate

Activation is permitted only after every old entry path/instance for the five affected callbacks is admission-fenced, all already-admitted old contexts incapable of further transaction entry, and every affected old transaction authoritatively terminated with locks released. No old affected transaction may be in-flight, pending, queued for later start or of UNKNOWN termination, and no old implementation may re-enter while the new ordering is authoritative.

All five new callbacks must adopt the specified order together. The actual legacy writer transaction is included; a completed preflight is not a drain proof. Collision scope includes arbitrary raw text equal to any prefixed receipt. Full exact gate and later evidence predicates are in `D1-4J1-MIXED-ACTIVATION.md`.

No globally instantaneous binary replacement is logically necessary. Fleet-wide affected-path admission stop, complete drain, then new-path activation is sufficient for this D1 overlap boundary, if operationally proven. No such mechanism is implemented or claimed to exist. Cohort coexistence is not source-certified; unrestricted rolling coexistence fails.

## Five callbacks and next boundary

All five remain conditionally admissible but unapproved. Initial checks/replay and domain suffixes can be preserved; overall route semantics are not fully unchanged. Raw ride explicitly adds O; creation can change prospective 201 to historical 200; legacy preflight remains once and has distinct mappings. No callback can individually certify the fleet while another old inversion remains.

**Next smallest boundary:** owner adjudication of the exact exception text, including loss of provisional priority, late O-error precedence, raw O and eligibility for a new fresh decision after clean same-ID recreation. Owner approval must not be inferred from this report. If approved later, source implementation and operational activation evidence still require separate authorization/review, followed by separately authorized runtime qualification. Do not start D4 as part of this handoff.

## Must not be implemented or run now

No probe/reclaim code, new O in raw ride, savepoint continuation, replay-time ownership check, placeholder commit, key rewrite, epoch/generation field, retry, status normalization, privacy redesign, account bootstrap surgery, deployment/cohort manager, global lock, gateway, Health U/I coordination, Health change or D4 work.

No SQL/database operation, schema/migration/test/harness changes, native PostgreSQL, runtime qualification, Health qualification/population, G22/G23/G24/G25, H5 or Main/apply/push. No manual commit.

## Integrity ledger

Entry: clean working tree; HEAD `bf5cd5bb3b7f3b870425b28bd87140b306300fea`; 2,712 tracked files. Full per-path SHA256 baseline captured for 3,146 existing tracked/docs/project-memory/attached-asset files; 59 prior writer-contract Phase 4 reports inventoried. Clean status established no already modified protected Health/source/test/schema/migration files.

Verified exit: exactly the eight requested new Phase 4J.1 Markdown reports; inventory 3,146 → 3,154. Every baseline SHA256 unchanged, including all 59 prior writer-contract Phase 4 reports, protected Health/source/test/schema/migration files and project memory. HEAD and tracked count 2,712 unchanged. Exact filenames, mandatory first-line banners, newlines/whitespace, EX01–10 register, required status and chosen final outcome B checked. No unexpected file changes/additions.

Only documentary integrity checks were performed, not product tests, SQL or runtime/native qualification. No implementation, prior-report/memory edit, manual commit or Main/apply/push occurred.

Health = OPEN

H5 = NOT AUTHORIZED

B — D1 REQUIRES EXPLICIT OWNER EXCEPTION
