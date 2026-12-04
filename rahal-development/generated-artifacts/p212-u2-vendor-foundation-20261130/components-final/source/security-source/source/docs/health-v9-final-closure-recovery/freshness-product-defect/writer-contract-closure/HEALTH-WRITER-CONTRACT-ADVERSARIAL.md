# H4 — adversarial review of the single boundary

No tests, SQL or runtime schedules executed. Expected outcomes below are proposals for qualification, not passing observations.

| Attack | Exact response under proposed Health order | Remaining qualification/decision |
|---|---|---|
| Missing O; other helper reserves owner key then FK | G_O rejects existing O ROW EXCLUSIVE before Health INSERT; Health owns compatible U KEY SHARE for its own FK | Include absent/existing/conflicting O native cases; no “later NOWAIT fixes INSERT” claim |
| O tuple reader holds FOR UPDATE without DML | Relation gate can coexist; final O row NOWAIT rejects | Include tuple-only reader, not only DML |
| Writer holds U KEY SHARE then waits O while Health upgrades U | Upgrade NOWAIT rejects; no Health waiting edge returns to writer | Verify cleanup; no lock-timeout victim assumption |
| Retention holds P before output; Health holds output before P | Existing output DML rejects G_X, or P NOWAIT rejects Health after G_X | Purge remains A. Gates do not force purge to adopt Health order |
| Snapshot/category writer reserves unique before parent FK | G_X excludes pending ordinary output DML before Health takes P | PK and identity uniqueness both covered by exclusion, not UUID randomness |
| Old active Health issuer calculates detached then persists stale | Merely adding gates to **new** route cannot fix old issuer's own freshness | Every known A Health route must migrate to the one action; drain old output issuers; future canonical storage rejects omitted/legacy-incompatible format as already designed. No old-writer exception |
| Tuple-only X reader vs relation gates | Snapshot lookup FOR UPDATE NOWAIT fails if incompatible tuple lock | SHARE ROW EXCLUSIVE does not block ROW SHARE generally |
| Existing M update after parent lock | All existing target M NOWAIT locks required | P alone insufficient; legacy import/garage/sync edits explicitly A |
| Hidden maintenance anchor or history correction outside display limit | All M/all H locked, P fences insert/reparenting; limited-result locks disallowed | Native qualification must exercise summaries and outside-window correction |
| New owner's bike/access billing row | U FOR UPDATE fences immediate FK checks; existing owner P/billing rows protected | Whole owner population, not target only. Invalid/disabled/deferred FKs fail supported admission |
| Catalog row that was not previously selected becomes active/matching | G_K relation SHARE excludes ordinary predicate DML | Selected-fact row locks alone fail. No request context substitution |
| AI/component/storage “read” promotes a garage classification | Helper caller classified A; G_O/all owner P protect | No new AI numerical authority or component wear |
| Production-intended importer bypasses HTTP | Native G_K conflict applies to executable's ordinary DML | Include importer, no “uncommon” exemption |
| Simulator registration | Actual source delegates A HTTP mutations and rejects deployed runtime before test auth setup | No invented direct INSERT path. Dev process with privileged live credentials not proven isolated by deployment guard alone |
| Same canonical key, different output UUID | G_X + exact scoped lookup + try arbitration; only inserted X creates C | Existing identity cutover/epoch checks retained. PK collision fails, no silent regeneration retry policy |
| Partial/duplicate categories or malformed winner | Exact category count/set validated; same tx fails atomically on violation | No completing a partial legacy winner or mixed loser categories |
| C0 changes before protection, including A→B→A ownership | C* exact canonical + owner/epoch/request/T guards mismatch → no identity lookup/output | Owner string/revision alone not sufficient |
| Subscription expires while locked | Existing final time-sensitive access/delivery check; row locks cannot freeze time | No terminal/timestamp redesign |
| Client sends sync receipt equal to maintenance receipt | Concrete R1 remains between existing writers; either may be victim | Health-relative cut is not full graph closure; B |
| Unknown enabled compatibility app issuer | UNKNOWN — BLOCKS COMPLETE HEALTH CONTRACT if capable of protected mutations; unsupported build admission | Not relabeled F merely to exclude inconvenient application code |
| Arbitrary SQL/DBA/REINDEX/autonomous maintenance | Outside application guarantee; frozen maintenance/terminal policy applies | No universal fence or bounded maintenance claim made from these gates |

## Success, rejection and uncertainty

Success: complete supported protection → current admitted C* equals C0 → current access/epoch → exact key arbitration/winner → complete X/C outcome → authoritative COMMIT. STORED/LIVE_ONLY and old-instant behavior remain unchanged.

Controlled lock conflict: a specific NOWAIT/try acquisition fails **before persistence**, followed by authoritative cleanup. Map through the existing terminal classifier, not a new catch-and-success fallback. Rollback confirmation is required for known-no-output claims.

Freshness mismatch: reject before identity lookup/persistence. Do not retry with a changed instant or silently recompute within this action.

UNKNOWN: transaction termination/COMMIT/ACK is not authoritative. Do not assert rollback, success or no output from a broken connection alone. Fixed transaction atomicity prevents committed partial new X/C, but the client may not know whether the complete transaction committed. No new terminal system is designed here.

## Victim analysis

The proposed explicit Health acquisitions are nonwaiting, and its enumerated implicit writes use owned parents or relation-gated uniqueness. Under those supported semantics there is no in-contract wait cycle **containing Health**. That does not choose a victim in R1, does not prevent writer-only deadlocks, and does not protect against unqualified trigger/DDL/provider acquisitions. R1 can abort maintenance or sync; a positive timeout would not turn that graph into an acyclic graph.
