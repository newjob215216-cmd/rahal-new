PLAN / SCOPE FREEZE · READ-ONLY · NO IMPLEMENTATION · NO QUALIFICATION

# Adversarial boundary analysis and closure recommendation

## Counterexamples the frozen contract must reject

| Challenge | Required resolution |
|---|---|
| Route catches rollback error correctly, so gate passes | False: old wrapper already released the client. Ownership must move earlier. |
| Queryable + no rows/locks means safe | False: native next borrower got 25P02. Idle transaction proof is distinct. |
| Public status is I, but a newer query is pending | Stale sample forbidden; only expected command completion under exclusive ownership can establish proof. |
| COMMIT resolves with ROLLBACK tag | Do not report callback result as committed. Expected-tag check is mandatory. |
| Wrapper finally always releases, even after failed rollback | Unconditional normal release prohibited; disposition chosen before result propagation. |
| BEGIN fails before old wrapper try | New outer lease guard already owns client before BEGIN. |
| Drizzle object exposes `$client` | Bound-method facade, not raw database object. |
| Installed runtime supports status but declarations do not | Local checked structural refinement; no ambient/package upgrade or private fallback. |
| Ordinary callback error is confused with rollback failure | Separate phase/outcome; preserve original identity only after clean rollback/disposition. |
| A successful commit followed by release failure is “rolled back” | Keep commit-confirmed and disposition-unconfirmed facts separately; stop without retry. |
| Error-bearing release throws before removal | No plain release fallback or second attempt; disposition unconfirmed, accounting not certified. |
| Clean release throws after handing client to someone else | Old owner must not end/reset that client's connection. Terminal request, no D1 final. |
| Socket disappears but request restarts when cleanup finishes | Terminal latch is monotonic. Cleanup never confers retry authority. |
| No ACK or error ever arrives | Lease retained, no reuse; bounded liveness not claimed or fabricated with a timeout. |
| New executor makes all shared DB use safe | False: only five D1 producers adopt it. No unrelated-producer certification. |
| Instrumentation patches release to produce a passing run | Not production proof; observation and injected cause must stay separate. |
| Pool internals fail in a required supported state | Stop and identify lower-layer scope; do not silently broaden this contract. |

## Sufficiency finding

The five-file shared-DB boundary can own the **proven fault's non-reuse invariant** using existing native APIs. It can distinguish callback versus rollback failure, own failed-BEGIN accounting, and prevent the route receiving its planned-abort identity after uncertainty. No source evidence proves a pool or driver patch is necessary for that path.

This is not a claim that public APIs expose authoritative per-client accounting after arbitrary finalization exceptions. They do not. The contract explicitly preserves DISPOSITION_UNCONFIRMED and blocks qualification where required cleanup/accounting cannot be proved. No best-effort recovery is selected. Supported release/removal behavior and no-signal liveness remain native proof obligations; source review cannot close them.

**Recommendation: freeze the five-file implementation boundary and the IC-01–IC-09 contract for a separately authorized implementation review.** Do not reopen D1 business semantics. Do not implement, qualify or activate from this document.

## Integrity record

Entry HEAD: `69b86470af226a78ee1e68227116495960a892eb`; working tree clean. Before edits, the protected per-path inventory captured 2,890 paths: tracked files plus project source/docs/schema/migrations, existing Phase reports, isolated qualification fixture and memory; installed pg JS, Drizzle node-postgres JS/pg-core session, pool implementation and pg declarations were separately included. Environment files and build/dependency cache directories were excluded from recursive collection.

Baseline saved as `/tmp/phase4n2-baseline.json` for this phase. An older phase's `/tmp` baseline was unavailable, so no reliance was placed on its continued existence; the fresh current baseline above is authoritative. This was a file-read setup issue, not a product or qualification run.

Manifest SHA256: `09bb50a0bd2469827ca10bd67280ca2dccd7b4e64cf410541268cfa15a79dd5f`.
Definition: sort relative paths, concatenate `SHA256 + two spaces + path + newline`, then hash UTF-8.

Current D1 hashes:

* sync.ts: `37056b421ce5bf3f8d643e6bfd7b33d480d333858832f1dcf49a5751c924b982`
* ride.ts: `68faf78f74c7474f1de050533f1317a0610906566650594a044ab6380ffaa968`
* garage.ts: `7636d31763e025c217d0cfbdb7674ed3507414a28014712c927dd27ef3d6cfaa`

The complete eight-report 4N.1 package was read, not rewritten. No production module was imported/executed and no qualification was run. An existing memory topic records only the owner's acceptance of the targeted scope decision; it does not authorize implementation.

Exit documentary checks verified **2,889 of 2,890 baseline paths byte-identical**. The sole existing-file change is the disclosed non-product memory note in `.agents/memory/approved-writer-contracts.md`. All production source, existing tests, schema/migrations, DB/pool configuration, installed libraries, Health, prior reports and the isolated qualification fixture are unchanged. HEAD is unchanged.

Exactly eight new reports were verified, with ordered filenames, read-only banners and all eight required final statuses. The working tree lists only `?? Phase-4N.2-K-POOL-Implementation-Boundary/`; memory is covered by the separate per-path inventory even though it does not appear in that git output. `git diff --check` is clean.

Validation consisted only of file/hash/status checks. No SQL, native PostgreSQL, tests, build, runtime import, qualification, workflow restart, deployment, Apply to Main, push or manual commit was performed.

## Exact report package

1. `4N2-01-EXECUTIVE-SCOPE-DECISION.md`
2. `4N2-02-FAILURE-OWNERSHIP-LIFECYCLE.md`
3. `4N2-03-CANDIDATE-LAYER-COMPARISON.md`
4. `4N2-04-MINIMUM-SAFE-PRODUCTION-BOUNDARY.md`
5. `4N2-05-CLIENT-DISPOSITION-STATE-MACHINE.md`
6. `4N2-06-D1-SEMANTIC-PRESERVATION.md`
7. `4N2-07-IMPLEMENTATION-CONTRACT.md`
8. `4N2-08-ADVERSARIAL-REVIEW-AND-CLOSURE.md`

All eight are under `Phase-4N.2-K-POOL-Implementation-Boundary/`. No production patch or ninth report.

## Final status

D1 implementation = COMPLETE  
Source review = A  
K-POOL-01 = FAIL until requalified  
PI-01–PI-10 = BLOCKED  
D1 qualification = INCOMPLETE  
Activation = NOT AUTHORIZED  
Health = OPEN  
H5 = NOT AUTHORIZED

Only the implementation boundary is frozen. Health and qualification are not closed. Stop here.
