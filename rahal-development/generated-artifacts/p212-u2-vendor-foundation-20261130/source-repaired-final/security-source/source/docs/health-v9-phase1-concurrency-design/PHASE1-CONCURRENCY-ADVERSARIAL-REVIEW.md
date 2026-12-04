# Phase 1 concurrency design — adversarial review

Documentary self-review only. The product defect remains a persistence freshness violation. No tests, database operations, application startup or new qualification occurred. G22/AP01 is not reopened.

| Attack | Design response / remaining evidence |
|---|---|
| Stale C0/C* | Workspace has no immutable admission or full recheck. Require same projection/time, fresh protected C*, exact bytes and guards before reuse/insertion. |
| Ownership TOCTOU | Recheck principal, owner, epoch/start, deletion and access; hold protection through commit. A→B→A must not reuse old epoch. |
| Mileage-only mutation | Read authoritative root mileage again; generic revision is neither necessary nor sufficient evidence. |
| Maintenance-only mutation | Protect full relevant row/range membership and occurrence aggregates, including new rows outside the visible history limit. |
| Evidence-only mutation | Preserve admitted verification/provenance/source facts even if score is unchanged; do not add generic documents to identity. |
| History-only mutation | Correction/tombstone predicates and top-limit membership need protection; existing-row locks alone miss phantoms. |
| Generic revision mutation | Equal admitted material remains equal identity. Lock contention may reject separately without falsely declaring changed Health input. |
| Applicability change | Re-resolve saved configuration; compare separately protected context, not only cached request or fingerprint. |
| Access loss/time expiry | Current access revalidation required; wall clock is not locked by row protection. Temporal/commit-delivery guarantees remain unresolved. |
| Index-level REINDEX conflict | Compatible parent SHARE can coexist with blocked index acquisition. Local lock budget needed; table NOWAIT is not universal NOWAIT. |
| Row writer conflict | Explicit NOWAIT yields on that request; implicit paths can still wait and form cycles. No universal victim-safety claim. |
| FK-induced locking | Immediate validated FK protects some inserts via parent key-share; existing child updates/deletes need their own protection. Installed metadata unverified. |
| Uniqueness conflict | Advisory lock only covers participating writers; independent issuers can cause index waits. Retain native unique constraints and classify failures. |
| Commit acknowledgement loss | UNKNOWN after dispatch; may have committed. Never report acknowledged rollback or zero output from client timeout alone. |
| Lease/client disposal | Late acquisition, double-release, listeners and provider nonsettlement need native evidence. Release/destroy invocation is not backend rollback proof. |
| Pool escape | Every helper/dynamic path must use the owned adapter. Importing schema is not the same as using the adapter for data access. |
| Hidden middleware transaction | GET/HEAD/current/history access reconciliation can write before route handling. Recalculate bypass does not cover all routes. |
| Dynamic DB access | Workspace route imports shared DB; candidate dynamically imports route collection. Actual loader/connection consumption remains unqualified. |
| Partial category persistence | One transaction plus exact expected category set; fail at every insertion boundary. Do not repair immutable rows silently. |
| Stale snapshot reuse | Apply C* guard before lookup and verify winner eligibility; bucket equivalence alone does not prove fresh current-time output. |
| False freshness equality | No score-only comparison, dropped provenance, timestamp coercion, null/absence collapse or hashed descriptive manifest. |
| Read-only rejection replaces execution | A rejected write is not the real full pipeline and cannot qualify correctness. |
| Arbitrary timeout | No numeric value chosen; per-lock timeout is not total phase/transport bound. |
| Automatic retry | None: failure terminates the attempt. A later independent request is not an internal retry. |
| Accidental G22 leakage | No dedicated-entry design, policy change, runner selection, AP01 investigation or population campaign. |
| Staged schema becomes production | Candidate canonical index/format are not presumed installed; no migration activated. |
| Historical integrity is overstated | Calculator hash matches; older manifest has three existing differences, explicitly retained rather than called zero. |

## Principal unresolved counterexamples

1. Health holds a parent/user/root lock, while another transaction holds a child/index resource and requests that parent. Health subsequently waits on the child/index through an implicit acquisition. A positive timeout does not prove the ordinary writer cannot become the deadlock victim. A source/schema-complete nonwaiting proof is still missing.
2. REINDEX leaves table locks compatible but blocks an index access. Table preclaims alone do not establish bounded completion.
3. The server commits, then the acknowledgement is lost. “No successful response” is valid; “rolled back, no persisted rows” is not. The latter cannot be guaranteed under that failure without evidence unavailable here.
4. A final comparison uses an old repeatable-read snapshot or releases source protection before insertion. Canonical equality can be true for an obsolete view while persistence is stale.
5. Access helpers invoked as readers reconcile multiple motorcycles. A target-only lock proof omits these writes and possible reverse lock edges.

## Review result

The design identifies a surgical *boundary* but does not claim a completed implementable remedy. Known concurrency/schema/policy/integrity prerequisites and terminal limitations prevent readiness. None is recast as a calculator defect, test limitation or permission to retry.

```text
source_changes = 0
production_changes = 0
database_operations = 0
tests_qualification = 0
fixtures = 0
runner_implementation = 0
configuration_changes = 0
commit_push_Main_deploy = 0
```

Health V9 remains OPEN and engineering closure IN_PROGRESS. G22 OPEN; AP01 BLOCKED. No implementation, execution or population qualification.

NOT_READY_FOR_IMPLEMENTATION_AUTHORIZATION
