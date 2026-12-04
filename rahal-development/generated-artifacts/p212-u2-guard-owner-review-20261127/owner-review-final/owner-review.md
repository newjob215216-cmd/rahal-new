# Guard Owner Review Packet

**Review only. U2 OPEN; operational Oracle NOT ACCEPTED.**

HEAD: f4524efe8f8f915af6b2d61e82954efb0ca9295e
Committed tree: b394f3fc8c535e43b9538ca51408d1fae8cef537
Working input binding: 09726027e1719f041ba9e0dc9089aca0a45330cecd061a8f7a146221372be9ce

Source counts: {"tables":9,"explicitIndexes":46,"autoindexes":8,"foreignKeys":39,"deferredRelationships":6}
Current candidates: 76; historical editions: 3.
No candidate or historical disposition below is current operational approval.

## Existing source conflicts

### PROPOSAL_NAME_ORACLE:17
Proposal: permits_delete_guard; maintained name oracle: v2_permits_delete_guard.
Implementation: artifacts/rahal/lib/rawEvidence/persistence/operationalGuards.node.ts :: OPERATIONAL_PROPOSAL_RECONCILIATION[17] :: 254d30b1387f5d22adf45b645daa82da811a35d743600d9fccbe440a5b413309
Oracle: artifacts/rahal/lib/rawEvidence/persistence/operationalGuards.node.test.ts :: expectedNames[17] :: a644451940603077db97c365208dc798caef9f5e128f59d1722d43bfeaed87f1
Provide governing exact-name evidence or an explicit Owner disposition resolving the maintained oracle versus proposal-source name. Do not install either candidate or silently edit either side.

## G1–G10 decisions / missing implementation evidence

### G1
Exact next event identity, contiguous position, typed evidence, reduced image and cost.
Missing: Full independently derived BEFORE INSERT validator and event-first initial allocation are missing.
Sources: generated-artifacts/RAHAL_P2_12_V2_SCHEMA_AND_AUTHORITATIVE_LOADER_CONTRACT.md §4.3 G1; §11 loader matrix; docs/p212-mutation-guard-design.md §§4–7

### G2
Only the independently validated Journal result changes the Ledger atomically.
Missing: General Journal AFTER INSERT creation/apply schedule is missing; narrow ordinary-failure apply is not the general case.
Sources: generated-artifacts/RAHAL_P2_12_V2_SCHEMA_AND_AUTHORITATIVE_LOADER_CONTRACT.md §4.3 G2; §11 loader matrix; docs/p212-mutation-guard-design.md §§4–7

### G3
Journal append-only; no unauthorized Ledger insert, update, delete or implicit replacement.
Missing: Live private Core-to-SQL writer binding is absent. Persisted rows, actor labels and matching images do not authorize SQL.
Sources: generated-artifacts/RAHAL_P2_12_V2_SCHEMA_AND_AUTHORITATIVE_LOADER_CONTRACT.md §4.3 G3; §11 loader matrix; docs/p212-mutation-guard-design.md §§4–7

### G4
Immutable creator and canonical Candidate owner; complete tuples; D8 P1 never owns.
Missing: Authorized first owner creation and exact event-first Permit/Record ordering remain unresolved.
Sources: generated-artifacts/RAHAL_P2_12_V2_SCHEMA_AND_AUTHORITATIVE_LOADER_CONTRACT.md §4.3 G4; §11 loader matrix; docs/p212-mutation-guard-design.md §§4–7

### G5
Legal lifecycle; active state and phase agree; only proven restoration; terminal quarantine.
Missing: Supported restoration proof and exact SQL transition deadlines are not established; D9A remains disabled.
Sources: generated-artifacts/RAHAL_P2_12_V2_SCHEMA_AND_AUTHORITATIVE_LOADER_CONTRACT.md §4.3 G5; §11 loader matrix; docs/p212-mutation-guard-design.md §§4–7

### G6
One publication; immutable counter, ordinal, commit, receipt and source-event ancestry.
Missing: Exact one-time counter/receipt/application schedule is missing; no Prepare-to-Ride-to-Publish activation.
Sources: generated-artifacts/RAHAL_P2_12_V2_SCHEMA_AND_AUTHORITATIVE_LOADER_CONTRACT.md §4.3 G6; §11 loader matrix; docs/p212-mutation-guard-design.md §§4–7

### G7
Fixed repository/profile identity and immutable incarnation; safe exact monotone counters.
Missing: Trusted V2 initialization and exact admitted deltas are not integrated; CHECK domains do not prove monotonic history.
Sources: generated-artifacts/RAHAL_P2_12_V2_SCHEMA_AND_AUTHORITATIVE_LOADER_CONTRACT.md §4.3 G7; §11 loader matrix; docs/p212-mutation-guard-design.md §§4–7

### G8
Immutable first Stream-local Cut, original closed Writer and ordinary high-water.
Missing: Close alternatives and Survivor numbering are unresolved. Do not select Sequence A or B.
Sources: generated-artifacts/RAHAL_P2_12_V2_SCHEMA_AND_AUTHORITATIVE_LOADER_CONTRACT.md §4.3 G8; §11 loader matrix; docs/p212-mutation-guard-design.md §§4–7

### G9
Exact authorized safe grants, conversions, charges and once-only release.
Missing: Complete exact effect equations, durable authority and atomic release schedule remain unimplemented.
Sources: generated-artifacts/RAHAL_P2_12_V2_SCHEMA_AND_AUTHORITATIVE_LOADER_CONTRACT.md §4.3 G9; §11 loader matrix; docs/p212-mutation-guard-design.md §§4–7

### G10
Frozen prefix, final evidence, replay and publication obligations; immutable seal.
Missing: Supported finalization SQL proof and whole-namespace post-seal admission boundary are missing.
Sources: generated-artifacts/RAHAL_P2_12_V2_SCHEMA_AND_AUTHORITATIVE_LOADER_CONTRACT.md §4.3 G10; §11 loader matrix; docs/p212-mutation-guard-design.md §§4–7

## Candidate-by-candidate decisions

### FALLBACK_DENIAL:v2_blocked_invocation_evidence_delete

Status: MISSING_APPROVAL. Proposed disposition: retain (source proposal only).
Target: invocation_evidence; timing: BEFORE; events: DELETE; WHEN: none.
Definition SHA-256: dad4d9de787d43ef1ea7226eedd8dfc33945950e948b9dedb3d1427fada2d374
Source: artifacts/rahal/lib/rawEvidence/persistence/guardSpecification.node.ts :: V2_DESIGN_GUARD_SPECIFICATION.definitions :: 799d11d3ef63d7756ada1a0f17a80c1a13e78097562ceda63e9f9ed837697f89
Disposition source: artifacts/rahal/lib/rawEvidence/persistence/guardSpecification.node.ts :: V2_DESIGN_GUARD_SPECIFICATION.definitions
Invariant: G1: Exact next event identity, contiguous position, typed evidence, reduced image and cost. G2: Only the independently validated Journal result changes the Ledger atomically. G3: Journal append-only; no unauthorized Ledger insert, update, delete or implicit replacement. G4: Immutable creator and canonical Candidate owner; complete tuples; D8 P1 never owns. G5: Legal lifecycle; active state and phase agree; only proven restoration; terminal quarantine. G6: One publication; immutable counter, ordinal, commit, receipt and source-event ancestry. G8: Immutable first Stream-local Cut, original closed Writer and ordinary high-water. G9: Exact authorized safe grants, conversions, charges and once-only release. G10: Frozen prefix, final evidence, replay and publication obligations; immutable seal.
Historical evidence: {"decision":"retain","operationalTransition":false,"purpose":"FAIL_CLOSED_ONLY"}
Current authenticated per-definition Owner evidence: NONE VERIFIED.

```sql
CREATE TRIGGER v2_blocked_invocation_evidence_delete BEFORE DELETE ON invocation_evidence BEGIN SELECT RAISE(ABORT, 'V2_OPERATIONAL_GUARD_SPECIFICATION_INCOMPLETE'); END
```

- No independently verified current Owner record approves this exact candidate definition and disposition.
- Provide an existing applicable approval record if already approved; otherwise Owner must decide retain/replace/drop for this exact identity.
- G1: Full independently derived BEFORE INSERT validator and event-first initial allocation are missing.
- G2: General Journal AFTER INSERT creation/apply schedule is missing; narrow ordinary-failure apply is not the general case.
- G3: Live private Core-to-SQL writer binding is absent. Persisted rows, actor labels and matching images do not authorize SQL.
- G4: Authorized first owner creation and exact event-first Permit/Record ordering remain unresolved.
- G5: Supported restoration proof and exact SQL transition deadlines are not established; D9A remains disabled.
- G6: Exact one-time counter/receipt/application schedule is missing; no Prepare-to-Ride-to-Publish activation.
- G8: Close alternatives and Survivor numbering are unresolved. Do not select Sequence A or B.
- G9: Complete exact effect equations, durable authority and atomic release schedule remain unimplemented.
- G10: Supported finalization SQL proof and whole-namespace post-seal admission boundary are missing.
- retain: Requires explicit approval of these exact bytes and invariant coverage; does not authorize installation or successful writes.
- replace: Requires a source-linked exact replacement, preserved original, coverage/authority review and explicit approval before any later activation.
- drop: Requires explicit removal approval and documented alternative coverage or accepted gap; never silently removes a production guard.
Required record: FALLBACK_DENIAL:v2_blocked_invocation_evidence_delete; exact definition SHA-256 dad4d9de787d43ef1ea7226eedd8dfc33945950e948b9dedb3d1427fada2d374; bound source identity; retain/replace/drop; rationale, coverage and supersession/conflict resolution. No operational acceptance implied.

### FALLBACK_DENIAL:v2_blocked_invocation_evidence_insert

Status: MISSING_APPROVAL. Proposed disposition: retain (source proposal only).
Target: invocation_evidence; timing: BEFORE; events: INSERT; WHEN: none.
Definition SHA-256: 1cfb97b401de45ae24be271a91784914c7ea3bba394efed4d0bdd4acd83a22ba
Source: artifacts/rahal/lib/rawEvidence/persistence/guardSpecification.node.ts :: V2_DESIGN_GUARD_SPECIFICATION.definitions :: 799d11d3ef63d7756ada1a0f17a80c1a13e78097562ceda63e9f9ed837697f89
Disposition source: artifacts/rahal/lib/rawEvidence/persistence/guardSpecification.node.ts :: V2_DESIGN_GUARD_SPECIFICATION.definitions
Invariant: G1: Exact next event identity, contiguous position, typed evidence, reduced image and cost. G2: Only the independently validated Journal result changes the Ledger atomically. G3: Journal append-only; no unauthorized Ledger insert, update, delete or implicit replacement. G4: Immutable creator and canonical Candidate owner; complete tuples; D8 P1 never owns. G5: Legal lifecycle; active state and phase agree; only proven restoration; terminal quarantine. G6: One publication; immutable counter, ordinal, commit, receipt and source-event ancestry. G8: Immutable first Stream-local Cut, original closed Writer and ordinary high-water. G9: Exact authorized safe grants, conversions, charges and once-only release. G10: Frozen prefix, final evidence, replay and publication obligations; immutable seal.
Historical evidence: {"decision":"retain","operationalTransition":false,"purpose":"FAIL_CLOSED_ONLY"}
Current authenticated per-definition Owner evidence: NONE VERIFIED.

```sql
CREATE TRIGGER v2_blocked_invocation_evidence_insert BEFORE INSERT ON invocation_evidence BEGIN SELECT RAISE(ABORT, 'V2_OPERATIONAL_GUARD_SPECIFICATION_INCOMPLETE'); END
```

- No independently verified current Owner record approves this exact candidate definition and disposition.
- Provide an existing applicable approval record if already approved; otherwise Owner must decide retain/replace/drop for this exact identity.
- G1: Full independently derived BEFORE INSERT validator and event-first initial allocation are missing.
- G2: General Journal AFTER INSERT creation/apply schedule is missing; narrow ordinary-failure apply is not the general case.
- G3: Live private Core-to-SQL writer binding is absent. Persisted rows, actor labels and matching images do not authorize SQL.
- G4: Authorized first owner creation and exact event-first Permit/Record ordering remain unresolved.
- G5: Supported restoration proof and exact SQL transition deadlines are not established; D9A remains disabled.
- G6: Exact one-time counter/receipt/application schedule is missing; no Prepare-to-Ride-to-Publish activation.
- G8: Close alternatives and Survivor numbering are unresolved. Do not select Sequence A or B.
- G9: Complete exact effect equations, durable authority and atomic release schedule remain unimplemented.
- G10: Supported finalization SQL proof and whole-namespace post-seal admission boundary are missing.
- retain: Requires explicit approval of these exact bytes and invariant coverage; does not authorize installation or successful writes.
- replace: Requires a source-linked exact replacement, preserved original, coverage/authority review and explicit approval before any later activation.
- drop: Requires explicit removal approval and documented alternative coverage or accepted gap; never silently removes a production guard.
Required record: FALLBACK_DENIAL:v2_blocked_invocation_evidence_insert; exact definition SHA-256 1cfb97b401de45ae24be271a91784914c7ea3bba394efed4d0bdd4acd83a22ba; bound source identity; retain/replace/drop; rationale, coverage and supersession/conflict resolution. No operational acceptance implied.

### FALLBACK_DENIAL:v2_blocked_invocation_evidence_update

Status: MISSING_APPROVAL. Proposed disposition: retain (source proposal only).
Target: invocation_evidence; timing: BEFORE; events: UPDATE; WHEN: none.
Definition SHA-256: 140b1668e94f29f152f07b89edfeb29e0a9973bfaeec2508e394cc0d074359fd
Source: artifacts/rahal/lib/rawEvidence/persistence/guardSpecification.node.ts :: V2_DESIGN_GUARD_SPECIFICATION.definitions :: 799d11d3ef63d7756ada1a0f17a80c1a13e78097562ceda63e9f9ed837697f89
Disposition source: artifacts/rahal/lib/rawEvidence/persistence/guardSpecification.node.ts :: V2_DESIGN_GUARD_SPECIFICATION.definitions
Invariant: G1: Exact next event identity, contiguous position, typed evidence, reduced image and cost. G2: Only the independently validated Journal result changes the Ledger atomically. G3: Journal append-only; no unauthorized Ledger insert, update, delete or implicit replacement. G4: Immutable creator and canonical Candidate owner; complete tuples; D8 P1 never owns. G5: Legal lifecycle; active state and phase agree; only proven restoration; terminal quarantine. G6: One publication; immutable counter, ordinal, commit, receipt and source-event ancestry. G8: Immutable first Stream-local Cut, original closed Writer and ordinary high-water. G9: Exact authorized safe grants, conversions, charges and once-only release. G10: Frozen prefix, final evidence, replay and publication obligations; immutable seal.
Historical evidence: {"decision":"retain","operationalTransition":false,"purpose":"FAIL_CLOSED_ONLY"}
Current authenticated per-definition Owner evidence: NONE VERIFIED.

```sql
CREATE TRIGGER v2_blocked_invocation_evidence_update BEFORE UPDATE ON invocation_evidence BEGIN SELECT RAISE(ABORT, 'V2_OPERATIONAL_GUARD_SPECIFICATION_INCOMPLETE'); END
```

- No independently verified current Owner record approves this exact candidate definition and disposition.
- Provide an existing applicable approval record if already approved; otherwise Owner must decide retain/replace/drop for this exact identity.
- G1: Full independently derived BEFORE INSERT validator and event-first initial allocation are missing.
- G2: General Journal AFTER INSERT creation/apply schedule is missing; narrow ordinary-failure apply is not the general case.
- G3: Live private Core-to-SQL writer binding is absent. Persisted rows, actor labels and matching images do not authorize SQL.
- G4: Authorized first owner creation and exact event-first Permit/Record ordering remain unresolved.
- G5: Supported restoration proof and exact SQL transition deadlines are not established; D9A remains disabled.
- G6: Exact one-time counter/receipt/application schedule is missing; no Prepare-to-Ride-to-Publish activation.
- G8: Close alternatives and Survivor numbering are unresolved. Do not select Sequence A or B.
- G9: Complete exact effect equations, durable authority and atomic release schedule remain unimplemented.
- G10: Supported finalization SQL proof and whole-namespace post-seal admission boundary are missing.
- retain: Requires explicit approval of these exact bytes and invariant coverage; does not authorize installation or successful writes.
- replace: Requires a source-linked exact replacement, preserved original, coverage/authority review and explicit approval before any later activation.
- drop: Requires explicit removal approval and documented alternative coverage or accepted gap; never silently removes a production guard.
Required record: FALLBACK_DENIAL:v2_blocked_invocation_evidence_update; exact definition SHA-256 140b1668e94f29f152f07b89edfeb29e0a9973bfaeec2508e394cc0d074359fd; bound source identity; retain/replace/drop; rationale, coverage and supersession/conflict resolution. No operational acceptance implied.

### FALLBACK_DENIAL:v2_blocked_invocations_delete

Status: MISSING_APPROVAL. Proposed disposition: retain (source proposal only).
Target: invocations; timing: BEFORE; events: DELETE; WHEN: none.
Definition SHA-256: 9c254a8e0ff6bfdbb61bc75f3c06d7a0064d3776601e11033f497af6e623772c
Source: artifacts/rahal/lib/rawEvidence/persistence/guardSpecification.node.ts :: V2_DESIGN_GUARD_SPECIFICATION.definitions :: 799d11d3ef63d7756ada1a0f17a80c1a13e78097562ceda63e9f9ed837697f89
Disposition source: artifacts/rahal/lib/rawEvidence/persistence/guardSpecification.node.ts :: V2_DESIGN_GUARD_SPECIFICATION.definitions
Invariant: G1: Exact next event identity, contiguous position, typed evidence, reduced image and cost. G2: Only the independently validated Journal result changes the Ledger atomically. G3: Journal append-only; no unauthorized Ledger insert, update, delete or implicit replacement. G4: Immutable creator and canonical Candidate owner; complete tuples; D8 P1 never owns. G6: One publication; immutable counter, ordinal, commit, receipt and source-event ancestry. G8: Immutable first Stream-local Cut, original closed Writer and ordinary high-water. G9: Exact authorized safe grants, conversions, charges and once-only release. G10: Frozen prefix, final evidence, replay and publication obligations; immutable seal.
Historical evidence: {"decision":"retain","operationalTransition":false,"purpose":"FAIL_CLOSED_ONLY"}
Current authenticated per-definition Owner evidence: NONE VERIFIED.

```sql
CREATE TRIGGER v2_blocked_invocations_delete BEFORE DELETE ON invocations BEGIN SELECT RAISE(ABORT, 'V2_OPERATIONAL_GUARD_SPECIFICATION_INCOMPLETE'); END
```

- No independently verified current Owner record approves this exact candidate definition and disposition.
- Provide an existing applicable approval record if already approved; otherwise Owner must decide retain/replace/drop for this exact identity.
- G1: Full independently derived BEFORE INSERT validator and event-first initial allocation are missing.
- G2: General Journal AFTER INSERT creation/apply schedule is missing; narrow ordinary-failure apply is not the general case.
- G3: Live private Core-to-SQL writer binding is absent. Persisted rows, actor labels and matching images do not authorize SQL.
- G4: Authorized first owner creation and exact event-first Permit/Record ordering remain unresolved.
- G6: Exact one-time counter/receipt/application schedule is missing; no Prepare-to-Ride-to-Publish activation.
- G8: Close alternatives and Survivor numbering are unresolved. Do not select Sequence A or B.
- G9: Complete exact effect equations, durable authority and atomic release schedule remain unimplemented.
- G10: Supported finalization SQL proof and whole-namespace post-seal admission boundary are missing.
- retain: Requires explicit approval of these exact bytes and invariant coverage; does not authorize installation or successful writes.
- replace: Requires a source-linked exact replacement, preserved original, coverage/authority review and explicit approval before any later activation.
- drop: Requires explicit removal approval and documented alternative coverage or accepted gap; never silently removes a production guard.
Required record: FALLBACK_DENIAL:v2_blocked_invocations_delete; exact definition SHA-256 9c254a8e0ff6bfdbb61bc75f3c06d7a0064d3776601e11033f497af6e623772c; bound source identity; retain/replace/drop; rationale, coverage and supersession/conflict resolution. No operational acceptance implied.

### FALLBACK_DENIAL:v2_blocked_invocations_insert

Status: MISSING_APPROVAL. Proposed disposition: retain (source proposal only).
Target: invocations; timing: BEFORE; events: INSERT; WHEN: none.
Definition SHA-256: 09de2aad02ddbd8f467f0acf88924e18d9882f2adbb2ed7159d7e28ba73bd9ff
Source: artifacts/rahal/lib/rawEvidence/persistence/guardSpecification.node.ts :: V2_DESIGN_GUARD_SPECIFICATION.definitions :: 799d11d3ef63d7756ada1a0f17a80c1a13e78097562ceda63e9f9ed837697f89
Disposition source: artifacts/rahal/lib/rawEvidence/persistence/guardSpecification.node.ts :: V2_DESIGN_GUARD_SPECIFICATION.definitions
Invariant: G1: Exact next event identity, contiguous position, typed evidence, reduced image and cost. G2: Only the independently validated Journal result changes the Ledger atomically. G3: Journal append-only; no unauthorized Ledger insert, update, delete or implicit replacement. G4: Immutable creator and canonical Candidate owner; complete tuples; D8 P1 never owns. G6: One publication; immutable counter, ordinal, commit, receipt and source-event ancestry. G8: Immutable first Stream-local Cut, original closed Writer and ordinary high-water. G9: Exact authorized safe grants, conversions, charges and once-only release. G10: Frozen prefix, final evidence, replay and publication obligations; immutable seal.
Historical evidence: {"decision":"retain","operationalTransition":false,"purpose":"FAIL_CLOSED_ONLY"}
Current authenticated per-definition Owner evidence: NONE VERIFIED.

```sql
CREATE TRIGGER v2_blocked_invocations_insert BEFORE INSERT ON invocations BEGIN SELECT RAISE(ABORT, 'V2_OPERATIONAL_GUARD_SPECIFICATION_INCOMPLETE'); END
```

- No independently verified current Owner record approves this exact candidate definition and disposition.
- Provide an existing applicable approval record if already approved; otherwise Owner must decide retain/replace/drop for this exact identity.
- G1: Full independently derived BEFORE INSERT validator and event-first initial allocation are missing.
- G2: General Journal AFTER INSERT creation/apply schedule is missing; narrow ordinary-failure apply is not the general case.
- G3: Live private Core-to-SQL writer binding is absent. Persisted rows, actor labels and matching images do not authorize SQL.
- G4: Authorized first owner creation and exact event-first Permit/Record ordering remain unresolved.
- G6: Exact one-time counter/receipt/application schedule is missing; no Prepare-to-Ride-to-Publish activation.
- G8: Close alternatives and Survivor numbering are unresolved. Do not select Sequence A or B.
- G9: Complete exact effect equations, durable authority and atomic release schedule remain unimplemented.
- G10: Supported finalization SQL proof and whole-namespace post-seal admission boundary are missing.
- retain: Requires explicit approval of these exact bytes and invariant coverage; does not authorize installation or successful writes.
- replace: Requires a source-linked exact replacement, preserved original, coverage/authority review and explicit approval before any later activation.
- drop: Requires explicit removal approval and documented alternative coverage or accepted gap; never silently removes a production guard.
Required record: FALLBACK_DENIAL:v2_blocked_invocations_insert; exact definition SHA-256 09de2aad02ddbd8f467f0acf88924e18d9882f2adbb2ed7159d7e28ba73bd9ff; bound source identity; retain/replace/drop; rationale, coverage and supersession/conflict resolution. No operational acceptance implied.

### FALLBACK_DENIAL:v2_blocked_invocations_update

Status: MISSING_APPROVAL. Proposed disposition: retain (source proposal only).
Target: invocations; timing: BEFORE; events: UPDATE; WHEN: none.
Definition SHA-256: ec08143d0058392a77a52da1d1fec44ff61d13cd94c82424a12bc890bd7af6d8
Source: artifacts/rahal/lib/rawEvidence/persistence/guardSpecification.node.ts :: V2_DESIGN_GUARD_SPECIFICATION.definitions :: 799d11d3ef63d7756ada1a0f17a80c1a13e78097562ceda63e9f9ed837697f89
Disposition source: artifacts/rahal/lib/rawEvidence/persistence/guardSpecification.node.ts :: V2_DESIGN_GUARD_SPECIFICATION.definitions
Invariant: G1: Exact next event identity, contiguous position, typed evidence, reduced image and cost. G2: Only the independently validated Journal result changes the Ledger atomically. G3: Journal append-only; no unauthorized Ledger insert, update, delete or implicit replacement. G4: Immutable creator and canonical Candidate owner; complete tuples; D8 P1 never owns. G6: One publication; immutable counter, ordinal, commit, receipt and source-event ancestry. G8: Immutable first Stream-local Cut, original closed Writer and ordinary high-water. G9: Exact authorized safe grants, conversions, charges and once-only release. G10: Frozen prefix, final evidence, replay and publication obligations; immutable seal.
Historical evidence: {"decision":"retain","operationalTransition":false,"purpose":"FAIL_CLOSED_ONLY"}
Current authenticated per-definition Owner evidence: NONE VERIFIED.

```sql
CREATE TRIGGER v2_blocked_invocations_update BEFORE UPDATE ON invocations BEGIN SELECT RAISE(ABORT, 'V2_OPERATIONAL_GUARD_SPECIFICATION_INCOMPLETE'); END
```

- No independently verified current Owner record approves this exact candidate definition and disposition.
- Provide an existing applicable approval record if already approved; otherwise Owner must decide retain/replace/drop for this exact identity.
- G1: Full independently derived BEFORE INSERT validator and event-first initial allocation are missing.
- G2: General Journal AFTER INSERT creation/apply schedule is missing; narrow ordinary-failure apply is not the general case.
- G3: Live private Core-to-SQL writer binding is absent. Persisted rows, actor labels and matching images do not authorize SQL.
- G4: Authorized first owner creation and exact event-first Permit/Record ordering remain unresolved.
- G6: Exact one-time counter/receipt/application schedule is missing; no Prepare-to-Ride-to-Publish activation.
- G8: Close alternatives and Survivor numbering are unresolved. Do not select Sequence A or B.
- G9: Complete exact effect equations, durable authority and atomic release schedule remain unimplemented.
- G10: Supported finalization SQL proof and whole-namespace post-seal admission boundary are missing.
- retain: Requires explicit approval of these exact bytes and invariant coverage; does not authorize installation or successful writes.
- replace: Requires a source-linked exact replacement, preserved original, coverage/authority review and explicit approval before any later activation.
- drop: Requires explicit removal approval and documented alternative coverage or accepted gap; never silently removes a production guard.
Required record: FALLBACK_DENIAL:v2_blocked_invocations_update; exact definition SHA-256 ec08143d0058392a77a52da1d1fec44ff61d13cd94c82424a12bc890bd7af6d8; bound source identity; retain/replace/drop; rationale, coverage and supersession/conflict resolution. No operational acceptance implied.

### FALLBACK_DENIAL:v2_blocked_meta_delete

Status: MISSING_APPROVAL. Proposed disposition: retain (source proposal only).
Target: meta; timing: BEFORE; events: DELETE; WHEN: none.
Definition SHA-256: e1dfaab57503200cc0da491790a6670f8fd4005eed3b308acf8b59e62a9bf6cb
Source: artifacts/rahal/lib/rawEvidence/persistence/guardSpecification.node.ts :: V2_DESIGN_GUARD_SPECIFICATION.definitions :: 799d11d3ef63d7756ada1a0f17a80c1a13e78097562ceda63e9f9ed837697f89
Disposition source: artifacts/rahal/lib/rawEvidence/persistence/guardSpecification.node.ts :: V2_DESIGN_GUARD_SPECIFICATION.definitions
Invariant: G6: One publication; immutable counter, ordinal, commit, receipt and source-event ancestry. G7: Fixed repository/profile identity and immutable incarnation; safe exact monotone counters. G9: Exact authorized safe grants, conversions, charges and once-only release.
Historical evidence: {"decision":"retain","operationalTransition":false,"purpose":"FAIL_CLOSED_ONLY"}
Current authenticated per-definition Owner evidence: NONE VERIFIED.

```sql
CREATE TRIGGER v2_blocked_meta_delete BEFORE DELETE ON meta BEGIN SELECT RAISE(ABORT, 'V2_OPERATIONAL_GUARD_SPECIFICATION_INCOMPLETE'); END
```

- No independently verified current Owner record approves this exact candidate definition and disposition.
- Provide an existing applicable approval record if already approved; otherwise Owner must decide retain/replace/drop for this exact identity.
- G6: Exact one-time counter/receipt/application schedule is missing; no Prepare-to-Ride-to-Publish activation.
- G7: Trusted V2 initialization and exact admitted deltas are not integrated; CHECK domains do not prove monotonic history.
- G9: Complete exact effect equations, durable authority and atomic release schedule remain unimplemented.
- retain: Requires explicit approval of these exact bytes and invariant coverage; does not authorize installation or successful writes.
- replace: Requires a source-linked exact replacement, preserved original, coverage/authority review and explicit approval before any later activation.
- drop: Requires explicit removal approval and documented alternative coverage or accepted gap; never silently removes a production guard.
Required record: FALLBACK_DENIAL:v2_blocked_meta_delete; exact definition SHA-256 e1dfaab57503200cc0da491790a6670f8fd4005eed3b308acf8b59e62a9bf6cb; bound source identity; retain/replace/drop; rationale, coverage and supersession/conflict resolution. No operational acceptance implied.

### FALLBACK_DENIAL:v2_blocked_meta_insert

Status: MISSING_APPROVAL. Proposed disposition: retain (source proposal only).
Target: meta; timing: BEFORE; events: INSERT; WHEN: none.
Definition SHA-256: 3c06d05d0a5b75132a65e941f665e85e051e60ca5ec72922fb4596aeb3975fac
Source: artifacts/rahal/lib/rawEvidence/persistence/guardSpecification.node.ts :: V2_DESIGN_GUARD_SPECIFICATION.definitions :: 799d11d3ef63d7756ada1a0f17a80c1a13e78097562ceda63e9f9ed837697f89
Disposition source: artifacts/rahal/lib/rawEvidence/persistence/guardSpecification.node.ts :: V2_DESIGN_GUARD_SPECIFICATION.definitions
Invariant: G6: One publication; immutable counter, ordinal, commit, receipt and source-event ancestry. G7: Fixed repository/profile identity and immutable incarnation; safe exact monotone counters. G9: Exact authorized safe grants, conversions, charges and once-only release.
Historical evidence: {"decision":"retain","operationalTransition":false,"purpose":"FAIL_CLOSED_ONLY"}
Current authenticated per-definition Owner evidence: NONE VERIFIED.

```sql
CREATE TRIGGER v2_blocked_meta_insert BEFORE INSERT ON meta BEGIN SELECT RAISE(ABORT, 'V2_OPERATIONAL_GUARD_SPECIFICATION_INCOMPLETE'); END
```

- No independently verified current Owner record approves this exact candidate definition and disposition.
- Provide an existing applicable approval record if already approved; otherwise Owner must decide retain/replace/drop for this exact identity.
- G6: Exact one-time counter/receipt/application schedule is missing; no Prepare-to-Ride-to-Publish activation.
- G7: Trusted V2 initialization and exact admitted deltas are not integrated; CHECK domains do not prove monotonic history.
- G9: Complete exact effect equations, durable authority and atomic release schedule remain unimplemented.
- retain: Requires explicit approval of these exact bytes and invariant coverage; does not authorize installation or successful writes.
- replace: Requires a source-linked exact replacement, preserved original, coverage/authority review and explicit approval before any later activation.
- drop: Requires explicit removal approval and documented alternative coverage or accepted gap; never silently removes a production guard.
Required record: FALLBACK_DENIAL:v2_blocked_meta_insert; exact definition SHA-256 3c06d05d0a5b75132a65e941f665e85e051e60ca5ec72922fb4596aeb3975fac; bound source identity; retain/replace/drop; rationale, coverage and supersession/conflict resolution. No operational acceptance implied.

### FALLBACK_DENIAL:v2_blocked_meta_update

Status: MISSING_APPROVAL. Proposed disposition: retain (source proposal only).
Target: meta; timing: BEFORE; events: UPDATE; WHEN: none.
Definition SHA-256: 509c1dd23dff0bb402ddee180fa560488291feadc5060bf7bfb739151f9a5239
Source: artifacts/rahal/lib/rawEvidence/persistence/guardSpecification.node.ts :: V2_DESIGN_GUARD_SPECIFICATION.definitions :: 799d11d3ef63d7756ada1a0f17a80c1a13e78097562ceda63e9f9ed837697f89
Disposition source: artifacts/rahal/lib/rawEvidence/persistence/guardSpecification.node.ts :: V2_DESIGN_GUARD_SPECIFICATION.definitions
Invariant: G6: One publication; immutable counter, ordinal, commit, receipt and source-event ancestry. G7: Fixed repository/profile identity and immutable incarnation; safe exact monotone counters. G9: Exact authorized safe grants, conversions, charges and once-only release.
Historical evidence: {"decision":"retain","operationalTransition":false,"purpose":"FAIL_CLOSED_ONLY"}
Current authenticated per-definition Owner evidence: NONE VERIFIED.

```sql
CREATE TRIGGER v2_blocked_meta_update BEFORE UPDATE ON meta BEGIN SELECT RAISE(ABORT, 'V2_OPERATIONAL_GUARD_SPECIFICATION_INCOMPLETE'); END
```

- No independently verified current Owner record approves this exact candidate definition and disposition.
- Provide an existing applicable approval record if already approved; otherwise Owner must decide retain/replace/drop for this exact identity.
- G6: Exact one-time counter/receipt/application schedule is missing; no Prepare-to-Ride-to-Publish activation.
- G7: Trusted V2 initialization and exact admitted deltas are not integrated; CHECK domains do not prove monotonic history.
- G9: Complete exact effect equations, durable authority and atomic release schedule remain unimplemented.
- retain: Requires explicit approval of these exact bytes and invariant coverage; does not authorize installation or successful writes.
- replace: Requires a source-linked exact replacement, preserved original, coverage/authority review and explicit approval before any later activation.
- drop: Requires explicit removal approval and documented alternative coverage or accepted gap; never silently removes a production guard.
Required record: FALLBACK_DENIAL:v2_blocked_meta_update; exact definition SHA-256 509c1dd23dff0bb402ddee180fa560488291feadc5060bf7bfb739151f9a5239; bound source identity; retain/replace/drop; rationale, coverage and supersession/conflict resolution. No operational acceptance implied.

### FALLBACK_DENIAL:v2_blocked_permits_delete

Status: MISSING_APPROVAL. Proposed disposition: retain (source proposal only).
Target: permits; timing: BEFORE; events: DELETE; WHEN: none.
Definition SHA-256: 45e80e253c8a274e1f5221c45d54f5692d61c9dc68a3e35d351b8beb5b2eac23
Source: artifacts/rahal/lib/rawEvidence/persistence/guardSpecification.node.ts :: V2_DESIGN_GUARD_SPECIFICATION.definitions :: 799d11d3ef63d7756ada1a0f17a80c1a13e78097562ceda63e9f9ed837697f89
Disposition source: artifacts/rahal/lib/rawEvidence/persistence/guardSpecification.node.ts :: V2_DESIGN_GUARD_SPECIFICATION.definitions
Invariant: G1: Exact next event identity, contiguous position, typed evidence, reduced image and cost. G4: Immutable creator and canonical Candidate owner; complete tuples; D8 P1 never owns. G5: Legal lifecycle; active state and phase agree; only proven restoration; terminal quarantine. G6: One publication; immutable counter, ordinal, commit, receipt and source-event ancestry. G9: Exact authorized safe grants, conversions, charges and once-only release. G10: Frozen prefix, final evidence, replay and publication obligations; immutable seal.
Historical evidence: {"decision":"retain","operationalTransition":false,"purpose":"FAIL_CLOSED_ONLY"}
Current authenticated per-definition Owner evidence: NONE VERIFIED.

```sql
CREATE TRIGGER v2_blocked_permits_delete BEFORE DELETE ON permits BEGIN SELECT RAISE(ABORT, 'V2_OPERATIONAL_GUARD_SPECIFICATION_INCOMPLETE'); END
```

- No independently verified current Owner record approves this exact candidate definition and disposition.
- Provide an existing applicable approval record if already approved; otherwise Owner must decide retain/replace/drop for this exact identity.
- G1: Full independently derived BEFORE INSERT validator and event-first initial allocation are missing.
- G4: Authorized first owner creation and exact event-first Permit/Record ordering remain unresolved.
- G5: Supported restoration proof and exact SQL transition deadlines are not established; D9A remains disabled.
- G6: Exact one-time counter/receipt/application schedule is missing; no Prepare-to-Ride-to-Publish activation.
- G9: Complete exact effect equations, durable authority and atomic release schedule remain unimplemented.
- G10: Supported finalization SQL proof and whole-namespace post-seal admission boundary are missing.
- retain: Requires explicit approval of these exact bytes and invariant coverage; does not authorize installation or successful writes.
- replace: Requires a source-linked exact replacement, preserved original, coverage/authority review and explicit approval before any later activation.
- drop: Requires explicit removal approval and documented alternative coverage or accepted gap; never silently removes a production guard.
Required record: FALLBACK_DENIAL:v2_blocked_permits_delete; exact definition SHA-256 45e80e253c8a274e1f5221c45d54f5692d61c9dc68a3e35d351b8beb5b2eac23; bound source identity; retain/replace/drop; rationale, coverage and supersession/conflict resolution. No operational acceptance implied.

### FALLBACK_DENIAL:v2_blocked_permits_insert

Status: MISSING_APPROVAL. Proposed disposition: retain (source proposal only).
Target: permits; timing: BEFORE; events: INSERT; WHEN: none.
Definition SHA-256: 4d01e5a4cd1a1922744caa45426fc702b83ab7646904fbe3e102d094d764b015
Source: artifacts/rahal/lib/rawEvidence/persistence/guardSpecification.node.ts :: V2_DESIGN_GUARD_SPECIFICATION.definitions :: 799d11d3ef63d7756ada1a0f17a80c1a13e78097562ceda63e9f9ed837697f89
Disposition source: artifacts/rahal/lib/rawEvidence/persistence/guardSpecification.node.ts :: V2_DESIGN_GUARD_SPECIFICATION.definitions
Invariant: G1: Exact next event identity, contiguous position, typed evidence, reduced image and cost. G4: Immutable creator and canonical Candidate owner; complete tuples; D8 P1 never owns. G5: Legal lifecycle; active state and phase agree; only proven restoration; terminal quarantine. G6: One publication; immutable counter, ordinal, commit, receipt and source-event ancestry. G9: Exact authorized safe grants, conversions, charges and once-only release. G10: Frozen prefix, final evidence, replay and publication obligations; immutable seal.
Historical evidence: {"decision":"retain","operationalTransition":false,"purpose":"FAIL_CLOSED_ONLY"}
Current authenticated per-definition Owner evidence: NONE VERIFIED.

```sql
CREATE TRIGGER v2_blocked_permits_insert BEFORE INSERT ON permits BEGIN SELECT RAISE(ABORT, 'V2_OPERATIONAL_GUARD_SPECIFICATION_INCOMPLETE'); END
```

- No independently verified current Owner record approves this exact candidate definition and disposition.
- Provide an existing applicable approval record if already approved; otherwise Owner must decide retain/replace/drop for this exact identity.
- G1: Full independently derived BEFORE INSERT validator and event-first initial allocation are missing.
- G4: Authorized first owner creation and exact event-first Permit/Record ordering remain unresolved.
- G5: Supported restoration proof and exact SQL transition deadlines are not established; D9A remains disabled.
- G6: Exact one-time counter/receipt/application schedule is missing; no Prepare-to-Ride-to-Publish activation.
- G9: Complete exact effect equations, durable authority and atomic release schedule remain unimplemented.
- G10: Supported finalization SQL proof and whole-namespace post-seal admission boundary are missing.
- retain: Requires explicit approval of these exact bytes and invariant coverage; does not authorize installation or successful writes.
- replace: Requires a source-linked exact replacement, preserved original, coverage/authority review and explicit approval before any later activation.
- drop: Requires explicit removal approval and documented alternative coverage or accepted gap; never silently removes a production guard.
Required record: FALLBACK_DENIAL:v2_blocked_permits_insert; exact definition SHA-256 4d01e5a4cd1a1922744caa45426fc702b83ab7646904fbe3e102d094d764b015; bound source identity; retain/replace/drop; rationale, coverage and supersession/conflict resolution. No operational acceptance implied.

### FALLBACK_DENIAL:v2_blocked_permits_update

Status: MISSING_APPROVAL. Proposed disposition: retain (source proposal only).
Target: permits; timing: BEFORE; events: UPDATE; WHEN: none.
Definition SHA-256: 347c2b99f966066430c126a042007fa4b190ced2544e85dfdd9a6df296b0da0c
Source: artifacts/rahal/lib/rawEvidence/persistence/guardSpecification.node.ts :: V2_DESIGN_GUARD_SPECIFICATION.definitions :: 799d11d3ef63d7756ada1a0f17a80c1a13e78097562ceda63e9f9ed837697f89
Disposition source: artifacts/rahal/lib/rawEvidence/persistence/guardSpecification.node.ts :: V2_DESIGN_GUARD_SPECIFICATION.definitions
Invariant: G1: Exact next event identity, contiguous position, typed evidence, reduced image and cost. G4: Immutable creator and canonical Candidate owner; complete tuples; D8 P1 never owns. G5: Legal lifecycle; active state and phase agree; only proven restoration; terminal quarantine. G6: One publication; immutable counter, ordinal, commit, receipt and source-event ancestry. G9: Exact authorized safe grants, conversions, charges and once-only release. G10: Frozen prefix, final evidence, replay and publication obligations; immutable seal.
Historical evidence: {"decision":"retain","operationalTransition":false,"purpose":"FAIL_CLOSED_ONLY"}
Current authenticated per-definition Owner evidence: NONE VERIFIED.

```sql
CREATE TRIGGER v2_blocked_permits_update BEFORE UPDATE ON permits BEGIN SELECT RAISE(ABORT, 'V2_OPERATIONAL_GUARD_SPECIFICATION_INCOMPLETE'); END
```

- No independently verified current Owner record approves this exact candidate definition and disposition.
- Provide an existing applicable approval record if already approved; otherwise Owner must decide retain/replace/drop for this exact identity.
- G1: Full independently derived BEFORE INSERT validator and event-first initial allocation are missing.
- G4: Authorized first owner creation and exact event-first Permit/Record ordering remain unresolved.
- G5: Supported restoration proof and exact SQL transition deadlines are not established; D9A remains disabled.
- G6: Exact one-time counter/receipt/application schedule is missing; no Prepare-to-Ride-to-Publish activation.
- G9: Complete exact effect equations, durable authority and atomic release schedule remain unimplemented.
- G10: Supported finalization SQL proof and whole-namespace post-seal admission boundary are missing.
- retain: Requires explicit approval of these exact bytes and invariant coverage; does not authorize installation or successful writes.
- replace: Requires a source-linked exact replacement, preserved original, coverage/authority review and explicit approval before any later activation.
- drop: Requires explicit removal approval and documented alternative coverage or accepted gap; never silently removes a production guard.
Required record: FALLBACK_DENIAL:v2_blocked_permits_update; exact definition SHA-256 347c2b99f966066430c126a042007fa4b190ced2544e85dfdd9a6df296b0da0c; bound source identity; retain/replace/drop; rationale, coverage and supersession/conflict resolution. No operational acceptance implied.

### FALLBACK_DENIAL:v2_blocked_records_delete

Status: MISSING_APPROVAL. Proposed disposition: retain (source proposal only).
Target: records; timing: BEFORE; events: DELETE; WHEN: none.
Definition SHA-256: 1c659daa67fd47ac2323af26e7bca11b53d7f0dca7a3dc73f49718d8127a4cdc
Source: artifacts/rahal/lib/rawEvidence/persistence/guardSpecification.node.ts :: V2_DESIGN_GUARD_SPECIFICATION.definitions :: 799d11d3ef63d7756ada1a0f17a80c1a13e78097562ceda63e9f9ed837697f89
Disposition source: artifacts/rahal/lib/rawEvidence/persistence/guardSpecification.node.ts :: V2_DESIGN_GUARD_SPECIFICATION.definitions
Invariant: G1: Exact next event identity, contiguous position, typed evidence, reduced image and cost. G4: Immutable creator and canonical Candidate owner; complete tuples; D8 P1 never owns. G5: Legal lifecycle; active state and phase agree; only proven restoration; terminal quarantine. G6: One publication; immutable counter, ordinal, commit, receipt and source-event ancestry. G9: Exact authorized safe grants, conversions, charges and once-only release. G10: Frozen prefix, final evidence, replay and publication obligations; immutable seal.
Historical evidence: {"decision":"retain","operationalTransition":false,"purpose":"FAIL_CLOSED_ONLY"}
Current authenticated per-definition Owner evidence: NONE VERIFIED.

```sql
CREATE TRIGGER v2_blocked_records_delete BEFORE DELETE ON records BEGIN SELECT RAISE(ABORT, 'V2_OPERATIONAL_GUARD_SPECIFICATION_INCOMPLETE'); END
```

- No independently verified current Owner record approves this exact candidate definition and disposition.
- Provide an existing applicable approval record if already approved; otherwise Owner must decide retain/replace/drop for this exact identity.
- G1: Full independently derived BEFORE INSERT validator and event-first initial allocation are missing.
- G4: Authorized first owner creation and exact event-first Permit/Record ordering remain unresolved.
- G5: Supported restoration proof and exact SQL transition deadlines are not established; D9A remains disabled.
- G6: Exact one-time counter/receipt/application schedule is missing; no Prepare-to-Ride-to-Publish activation.
- G9: Complete exact effect equations, durable authority and atomic release schedule remain unimplemented.
- G10: Supported finalization SQL proof and whole-namespace post-seal admission boundary are missing.
- retain: Requires explicit approval of these exact bytes and invariant coverage; does not authorize installation or successful writes.
- replace: Requires a source-linked exact replacement, preserved original, coverage/authority review and explicit approval before any later activation.
- drop: Requires explicit removal approval and documented alternative coverage or accepted gap; never silently removes a production guard.
Required record: FALLBACK_DENIAL:v2_blocked_records_delete; exact definition SHA-256 1c659daa67fd47ac2323af26e7bca11b53d7f0dca7a3dc73f49718d8127a4cdc; bound source identity; retain/replace/drop; rationale, coverage and supersession/conflict resolution. No operational acceptance implied.

### FALLBACK_DENIAL:v2_blocked_records_insert

Status: MISSING_APPROVAL. Proposed disposition: retain (source proposal only).
Target: records; timing: BEFORE; events: INSERT; WHEN: none.
Definition SHA-256: 33122d1811199a6cfc1c6c09d805641ef602567a9ae1285b04672d0a366663a6
Source: artifacts/rahal/lib/rawEvidence/persistence/guardSpecification.node.ts :: V2_DESIGN_GUARD_SPECIFICATION.definitions :: 799d11d3ef63d7756ada1a0f17a80c1a13e78097562ceda63e9f9ed837697f89
Disposition source: artifacts/rahal/lib/rawEvidence/persistence/guardSpecification.node.ts :: V2_DESIGN_GUARD_SPECIFICATION.definitions
Invariant: G1: Exact next event identity, contiguous position, typed evidence, reduced image and cost. G4: Immutable creator and canonical Candidate owner; complete tuples; D8 P1 never owns. G5: Legal lifecycle; active state and phase agree; only proven restoration; terminal quarantine. G6: One publication; immutable counter, ordinal, commit, receipt and source-event ancestry. G9: Exact authorized safe grants, conversions, charges and once-only release. G10: Frozen prefix, final evidence, replay and publication obligations; immutable seal.
Historical evidence: {"decision":"retain","operationalTransition":false,"purpose":"FAIL_CLOSED_ONLY"}
Current authenticated per-definition Owner evidence: NONE VERIFIED.

```sql
CREATE TRIGGER v2_blocked_records_insert BEFORE INSERT ON records BEGIN SELECT RAISE(ABORT, 'V2_OPERATIONAL_GUARD_SPECIFICATION_INCOMPLETE'); END
```

- No independently verified current Owner record approves this exact candidate definition and disposition.
- Provide an existing applicable approval record if already approved; otherwise Owner must decide retain/replace/drop for this exact identity.
- G1: Full independently derived BEFORE INSERT validator and event-first initial allocation are missing.
- G4: Authorized first owner creation and exact event-first Permit/Record ordering remain unresolved.
- G5: Supported restoration proof and exact SQL transition deadlines are not established; D9A remains disabled.
- G6: Exact one-time counter/receipt/application schedule is missing; no Prepare-to-Ride-to-Publish activation.
- G9: Complete exact effect equations, durable authority and atomic release schedule remain unimplemented.
- G10: Supported finalization SQL proof and whole-namespace post-seal admission boundary are missing.
- retain: Requires explicit approval of these exact bytes and invariant coverage; does not authorize installation or successful writes.
- replace: Requires a source-linked exact replacement, preserved original, coverage/authority review and explicit approval before any later activation.
- drop: Requires explicit removal approval and documented alternative coverage or accepted gap; never silently removes a production guard.
Required record: FALLBACK_DENIAL:v2_blocked_records_insert; exact definition SHA-256 33122d1811199a6cfc1c6c09d805641ef602567a9ae1285b04672d0a366663a6; bound source identity; retain/replace/drop; rationale, coverage and supersession/conflict resolution. No operational acceptance implied.

### FALLBACK_DENIAL:v2_blocked_records_update

Status: MISSING_APPROVAL. Proposed disposition: retain (source proposal only).
Target: records; timing: BEFORE; events: UPDATE; WHEN: none.
Definition SHA-256: 37ac8436ad3b0e4afb3bd9c0116e392ad239c60f0c21cb331c5cc8fca6d73d36
Source: artifacts/rahal/lib/rawEvidence/persistence/guardSpecification.node.ts :: V2_DESIGN_GUARD_SPECIFICATION.definitions :: 799d11d3ef63d7756ada1a0f17a80c1a13e78097562ceda63e9f9ed837697f89
Disposition source: artifacts/rahal/lib/rawEvidence/persistence/guardSpecification.node.ts :: V2_DESIGN_GUARD_SPECIFICATION.definitions
Invariant: G1: Exact next event identity, contiguous position, typed evidence, reduced image and cost. G4: Immutable creator and canonical Candidate owner; complete tuples; D8 P1 never owns. G5: Legal lifecycle; active state and phase agree; only proven restoration; terminal quarantine. G6: One publication; immutable counter, ordinal, commit, receipt and source-event ancestry. G9: Exact authorized safe grants, conversions, charges and once-only release. G10: Frozen prefix, final evidence, replay and publication obligations; immutable seal.
Historical evidence: {"decision":"retain","operationalTransition":false,"purpose":"FAIL_CLOSED_ONLY"}
Current authenticated per-definition Owner evidence: NONE VERIFIED.

```sql
CREATE TRIGGER v2_blocked_records_update BEFORE UPDATE ON records BEGIN SELECT RAISE(ABORT, 'V2_OPERATIONAL_GUARD_SPECIFICATION_INCOMPLETE'); END
```

- No independently verified current Owner record approves this exact candidate definition and disposition.
- Provide an existing applicable approval record if already approved; otherwise Owner must decide retain/replace/drop for this exact identity.
- G1: Full independently derived BEFORE INSERT validator and event-first initial allocation are missing.
- G4: Authorized first owner creation and exact event-first Permit/Record ordering remain unresolved.
- G5: Supported restoration proof and exact SQL transition deadlines are not established; D9A remains disabled.
- G6: Exact one-time counter/receipt/application schedule is missing; no Prepare-to-Ride-to-Publish activation.
- G9: Complete exact effect equations, durable authority and atomic release schedule remain unimplemented.
- G10: Supported finalization SQL proof and whole-namespace post-seal admission boundary are missing.
- retain: Requires explicit approval of these exact bytes and invariant coverage; does not authorize installation or successful writes.
- replace: Requires a source-linked exact replacement, preserved original, coverage/authority review and explicit approval before any later activation.
- drop: Requires explicit removal approval and documented alternative coverage or accepted gap; never silently removes a production guard.
Required record: FALLBACK_DENIAL:v2_blocked_records_update; exact definition SHA-256 37ac8436ad3b0e4afb3bd9c0116e392ad239c60f0c21cb331c5cc8fca6d73d36; bound source identity; retain/replace/drop; rationale, coverage and supersession/conflict resolution. No operational acceptance implied.

### FALLBACK_DENIAL:v2_blocked_rides_delete

Status: MISSING_APPROVAL. Proposed disposition: retain (source proposal only).
Target: rides; timing: BEFORE; events: DELETE; WHEN: none.
Definition SHA-256: b988869b27c6d4d8ef33a27d0f500afc492adc1ae1cfa22829978961d3a0134e
Source: artifacts/rahal/lib/rawEvidence/persistence/guardSpecification.node.ts :: V2_DESIGN_GUARD_SPECIFICATION.definitions :: 799d11d3ef63d7756ada1a0f17a80c1a13e78097562ceda63e9f9ed837697f89
Disposition source: artifacts/rahal/lib/rawEvidence/persistence/guardSpecification.node.ts :: V2_DESIGN_GUARD_SPECIFICATION.definitions
Invariant: G6: One publication; immutable counter, ordinal, commit, receipt and source-event ancestry. G7: Fixed repository/profile identity and immutable incarnation; safe exact monotone counters. G9: Exact authorized safe grants, conversions, charges and once-only release.
Historical evidence: {"decision":"retain","operationalTransition":false,"purpose":"FAIL_CLOSED_ONLY"}
Current authenticated per-definition Owner evidence: NONE VERIFIED.

```sql
CREATE TRIGGER v2_blocked_rides_delete BEFORE DELETE ON rides BEGIN SELECT RAISE(ABORT, 'V2_OPERATIONAL_GUARD_SPECIFICATION_INCOMPLETE'); END
```

- No independently verified current Owner record approves this exact candidate definition and disposition.
- Provide an existing applicable approval record if already approved; otherwise Owner must decide retain/replace/drop for this exact identity.
- G6: Exact one-time counter/receipt/application schedule is missing; no Prepare-to-Ride-to-Publish activation.
- G7: Trusted V2 initialization and exact admitted deltas are not integrated; CHECK domains do not prove monotonic history.
- G9: Complete exact effect equations, durable authority and atomic release schedule remain unimplemented.
- retain: Requires explicit approval of these exact bytes and invariant coverage; does not authorize installation or successful writes.
- replace: Requires a source-linked exact replacement, preserved original, coverage/authority review and explicit approval before any later activation.
- drop: Requires explicit removal approval and documented alternative coverage or accepted gap; never silently removes a production guard.
Required record: FALLBACK_DENIAL:v2_blocked_rides_delete; exact definition SHA-256 b988869b27c6d4d8ef33a27d0f500afc492adc1ae1cfa22829978961d3a0134e; bound source identity; retain/replace/drop; rationale, coverage and supersession/conflict resolution. No operational acceptance implied.

### FALLBACK_DENIAL:v2_blocked_rides_insert

Status: MISSING_APPROVAL. Proposed disposition: retain (source proposal only).
Target: rides; timing: BEFORE; events: INSERT; WHEN: none.
Definition SHA-256: ca6057609cb31b358b8f89a42314adfa9900787acb87d91cc756dae247d77f9c
Source: artifacts/rahal/lib/rawEvidence/persistence/guardSpecification.node.ts :: V2_DESIGN_GUARD_SPECIFICATION.definitions :: 799d11d3ef63d7756ada1a0f17a80c1a13e78097562ceda63e9f9ed837697f89
Disposition source: artifacts/rahal/lib/rawEvidence/persistence/guardSpecification.node.ts :: V2_DESIGN_GUARD_SPECIFICATION.definitions
Invariant: G6: One publication; immutable counter, ordinal, commit, receipt and source-event ancestry. G7: Fixed repository/profile identity and immutable incarnation; safe exact monotone counters. G9: Exact authorized safe grants, conversions, charges and once-only release.
Historical evidence: {"decision":"retain","operationalTransition":false,"purpose":"FAIL_CLOSED_ONLY"}
Current authenticated per-definition Owner evidence: NONE VERIFIED.

```sql
CREATE TRIGGER v2_blocked_rides_insert BEFORE INSERT ON rides BEGIN SELECT RAISE(ABORT, 'V2_OPERATIONAL_GUARD_SPECIFICATION_INCOMPLETE'); END
```

- No independently verified current Owner record approves this exact candidate definition and disposition.
- Provide an existing applicable approval record if already approved; otherwise Owner must decide retain/replace/drop for this exact identity.
- G6: Exact one-time counter/receipt/application schedule is missing; no Prepare-to-Ride-to-Publish activation.
- G7: Trusted V2 initialization and exact admitted deltas are not integrated; CHECK domains do not prove monotonic history.
- G9: Complete exact effect equations, durable authority and atomic release schedule remain unimplemented.
- retain: Requires explicit approval of these exact bytes and invariant coverage; does not authorize installation or successful writes.
- replace: Requires a source-linked exact replacement, preserved original, coverage/authority review and explicit approval before any later activation.
- drop: Requires explicit removal approval and documented alternative coverage or accepted gap; never silently removes a production guard.
Required record: FALLBACK_DENIAL:v2_blocked_rides_insert; exact definition SHA-256 ca6057609cb31b358b8f89a42314adfa9900787acb87d91cc756dae247d77f9c; bound source identity; retain/replace/drop; rationale, coverage and supersession/conflict resolution. No operational acceptance implied.

### FALLBACK_DENIAL:v2_blocked_rides_update

Status: MISSING_APPROVAL. Proposed disposition: retain (source proposal only).
Target: rides; timing: BEFORE; events: UPDATE; WHEN: none.
Definition SHA-256: 0adac5e754ac3da5f85cad03f9f3cff62f04e6899c76622514f9206315022089
Source: artifacts/rahal/lib/rawEvidence/persistence/guardSpecification.node.ts :: V2_DESIGN_GUARD_SPECIFICATION.definitions :: 799d11d3ef63d7756ada1a0f17a80c1a13e78097562ceda63e9f9ed837697f89
Disposition source: artifacts/rahal/lib/rawEvidence/persistence/guardSpecification.node.ts :: V2_DESIGN_GUARD_SPECIFICATION.definitions
Invariant: G6: One publication; immutable counter, ordinal, commit, receipt and source-event ancestry. G7: Fixed repository/profile identity and immutable incarnation; safe exact monotone counters. G9: Exact authorized safe grants, conversions, charges and once-only release.
Historical evidence: {"decision":"retain","operationalTransition":false,"purpose":"FAIL_CLOSED_ONLY"}
Current authenticated per-definition Owner evidence: NONE VERIFIED.

```sql
CREATE TRIGGER v2_blocked_rides_update BEFORE UPDATE ON rides BEGIN SELECT RAISE(ABORT, 'V2_OPERATIONAL_GUARD_SPECIFICATION_INCOMPLETE'); END
```

- No independently verified current Owner record approves this exact candidate definition and disposition.
- Provide an existing applicable approval record if already approved; otherwise Owner must decide retain/replace/drop for this exact identity.
- G6: Exact one-time counter/receipt/application schedule is missing; no Prepare-to-Ride-to-Publish activation.
- G7: Trusted V2 initialization and exact admitted deltas are not integrated; CHECK domains do not prove monotonic history.
- G9: Complete exact effect equations, durable authority and atomic release schedule remain unimplemented.
- retain: Requires explicit approval of these exact bytes and invariant coverage; does not authorize installation or successful writes.
- replace: Requires a source-linked exact replacement, preserved original, coverage/authority review and explicit approval before any later activation.
- drop: Requires explicit removal approval and documented alternative coverage or accepted gap; never silently removes a production guard.
Required record: FALLBACK_DENIAL:v2_blocked_rides_update; exact definition SHA-256 0adac5e754ac3da5f85cad03f9f3cff62f04e6899c76622514f9206315022089; bound source identity; retain/replace/drop; rationale, coverage and supersession/conflict resolution. No operational acceptance implied.

### FALLBACK_DENIAL:v2_blocked_scopes_delete

Status: MISSING_APPROVAL. Proposed disposition: retain (source proposal only).
Target: scopes; timing: BEFORE; events: DELETE; WHEN: none.
Definition SHA-256: e0a3509e067b3830adbb1299cea0bbe6ad0bbe4db246afb539b59c6bd519c912
Source: artifacts/rahal/lib/rawEvidence/persistence/guardSpecification.node.ts :: V2_DESIGN_GUARD_SPECIFICATION.definitions :: 799d11d3ef63d7756ada1a0f17a80c1a13e78097562ceda63e9f9ed837697f89
Disposition source: artifacts/rahal/lib/rawEvidence/persistence/guardSpecification.node.ts :: V2_DESIGN_GUARD_SPECIFICATION.definitions
Invariant: G1: Exact next event identity, contiguous position, typed evidence, reduced image and cost. G3: Journal append-only; no unauthorized Ledger insert, update, delete or implicit replacement. G7: Fixed repository/profile identity and immutable incarnation; safe exact monotone counters. G10: Frozen prefix, final evidence, replay and publication obligations; immutable seal.
Historical evidence: {"decision":"retain","operationalTransition":false,"purpose":"FAIL_CLOSED_ONLY"}
Current authenticated per-definition Owner evidence: NONE VERIFIED.

```sql
CREATE TRIGGER v2_blocked_scopes_delete BEFORE DELETE ON scopes BEGIN SELECT RAISE(ABORT, 'V2_OPERATIONAL_GUARD_SPECIFICATION_INCOMPLETE'); END
```

- No independently verified current Owner record approves this exact candidate definition and disposition.
- Provide an existing applicable approval record if already approved; otherwise Owner must decide retain/replace/drop for this exact identity.
- G1: Full independently derived BEFORE INSERT validator and event-first initial allocation are missing.
- G3: Live private Core-to-SQL writer binding is absent. Persisted rows, actor labels and matching images do not authorize SQL.
- G7: Trusted V2 initialization and exact admitted deltas are not integrated; CHECK domains do not prove monotonic history.
- G10: Supported finalization SQL proof and whole-namespace post-seal admission boundary are missing.
- retain: Requires explicit approval of these exact bytes and invariant coverage; does not authorize installation or successful writes.
- replace: Requires a source-linked exact replacement, preserved original, coverage/authority review and explicit approval before any later activation.
- drop: Requires explicit removal approval and documented alternative coverage or accepted gap; never silently removes a production guard.
Required record: FALLBACK_DENIAL:v2_blocked_scopes_delete; exact definition SHA-256 e0a3509e067b3830adbb1299cea0bbe6ad0bbe4db246afb539b59c6bd519c912; bound source identity; retain/replace/drop; rationale, coverage and supersession/conflict resolution. No operational acceptance implied.

### FALLBACK_DENIAL:v2_blocked_scopes_insert

Status: MISSING_APPROVAL. Proposed disposition: retain (source proposal only).
Target: scopes; timing: BEFORE; events: INSERT; WHEN: none.
Definition SHA-256: 5565ea28743d17f8609f3f5ce80b63d4da92c07d3bca95281bd2d5c5b2dfd3ae
Source: artifacts/rahal/lib/rawEvidence/persistence/guardSpecification.node.ts :: V2_DESIGN_GUARD_SPECIFICATION.definitions :: 799d11d3ef63d7756ada1a0f17a80c1a13e78097562ceda63e9f9ed837697f89
Disposition source: artifacts/rahal/lib/rawEvidence/persistence/guardSpecification.node.ts :: V2_DESIGN_GUARD_SPECIFICATION.definitions
Invariant: G1: Exact next event identity, contiguous position, typed evidence, reduced image and cost. G3: Journal append-only; no unauthorized Ledger insert, update, delete or implicit replacement. G7: Fixed repository/profile identity and immutable incarnation; safe exact monotone counters. G10: Frozen prefix, final evidence, replay and publication obligations; immutable seal.
Historical evidence: {"decision":"retain","operationalTransition":false,"purpose":"FAIL_CLOSED_ONLY"}
Current authenticated per-definition Owner evidence: NONE VERIFIED.

```sql
CREATE TRIGGER v2_blocked_scopes_insert BEFORE INSERT ON scopes BEGIN SELECT RAISE(ABORT, 'V2_OPERATIONAL_GUARD_SPECIFICATION_INCOMPLETE'); END
```

- No independently verified current Owner record approves this exact candidate definition and disposition.
- Provide an existing applicable approval record if already approved; otherwise Owner must decide retain/replace/drop for this exact identity.
- G1: Full independently derived BEFORE INSERT validator and event-first initial allocation are missing.
- G3: Live private Core-to-SQL writer binding is absent. Persisted rows, actor labels and matching images do not authorize SQL.
- G7: Trusted V2 initialization and exact admitted deltas are not integrated; CHECK domains do not prove monotonic history.
- G10: Supported finalization SQL proof and whole-namespace post-seal admission boundary are missing.
- retain: Requires explicit approval of these exact bytes and invariant coverage; does not authorize installation or successful writes.
- replace: Requires a source-linked exact replacement, preserved original, coverage/authority review and explicit approval before any later activation.
- drop: Requires explicit removal approval and documented alternative coverage or accepted gap; never silently removes a production guard.
Required record: FALLBACK_DENIAL:v2_blocked_scopes_insert; exact definition SHA-256 5565ea28743d17f8609f3f5ce80b63d4da92c07d3bca95281bd2d5c5b2dfd3ae; bound source identity; retain/replace/drop; rationale, coverage and supersession/conflict resolution. No operational acceptance implied.

### FALLBACK_DENIAL:v2_blocked_scopes_update

Status: MISSING_APPROVAL. Proposed disposition: retain (source proposal only).
Target: scopes; timing: BEFORE; events: UPDATE; WHEN: none.
Definition SHA-256: 19c4705171fbdadcc37410ae8d578a5713949171a253894e6c51602a54818115
Source: artifacts/rahal/lib/rawEvidence/persistence/guardSpecification.node.ts :: V2_DESIGN_GUARD_SPECIFICATION.definitions :: 799d11d3ef63d7756ada1a0f17a80c1a13e78097562ceda63e9f9ed837697f89
Disposition source: artifacts/rahal/lib/rawEvidence/persistence/guardSpecification.node.ts :: V2_DESIGN_GUARD_SPECIFICATION.definitions
Invariant: G1: Exact next event identity, contiguous position, typed evidence, reduced image and cost. G3: Journal append-only; no unauthorized Ledger insert, update, delete or implicit replacement. G7: Fixed repository/profile identity and immutable incarnation; safe exact monotone counters. G10: Frozen prefix, final evidence, replay and publication obligations; immutable seal.
Historical evidence: {"decision":"retain","operationalTransition":false,"purpose":"FAIL_CLOSED_ONLY"}
Current authenticated per-definition Owner evidence: NONE VERIFIED.

```sql
CREATE TRIGGER v2_blocked_scopes_update BEFORE UPDATE ON scopes BEGIN SELECT RAISE(ABORT, 'V2_OPERATIONAL_GUARD_SPECIFICATION_INCOMPLETE'); END
```

- No independently verified current Owner record approves this exact candidate definition and disposition.
- Provide an existing applicable approval record if already approved; otherwise Owner must decide retain/replace/drop for this exact identity.
- G1: Full independently derived BEFORE INSERT validator and event-first initial allocation are missing.
- G3: Live private Core-to-SQL writer binding is absent. Persisted rows, actor labels and matching images do not authorize SQL.
- G7: Trusted V2 initialization and exact admitted deltas are not integrated; CHECK domains do not prove monotonic history.
- G10: Supported finalization SQL proof and whole-namespace post-seal admission boundary are missing.
- retain: Requires explicit approval of these exact bytes and invariant coverage; does not authorize installation or successful writes.
- replace: Requires a source-linked exact replacement, preserved original, coverage/authority review and explicit approval before any later activation.
- drop: Requires explicit removal approval and documented alternative coverage or accepted gap; never silently removes a production guard.
Required record: FALLBACK_DENIAL:v2_blocked_scopes_update; exact definition SHA-256 19c4705171fbdadcc37410ae8d578a5713949171a253894e6c51602a54818115; bound source identity; retain/replace/drop; rationale, coverage and supersession/conflict resolution. No operational acceptance implied.

### FALLBACK_DENIAL:v2_blocked_sessions_delete

Status: MISSING_APPROVAL. Proposed disposition: retain (source proposal only).
Target: sessions; timing: BEFORE; events: DELETE; WHEN: none.
Definition SHA-256: 9579cb2c642f9f1e8817aecdb72f2872a47d904a36e486008085dcc6b3c0aa4c
Source: artifacts/rahal/lib/rawEvidence/persistence/guardSpecification.node.ts :: V2_DESIGN_GUARD_SPECIFICATION.definitions :: 799d11d3ef63d7756ada1a0f17a80c1a13e78097562ceda63e9f9ed837697f89
Disposition source: artifacts/rahal/lib/rawEvidence/persistence/guardSpecification.node.ts :: V2_DESIGN_GUARD_SPECIFICATION.definitions
Invariant: G1: Exact next event identity, contiguous position, typed evidence, reduced image and cost. G7: Fixed repository/profile identity and immutable incarnation; safe exact monotone counters. G10: Frozen prefix, final evidence, replay and publication obligations; immutable seal.
Historical evidence: {"decision":"retain","operationalTransition":false,"purpose":"FAIL_CLOSED_ONLY"}
Current authenticated per-definition Owner evidence: NONE VERIFIED.

```sql
CREATE TRIGGER v2_blocked_sessions_delete BEFORE DELETE ON sessions BEGIN SELECT RAISE(ABORT, 'V2_OPERATIONAL_GUARD_SPECIFICATION_INCOMPLETE'); END
```

- No independently verified current Owner record approves this exact candidate definition and disposition.
- Provide an existing applicable approval record if already approved; otherwise Owner must decide retain/replace/drop for this exact identity.
- G1: Full independently derived BEFORE INSERT validator and event-first initial allocation are missing.
- G7: Trusted V2 initialization and exact admitted deltas are not integrated; CHECK domains do not prove monotonic history.
- G10: Supported finalization SQL proof and whole-namespace post-seal admission boundary are missing.
- retain: Requires explicit approval of these exact bytes and invariant coverage; does not authorize installation or successful writes.
- replace: Requires a source-linked exact replacement, preserved original, coverage/authority review and explicit approval before any later activation.
- drop: Requires explicit removal approval and documented alternative coverage or accepted gap; never silently removes a production guard.
Required record: FALLBACK_DENIAL:v2_blocked_sessions_delete; exact definition SHA-256 9579cb2c642f9f1e8817aecdb72f2872a47d904a36e486008085dcc6b3c0aa4c; bound source identity; retain/replace/drop; rationale, coverage and supersession/conflict resolution. No operational acceptance implied.

### FALLBACK_DENIAL:v2_blocked_sessions_insert

Status: MISSING_APPROVAL. Proposed disposition: retain (source proposal only).
Target: sessions; timing: BEFORE; events: INSERT; WHEN: none.
Definition SHA-256: 13a6f8286d7126efae140d974efa484fa0be8413f8f6f52ab2d572dc914c7134
Source: artifacts/rahal/lib/rawEvidence/persistence/guardSpecification.node.ts :: V2_DESIGN_GUARD_SPECIFICATION.definitions :: 799d11d3ef63d7756ada1a0f17a80c1a13e78097562ceda63e9f9ed837697f89
Disposition source: artifacts/rahal/lib/rawEvidence/persistence/guardSpecification.node.ts :: V2_DESIGN_GUARD_SPECIFICATION.definitions
Invariant: G1: Exact next event identity, contiguous position, typed evidence, reduced image and cost. G7: Fixed repository/profile identity and immutable incarnation; safe exact monotone counters. G10: Frozen prefix, final evidence, replay and publication obligations; immutable seal.
Historical evidence: {"decision":"retain","operationalTransition":false,"purpose":"FAIL_CLOSED_ONLY"}
Current authenticated per-definition Owner evidence: NONE VERIFIED.

```sql
CREATE TRIGGER v2_blocked_sessions_insert BEFORE INSERT ON sessions BEGIN SELECT RAISE(ABORT, 'V2_OPERATIONAL_GUARD_SPECIFICATION_INCOMPLETE'); END
```

- No independently verified current Owner record approves this exact candidate definition and disposition.
- Provide an existing applicable approval record if already approved; otherwise Owner must decide retain/replace/drop for this exact identity.
- G1: Full independently derived BEFORE INSERT validator and event-first initial allocation are missing.
- G7: Trusted V2 initialization and exact admitted deltas are not integrated; CHECK domains do not prove monotonic history.
- G10: Supported finalization SQL proof and whole-namespace post-seal admission boundary are missing.
- retain: Requires explicit approval of these exact bytes and invariant coverage; does not authorize installation or successful writes.
- replace: Requires a source-linked exact replacement, preserved original, coverage/authority review and explicit approval before any later activation.
- drop: Requires explicit removal approval and documented alternative coverage or accepted gap; never silently removes a production guard.
Required record: FALLBACK_DENIAL:v2_blocked_sessions_insert; exact definition SHA-256 13a6f8286d7126efae140d974efa484fa0be8413f8f6f52ab2d572dc914c7134; bound source identity; retain/replace/drop; rationale, coverage and supersession/conflict resolution. No operational acceptance implied.

### FALLBACK_DENIAL:v2_blocked_sessions_update

Status: MISSING_APPROVAL. Proposed disposition: retain (source proposal only).
Target: sessions; timing: BEFORE; events: UPDATE; WHEN: none.
Definition SHA-256: c1cbf10ed467371fc535fe201e3376da8aa076564483bceec28e69133f71968b
Source: artifacts/rahal/lib/rawEvidence/persistence/guardSpecification.node.ts :: V2_DESIGN_GUARD_SPECIFICATION.definitions :: 799d11d3ef63d7756ada1a0f17a80c1a13e78097562ceda63e9f9ed837697f89
Disposition source: artifacts/rahal/lib/rawEvidence/persistence/guardSpecification.node.ts :: V2_DESIGN_GUARD_SPECIFICATION.definitions
Invariant: G1: Exact next event identity, contiguous position, typed evidence, reduced image and cost. G7: Fixed repository/profile identity and immutable incarnation; safe exact monotone counters. G10: Frozen prefix, final evidence, replay and publication obligations; immutable seal.
Historical evidence: {"decision":"retain","operationalTransition":false,"purpose":"FAIL_CLOSED_ONLY"}
Current authenticated per-definition Owner evidence: NONE VERIFIED.

```sql
CREATE TRIGGER v2_blocked_sessions_update BEFORE UPDATE ON sessions BEGIN SELECT RAISE(ABORT, 'V2_OPERATIONAL_GUARD_SPECIFICATION_INCOMPLETE'); END
```

- No independently verified current Owner record approves this exact candidate definition and disposition.
- Provide an existing applicable approval record if already approved; otherwise Owner must decide retain/replace/drop for this exact identity.
- G1: Full independently derived BEFORE INSERT validator and event-first initial allocation are missing.
- G7: Trusted V2 initialization and exact admitted deltas are not integrated; CHECK domains do not prove monotonic history.
- G10: Supported finalization SQL proof and whole-namespace post-seal admission boundary are missing.
- retain: Requires explicit approval of these exact bytes and invariant coverage; does not authorize installation or successful writes.
- replace: Requires a source-linked exact replacement, preserved original, coverage/authority review and explicit approval before any later activation.
- drop: Requires explicit removal approval and documented alternative coverage or accepted gap; never silently removes a production guard.
Required record: FALLBACK_DENIAL:v2_blocked_sessions_update; exact definition SHA-256 c1cbf10ed467371fc535fe201e3376da8aa076564483bceec28e69133f71968b; bound source identity; retain/replace/drop; rationale, coverage and supersession/conflict resolution. No operational acceptance implied.

### FALLBACK_DENIAL:v2_blocked_streams_delete

Status: MISSING_APPROVAL. Proposed disposition: retain (source proposal only).
Target: streams; timing: BEFORE; events: DELETE; WHEN: none.
Definition SHA-256: a237acc4f9f23a71ec3b830321a936b81dedc8ff0a9e0f353a044d371e930f1c
Source: artifacts/rahal/lib/rawEvidence/persistence/guardSpecification.node.ts :: V2_DESIGN_GUARD_SPECIFICATION.definitions :: 799d11d3ef63d7756ada1a0f17a80c1a13e78097562ceda63e9f9ed837697f89
Disposition source: artifacts/rahal/lib/rawEvidence/persistence/guardSpecification.node.ts :: V2_DESIGN_GUARD_SPECIFICATION.definitions
Invariant: G1: Exact next event identity, contiguous position, typed evidence, reduced image and cost. G4: Immutable creator and canonical Candidate owner; complete tuples; D8 P1 never owns. G8: Immutable first Stream-local Cut, original closed Writer and ordinary high-water. G10: Frozen prefix, final evidence, replay and publication obligations; immutable seal.
Historical evidence: {"decision":"retain","operationalTransition":false,"purpose":"FAIL_CLOSED_ONLY"}
Current authenticated per-definition Owner evidence: NONE VERIFIED.

```sql
CREATE TRIGGER v2_blocked_streams_delete BEFORE DELETE ON streams BEGIN SELECT RAISE(ABORT, 'V2_OPERATIONAL_GUARD_SPECIFICATION_INCOMPLETE'); END
```

- No independently verified current Owner record approves this exact candidate definition and disposition.
- Provide an existing applicable approval record if already approved; otherwise Owner must decide retain/replace/drop for this exact identity.
- G1: Full independently derived BEFORE INSERT validator and event-first initial allocation are missing.
- G4: Authorized first owner creation and exact event-first Permit/Record ordering remain unresolved.
- G8: Close alternatives and Survivor numbering are unresolved. Do not select Sequence A or B.
- G10: Supported finalization SQL proof and whole-namespace post-seal admission boundary are missing.
- retain: Requires explicit approval of these exact bytes and invariant coverage; does not authorize installation or successful writes.
- replace: Requires a source-linked exact replacement, preserved original, coverage/authority review and explicit approval before any later activation.
- drop: Requires explicit removal approval and documented alternative coverage or accepted gap; never silently removes a production guard.
Required record: FALLBACK_DENIAL:v2_blocked_streams_delete; exact definition SHA-256 a237acc4f9f23a71ec3b830321a936b81dedc8ff0a9e0f353a044d371e930f1c; bound source identity; retain/replace/drop; rationale, coverage and supersession/conflict resolution. No operational acceptance implied.

### FALLBACK_DENIAL:v2_blocked_streams_insert

Status: MISSING_APPROVAL. Proposed disposition: retain (source proposal only).
Target: streams; timing: BEFORE; events: INSERT; WHEN: none.
Definition SHA-256: b314102cd91a46c6f872bec314e4a6e8a56994bb223a6b849d67458bcaca9c8b
Source: artifacts/rahal/lib/rawEvidence/persistence/guardSpecification.node.ts :: V2_DESIGN_GUARD_SPECIFICATION.definitions :: 799d11d3ef63d7756ada1a0f17a80c1a13e78097562ceda63e9f9ed837697f89
Disposition source: artifacts/rahal/lib/rawEvidence/persistence/guardSpecification.node.ts :: V2_DESIGN_GUARD_SPECIFICATION.definitions
Invariant: G1: Exact next event identity, contiguous position, typed evidence, reduced image and cost. G4: Immutable creator and canonical Candidate owner; complete tuples; D8 P1 never owns. G8: Immutable first Stream-local Cut, original closed Writer and ordinary high-water. G10: Frozen prefix, final evidence, replay and publication obligations; immutable seal.
Historical evidence: {"decision":"retain","operationalTransition":false,"purpose":"FAIL_CLOSED_ONLY"}
Current authenticated per-definition Owner evidence: NONE VERIFIED.

```sql
CREATE TRIGGER v2_blocked_streams_insert BEFORE INSERT ON streams BEGIN SELECT RAISE(ABORT, 'V2_OPERATIONAL_GUARD_SPECIFICATION_INCOMPLETE'); END
```

- No independently verified current Owner record approves this exact candidate definition and disposition.
- Provide an existing applicable approval record if already approved; otherwise Owner must decide retain/replace/drop for this exact identity.
- G1: Full independently derived BEFORE INSERT validator and event-first initial allocation are missing.
- G4: Authorized first owner creation and exact event-first Permit/Record ordering remain unresolved.
- G8: Close alternatives and Survivor numbering are unresolved. Do not select Sequence A or B.
- G10: Supported finalization SQL proof and whole-namespace post-seal admission boundary are missing.
- retain: Requires explicit approval of these exact bytes and invariant coverage; does not authorize installation or successful writes.
- replace: Requires a source-linked exact replacement, preserved original, coverage/authority review and explicit approval before any later activation.
- drop: Requires explicit removal approval and documented alternative coverage or accepted gap; never silently removes a production guard.
Required record: FALLBACK_DENIAL:v2_blocked_streams_insert; exact definition SHA-256 b314102cd91a46c6f872bec314e4a6e8a56994bb223a6b849d67458bcaca9c8b; bound source identity; retain/replace/drop; rationale, coverage and supersession/conflict resolution. No operational acceptance implied.

### FALLBACK_DENIAL:v2_blocked_streams_update

Status: MISSING_APPROVAL. Proposed disposition: retain (source proposal only).
Target: streams; timing: BEFORE; events: UPDATE; WHEN: none.
Definition SHA-256: 9d7ff2c3d7298248bf277c31eb48de88b95690333d7909cd024bcd1e97cef862
Source: artifacts/rahal/lib/rawEvidence/persistence/guardSpecification.node.ts :: V2_DESIGN_GUARD_SPECIFICATION.definitions :: 799d11d3ef63d7756ada1a0f17a80c1a13e78097562ceda63e9f9ed837697f89
Disposition source: artifacts/rahal/lib/rawEvidence/persistence/guardSpecification.node.ts :: V2_DESIGN_GUARD_SPECIFICATION.definitions
Invariant: G1: Exact next event identity, contiguous position, typed evidence, reduced image and cost. G4: Immutable creator and canonical Candidate owner; complete tuples; D8 P1 never owns. G8: Immutable first Stream-local Cut, original closed Writer and ordinary high-water. G10: Frozen prefix, final evidence, replay and publication obligations; immutable seal.
Historical evidence: {"decision":"retain","operationalTransition":false,"purpose":"FAIL_CLOSED_ONLY"}
Current authenticated per-definition Owner evidence: NONE VERIFIED.

```sql
CREATE TRIGGER v2_blocked_streams_update BEFORE UPDATE ON streams BEGIN SELECT RAISE(ABORT, 'V2_OPERATIONAL_GUARD_SPECIFICATION_INCOMPLETE'); END
```

- No independently verified current Owner record approves this exact candidate definition and disposition.
- Provide an existing applicable approval record if already approved; otherwise Owner must decide retain/replace/drop for this exact identity.
- G1: Full independently derived BEFORE INSERT validator and event-first initial allocation are missing.
- G4: Authorized first owner creation and exact event-first Permit/Record ordering remain unresolved.
- G8: Close alternatives and Survivor numbering are unresolved. Do not select Sequence A or B.
- G10: Supported finalization SQL proof and whole-namespace post-seal admission boundary are missing.
- retain: Requires explicit approval of these exact bytes and invariant coverage; does not authorize installation or successful writes.
- replace: Requires a source-linked exact replacement, preserved original, coverage/authority review and explicit approval before any later activation.
- drop: Requires explicit removal approval and documented alternative coverage or accepted gap; never silently removes a production guard.
Required record: FALLBACK_DENIAL:v2_blocked_streams_update; exact definition SHA-256 9d7ff2c3d7298248bf277c31eb48de88b95690333d7909cd024bcd1e97cef862; bound source identity; retain/replace/drop; rationale, coverage and supersession/conflict resolution. No operational acceptance implied.

### OPERATIONAL_PROPOSAL:permits_delete_guard

Status: CONFLICTING_EVIDENCE. Proposed disposition: retain (source proposal only).
Target: permits; timing: BEFORE; events: DELETE; WHEN: none.
Definition SHA-256: c63affbceb03d64bf41c8696c4abd27e703919246b19aa93a2bd9d078f9376e4
Source: artifacts/rahal/lib/rawEvidence/persistence/operationalGuards.node.ts :: OPERATIONAL_PROPOSAL_RECONCILIATION :: 254d30b1387f5d22adf45b645daa82da811a35d743600d9fccbe440a5b413309
Disposition source: artifacts/rahal/lib/rawEvidence/persistence/operationalGuards.node.ts :: OPERATIONAL_PROPOSAL_RECONCILIATION
Invariant: G4: Immutable creator and canonical Candidate owner; complete tuples; D8 P1 never owns. G5: Legal lifecycle; active state and phase agree; only proven restoration; terminal quarantine. G9: Exact authorized safe grants, conversions, charges and once-only release.
Historical evidence: {"acceptedFinalDefinition":false,"decision":"retain","olderPermitDisposition":[],"reason":"Replace obsolete historical Permit body; initial creation and owner transitions remain refused"}
Current authenticated per-definition Owner evidence: NONE VERIFIED.

```sql
CREATE TRIGGER permits_delete_guard BEFORE DELETE ON permits BEGIN SELECT RAISE(ABORT, 'V2_MUTATION_FORBIDDEN'); END
```

- No independently verified current Owner record approves this exact candidate definition and disposition.
- Provide an existing applicable approval record if already approved; otherwise Owner must decide retain/replace/drop for this exact identity.
- G4: Authorized first owner creation and exact event-first Permit/Record ordering remain unresolved.
- G5: Supported restoration proof and exact SQL transition deadlines are not established; D9A remains disabled.
- G9: Complete exact effect equations, durable authority and atomic release schedule remain unimplemented.
- Source naming conflict: permits_delete_guard versus maintained oracle v2_permits_delete_guard. Provide governing exact-name evidence or an explicit Owner disposition resolving the maintained oracle versus proposal-source name. Do not install either candidate or silently edit either side.
- retain: Requires explicit approval of these exact bytes and invariant coverage; does not authorize installation or successful writes.
- replace: Requires a source-linked exact replacement, preserved original, coverage/authority review and explicit approval before any later activation.
- drop: Requires explicit removal approval and documented alternative coverage or accepted gap; never silently removes a production guard.
Required record: OPERATIONAL_PROPOSAL:permits_delete_guard; exact definition SHA-256 c63affbceb03d64bf41c8696c4abd27e703919246b19aa93a2bd9d078f9376e4; bound source identity; retain/replace/drop; rationale, coverage and supersession/conflict resolution. No operational acceptance implied.

### OPERATIONAL_PROPOSAL:permits_insert_guard

Status: MISSING_APPROVAL. Proposed disposition: replace (source proposal only).
Target: permits; timing: BEFORE; events: INSERT; WHEN: none.
Definition SHA-256: a862779598c236225b28141048115d0a8b8030682d102c9ed3cceddd3218cedb
Source: artifacts/rahal/lib/rawEvidence/persistence/operationalGuards.node.ts :: OPERATIONAL_PROPOSAL_RECONCILIATION :: 254d30b1387f5d22adf45b645daa82da811a35d743600d9fccbe440a5b413309
Disposition source: artifacts/rahal/lib/rawEvidence/persistence/operationalGuards.node.ts :: OPERATIONAL_PROPOSAL_RECONCILIATION
Invariant: G4: Immutable creator and canonical Candidate owner; complete tuples; D8 P1 never owns. G5: Legal lifecycle; active state and phase agree; only proven restoration; terminal quarantine. G9: Exact authorized safe grants, conversions, charges and once-only release.
Historical evidence: {"acceptedFinalDefinition":false,"decision":"replace","olderPermitDisposition":[{"editions":["SB:1086"],"final":"drop","name":"permits_insert_guard","reason":"The literal body requires admitted and ack_observed, absent from retained V2 Permit; G4/G5 still require authorized creation and transition bindings.","replacement":"unresolved","retainedV2":"excluded","source":"SB:1086; A10 §6"}],"reason":"Replace obsolete historical Permit body; initial creation and owner transitions remain refused"}
Current authenticated per-definition Owner evidence: NONE VERIFIED.

```sql
CREATE TRIGGER permits_insert_guard BEFORE INSERT ON permits BEGIN SELECT RAISE(ABORT, 'V2_UNRESOLVED_PERMITS_INSERT'); END
```

- No independently verified current Owner record approves this exact candidate definition and disposition.
- Provide an existing applicable approval record if already approved; otherwise Owner must decide retain/replace/drop for this exact identity.
- G4: Authorized first owner creation and exact event-first Permit/Record ordering remain unresolved.
- G5: Supported restoration proof and exact SQL transition deadlines are not established; D9A remains disabled.
- G9: Complete exact effect equations, durable authority and atomic release schedule remain unimplemented.
- retain: Requires explicit approval of these exact bytes and invariant coverage; does not authorize installation or successful writes.
- replace: Requires a source-linked exact replacement, preserved original, coverage/authority review and explicit approval before any later activation.
- drop: Requires explicit removal approval and documented alternative coverage or accepted gap; never silently removes a production guard.
Required record: OPERATIONAL_PROPOSAL:permits_insert_guard; exact definition SHA-256 a862779598c236225b28141048115d0a8b8030682d102c9ed3cceddd3218cedb; bound source identity; retain/replace/drop; rationale, coverage and supersession/conflict resolution. No operational acceptance implied.

### OPERATIONAL_PROPOSAL:permits_update_guard

Status: MISSING_APPROVAL. Proposed disposition: replace (source proposal only).
Target: permits; timing: BEFORE; events: UPDATE; WHEN: none.
Definition SHA-256: 3586f4e4ca39e7f5710e2d2cc245e6c797f2ac40df8a1e22ace1a0629dfc8919
Source: artifacts/rahal/lib/rawEvidence/persistence/operationalGuards.node.ts :: OPERATIONAL_PROPOSAL_RECONCILIATION :: 254d30b1387f5d22adf45b645daa82da811a35d743600d9fccbe440a5b413309
Disposition source: artifacts/rahal/lib/rawEvidence/persistence/operationalGuards.node.ts :: OPERATIONAL_PROPOSAL_RECONCILIATION
Invariant: G4: Immutable creator and canonical Candidate owner; complete tuples; D8 P1 never owns. G5: Legal lifecycle; active state and phase agree; only proven restoration; terminal quarantine. G9: Exact authorized safe grants, conversions, charges and once-only release.
Historical evidence: {"acceptedFinalDefinition":false,"decision":"replace","olderPermitDisposition":[{"editions":["SB:605","SB:2343"],"final":"drop","name":"permits_update_guard","reason":"Both literal UPDATE bodies require older invocation_no identity and transitions; do not reuse either body or hash.","replacement":"unresolved","retainedV2":"excluded","source":"SB:605; replacement proposal SB:2343; A10 §6"}],"reason":"Replace obsolete historical Permit body; initial creation and owner transitions remain refused"}
Current authenticated per-definition Owner evidence: NONE VERIFIED.

```sql
CREATE TRIGGER permits_update_guard BEFORE UPDATE ON permits BEGIN SELECT RAISE(ABORT, 'V2_UNRESOLVED_PERMITS_UPDATE'); END
```

- No independently verified current Owner record approves this exact candidate definition and disposition.
- Provide an existing applicable approval record if already approved; otherwise Owner must decide retain/replace/drop for this exact identity.
- G4: Authorized first owner creation and exact event-first Permit/Record ordering remain unresolved.
- G5: Supported restoration proof and exact SQL transition deadlines are not established; D9A remains disabled.
- G9: Complete exact effect equations, durable authority and atomic release schedule remain unimplemented.
- retain: Requires explicit approval of these exact bytes and invariant coverage; does not authorize installation or successful writes.
- replace: Requires a source-linked exact replacement, preserved original, coverage/authority review and explicit approval before any later activation.
- drop: Requires explicit removal approval and documented alternative coverage or accepted gap; never silently removes a production guard.
Required record: OPERATIONAL_PROPOSAL:permits_update_guard; exact definition SHA-256 3586f4e4ca39e7f5710e2d2cc245e6c797f2ac40df8a1e22ace1a0629dfc8919; bound source identity; retain/replace/drop; rationale, coverage and supersession/conflict resolution. No operational acceptance implied.

### OPERATIONAL_PROPOSAL:v2_invocation_evidence_apply_projection

Status: MISSING_APPROVAL. Proposed disposition: retain (source proposal only).
Target: invocation_evidence; timing: AFTER; events: INSERT; WHEN: none.
Definition SHA-256: c61962c84d2b2835ea64c3a723983a24f6bf6c701b5d02507e260d16615251cc
Source: artifacts/rahal/lib/rawEvidence/persistence/operationalGuards.node.ts :: OPERATIONAL_PROPOSAL_RECONCILIATION :: 254d30b1387f5d22adf45b645daa82da811a35d743600d9fccbe440a5b413309
Disposition source: artifacts/rahal/lib/rawEvidence/persistence/operationalGuards.node.ts :: OPERATIONAL_PROPOSAL_RECONCILIATION
Invariant: G1: Exact next event identity, contiguous position, typed evidence, reduced image and cost. G2: Only the independently validated Journal result changes the Ledger atomically. G3: Journal append-only; no unauthorized Ledger insert, update, delete or implicit replacement. G9: Exact authorized safe grants, conversions, charges and once-only release. G10: Frozen prefix, final evidence, replay and publication obligations; immutable seal.
Historical evidence: {"acceptedFinalDefinition":false,"decision":"retain","olderPermitDisposition":[],"reason":"Narrow ordinary-failure operation has independent SQL image/cost validation; requires unimplemented private native authority"}
Current authenticated per-definition Owner evidence: NONE VERIFIED.

```sql
CREATE TRIGGER v2_invocation_evidence_apply_projection AFTER INSERT ON invocation_evidence BEGIN UPDATE invocations SET head_event_no = NEW.event_no, head_event_id = NEW.event_id, disposition = CASE WHEN invocations.disposition = 'UNKNOWN_INVOCATION_OUTCOME' THEN invocations.disposition ELSE 'KNOWN_INVOCATION_FAILURE' END, failure_observed = 1, failure_kind = CASE WHEN invocations.failure_observed = 0 THEN 'INVOCATION_FAILURE' ELSE invocations.failure_kind END, failure_stage = CASE WHEN invocations.failure_observed = 0 THEN NEW.failure_stage ELSE invocations.failure_stage END, failure_code = CASE WHEN invocations.failure_observed = 0 THEN NEW.failure_code ELSE invocations.failure_code END, reserved_evidence_events = invocations.reserved_evidence_events - 1, reserved_evidence_bytes = invocations.reserved_evidence_bytes - length(CAST(json_object('event_id', NEW.event_id, 'invocation_id', NEW.invocation_id, 'event_no', NEW.event_no, 'event_type', NEW.event_type, 'actor_category', NEW.actor_category, 'scope_key', NEW.scope_key, 'session_id', NEW.session_id, 'stream_id', NEW.stream_id, 'original_writer_epoch', NEW.original_writer_epoch, 'resolution_epoch', NEW.resolution_epoch, 'evidence_kind', NEW.evidence_kind, 'secondary_evidence_kind', NEW.secondary_evidence_kind, 'candidate_record_id', NEW.candidate_record_id, 'candidate_sequence', NEW.candidate_sequence, 'candidate_kind', NEW.candidate_kind, 'candidate_length', NEW.candidate_length, 'candidate_digest', NEW.candidate_digest, 'canonical_permit_id', NEW.canonical_permit_id, 'canonical_record_id', NEW.canonical_record_id, 'comparison_permit_id', NEW.comparison_permit_id, 'comparison_record_id', NEW.comparison_record_id, 'discovered_record_id', NEW.discovered_record_id, 'discovered_owner_permit_id', NEW.discovered_owner_permit_id, 'discovered_commit_id', NEW.discovered_commit_id, 'discovered_ordinal', NEW.discovered_ordinal, 'discovered_length', NEW.discovered_length, 'discovered_publication_counter', NEW.discovered_publication_counter, 'discovered_purged', NEW.discovered_purged, 'evidence_invocation_id', NEW.evidence_invocation_id, 'evidence_event_no', NEW.evidence_event_no, 'evidence_record_id', NEW.evidence_record_id, 'evidence_commit_id', NEW.evidence_commit_id, 'comparison_result', NEW.comparison_result, 'conflict_kind', NEW.conflict_kind, 'block_reason', NEW.block_reason, 'failure_stage', NEW.failure_stage, 'failure_code', NEW.failure_code, 'observed_receipt_record_id', NEW.observed_receipt_record_id, 'observed_receipt_commit_id', NEW.observed_receipt_commit_id, 'observed_receipt_ordinal', NEW.observed_receipt_ordinal, 'observed_receipt_length', NEW.observed_receipt_length, 'affected_permit_id', NEW.affected_permit_id, 'permit_before', NEW.permit_before, 'permit_after', NEW.permit_after, 'granted_evidence_events', NEW.granted_evidence_events, 'granted_evidence_bytes', NEW.granted_evidence_bytes, 'result_projection', (json_object('id', invocations.id, 'scope_key', invocations.scope_key, 'session_id', invocations.session_id, 'stream_id', invocations.stream_id, 'origin', invocations.origin, 'original_writer_epoch', invocations.original_writer_epoch, 'invocation_no', invocations.invocation_no, 'creation_counter', invocations.creation_counter, 'related_invocation_id', invocations.related_invocation_id, 'core_admitted', invocations.core_admitted, 'adapter_capture_admitted', invocations.adapter_capture_admitted, 'candidate_record_id', invocations.candidate_record_id, 'candidate_sequence', invocations.candidate_sequence, 'candidate_kind', invocations.candidate_kind, 'candidate_length', invocations.candidate_length, 'candidate_digest', invocations.candidate_digest, 'canonical_permit_id', invocations.canonical_permit_id, 'canonical_record_id', invocations.canonical_record_id, 'resolution_relationship', invocations.resolution_relationship, 'resolution_invocation_id', invocations.resolution_invocation_id, 'disposition', CASE WHEN invocations.disposition = 'UNKNOWN_INVOCATION_OUTCOME' THEN invocations.disposition ELSE 'KNOWN_INVOCATION_FAILURE' END, 'settled', invocations.settled, 'capture_fact', invocations.capture_fact, 'storage_status', invocations.storage_status, 'failure_observed', 1, 'failure_kind', CASE WHEN invocations.failure_observed = 0 THEN 'INVOCATION_FAILURE' ELSE invocations.failure_kind END, 'failure_stage', CASE WHEN invocations.failure_observed = 0 THEN NEW.failure_stage ELSE invocations.failure_stage END, 'failure_code', CASE WHEN invocations.failure_observed = 0 THEN NEW.failure_code ELSE invocations.failure_code END, 'ack_observed', invocations.ack_observed, 'resolution_epoch', invocations.resolution_epoch, 'reserve_record', 9007199254740991, 'reserve_ride', 9007199254740991, 'reserved_payload_bytes', 9007199254740991, 'reserved_evidence_events', 9007199254740991, 'reserved_evidence_bytes', 9007199254740991, 'receipt_record_id', invocations.receipt_record_id, 'receipt_commit_id', invocations.receipt_commit_id, 'receipt_ordinal', invocations.receipt_ordinal, 'receipt_length', invocations.receipt_length, 'purged_discovery_event_id', invocations.purged_discovery_event_id, 'head_event_no', NEW.event_no, 'head_event_id', NEW.event_id) || '')) AS BLOB)) WHERE id = NEW.invocation_id AND scope_key = NEW.scope_key AND session_id = NEW.session_id AND stream_id = NEW.stream_id AND original_writer_epoch = NEW.original_writer_epoch AND head_event_no + 1 = NEW.event_no; SELECT CASE WHEN changes() <> 1 THEN RAISE(ABORT, 'V2_PROJECTION_ROW_COUNT') END; SELECT CASE WHEN NOT EXISTS (SELECT 1 FROM invocations WHERE id = NEW.invocation_id AND row_projection = NEW.result_projection COLLATE BINARY AND head_event_id = NEW.event_id AND head_event_no = NEW.event_no) THEN RAISE(ABORT, 'V2_PROJECTION_POSTCONDITION') END; END
```

- No independently verified current Owner record approves this exact candidate definition and disposition.
- Provide an existing applicable approval record if already approved; otherwise Owner must decide retain/replace/drop for this exact identity.
- G1: Full independently derived BEFORE INSERT validator and event-first initial allocation are missing.
- G2: General Journal AFTER INSERT creation/apply schedule is missing; narrow ordinary-failure apply is not the general case.
- G3: Live private Core-to-SQL writer binding is absent. Persisted rows, actor labels and matching images do not authorize SQL.
- G9: Complete exact effect equations, durable authority and atomic release schedule remain unimplemented.
- G10: Supported finalization SQL proof and whole-namespace post-seal admission boundary are missing.
- retain: Requires explicit approval of these exact bytes and invariant coverage; does not authorize installation or successful writes.
- replace: Requires a source-linked exact replacement, preserved original, coverage/authority review and explicit approval before any later activation.
- drop: Requires explicit removal approval and documented alternative coverage or accepted gap; never silently removes a production guard.
Required record: OPERATIONAL_PROPOSAL:v2_invocation_evidence_apply_projection; exact definition SHA-256 c61962c84d2b2835ea64c3a723983a24f6bf6c701b5d02507e260d16615251cc; bound source identity; retain/replace/drop; rationale, coverage and supersession/conflict resolution. No operational acceptance implied.

### OPERATIONAL_PROPOSAL:v2_invocation_evidence_delete_guard

Status: MISSING_APPROVAL. Proposed disposition: retain (source proposal only).
Target: invocation_evidence; timing: BEFORE; events: DELETE; WHEN: none.
Definition SHA-256: 7a4b6a7fd77f5b847e45e627c76163cfd8fc34072b04161f7f06fc0acda9c715
Source: artifacts/rahal/lib/rawEvidence/persistence/operationalGuards.node.ts :: OPERATIONAL_PROPOSAL_RECONCILIATION :: 254d30b1387f5d22adf45b645daa82da811a35d743600d9fccbe440a5b413309
Disposition source: artifacts/rahal/lib/rawEvidence/persistence/operationalGuards.node.ts :: OPERATIONAL_PROPOSAL_RECONCILIATION
Invariant: G1: Exact next event identity, contiguous position, typed evidence, reduced image and cost. G2: Only the independently validated Journal result changes the Ledger atomically. G3: Journal append-only; no unauthorized Ledger insert, update, delete or implicit replacement. G9: Exact authorized safe grants, conversions, charges and once-only release. G10: Frozen prefix, final evidence, replay and publication obligations; immutable seal.
Historical evidence: {"acceptedFinalDefinition":false,"decision":"retain","olderPermitDisposition":[],"reason":"Retained contract rejects DELETE or Journal UPDATE"}
Current authenticated per-definition Owner evidence: NONE VERIFIED.

```sql
CREATE TRIGGER v2_invocation_evidence_delete_guard BEFORE DELETE ON invocation_evidence BEGIN SELECT RAISE(ABORT, 'V2_MUTATION_FORBIDDEN'); END
```

- No independently verified current Owner record approves this exact candidate definition and disposition.
- Provide an existing applicable approval record if already approved; otherwise Owner must decide retain/replace/drop for this exact identity.
- G1: Full independently derived BEFORE INSERT validator and event-first initial allocation are missing.
- G2: General Journal AFTER INSERT creation/apply schedule is missing; narrow ordinary-failure apply is not the general case.
- G3: Live private Core-to-SQL writer binding is absent. Persisted rows, actor labels and matching images do not authorize SQL.
- G9: Complete exact effect equations, durable authority and atomic release schedule remain unimplemented.
- G10: Supported finalization SQL proof and whole-namespace post-seal admission boundary are missing.
- retain: Requires explicit approval of these exact bytes and invariant coverage; does not authorize installation or successful writes.
- replace: Requires a source-linked exact replacement, preserved original, coverage/authority review and explicit approval before any later activation.
- drop: Requires explicit removal approval and documented alternative coverage or accepted gap; never silently removes a production guard.
Required record: OPERATIONAL_PROPOSAL:v2_invocation_evidence_delete_guard; exact definition SHA-256 7a4b6a7fd77f5b847e45e627c76163cfd8fc34072b04161f7f06fc0acda9c715; bound source identity; retain/replace/drop; rationale, coverage and supersession/conflict resolution. No operational acceptance implied.

### OPERATIONAL_PROPOSAL:v2_invocation_evidence_insert_guard

Status: MISSING_APPROVAL. Proposed disposition: retain (source proposal only).
Target: invocation_evidence; timing: BEFORE; events: INSERT; WHEN: none.
Definition SHA-256: 0326f0b6c173ee453c8d3feacbf6db8aad83e26c1858613bd224339e6c9b6a6f
Source: artifacts/rahal/lib/rawEvidence/persistence/operationalGuards.node.ts :: OPERATIONAL_PROPOSAL_RECONCILIATION :: 254d30b1387f5d22adf45b645daa82da811a35d743600d9fccbe440a5b413309
Disposition source: artifacts/rahal/lib/rawEvidence/persistence/operationalGuards.node.ts :: OPERATIONAL_PROPOSAL_RECONCILIATION
Invariant: G1: Exact next event identity, contiguous position, typed evidence, reduced image and cost. G2: Only the independently validated Journal result changes the Ledger atomically. G3: Journal append-only; no unauthorized Ledger insert, update, delete or implicit replacement. G9: Exact authorized safe grants, conversions, charges and once-only release. G10: Frozen prefix, final evidence, replay and publication obligations; immutable seal.
Historical evidence: {"acceptedFinalDefinition":false,"decision":"retain","olderPermitDisposition":[],"reason":"Narrow ordinary-failure operation has independent SQL image/cost validation; requires unimplemented private native authority"}
Current authenticated per-definition Owner evidence: NONE VERIFIED.

```sql
CREATE TRIGGER v2_invocation_evidence_insert_guard BEFORE INSERT ON invocation_evidence BEGIN SELECT CASE WHEN NOT coalesce((NEW.event_type = 'INVOCATION_FAILURE_OBSERVED' AND NEW.actor_category = 'CORE_WRITER' AND NEW.evidence_kind = 'INVOCATION_FAILURE' AND NEW.comparison_result = 'NOT_PERFORMED' AND NEW.granted_evidence_events = 0 AND NEW.granted_evidence_bytes = 0 AND NEW.resolution_epoch IS NULL AND NEW.secondary_evidence_kind IS NULL AND NEW.candidate_record_id IS NULL AND NEW.candidate_sequence IS NULL AND NEW.candidate_kind IS NULL AND NEW.candidate_length IS NULL AND NEW.candidate_digest IS NULL AND NEW.canonical_permit_id IS NULL AND NEW.canonical_record_id IS NULL AND NEW.comparison_permit_id IS NULL AND NEW.comparison_record_id IS NULL AND NEW.discovered_record_id IS NULL AND NEW.discovered_owner_permit_id IS NULL AND NEW.discovered_commit_id IS NULL AND NEW.discovered_ordinal IS NULL AND NEW.discovered_length IS NULL AND NEW.discovered_publication_counter IS NULL AND NEW.discovered_purged IS NULL AND NEW.evidence_invocation_id IS NULL AND NEW.evidence_event_no IS NULL AND NEW.evidence_record_id IS NULL AND NEW.evidence_commit_id IS NULL AND NEW.conflict_kind IS NULL AND NEW.block_reason IS NULL AND NEW.observed_receipt_record_id IS NULL AND NEW.observed_receipt_commit_id IS NULL AND NEW.observed_receipt_ordinal IS NULL AND NEW.observed_receipt_length IS NULL AND NEW.affected_permit_id IS NULL AND NEW.permit_before IS NULL AND NEW.permit_after IS NULL AND length(CAST(NEW.failure_stage AS BLOB)) > 0 AND length(CAST(NEW.failure_code AS BLOB)) > 0 AND NOT (NEW.failure_stage = 'CORE_PRE_DISPATCH' AND NEW.failure_code = 'DISPATCH_PREVENTED') AND NEW.event_id = ('raw-invocation-event:v1:' || json_array(NEW.invocation_id, NEW.event_no)) AND NOT EXISTS (SELECT 1 FROM invocation_evidence AS old WHERE old.rowid = NEW.rowid OR old.event_id = NEW.event_id OR (old.invocation_id = NEW.invocation_id AND old.event_no = NEW.event_no)) AND EXISTS (SELECT 1 FROM invocations AS i WHERE i.id = NEW.invocation_id AND i.scope_key = NEW.scope_key AND i.session_id = NEW.session_id AND i.stream_id = NEW.stream_id AND i.original_writer_epoch = NEW.original_writer_epoch AND EXISTS (SELECT 1 FROM invocation_evidence AS h WHERE h.invocation_id = i.id AND h.event_id = i.head_event_id AND h.event_no = i.head_event_no AND h.result_projection = i.row_projection COLLATE BINARY) AND NOT EXISTS (SELECT 1 FROM invocation_evidence AS ahead WHERE ahead.invocation_id = i.id AND ahead.event_no > i.head_event_no) AND EXISTS (SELECT 1 FROM streams AS st JOIN sessions AS se ON se.id = st.session_id JOIN scopes AS s ON s.key = se.scope_key WHERE st.id = i.stream_id AND se.id = i.session_id AND s.key = i.scope_key AND s.revoked = 0 AND st.claimed = 1 AND st.epoch = NEW.original_writer_epoch AND st.admission_state = 'OPEN' AND se.state = 'OPEN') AND i.head_event_no < 9007199254740991 AND NEW.event_no = i.head_event_no + 1 AND i.origin <> 'RECOVERY_SURVIVOR' AND i.settled = 0 AND i.disposition <> 'QUARANTINED_INVOCATION' AND i.failure_kind IS NOT 'CORE_DISPATCH_PREVENTED' AND i.reserved_evidence_events >= 1 AND i.reserved_evidence_bytes >= length(CAST(json_object('event_id', NEW.event_id, 'invocation_id', NEW.invocation_id, 'event_no', NEW.event_no, 'event_type', NEW.event_type, 'actor_category', NEW.actor_category, 'scope_key', NEW.scope_key, 'session_id', NEW.session_id, 'stream_id', NEW.stream_id, 'original_writer_epoch', NEW.original_writer_epoch, 'resolution_epoch', NEW.resolution_epoch, 'evidence_kind', NEW.evidence_kind, 'secondary_evidence_kind', NEW.secondary_evidence_kind, 'candidate_record_id', NEW.candidate_record_id, 'candidate_sequence', NEW.candidate_sequence, 'candidate_kind', NEW.candidate_kind, 'candidate_length', NEW.candidate_length, 'candidate_digest', NEW.candidate_digest, 'canonical_permit_id', NEW.canonical_permit_id, 'canonical_record_id', NEW.canonical_record_id, 'comparison_permit_id', NEW.comparison_permit_id, 'comparison_record_id', NEW.comparison_record_id, 'discovered_record_id', NEW.discovered_record_id, 'discovered_owner_permit_id', NEW.discovered_owner_permit_id, 'discovered_commit_id', NEW.discovered_commit_id, 'discovered_ordinal', NEW.discovered_ordinal, 'discovered_length', NEW.discovered_length, 'discovered_publication_counter', NEW.discovered_publication_counter, 'discovered_purged', NEW.discovered_purged, 'evidence_invocation_id', NEW.evidence_invocation_id, 'evidence_event_no', NEW.evidence_event_no, 'evidence_record_id', NEW.evidence_record_id, 'evidence_commit_id', NEW.evidence_commit_id, 'comparison_result', NEW.comparison_result, 'conflict_kind', NEW.conflict_kind, 'block_reason', NEW.block_reason, 'failure_stage', NEW.failure_stage, 'failure_code', NEW.failure_code, 'observed_receipt_record_id', NEW.observed_receipt_record_id, 'observed_receipt_commit_id', NEW.observed_receipt_commit_id, 'observed_receipt_ordinal', NEW.observed_receipt_ordinal, 'observed_receipt_length', NEW.observed_receipt_length, 'affected_permit_id', NEW.affected_permit_id, 'permit_before', NEW.permit_before, 'permit_after', NEW.permit_after, 'granted_evidence_events', NEW.granted_evidence_events, 'granted_evidence_bytes', NEW.granted_evidence_bytes, 'result_projection', (json_object('id', i.id, 'scope_key', i.scope_key, 'session_id', i.session_id, 'stream_id', i.stream_id, 'origin', i.origin, 'original_writer_epoch', i.original_writer_epoch, 'invocation_no', i.invocation_no, 'creation_counter', i.creation_counter, 'related_invocation_id', i.related_invocation_id, 'core_admitted', i.core_admitted, 'adapter_capture_admitted', i.adapter_capture_admitted, 'candidate_record_id', i.candidate_record_id, 'candidate_sequence', i.candidate_sequence, 'candidate_kind', i.candidate_kind, 'candidate_length', i.candidate_length, 'candidate_digest', i.candidate_digest, 'canonical_permit_id', i.canonical_permit_id, 'canonical_record_id', i.canonical_record_id, 'resolution_relationship', i.resolution_relationship, 'resolution_invocation_id', i.resolution_invocation_id, 'disposition', CASE WHEN i.disposition = 'UNKNOWN_INVOCATION_OUTCOME' THEN i.disposition ELSE 'KNOWN_INVOCATION_FAILURE' END, 'settled', i.settled, 'capture_fact', i.capture_fact, 'storage_status', i.storage_status, 'failure_observed', 1, 'failure_kind', CASE WHEN i.failure_observed = 0 THEN 'INVOCATION_FAILURE' ELSE i.failure_kind END, 'failure_stage', CASE WHEN i.failure_observed = 0 THEN NEW.failure_stage ELSE i.failure_stage END, 'failure_code', CASE WHEN i.failure_observed = 0 THEN NEW.failure_code ELSE i.failure_code END, 'ack_observed', i.ack_observed, 'resolution_epoch', i.resolution_epoch, 'reserve_record', 9007199254740991, 'reserve_ride', 9007199254740991, 'reserved_payload_bytes', 9007199254740991, 'reserved_evidence_events', 9007199254740991, 'reserved_evidence_bytes', 9007199254740991, 'receipt_record_id', i.receipt_record_id, 'receipt_commit_id', i.receipt_commit_id, 'receipt_ordinal', i.receipt_ordinal, 'receipt_length', i.receipt_length, 'purged_discovery_event_id', i.purged_discovery_event_id, 'head_event_no', NEW.event_no, 'head_event_id', NEW.event_id) || '')) AS BLOB)) AND json_object('id', i.id, 'scope_key', i.scope_key, 'session_id', i.session_id, 'stream_id', i.stream_id, 'origin', i.origin, 'original_writer_epoch', i.original_writer_epoch, 'invocation_no', i.invocation_no, 'creation_counter', i.creation_counter, 'related_invocation_id', i.related_invocation_id, 'core_admitted', i.core_admitted, 'adapter_capture_admitted', i.adapter_capture_admitted, 'candidate_record_id', i.candidate_record_id, 'candidate_sequence', i.candidate_sequence, 'candidate_kind', i.candidate_kind, 'candidate_length', i.candidate_length, 'candidate_digest', i.candidate_digest, 'canonical_permit_id', i.canonical_permit_id, 'canonical_record_id', i.canonical_record_id, 'resolution_relationship', i.resolution_relationship, 'resolution_invocation_id', i.resolution_invocation_id, 'disposition', CASE WHEN i.disposition = 'UNKNOWN_INVOCATION_OUTCOME' THEN i.disposition ELSE 'KNOWN_INVOCATION_FAILURE' END, 'settled', i.settled, 'capture_fact', i.capture_fact, 'storage_status', i.storage_status, 'failure_observed', 1, 'failure_kind', CASE WHEN i.failure_observed = 0 THEN 'INVOCATION_FAILURE' ELSE i.failure_kind END, 'failure_stage', CASE WHEN i.failure_observed = 0 THEN NEW.failure_stage ELSE i.failure_stage END, 'failure_code', CASE WHEN i.failure_observed = 0 THEN NEW.failure_code ELSE i.failure_code END, 'ack_observed', i.ack_observed, 'resolution_epoch', i.resolution_epoch, 'reserve_record', i.reserve_record, 'reserve_ride', i.reserve_ride, 'reserved_payload_bytes', i.reserved_payload_bytes, 'reserved_evidence_events', i.reserved_evidence_events - 1, 'reserved_evidence_bytes', i.reserved_evidence_bytes - length(CAST(json_object('event_id', NEW.event_id, 'invocation_id', NEW.invocation_id, 'event_no', NEW.event_no, 'event_type', NEW.event_type, 'actor_category', NEW.actor_category, 'scope_key', NEW.scope_key, 'session_id', NEW.session_id, 'stream_id', NEW.stream_id, 'original_writer_epoch', NEW.original_writer_epoch, 'resolution_epoch', NEW.resolution_epoch, 'evidence_kind', NEW.evidence_kind, 'secondary_evidence_kind', NEW.secondary_evidence_kind, 'candidate_record_id', NEW.candidate_record_id, 'candidate_sequence', NEW.candidate_sequence, 'candidate_kind', NEW.candidate_kind, 'candidate_length', NEW.candidate_length, 'candidate_digest', NEW.candidate_digest, 'canonical_permit_id', NEW.canonical_permit_id, 'canonical_record_id', NEW.canonical_record_id, 'comparison_permit_id', NEW.comparison_permit_id, 'comparison_record_id', NEW.comparison_record_id, 'discovered_record_id', NEW.discovered_record_id, 'discovered_owner_permit_id', NEW.discovered_owner_permit_id, 'discovered_commit_id', NEW.discovered_commit_id, 'discovered_ordinal', NEW.discovered_ordinal, 'discovered_length', NEW.discovered_length, 'discovered_publication_counter', NEW.discovered_publication_counter, 'discovered_purged', NEW.discovered_purged, 'evidence_invocation_id', NEW.evidence_invocation_id, 'evidence_event_no', NEW.evidence_event_no, 'evidence_record_id', NEW.evidence_record_id, 'evidence_commit_id', NEW.evidence_commit_id, 'comparison_result', NEW.comparison_result, 'conflict_kind', NEW.conflict_kind, 'block_reason', NEW.block_reason, 'failure_stage', NEW.failure_stage, 'failure_code', NEW.failure_code, 'observed_receipt_record_id', NEW.observed_receipt_record_id, 'observed_receipt_commit_id', NEW.observed_receipt_commit_id, 'observed_receipt_ordinal', NEW.observed_receipt_ordinal, 'observed_receipt_length', NEW.observed_receipt_length, 'affected_permit_id', NEW.affected_permit_id, 'permit_before', NEW.permit_before, 'permit_after', NEW.permit_after, 'granted_evidence_events', NEW.granted_evidence_events, 'granted_evidence_bytes', NEW.granted_evidence_bytes, 'result_projection', (json_object('id', i.id, 'scope_key', i.scope_key, 'session_id', i.session_id, 'stream_id', i.stream_id, 'origin', i.origin, 'original_writer_epoch', i.original_writer_epoch, 'invocation_no', i.invocation_no, 'creation_counter', i.creation_counter, 'related_invocation_id', i.related_invocation_id, 'core_admitted', i.core_admitted, 'adapter_capture_admitted', i.adapter_capture_admitted, 'candidate_record_id', i.candidate_record_id, 'candidate_sequence', i.candidate_sequence, 'candidate_kind', i.candidate_kind, 'candidate_length', i.candidate_length, 'candidate_digest', i.candidate_digest, 'canonical_permit_id', i.canonical_permit_id, 'canonical_record_id', i.canonical_record_id, 'resolution_relationship', i.resolution_relationship, 'resolution_invocation_id', i.resolution_invocation_id, 'disposition', CASE WHEN i.disposition = 'UNKNOWN_INVOCATION_OUTCOME' THEN i.disposition ELSE 'KNOWN_INVOCATION_FAILURE' END, 'settled', i.settled, 'capture_fact', i.capture_fact, 'storage_status', i.storage_status, 'failure_observed', 1, 'failure_kind', CASE WHEN i.failure_observed = 0 THEN 'INVOCATION_FAILURE' ELSE i.failure_kind END, 'failure_stage', CASE WHEN i.failure_observed = 0 THEN NEW.failure_stage ELSE i.failure_stage END, 'failure_code', CASE WHEN i.failure_observed = 0 THEN NEW.failure_code ELSE i.failure_code END, 'ack_observed', i.ack_observed, 'resolution_epoch', i.resolution_epoch, 'reserve_record', 9007199254740991, 'reserve_ride', 9007199254740991, 'reserved_payload_bytes', 9007199254740991, 'reserved_evidence_events', 9007199254740991, 'reserved_evidence_bytes', 9007199254740991, 'receipt_record_id', i.receipt_record_id, 'receipt_commit_id', i.receipt_commit_id, 'receipt_ordinal', i.receipt_ordinal, 'receipt_length', i.receipt_length, 'purged_discovery_event_id', i.purged_discovery_event_id, 'head_event_no', NEW.event_no, 'head_event_id', NEW.event_id) || '')) AS BLOB)), 'receipt_record_id', i.receipt_record_id, 'receipt_commit_id', i.receipt_commit_id, 'receipt_ordinal', i.receipt_ordinal, 'receipt_length', i.receipt_length, 'purged_discovery_event_id', i.purged_discovery_event_id, 'head_event_no', NEW.event_no, 'head_event_id', NEW.event_id) = NEW.result_projection COLLATE BINARY)), 0) THEN RAISE(ABORT, 'V2_UNSUPPORTED_OR_INVALID_EVENT') END; SELECT CASE WHEN rahal_v2_authorize_row('v2_invocation_evidence_insert_guard', NULL, json_object('event_id', NEW.event_id, 'invocation_id', NEW.invocation_id, 'event_no', NEW.event_no, 'event_type', NEW.event_type, 'actor_category', NEW.actor_category, 'scope_key', NEW.scope_key, 'session_id', NEW.session_id, 'stream_id', NEW.stream_id, 'original_writer_epoch', NEW.original_writer_epoch, 'resolution_epoch', NEW.resolution_epoch, 'evidence_kind', NEW.evidence_kind, 'secondary_evidence_kind', NEW.secondary_evidence_kind, 'candidate_record_id', NEW.candidate_record_id, 'candidate_sequence', NEW.candidate_sequence, 'candidate_kind', NEW.candidate_kind, 'candidate_length', NEW.candidate_length, 'candidate_digest', NEW.candidate_digest, 'canonical_permit_id', NEW.canonical_permit_id, 'canonical_record_id', NEW.canonical_record_id, 'comparison_permit_id', NEW.comparison_permit_id, 'comparison_record_id', NEW.comparison_record_id, 'discovered_record_id', NEW.discovered_record_id, 'discovered_owner_permit_id', NEW.discovered_owner_permit_id, 'discovered_commit_id', NEW.discovered_commit_id, 'discovered_ordinal', NEW.discovered_ordinal, 'discovered_length', NEW.discovered_length, 'discovered_publication_counter', NEW.discovered_publication_counter, 'discovered_purged', NEW.discovered_purged, 'evidence_invocation_id', NEW.evidence_invocation_id, 'evidence_event_no', NEW.evidence_event_no, 'evidence_record_id', NEW.evidence_record_id, 'evidence_commit_id', NEW.evidence_commit_id, 'comparison_result', NEW.comparison_result, 'conflict_kind', NEW.conflict_kind, 'block_reason', NEW.block_reason, 'failure_stage', NEW.failure_stage, 'failure_code', NEW.failure_code, 'observed_receipt_record_id', NEW.observed_receipt_record_id, 'observed_receipt_commit_id', NEW.observed_receipt_commit_id, 'observed_receipt_ordinal', NEW.observed_receipt_ordinal, 'observed_receipt_length', NEW.observed_receipt_length, 'affected_permit_id', NEW.affected_permit_id, 'permit_before', NEW.permit_before, 'permit_after', NEW.permit_after, 'granted_evidence_events', NEW.granted_evidence_events, 'granted_evidence_bytes', NEW.granted_evidence_bytes, 'result_projection', NEW.result_projection)) IS NOT 1 THEN RAISE(ABORT, 'V2_PRIVATE_OPERATION_REQUIRED') END; END
```

- No independently verified current Owner record approves this exact candidate definition and disposition.
- Provide an existing applicable approval record if already approved; otherwise Owner must decide retain/replace/drop for this exact identity.
- G1: Full independently derived BEFORE INSERT validator and event-first initial allocation are missing.
- G2: General Journal AFTER INSERT creation/apply schedule is missing; narrow ordinary-failure apply is not the general case.
- G3: Live private Core-to-SQL writer binding is absent. Persisted rows, actor labels and matching images do not authorize SQL.
- G9: Complete exact effect equations, durable authority and atomic release schedule remain unimplemented.
- G10: Supported finalization SQL proof and whole-namespace post-seal admission boundary are missing.
- retain: Requires explicit approval of these exact bytes and invariant coverage; does not authorize installation or successful writes.
- replace: Requires a source-linked exact replacement, preserved original, coverage/authority review and explicit approval before any later activation.
- drop: Requires explicit removal approval and documented alternative coverage or accepted gap; never silently removes a production guard.
Required record: OPERATIONAL_PROPOSAL:v2_invocation_evidence_insert_guard; exact definition SHA-256 0326f0b6c173ee453c8d3feacbf6db8aad83e26c1858613bd224339e6c9b6a6f; bound source identity; retain/replace/drop; rationale, coverage and supersession/conflict resolution. No operational acceptance implied.

### OPERATIONAL_PROPOSAL:v2_invocation_evidence_update_guard

Status: MISSING_APPROVAL. Proposed disposition: retain (source proposal only).
Target: invocation_evidence; timing: BEFORE; events: UPDATE; WHEN: none.
Definition SHA-256: b546d98b80babf5dbf664d68f4c0ba93f439ee42250f355d73ecd7972dbecd73
Source: artifacts/rahal/lib/rawEvidence/persistence/operationalGuards.node.ts :: OPERATIONAL_PROPOSAL_RECONCILIATION :: 254d30b1387f5d22adf45b645daa82da811a35d743600d9fccbe440a5b413309
Disposition source: artifacts/rahal/lib/rawEvidence/persistence/operationalGuards.node.ts :: OPERATIONAL_PROPOSAL_RECONCILIATION
Invariant: G1: Exact next event identity, contiguous position, typed evidence, reduced image and cost. G2: Only the independently validated Journal result changes the Ledger atomically. G3: Journal append-only; no unauthorized Ledger insert, update, delete or implicit replacement. G9: Exact authorized safe grants, conversions, charges and once-only release. G10: Frozen prefix, final evidence, replay and publication obligations; immutable seal.
Historical evidence: {"acceptedFinalDefinition":false,"decision":"retain","olderPermitDisposition":[],"reason":"Retained contract rejects DELETE or Journal UPDATE"}
Current authenticated per-definition Owner evidence: NONE VERIFIED.

```sql
CREATE TRIGGER v2_invocation_evidence_update_guard BEFORE UPDATE ON invocation_evidence BEGIN SELECT RAISE(ABORT, 'V2_MUTATION_FORBIDDEN'); END
```

- No independently verified current Owner record approves this exact candidate definition and disposition.
- Provide an existing applicable approval record if already approved; otherwise Owner must decide retain/replace/drop for this exact identity.
- G1: Full independently derived BEFORE INSERT validator and event-first initial allocation are missing.
- G2: General Journal AFTER INSERT creation/apply schedule is missing; narrow ordinary-failure apply is not the general case.
- G3: Live private Core-to-SQL writer binding is absent. Persisted rows, actor labels and matching images do not authorize SQL.
- G9: Complete exact effect equations, durable authority and atomic release schedule remain unimplemented.
- G10: Supported finalization SQL proof and whole-namespace post-seal admission boundary are missing.
- retain: Requires explicit approval of these exact bytes and invariant coverage; does not authorize installation or successful writes.
- replace: Requires a source-linked exact replacement, preserved original, coverage/authority review and explicit approval before any later activation.
- drop: Requires explicit removal approval and documented alternative coverage or accepted gap; never silently removes a production guard.
Required record: OPERATIONAL_PROPOSAL:v2_invocation_evidence_update_guard; exact definition SHA-256 b546d98b80babf5dbf664d68f4c0ba93f439ee42250f355d73ecd7972dbecd73; bound source identity; retain/replace/drop; rationale, coverage and supersession/conflict resolution. No operational acceptance implied.

### OPERATIONAL_PROPOSAL:v2_invocations_delete_guard

Status: MISSING_APPROVAL. Proposed disposition: retain (source proposal only).
Target: invocations; timing: BEFORE; events: DELETE; WHEN: none.
Definition SHA-256: b6ea1276c190594fe21e36066e8b7368fe0ea014df1a346bfccbc0af47a24a3e
Source: artifacts/rahal/lib/rawEvidence/persistence/operationalGuards.node.ts :: OPERATIONAL_PROPOSAL_RECONCILIATION :: 254d30b1387f5d22adf45b645daa82da811a35d743600d9fccbe440a5b413309
Disposition source: artifacts/rahal/lib/rawEvidence/persistence/operationalGuards.node.ts :: OPERATIONAL_PROPOSAL_RECONCILIATION
Invariant: G1: Exact next event identity, contiguous position, typed evidence, reduced image and cost. G2: Only the independently validated Journal result changes the Ledger atomically. G3: Journal append-only; no unauthorized Ledger insert, update, delete or implicit replacement. G4: Immutable creator and canonical Candidate owner; complete tuples; D8 P1 never owns. G9: Exact authorized safe grants, conversions, charges and once-only release.
Historical evidence: {"acceptedFinalDefinition":false,"decision":"retain","olderPermitDisposition":[],"reason":"Retained contract rejects DELETE or Journal UPDATE"}
Current authenticated per-definition Owner evidence: NONE VERIFIED.

```sql
CREATE TRIGGER v2_invocations_delete_guard BEFORE DELETE ON invocations BEGIN SELECT RAISE(ABORT, 'V2_MUTATION_FORBIDDEN'); END
```

- No independently verified current Owner record approves this exact candidate definition and disposition.
- Provide an existing applicable approval record if already approved; otherwise Owner must decide retain/replace/drop for this exact identity.
- G1: Full independently derived BEFORE INSERT validator and event-first initial allocation are missing.
- G2: General Journal AFTER INSERT creation/apply schedule is missing; narrow ordinary-failure apply is not the general case.
- G3: Live private Core-to-SQL writer binding is absent. Persisted rows, actor labels and matching images do not authorize SQL.
- G4: Authorized first owner creation and exact event-first Permit/Record ordering remain unresolved.
- G9: Complete exact effect equations, durable authority and atomic release schedule remain unimplemented.
- retain: Requires explicit approval of these exact bytes and invariant coverage; does not authorize installation or successful writes.
- replace: Requires a source-linked exact replacement, preserved original, coverage/authority review and explicit approval before any later activation.
- drop: Requires explicit removal approval and documented alternative coverage or accepted gap; never silently removes a production guard.
Required record: OPERATIONAL_PROPOSAL:v2_invocations_delete_guard; exact definition SHA-256 b6ea1276c190594fe21e36066e8b7368fe0ea014df1a346bfccbc0af47a24a3e; bound source identity; retain/replace/drop; rationale, coverage and supersession/conflict resolution. No operational acceptance implied.

### OPERATIONAL_PROPOSAL:v2_invocations_insert_guard

Status: MISSING_APPROVAL. Proposed disposition: retain (source proposal only).
Target: invocations; timing: BEFORE; events: INSERT; WHEN: none.
Definition SHA-256: 440fa0cd2543edd87aae05613e3b10d14efb5e27c2658989e472d7b9cfb1764b
Source: artifacts/rahal/lib/rawEvidence/persistence/operationalGuards.node.ts :: OPERATIONAL_PROPOSAL_RECONCILIATION :: 254d30b1387f5d22adf45b645daa82da811a35d743600d9fccbe440a5b413309
Disposition source: artifacts/rahal/lib/rawEvidence/persistence/operationalGuards.node.ts :: OPERATIONAL_PROPOSAL_RECONCILIATION
Invariant: G1: Exact next event identity, contiguous position, typed evidence, reduced image and cost. G2: Only the independently validated Journal result changes the Ledger atomically. G3: Journal append-only; no unauthorized Ledger insert, update, delete or implicit replacement. G4: Immutable creator and canonical Candidate owner; complete tuples; D8 P1 never owns. G9: Exact authorized safe grants, conversions, charges and once-only release.
Historical evidence: {"acceptedFinalDefinition":false,"decision":"retain","olderPermitDisposition":[],"reason":"Keep fallback for this unresolved mutation; not an enabling operational definition"}
Current authenticated per-definition Owner evidence: NONE VERIFIED.

```sql
CREATE TRIGGER v2_invocations_insert_guard BEFORE INSERT ON invocations BEGIN SELECT RAISE(ABORT, 'V2_UNRESOLVED_INVOCATIONS_INSERT'); END
```

- No independently verified current Owner record approves this exact candidate definition and disposition.
- Provide an existing applicable approval record if already approved; otherwise Owner must decide retain/replace/drop for this exact identity.
- G1: Full independently derived BEFORE INSERT validator and event-first initial allocation are missing.
- G2: General Journal AFTER INSERT creation/apply schedule is missing; narrow ordinary-failure apply is not the general case.
- G3: Live private Core-to-SQL writer binding is absent. Persisted rows, actor labels and matching images do not authorize SQL.
- G4: Authorized first owner creation and exact event-first Permit/Record ordering remain unresolved.
- G9: Complete exact effect equations, durable authority and atomic release schedule remain unimplemented.
- retain: Requires explicit approval of these exact bytes and invariant coverage; does not authorize installation or successful writes.
- replace: Requires a source-linked exact replacement, preserved original, coverage/authority review and explicit approval before any later activation.
- drop: Requires explicit removal approval and documented alternative coverage or accepted gap; never silently removes a production guard.
Required record: OPERATIONAL_PROPOSAL:v2_invocations_insert_guard; exact definition SHA-256 440fa0cd2543edd87aae05613e3b10d14efb5e27c2658989e472d7b9cfb1764b; bound source identity; retain/replace/drop; rationale, coverage and supersession/conflict resolution. No operational acceptance implied.

### OPERATIONAL_PROPOSAL:v2_invocations_update_guard

Status: MISSING_APPROVAL. Proposed disposition: retain (source proposal only).
Target: invocations; timing: BEFORE; events: UPDATE; WHEN: none.
Definition SHA-256: 7dc201a0c05e3408f01c8b7f6c6486182b3198eebd6c3a4c5251d7f6e2d44a3b
Source: artifacts/rahal/lib/rawEvidence/persistence/operationalGuards.node.ts :: OPERATIONAL_PROPOSAL_RECONCILIATION :: 254d30b1387f5d22adf45b645daa82da811a35d743600d9fccbe440a5b413309
Disposition source: artifacts/rahal/lib/rawEvidence/persistence/operationalGuards.node.ts :: OPERATIONAL_PROPOSAL_RECONCILIATION
Invariant: G1: Exact next event identity, contiguous position, typed evidence, reduced image and cost. G2: Only the independently validated Journal result changes the Ledger atomically. G3: Journal append-only; no unauthorized Ledger insert, update, delete or implicit replacement. G4: Immutable creator and canonical Candidate owner; complete tuples; D8 P1 never owns. G9: Exact authorized safe grants, conversions, charges and once-only release.
Historical evidence: {"acceptedFinalDefinition":false,"decision":"retain","olderPermitDisposition":[],"reason":"Narrow ordinary-failure operation has independent SQL image/cost validation; requires unimplemented private native authority"}
Current authenticated per-definition Owner evidence: NONE VERIFIED.

```sql
CREATE TRIGGER v2_invocations_update_guard BEFORE UPDATE ON invocations BEGIN SELECT CASE WHEN NEW.rowid IS NOT OLD.rowid OR NEW.id IS NOT OLD.id OR NOT EXISTS (SELECT 1 FROM invocation_evidence AS j WHERE j.invocation_id = OLD.id AND j.event_type = 'INVOCATION_FAILURE_OBSERVED' AND j.actor_category = 'CORE_WRITER' AND j.event_no = OLD.head_event_no + 1 AND NEW.head_event_no = j.event_no AND NEW.head_event_id = j.event_id AND j.result_projection = json_object('id', NEW.id, 'scope_key', NEW.scope_key, 'session_id', NEW.session_id, 'stream_id', NEW.stream_id, 'origin', NEW.origin, 'original_writer_epoch', NEW.original_writer_epoch, 'invocation_no', NEW.invocation_no, 'creation_counter', NEW.creation_counter, 'related_invocation_id', NEW.related_invocation_id, 'core_admitted', NEW.core_admitted, 'adapter_capture_admitted', NEW.adapter_capture_admitted, 'candidate_record_id', NEW.candidate_record_id, 'candidate_sequence', NEW.candidate_sequence, 'candidate_kind', NEW.candidate_kind, 'candidate_length', NEW.candidate_length, 'candidate_digest', NEW.candidate_digest, 'canonical_permit_id', NEW.canonical_permit_id, 'canonical_record_id', NEW.canonical_record_id, 'resolution_relationship', NEW.resolution_relationship, 'resolution_invocation_id', NEW.resolution_invocation_id, 'disposition', NEW.disposition, 'settled', NEW.settled, 'capture_fact', NEW.capture_fact, 'storage_status', NEW.storage_status, 'failure_observed', NEW.failure_observed, 'failure_kind', NEW.failure_kind, 'failure_stage', NEW.failure_stage, 'failure_code', NEW.failure_code, 'ack_observed', NEW.ack_observed, 'resolution_epoch', NEW.resolution_epoch, 'reserve_record', NEW.reserve_record, 'reserve_ride', NEW.reserve_ride, 'reserved_payload_bytes', NEW.reserved_payload_bytes, 'reserved_evidence_events', NEW.reserved_evidence_events, 'reserved_evidence_bytes', NEW.reserved_evidence_bytes, 'receipt_record_id', NEW.receipt_record_id, 'receipt_commit_id', NEW.receipt_commit_id, 'receipt_ordinal', NEW.receipt_ordinal, 'receipt_length', NEW.receipt_length, 'purged_discovery_event_id', NEW.purged_discovery_event_id, 'head_event_no', NEW.head_event_no, 'head_event_id', NEW.head_event_id) COLLATE BINARY) OR rahal_v2_authorize_row('v2_invocations_update_guard', json_object('id', OLD.id, 'scope_key', OLD.scope_key, 'session_id', OLD.session_id, 'stream_id', OLD.stream_id, 'origin', OLD.origin, 'original_writer_epoch', OLD.original_writer_epoch, 'invocation_no', OLD.invocation_no, 'creation_counter', OLD.creation_counter, 'related_invocation_id', OLD.related_invocation_id, 'core_admitted', OLD.core_admitted, 'adapter_capture_admitted', OLD.adapter_capture_admitted, 'candidate_record_id', OLD.candidate_record_id, 'candidate_sequence', OLD.candidate_sequence, 'candidate_kind', OLD.candidate_kind, 'candidate_length', OLD.candidate_length, 'candidate_digest', OLD.candidate_digest, 'canonical_permit_id', OLD.canonical_permit_id, 'canonical_record_id', OLD.canonical_record_id, 'resolution_relationship', OLD.resolution_relationship, 'resolution_invocation_id', OLD.resolution_invocation_id, 'disposition', OLD.disposition, 'settled', OLD.settled, 'capture_fact', OLD.capture_fact, 'storage_status', OLD.storage_status, 'failure_observed', OLD.failure_observed, 'failure_kind', OLD.failure_kind, 'failure_stage', OLD.failure_stage, 'failure_code', OLD.failure_code, 'ack_observed', OLD.ack_observed, 'resolution_epoch', OLD.resolution_epoch, 'reserve_record', OLD.reserve_record, 'reserve_ride', OLD.reserve_ride, 'reserved_payload_bytes', OLD.reserved_payload_bytes, 'reserved_evidence_events', OLD.reserved_evidence_events, 'reserved_evidence_bytes', OLD.reserved_evidence_bytes, 'receipt_record_id', OLD.receipt_record_id, 'receipt_commit_id', OLD.receipt_commit_id, 'receipt_ordinal', OLD.receipt_ordinal, 'receipt_length', OLD.receipt_length, 'purged_discovery_event_id', OLD.purged_discovery_event_id, 'head_event_no', OLD.head_event_no, 'head_event_id', OLD.head_event_id), json_object('id', NEW.id, 'scope_key', NEW.scope_key, 'session_id', NEW.session_id, 'stream_id', NEW.stream_id, 'origin', NEW.origin, 'original_writer_epoch', NEW.original_writer_epoch, 'invocation_no', NEW.invocation_no, 'creation_counter', NEW.creation_counter, 'related_invocation_id', NEW.related_invocation_id, 'core_admitted', NEW.core_admitted, 'adapter_capture_admitted', NEW.adapter_capture_admitted, 'candidate_record_id', NEW.candidate_record_id, 'candidate_sequence', NEW.candidate_sequence, 'candidate_kind', NEW.candidate_kind, 'candidate_length', NEW.candidate_length, 'candidate_digest', NEW.candidate_digest, 'canonical_permit_id', NEW.canonical_permit_id, 'canonical_record_id', NEW.canonical_record_id, 'resolution_relationship', NEW.resolution_relationship, 'resolution_invocation_id', NEW.resolution_invocation_id, 'disposition', NEW.disposition, 'settled', NEW.settled, 'capture_fact', NEW.capture_fact, 'storage_status', NEW.storage_status, 'failure_observed', NEW.failure_observed, 'failure_kind', NEW.failure_kind, 'failure_stage', NEW.failure_stage, 'failure_code', NEW.failure_code, 'ack_observed', NEW.ack_observed, 'resolution_epoch', NEW.resolution_epoch, 'reserve_record', NEW.reserve_record, 'reserve_ride', NEW.reserve_ride, 'reserved_payload_bytes', NEW.reserved_payload_bytes, 'reserved_evidence_events', NEW.reserved_evidence_events, 'reserved_evidence_bytes', NEW.reserved_evidence_bytes, 'receipt_record_id', NEW.receipt_record_id, 'receipt_commit_id', NEW.receipt_commit_id, 'receipt_ordinal', NEW.receipt_ordinal, 'receipt_length', NEW.receipt_length, 'purged_discovery_event_id', NEW.purged_discovery_event_id, 'head_event_no', NEW.head_event_no, 'head_event_id', NEW.head_event_id)) IS NOT 1 THEN RAISE(ABORT, 'V2_UNAUTHORIZED_LEDGER_PROJECTION') END; END
```

- No independently verified current Owner record approves this exact candidate definition and disposition.
- Provide an existing applicable approval record if already approved; otherwise Owner must decide retain/replace/drop for this exact identity.
- G1: Full independently derived BEFORE INSERT validator and event-first initial allocation are missing.
- G2: General Journal AFTER INSERT creation/apply schedule is missing; narrow ordinary-failure apply is not the general case.
- G3: Live private Core-to-SQL writer binding is absent. Persisted rows, actor labels and matching images do not authorize SQL.
- G4: Authorized first owner creation and exact event-first Permit/Record ordering remain unresolved.
- G9: Complete exact effect equations, durable authority and atomic release schedule remain unimplemented.
- retain: Requires explicit approval of these exact bytes and invariant coverage; does not authorize installation or successful writes.
- replace: Requires a source-linked exact replacement, preserved original, coverage/authority review and explicit approval before any later activation.
- drop: Requires explicit removal approval and documented alternative coverage or accepted gap; never silently removes a production guard.
Required record: OPERATIONAL_PROPOSAL:v2_invocations_update_guard; exact definition SHA-256 7dc201a0c05e3408f01c8b7f6c6486182b3198eebd6c3a4c5251d7f6e2d44a3b; bound source identity; retain/replace/drop; rationale, coverage and supersession/conflict resolution. No operational acceptance implied.

### OPERATIONAL_PROPOSAL:v2_meta_delete_guard

Status: MISSING_APPROVAL. Proposed disposition: retain (source proposal only).
Target: meta; timing: BEFORE; events: DELETE; WHEN: none.
Definition SHA-256: aa2fa322794b30d7150ef94732cd002a51bad06adbeeef33fd75ff2cd55c3346
Source: artifacts/rahal/lib/rawEvidence/persistence/operationalGuards.node.ts :: OPERATIONAL_PROPOSAL_RECONCILIATION :: 254d30b1387f5d22adf45b645daa82da811a35d743600d9fccbe440a5b413309
Disposition source: artifacts/rahal/lib/rawEvidence/persistence/operationalGuards.node.ts :: OPERATIONAL_PROPOSAL_RECONCILIATION
Invariant: G7: Fixed repository/profile identity and immutable incarnation; safe exact monotone counters. G9: Exact authorized safe grants, conversions, charges and once-only release.
Historical evidence: {"acceptedFinalDefinition":false,"decision":"retain","olderPermitDisposition":[],"reason":"Retained contract rejects DELETE or Journal UPDATE"}
Current authenticated per-definition Owner evidence: NONE VERIFIED.

```sql
CREATE TRIGGER v2_meta_delete_guard BEFORE DELETE ON meta BEGIN SELECT RAISE(ABORT, 'V2_MUTATION_FORBIDDEN'); END
```

- No independently verified current Owner record approves this exact candidate definition and disposition.
- Provide an existing applicable approval record if already approved; otherwise Owner must decide retain/replace/drop for this exact identity.
- G7: Trusted V2 initialization and exact admitted deltas are not integrated; CHECK domains do not prove monotonic history.
- G9: Complete exact effect equations, durable authority and atomic release schedule remain unimplemented.
- retain: Requires explicit approval of these exact bytes and invariant coverage; does not authorize installation or successful writes.
- replace: Requires a source-linked exact replacement, preserved original, coverage/authority review and explicit approval before any later activation.
- drop: Requires explicit removal approval and documented alternative coverage or accepted gap; never silently removes a production guard.
Required record: OPERATIONAL_PROPOSAL:v2_meta_delete_guard; exact definition SHA-256 aa2fa322794b30d7150ef94732cd002a51bad06adbeeef33fd75ff2cd55c3346; bound source identity; retain/replace/drop; rationale, coverage and supersession/conflict resolution. No operational acceptance implied.

### OPERATIONAL_PROPOSAL:v2_meta_insert_guard

Status: MISSING_APPROVAL. Proposed disposition: retain (source proposal only).
Target: meta; timing: BEFORE; events: INSERT; WHEN: none.
Definition SHA-256: 31044d276ec33cb211f30d5db8513f70068d239ed19a6e5aee532a9898213624
Source: artifacts/rahal/lib/rawEvidence/persistence/operationalGuards.node.ts :: OPERATIONAL_PROPOSAL_RECONCILIATION :: 254d30b1387f5d22adf45b645daa82da811a35d743600d9fccbe440a5b413309
Disposition source: artifacts/rahal/lib/rawEvidence/persistence/operationalGuards.node.ts :: OPERATIONAL_PROPOSAL_RECONCILIATION
Invariant: G7: Fixed repository/profile identity and immutable incarnation; safe exact monotone counters. G9: Exact authorized safe grants, conversions, charges and once-only release.
Historical evidence: {"acceptedFinalDefinition":false,"decision":"retain","olderPermitDisposition":[],"reason":"Keep fallback for this unresolved mutation; not an enabling operational definition"}
Current authenticated per-definition Owner evidence: NONE VERIFIED.

```sql
CREATE TRIGGER v2_meta_insert_guard BEFORE INSERT ON meta BEGIN SELECT RAISE(ABORT, 'V2_UNRESOLVED_META_INSERT'); END
```

- No independently verified current Owner record approves this exact candidate definition and disposition.
- Provide an existing applicable approval record if already approved; otherwise Owner must decide retain/replace/drop for this exact identity.
- G7: Trusted V2 initialization and exact admitted deltas are not integrated; CHECK domains do not prove monotonic history.
- G9: Complete exact effect equations, durable authority and atomic release schedule remain unimplemented.
- retain: Requires explicit approval of these exact bytes and invariant coverage; does not authorize installation or successful writes.
- replace: Requires a source-linked exact replacement, preserved original, coverage/authority review and explicit approval before any later activation.
- drop: Requires explicit removal approval and documented alternative coverage or accepted gap; never silently removes a production guard.
Required record: OPERATIONAL_PROPOSAL:v2_meta_insert_guard; exact definition SHA-256 31044d276ec33cb211f30d5db8513f70068d239ed19a6e5aee532a9898213624; bound source identity; retain/replace/drop; rationale, coverage and supersession/conflict resolution. No operational acceptance implied.

### OPERATIONAL_PROPOSAL:v2_meta_update_guard

Status: MISSING_APPROVAL. Proposed disposition: retain (source proposal only).
Target: meta; timing: BEFORE; events: UPDATE; WHEN: none.
Definition SHA-256: 4af21efaef1edeea94a3c3aaa98612f4d3cb3dba608ac8a592a6db9e45eff84a
Source: artifacts/rahal/lib/rawEvidence/persistence/operationalGuards.node.ts :: OPERATIONAL_PROPOSAL_RECONCILIATION :: 254d30b1387f5d22adf45b645daa82da811a35d743600d9fccbe440a5b413309
Disposition source: artifacts/rahal/lib/rawEvidence/persistence/operationalGuards.node.ts :: OPERATIONAL_PROPOSAL_RECONCILIATION
Invariant: G7: Fixed repository/profile identity and immutable incarnation; safe exact monotone counters. G9: Exact authorized safe grants, conversions, charges and once-only release.
Historical evidence: {"acceptedFinalDefinition":false,"decision":"retain","olderPermitDisposition":[],"reason":"Keep fallback for this unresolved mutation; not an enabling operational definition"}
Current authenticated per-definition Owner evidence: NONE VERIFIED.

```sql
CREATE TRIGGER v2_meta_update_guard BEFORE UPDATE ON meta BEGIN SELECT RAISE(ABORT, 'V2_UNRESOLVED_META_UPDATE'); END
```

- No independently verified current Owner record approves this exact candidate definition and disposition.
- Provide an existing applicable approval record if already approved; otherwise Owner must decide retain/replace/drop for this exact identity.
- G7: Trusted V2 initialization and exact admitted deltas are not integrated; CHECK domains do not prove monotonic history.
- G9: Complete exact effect equations, durable authority and atomic release schedule remain unimplemented.
- retain: Requires explicit approval of these exact bytes and invariant coverage; does not authorize installation or successful writes.
- replace: Requires a source-linked exact replacement, preserved original, coverage/authority review and explicit approval before any later activation.
- drop: Requires explicit removal approval and documented alternative coverage or accepted gap; never silently removes a production guard.
Required record: OPERATIONAL_PROPOSAL:v2_meta_update_guard; exact definition SHA-256 4af21efaef1edeea94a3c3aaa98612f4d3cb3dba608ac8a592a6db9e45eff84a; bound source identity; retain/replace/drop; rationale, coverage and supersession/conflict resolution. No operational acceptance implied.

### OPERATIONAL_PROPOSAL:v2_records_delete_guard

Status: MISSING_APPROVAL. Proposed disposition: retain (source proposal only).
Target: records; timing: BEFORE; events: DELETE; WHEN: none.
Definition SHA-256: fcb7f90d46e8404763781712c66e2cd86c6c479de8c856c93a913a87e8cdedbc
Source: artifacts/rahal/lib/rawEvidence/persistence/operationalGuards.node.ts :: OPERATIONAL_PROPOSAL_RECONCILIATION :: 254d30b1387f5d22adf45b645daa82da811a35d743600d9fccbe440a5b413309
Disposition source: artifacts/rahal/lib/rawEvidence/persistence/operationalGuards.node.ts :: OPERATIONAL_PROPOSAL_RECONCILIATION
Invariant: G4: Immutable creator and canonical Candidate owner; complete tuples; D8 P1 never owns. G5: Legal lifecycle; active state and phase agree; only proven restoration; terminal quarantine. G6: One publication; immutable counter, ordinal, commit, receipt and source-event ancestry. G9: Exact authorized safe grants, conversions, charges and once-only release. G10: Frozen prefix, final evidence, replay and publication obligations; immutable seal.
Historical evidence: {"acceptedFinalDefinition":false,"decision":"retain","olderPermitDisposition":[],"reason":"Retained contract rejects DELETE or Journal UPDATE"}
Current authenticated per-definition Owner evidence: NONE VERIFIED.

```sql
CREATE TRIGGER v2_records_delete_guard BEFORE DELETE ON records BEGIN SELECT RAISE(ABORT, 'V2_MUTATION_FORBIDDEN'); END
```

- No independently verified current Owner record approves this exact candidate definition and disposition.
- Provide an existing applicable approval record if already approved; otherwise Owner must decide retain/replace/drop for this exact identity.
- G4: Authorized first owner creation and exact event-first Permit/Record ordering remain unresolved.
- G5: Supported restoration proof and exact SQL transition deadlines are not established; D9A remains disabled.
- G6: Exact one-time counter/receipt/application schedule is missing; no Prepare-to-Ride-to-Publish activation.
- G9: Complete exact effect equations, durable authority and atomic release schedule remain unimplemented.
- G10: Supported finalization SQL proof and whole-namespace post-seal admission boundary are missing.
- retain: Requires explicit approval of these exact bytes and invariant coverage; does not authorize installation or successful writes.
- replace: Requires a source-linked exact replacement, preserved original, coverage/authority review and explicit approval before any later activation.
- drop: Requires explicit removal approval and documented alternative coverage or accepted gap; never silently removes a production guard.
Required record: OPERATIONAL_PROPOSAL:v2_records_delete_guard; exact definition SHA-256 fcb7f90d46e8404763781712c66e2cd86c6c479de8c856c93a913a87e8cdedbc; bound source identity; retain/replace/drop; rationale, coverage and supersession/conflict resolution. No operational acceptance implied.

### OPERATIONAL_PROPOSAL:v2_records_insert_guard

Status: MISSING_APPROVAL. Proposed disposition: retain (source proposal only).
Target: records; timing: BEFORE; events: INSERT; WHEN: none.
Definition SHA-256: ae016677196d252a11a19a2b6db2366d4cb24fa5bec1613eecd28cb9718c4ec1
Source: artifacts/rahal/lib/rawEvidence/persistence/operationalGuards.node.ts :: OPERATIONAL_PROPOSAL_RECONCILIATION :: 254d30b1387f5d22adf45b645daa82da811a35d743600d9fccbe440a5b413309
Disposition source: artifacts/rahal/lib/rawEvidence/persistence/operationalGuards.node.ts :: OPERATIONAL_PROPOSAL_RECONCILIATION
Invariant: G4: Immutable creator and canonical Candidate owner; complete tuples; D8 P1 never owns. G5: Legal lifecycle; active state and phase agree; only proven restoration; terminal quarantine. G6: One publication; immutable counter, ordinal, commit, receipt and source-event ancestry. G9: Exact authorized safe grants, conversions, charges and once-only release. G10: Frozen prefix, final evidence, replay and publication obligations; immutable seal.
Historical evidence: {"acceptedFinalDefinition":false,"decision":"retain","olderPermitDisposition":[],"reason":"Keep fallback for this unresolved mutation; not an enabling operational definition"}
Current authenticated per-definition Owner evidence: NONE VERIFIED.

```sql
CREATE TRIGGER v2_records_insert_guard BEFORE INSERT ON records BEGIN SELECT RAISE(ABORT, 'V2_UNRESOLVED_RECORDS_INSERT'); END
```

- No independently verified current Owner record approves this exact candidate definition and disposition.
- Provide an existing applicable approval record if already approved; otherwise Owner must decide retain/replace/drop for this exact identity.
- G4: Authorized first owner creation and exact event-first Permit/Record ordering remain unresolved.
- G5: Supported restoration proof and exact SQL transition deadlines are not established; D9A remains disabled.
- G6: Exact one-time counter/receipt/application schedule is missing; no Prepare-to-Ride-to-Publish activation.
- G9: Complete exact effect equations, durable authority and atomic release schedule remain unimplemented.
- G10: Supported finalization SQL proof and whole-namespace post-seal admission boundary are missing.
- retain: Requires explicit approval of these exact bytes and invariant coverage; does not authorize installation or successful writes.
- replace: Requires a source-linked exact replacement, preserved original, coverage/authority review and explicit approval before any later activation.
- drop: Requires explicit removal approval and documented alternative coverage or accepted gap; never silently removes a production guard.
Required record: OPERATIONAL_PROPOSAL:v2_records_insert_guard; exact definition SHA-256 ae016677196d252a11a19a2b6db2366d4cb24fa5bec1613eecd28cb9718c4ec1; bound source identity; retain/replace/drop; rationale, coverage and supersession/conflict resolution. No operational acceptance implied.

### OPERATIONAL_PROPOSAL:v2_records_update_guard

Status: MISSING_APPROVAL. Proposed disposition: retain (source proposal only).
Target: records; timing: BEFORE; events: UPDATE; WHEN: none.
Definition SHA-256: 0479b335490c5b638aa4dcf0d5dce4a5affee91e1e657ef88d2de2c6d443b472
Source: artifacts/rahal/lib/rawEvidence/persistence/operationalGuards.node.ts :: OPERATIONAL_PROPOSAL_RECONCILIATION :: 254d30b1387f5d22adf45b645daa82da811a35d743600d9fccbe440a5b413309
Disposition source: artifacts/rahal/lib/rawEvidence/persistence/operationalGuards.node.ts :: OPERATIONAL_PROPOSAL_RECONCILIATION
Invariant: G4: Immutable creator and canonical Candidate owner; complete tuples; D8 P1 never owns. G5: Legal lifecycle; active state and phase agree; only proven restoration; terminal quarantine. G6: One publication; immutable counter, ordinal, commit, receipt and source-event ancestry. G9: Exact authorized safe grants, conversions, charges and once-only release. G10: Frozen prefix, final evidence, replay and publication obligations; immutable seal.
Historical evidence: {"acceptedFinalDefinition":false,"decision":"retain","olderPermitDisposition":[],"reason":"Keep fallback for this unresolved mutation; not an enabling operational definition"}
Current authenticated per-definition Owner evidence: NONE VERIFIED.

```sql
CREATE TRIGGER v2_records_update_guard BEFORE UPDATE ON records BEGIN SELECT RAISE(ABORT, 'V2_UNRESOLVED_RECORDS_UPDATE'); END
```

- No independently verified current Owner record approves this exact candidate definition and disposition.
- Provide an existing applicable approval record if already approved; otherwise Owner must decide retain/replace/drop for this exact identity.
- G4: Authorized first owner creation and exact event-first Permit/Record ordering remain unresolved.
- G5: Supported restoration proof and exact SQL transition deadlines are not established; D9A remains disabled.
- G6: Exact one-time counter/receipt/application schedule is missing; no Prepare-to-Ride-to-Publish activation.
- G9: Complete exact effect equations, durable authority and atomic release schedule remain unimplemented.
- G10: Supported finalization SQL proof and whole-namespace post-seal admission boundary are missing.
- retain: Requires explicit approval of these exact bytes and invariant coverage; does not authorize installation or successful writes.
- replace: Requires a source-linked exact replacement, preserved original, coverage/authority review and explicit approval before any later activation.
- drop: Requires explicit removal approval and documented alternative coverage or accepted gap; never silently removes a production guard.
Required record: OPERATIONAL_PROPOSAL:v2_records_update_guard; exact definition SHA-256 0479b335490c5b638aa4dcf0d5dce4a5affee91e1e657ef88d2de2c6d443b472; bound source identity; retain/replace/drop; rationale, coverage and supersession/conflict resolution. No operational acceptance implied.

### OPERATIONAL_PROPOSAL:v2_rides_delete_guard

Status: MISSING_APPROVAL. Proposed disposition: retain (source proposal only).
Target: rides; timing: BEFORE; events: DELETE; WHEN: none.
Definition SHA-256: 9b4bd1ac631e1024e3119da634ddc8ca5bab109ce1714c7248ac84b0ca4a462e
Source: artifacts/rahal/lib/rawEvidence/persistence/operationalGuards.node.ts :: OPERATIONAL_PROPOSAL_RECONCILIATION :: 254d30b1387f5d22adf45b645daa82da811a35d743600d9fccbe440a5b413309
Disposition source: artifacts/rahal/lib/rawEvidence/persistence/operationalGuards.node.ts :: OPERATIONAL_PROPOSAL_RECONCILIATION
Invariant: G6: One publication; immutable counter, ordinal, commit, receipt and source-event ancestry. G9: Exact authorized safe grants, conversions, charges and once-only release.
Historical evidence: {"acceptedFinalDefinition":false,"decision":"retain","olderPermitDisposition":[],"reason":"Retained contract rejects DELETE or Journal UPDATE"}
Current authenticated per-definition Owner evidence: NONE VERIFIED.

```sql
CREATE TRIGGER v2_rides_delete_guard BEFORE DELETE ON rides BEGIN SELECT RAISE(ABORT, 'V2_MUTATION_FORBIDDEN'); END
```

- No independently verified current Owner record approves this exact candidate definition and disposition.
- Provide an existing applicable approval record if already approved; otherwise Owner must decide retain/replace/drop for this exact identity.
- G6: Exact one-time counter/receipt/application schedule is missing; no Prepare-to-Ride-to-Publish activation.
- G9: Complete exact effect equations, durable authority and atomic release schedule remain unimplemented.
- retain: Requires explicit approval of these exact bytes and invariant coverage; does not authorize installation or successful writes.
- replace: Requires a source-linked exact replacement, preserved original, coverage/authority review and explicit approval before any later activation.
- drop: Requires explicit removal approval and documented alternative coverage or accepted gap; never silently removes a production guard.
Required record: OPERATIONAL_PROPOSAL:v2_rides_delete_guard; exact definition SHA-256 9b4bd1ac631e1024e3119da634ddc8ca5bab109ce1714c7248ac84b0ca4a462e; bound source identity; retain/replace/drop; rationale, coverage and supersession/conflict resolution. No operational acceptance implied.

### OPERATIONAL_PROPOSAL:v2_rides_insert_guard

Status: MISSING_APPROVAL. Proposed disposition: retain (source proposal only).
Target: rides; timing: BEFORE; events: INSERT; WHEN: none.
Definition SHA-256: 6acea5c9fce48ab2f598572c143c45cdf2c691a2e522d01a45e76fd415c7565a
Source: artifacts/rahal/lib/rawEvidence/persistence/operationalGuards.node.ts :: OPERATIONAL_PROPOSAL_RECONCILIATION :: 254d30b1387f5d22adf45b645daa82da811a35d743600d9fccbe440a5b413309
Disposition source: artifacts/rahal/lib/rawEvidence/persistence/operationalGuards.node.ts :: OPERATIONAL_PROPOSAL_RECONCILIATION
Invariant: G6: One publication; immutable counter, ordinal, commit, receipt and source-event ancestry. G9: Exact authorized safe grants, conversions, charges and once-only release.
Historical evidence: {"acceptedFinalDefinition":false,"decision":"retain","olderPermitDisposition":[],"reason":"Keep fallback for this unresolved mutation; not an enabling operational definition"}
Current authenticated per-definition Owner evidence: NONE VERIFIED.

```sql
CREATE TRIGGER v2_rides_insert_guard BEFORE INSERT ON rides BEGIN SELECT RAISE(ABORT, 'V2_UNRESOLVED_RIDES_INSERT'); END
```

- No independently verified current Owner record approves this exact candidate definition and disposition.
- Provide an existing applicable approval record if already approved; otherwise Owner must decide retain/replace/drop for this exact identity.
- G6: Exact one-time counter/receipt/application schedule is missing; no Prepare-to-Ride-to-Publish activation.
- G9: Complete exact effect equations, durable authority and atomic release schedule remain unimplemented.
- retain: Requires explicit approval of these exact bytes and invariant coverage; does not authorize installation or successful writes.
- replace: Requires a source-linked exact replacement, preserved original, coverage/authority review and explicit approval before any later activation.
- drop: Requires explicit removal approval and documented alternative coverage or accepted gap; never silently removes a production guard.
Required record: OPERATIONAL_PROPOSAL:v2_rides_insert_guard; exact definition SHA-256 6acea5c9fce48ab2f598572c143c45cdf2c691a2e522d01a45e76fd415c7565a; bound source identity; retain/replace/drop; rationale, coverage and supersession/conflict resolution. No operational acceptance implied.

### OPERATIONAL_PROPOSAL:v2_rides_update_guard

Status: MISSING_APPROVAL. Proposed disposition: retain (source proposal only).
Target: rides; timing: BEFORE; events: UPDATE; WHEN: none.
Definition SHA-256: dcf9070470ec3c8c3cd9510c44b48ab36e7bbdf6fe9f261645e7c2ec54457c40
Source: artifacts/rahal/lib/rawEvidence/persistence/operationalGuards.node.ts :: OPERATIONAL_PROPOSAL_RECONCILIATION :: 254d30b1387f5d22adf45b645daa82da811a35d743600d9fccbe440a5b413309
Disposition source: artifacts/rahal/lib/rawEvidence/persistence/operationalGuards.node.ts :: OPERATIONAL_PROPOSAL_RECONCILIATION
Invariant: G6: One publication; immutable counter, ordinal, commit, receipt and source-event ancestry. G9: Exact authorized safe grants, conversions, charges and once-only release.
Historical evidence: {"acceptedFinalDefinition":false,"decision":"retain","olderPermitDisposition":[],"reason":"Keep fallback for this unresolved mutation; not an enabling operational definition"}
Current authenticated per-definition Owner evidence: NONE VERIFIED.

```sql
CREATE TRIGGER v2_rides_update_guard BEFORE UPDATE ON rides BEGIN SELECT RAISE(ABORT, 'V2_UNRESOLVED_RIDES_UPDATE'); END
```

- No independently verified current Owner record approves this exact candidate definition and disposition.
- Provide an existing applicable approval record if already approved; otherwise Owner must decide retain/replace/drop for this exact identity.
- G6: Exact one-time counter/receipt/application schedule is missing; no Prepare-to-Ride-to-Publish activation.
- G9: Complete exact effect equations, durable authority and atomic release schedule remain unimplemented.
- retain: Requires explicit approval of these exact bytes and invariant coverage; does not authorize installation or successful writes.
- replace: Requires a source-linked exact replacement, preserved original, coverage/authority review and explicit approval before any later activation.
- drop: Requires explicit removal approval and documented alternative coverage or accepted gap; never silently removes a production guard.
Required record: OPERATIONAL_PROPOSAL:v2_rides_update_guard; exact definition SHA-256 dcf9070470ec3c8c3cd9510c44b48ab36e7bbdf6fe9f261645e7c2ec54457c40; bound source identity; retain/replace/drop; rationale, coverage and supersession/conflict resolution. No operational acceptance implied.

### OPERATIONAL_PROPOSAL:v2_scopes_delete_guard

Status: MISSING_APPROVAL. Proposed disposition: retain (source proposal only).
Target: scopes; timing: BEFORE; events: DELETE; WHEN: none.
Definition SHA-256: 156f2465b13a8c3cebdf4bdb709f0752e0b04f2cdcf16c65597020b9cbb615e7
Source: artifacts/rahal/lib/rawEvidence/persistence/operationalGuards.node.ts :: OPERATIONAL_PROPOSAL_RECONCILIATION :: 254d30b1387f5d22adf45b645daa82da811a35d743600d9fccbe440a5b413309
Disposition source: artifacts/rahal/lib/rawEvidence/persistence/operationalGuards.node.ts :: OPERATIONAL_PROPOSAL_RECONCILIATION
Invariant: G3: Journal append-only; no unauthorized Ledger insert, update, delete or implicit replacement. G7: Fixed repository/profile identity and immutable incarnation; safe exact monotone counters. G10: Frozen prefix, final evidence, replay and publication obligations; immutable seal.
Historical evidence: {"acceptedFinalDefinition":false,"decision":"retain","olderPermitDisposition":[],"reason":"Retained contract rejects DELETE or Journal UPDATE"}
Current authenticated per-definition Owner evidence: NONE VERIFIED.

```sql
CREATE TRIGGER v2_scopes_delete_guard BEFORE DELETE ON scopes BEGIN SELECT RAISE(ABORT, 'V2_MUTATION_FORBIDDEN'); END
```

- No independently verified current Owner record approves this exact candidate definition and disposition.
- Provide an existing applicable approval record if already approved; otherwise Owner must decide retain/replace/drop for this exact identity.
- G3: Live private Core-to-SQL writer binding is absent. Persisted rows, actor labels and matching images do not authorize SQL.
- G7: Trusted V2 initialization and exact admitted deltas are not integrated; CHECK domains do not prove monotonic history.
- G10: Supported finalization SQL proof and whole-namespace post-seal admission boundary are missing.
- retain: Requires explicit approval of these exact bytes and invariant coverage; does not authorize installation or successful writes.
- replace: Requires a source-linked exact replacement, preserved original, coverage/authority review and explicit approval before any later activation.
- drop: Requires explicit removal approval and documented alternative coverage or accepted gap; never silently removes a production guard.
Required record: OPERATIONAL_PROPOSAL:v2_scopes_delete_guard; exact definition SHA-256 156f2465b13a8c3cebdf4bdb709f0752e0b04f2cdcf16c65597020b9cbb615e7; bound source identity; retain/replace/drop; rationale, coverage and supersession/conflict resolution. No operational acceptance implied.

### OPERATIONAL_PROPOSAL:v2_scopes_insert_guard

Status: MISSING_APPROVAL. Proposed disposition: retain (source proposal only).
Target: scopes; timing: BEFORE; events: INSERT; WHEN: none.
Definition SHA-256: d5b021c03dc3b3c612304623162c6347d867e1ec483ced906838c62e5406b8b5
Source: artifacts/rahal/lib/rawEvidence/persistence/operationalGuards.node.ts :: OPERATIONAL_PROPOSAL_RECONCILIATION :: 254d30b1387f5d22adf45b645daa82da811a35d743600d9fccbe440a5b413309
Disposition source: artifacts/rahal/lib/rawEvidence/persistence/operationalGuards.node.ts :: OPERATIONAL_PROPOSAL_RECONCILIATION
Invariant: G3: Journal append-only; no unauthorized Ledger insert, update, delete or implicit replacement. G7: Fixed repository/profile identity and immutable incarnation; safe exact monotone counters. G10: Frozen prefix, final evidence, replay and publication obligations; immutable seal.
Historical evidence: {"acceptedFinalDefinition":false,"decision":"retain","olderPermitDisposition":[],"reason":"Keep fallback for this unresolved mutation; not an enabling operational definition"}
Current authenticated per-definition Owner evidence: NONE VERIFIED.

```sql
CREATE TRIGGER v2_scopes_insert_guard BEFORE INSERT ON scopes BEGIN SELECT RAISE(ABORT, 'V2_UNRESOLVED_SCOPES_INSERT'); END
```

- No independently verified current Owner record approves this exact candidate definition and disposition.
- Provide an existing applicable approval record if already approved; otherwise Owner must decide retain/replace/drop for this exact identity.
- G3: Live private Core-to-SQL writer binding is absent. Persisted rows, actor labels and matching images do not authorize SQL.
- G7: Trusted V2 initialization and exact admitted deltas are not integrated; CHECK domains do not prove monotonic history.
- G10: Supported finalization SQL proof and whole-namespace post-seal admission boundary are missing.
- retain: Requires explicit approval of these exact bytes and invariant coverage; does not authorize installation or successful writes.
- replace: Requires a source-linked exact replacement, preserved original, coverage/authority review and explicit approval before any later activation.
- drop: Requires explicit removal approval and documented alternative coverage or accepted gap; never silently removes a production guard.
Required record: OPERATIONAL_PROPOSAL:v2_scopes_insert_guard; exact definition SHA-256 d5b021c03dc3b3c612304623162c6347d867e1ec483ced906838c62e5406b8b5; bound source identity; retain/replace/drop; rationale, coverage and supersession/conflict resolution. No operational acceptance implied.

### OPERATIONAL_PROPOSAL:v2_scopes_update_guard

Status: MISSING_APPROVAL. Proposed disposition: retain (source proposal only).
Target: scopes; timing: BEFORE; events: UPDATE; WHEN: none.
Definition SHA-256: f304126f5cf229e80af35b94d9114f684341cd2266240f931d8092b1b30c6ea9
Source: artifacts/rahal/lib/rawEvidence/persistence/operationalGuards.node.ts :: OPERATIONAL_PROPOSAL_RECONCILIATION :: 254d30b1387f5d22adf45b645daa82da811a35d743600d9fccbe440a5b413309
Disposition source: artifacts/rahal/lib/rawEvidence/persistence/operationalGuards.node.ts :: OPERATIONAL_PROPOSAL_RECONCILIATION
Invariant: G3: Journal append-only; no unauthorized Ledger insert, update, delete or implicit replacement. G7: Fixed repository/profile identity and immutable incarnation; safe exact monotone counters. G10: Frozen prefix, final evidence, replay and publication obligations; immutable seal.
Historical evidence: {"acceptedFinalDefinition":false,"decision":"retain","olderPermitDisposition":[],"reason":"Keep fallback for this unresolved mutation; not an enabling operational definition"}
Current authenticated per-definition Owner evidence: NONE VERIFIED.

```sql
CREATE TRIGGER v2_scopes_update_guard BEFORE UPDATE ON scopes BEGIN SELECT RAISE(ABORT, 'V2_UNRESOLVED_SCOPES_UPDATE'); END
```

- No independently verified current Owner record approves this exact candidate definition and disposition.
- Provide an existing applicable approval record if already approved; otherwise Owner must decide retain/replace/drop for this exact identity.
- G3: Live private Core-to-SQL writer binding is absent. Persisted rows, actor labels and matching images do not authorize SQL.
- G7: Trusted V2 initialization and exact admitted deltas are not integrated; CHECK domains do not prove monotonic history.
- G10: Supported finalization SQL proof and whole-namespace post-seal admission boundary are missing.
- retain: Requires explicit approval of these exact bytes and invariant coverage; does not authorize installation or successful writes.
- replace: Requires a source-linked exact replacement, preserved original, coverage/authority review and explicit approval before any later activation.
- drop: Requires explicit removal approval and documented alternative coverage or accepted gap; never silently removes a production guard.
Required record: OPERATIONAL_PROPOSAL:v2_scopes_update_guard; exact definition SHA-256 f304126f5cf229e80af35b94d9114f684341cd2266240f931d8092b1b30c6ea9; bound source identity; retain/replace/drop; rationale, coverage and supersession/conflict resolution. No operational acceptance implied.

### OPERATIONAL_PROPOSAL:v2_sessions_delete_guard

Status: MISSING_APPROVAL. Proposed disposition: retain (source proposal only).
Target: sessions; timing: BEFORE; events: DELETE; WHEN: none.
Definition SHA-256: 54cbf1b85e5b57f5034a4f12b6a2262bb28a6f5c4cd8ebcba287d392d45e9e9f
Source: artifacts/rahal/lib/rawEvidence/persistence/operationalGuards.node.ts :: OPERATIONAL_PROPOSAL_RECONCILIATION :: 254d30b1387f5d22adf45b645daa82da811a35d743600d9fccbe440a5b413309
Disposition source: artifacts/rahal/lib/rawEvidence/persistence/operationalGuards.node.ts :: OPERATIONAL_PROPOSAL_RECONCILIATION
Invariant: G1: Exact next event identity, contiguous position, typed evidence, reduced image and cost. G7: Fixed repository/profile identity and immutable incarnation; safe exact monotone counters. G10: Frozen prefix, final evidence, replay and publication obligations; immutable seal.
Historical evidence: {"acceptedFinalDefinition":false,"decision":"retain","olderPermitDisposition":[],"reason":"Retained contract rejects DELETE or Journal UPDATE"}
Current authenticated per-definition Owner evidence: NONE VERIFIED.

```sql
CREATE TRIGGER v2_sessions_delete_guard BEFORE DELETE ON sessions BEGIN SELECT RAISE(ABORT, 'V2_MUTATION_FORBIDDEN'); END
```

- No independently verified current Owner record approves this exact candidate definition and disposition.
- Provide an existing applicable approval record if already approved; otherwise Owner must decide retain/replace/drop for this exact identity.
- G1: Full independently derived BEFORE INSERT validator and event-first initial allocation are missing.
- G7: Trusted V2 initialization and exact admitted deltas are not integrated; CHECK domains do not prove monotonic history.
- G10: Supported finalization SQL proof and whole-namespace post-seal admission boundary are missing.
- retain: Requires explicit approval of these exact bytes and invariant coverage; does not authorize installation or successful writes.
- replace: Requires a source-linked exact replacement, preserved original, coverage/authority review and explicit approval before any later activation.
- drop: Requires explicit removal approval and documented alternative coverage or accepted gap; never silently removes a production guard.
Required record: OPERATIONAL_PROPOSAL:v2_sessions_delete_guard; exact definition SHA-256 54cbf1b85e5b57f5034a4f12b6a2262bb28a6f5c4cd8ebcba287d392d45e9e9f; bound source identity; retain/replace/drop; rationale, coverage and supersession/conflict resolution. No operational acceptance implied.

### OPERATIONAL_PROPOSAL:v2_sessions_insert_guard

Status: MISSING_APPROVAL. Proposed disposition: retain (source proposal only).
Target: sessions; timing: BEFORE; events: INSERT; WHEN: none.
Definition SHA-256: 540aa19c8bcf8b762a0639f213c909cf5d240595086fb84ab21203e686ab4cd2
Source: artifacts/rahal/lib/rawEvidence/persistence/operationalGuards.node.ts :: OPERATIONAL_PROPOSAL_RECONCILIATION :: 254d30b1387f5d22adf45b645daa82da811a35d743600d9fccbe440a5b413309
Disposition source: artifacts/rahal/lib/rawEvidence/persistence/operationalGuards.node.ts :: OPERATIONAL_PROPOSAL_RECONCILIATION
Invariant: G1: Exact next event identity, contiguous position, typed evidence, reduced image and cost. G7: Fixed repository/profile identity and immutable incarnation; safe exact monotone counters. G10: Frozen prefix, final evidence, replay and publication obligations; immutable seal.
Historical evidence: {"acceptedFinalDefinition":false,"decision":"retain","olderPermitDisposition":[],"reason":"Keep fallback for this unresolved mutation; not an enabling operational definition"}
Current authenticated per-definition Owner evidence: NONE VERIFIED.

```sql
CREATE TRIGGER v2_sessions_insert_guard BEFORE INSERT ON sessions BEGIN SELECT RAISE(ABORT, 'V2_UNRESOLVED_SESSIONS_INSERT'); END
```

- No independently verified current Owner record approves this exact candidate definition and disposition.
- Provide an existing applicable approval record if already approved; otherwise Owner must decide retain/replace/drop for this exact identity.
- G1: Full independently derived BEFORE INSERT validator and event-first initial allocation are missing.
- G7: Trusted V2 initialization and exact admitted deltas are not integrated; CHECK domains do not prove monotonic history.
- G10: Supported finalization SQL proof and whole-namespace post-seal admission boundary are missing.
- retain: Requires explicit approval of these exact bytes and invariant coverage; does not authorize installation or successful writes.
- replace: Requires a source-linked exact replacement, preserved original, coverage/authority review and explicit approval before any later activation.
- drop: Requires explicit removal approval and documented alternative coverage or accepted gap; never silently removes a production guard.
Required record: OPERATIONAL_PROPOSAL:v2_sessions_insert_guard; exact definition SHA-256 540aa19c8bcf8b762a0639f213c909cf5d240595086fb84ab21203e686ab4cd2; bound source identity; retain/replace/drop; rationale, coverage and supersession/conflict resolution. No operational acceptance implied.

### OPERATIONAL_PROPOSAL:v2_sessions_update_guard

Status: MISSING_APPROVAL. Proposed disposition: retain (source proposal only).
Target: sessions; timing: BEFORE; events: UPDATE; WHEN: none.
Definition SHA-256: 3362c75bcfdd27b5ec24e2a1150617b155e6e92ed04320e5fdc5346fe7d01ef4
Source: artifacts/rahal/lib/rawEvidence/persistence/operationalGuards.node.ts :: OPERATIONAL_PROPOSAL_RECONCILIATION :: 254d30b1387f5d22adf45b645daa82da811a35d743600d9fccbe440a5b413309
Disposition source: artifacts/rahal/lib/rawEvidence/persistence/operationalGuards.node.ts :: OPERATIONAL_PROPOSAL_RECONCILIATION
Invariant: G1: Exact next event identity, contiguous position, typed evidence, reduced image and cost. G7: Fixed repository/profile identity and immutable incarnation; safe exact monotone counters. G10: Frozen prefix, final evidence, replay and publication obligations; immutable seal.
Historical evidence: {"acceptedFinalDefinition":false,"decision":"retain","olderPermitDisposition":[],"reason":"Keep fallback for this unresolved mutation; not an enabling operational definition"}
Current authenticated per-definition Owner evidence: NONE VERIFIED.

```sql
CREATE TRIGGER v2_sessions_update_guard BEFORE UPDATE ON sessions BEGIN SELECT RAISE(ABORT, 'V2_UNRESOLVED_SESSIONS_UPDATE'); END
```

- No independently verified current Owner record approves this exact candidate definition and disposition.
- Provide an existing applicable approval record if already approved; otherwise Owner must decide retain/replace/drop for this exact identity.
- G1: Full independently derived BEFORE INSERT validator and event-first initial allocation are missing.
- G7: Trusted V2 initialization and exact admitted deltas are not integrated; CHECK domains do not prove monotonic history.
- G10: Supported finalization SQL proof and whole-namespace post-seal admission boundary are missing.
- retain: Requires explicit approval of these exact bytes and invariant coverage; does not authorize installation or successful writes.
- replace: Requires a source-linked exact replacement, preserved original, coverage/authority review and explicit approval before any later activation.
- drop: Requires explicit removal approval and documented alternative coverage or accepted gap; never silently removes a production guard.
Required record: OPERATIONAL_PROPOSAL:v2_sessions_update_guard; exact definition SHA-256 3362c75bcfdd27b5ec24e2a1150617b155e6e92ed04320e5fdc5346fe7d01ef4; bound source identity; retain/replace/drop; rationale, coverage and supersession/conflict resolution. No operational acceptance implied.

### OPERATIONAL_PROPOSAL:v2_streams_delete_guard

Status: MISSING_APPROVAL. Proposed disposition: retain (source proposal only).
Target: streams; timing: BEFORE; events: DELETE; WHEN: none.
Definition SHA-256: 2277438e29db862a0db9f487addd134815dec94382d02329ce1b7b3c4aca062e
Source: artifacts/rahal/lib/rawEvidence/persistence/operationalGuards.node.ts :: OPERATIONAL_PROPOSAL_RECONCILIATION :: 254d30b1387f5d22adf45b645daa82da811a35d743600d9fccbe440a5b413309
Disposition source: artifacts/rahal/lib/rawEvidence/persistence/operationalGuards.node.ts :: OPERATIONAL_PROPOSAL_RECONCILIATION
Invariant: G1: Exact next event identity, contiguous position, typed evidence, reduced image and cost. G7: Fixed repository/profile identity and immutable incarnation; safe exact monotone counters. G8: Immutable first Stream-local Cut, original closed Writer and ordinary high-water. G10: Frozen prefix, final evidence, replay and publication obligations; immutable seal.
Historical evidence: {"acceptedFinalDefinition":false,"decision":"retain","olderPermitDisposition":[],"reason":"Retained contract rejects DELETE or Journal UPDATE"}
Current authenticated per-definition Owner evidence: NONE VERIFIED.

```sql
CREATE TRIGGER v2_streams_delete_guard BEFORE DELETE ON streams BEGIN SELECT RAISE(ABORT, 'V2_MUTATION_FORBIDDEN'); END
```

- No independently verified current Owner record approves this exact candidate definition and disposition.
- Provide an existing applicable approval record if already approved; otherwise Owner must decide retain/replace/drop for this exact identity.
- G1: Full independently derived BEFORE INSERT validator and event-first initial allocation are missing.
- G7: Trusted V2 initialization and exact admitted deltas are not integrated; CHECK domains do not prove monotonic history.
- G8: Close alternatives and Survivor numbering are unresolved. Do not select Sequence A or B.
- G10: Supported finalization SQL proof and whole-namespace post-seal admission boundary are missing.
- retain: Requires explicit approval of these exact bytes and invariant coverage; does not authorize installation or successful writes.
- replace: Requires a source-linked exact replacement, preserved original, coverage/authority review and explicit approval before any later activation.
- drop: Requires explicit removal approval and documented alternative coverage or accepted gap; never silently removes a production guard.
Required record: OPERATIONAL_PROPOSAL:v2_streams_delete_guard; exact definition SHA-256 2277438e29db862a0db9f487addd134815dec94382d02329ce1b7b3c4aca062e; bound source identity; retain/replace/drop; rationale, coverage and supersession/conflict resolution. No operational acceptance implied.

### OPERATIONAL_PROPOSAL:v2_streams_insert_guard

Status: MISSING_APPROVAL. Proposed disposition: retain (source proposal only).
Target: streams; timing: BEFORE; events: INSERT; WHEN: none.
Definition SHA-256: 8d0b5ad13a1441e65f375932135b6b133baec363e80c5a0f8444ef8bf946a018
Source: artifacts/rahal/lib/rawEvidence/persistence/operationalGuards.node.ts :: OPERATIONAL_PROPOSAL_RECONCILIATION :: 254d30b1387f5d22adf45b645daa82da811a35d743600d9fccbe440a5b413309
Disposition source: artifacts/rahal/lib/rawEvidence/persistence/operationalGuards.node.ts :: OPERATIONAL_PROPOSAL_RECONCILIATION
Invariant: G1: Exact next event identity, contiguous position, typed evidence, reduced image and cost. G7: Fixed repository/profile identity and immutable incarnation; safe exact monotone counters. G8: Immutable first Stream-local Cut, original closed Writer and ordinary high-water. G10: Frozen prefix, final evidence, replay and publication obligations; immutable seal.
Historical evidence: {"acceptedFinalDefinition":false,"decision":"retain","olderPermitDisposition":[],"reason":"Keep fallback for this unresolved mutation; not an enabling operational definition"}
Current authenticated per-definition Owner evidence: NONE VERIFIED.

```sql
CREATE TRIGGER v2_streams_insert_guard BEFORE INSERT ON streams BEGIN SELECT RAISE(ABORT, 'V2_UNRESOLVED_STREAMS_INSERT'); END
```

- No independently verified current Owner record approves this exact candidate definition and disposition.
- Provide an existing applicable approval record if already approved; otherwise Owner must decide retain/replace/drop for this exact identity.
- G1: Full independently derived BEFORE INSERT validator and event-first initial allocation are missing.
- G7: Trusted V2 initialization and exact admitted deltas are not integrated; CHECK domains do not prove monotonic history.
- G8: Close alternatives and Survivor numbering are unresolved. Do not select Sequence A or B.
- G10: Supported finalization SQL proof and whole-namespace post-seal admission boundary are missing.
- retain: Requires explicit approval of these exact bytes and invariant coverage; does not authorize installation or successful writes.
- replace: Requires a source-linked exact replacement, preserved original, coverage/authority review and explicit approval before any later activation.
- drop: Requires explicit removal approval and documented alternative coverage or accepted gap; never silently removes a production guard.
Required record: OPERATIONAL_PROPOSAL:v2_streams_insert_guard; exact definition SHA-256 8d0b5ad13a1441e65f375932135b6b133baec363e80c5a0f8444ef8bf946a018; bound source identity; retain/replace/drop; rationale, coverage and supersession/conflict resolution. No operational acceptance implied.

### OPERATIONAL_PROPOSAL:v2_streams_update_guard

Status: MISSING_APPROVAL. Proposed disposition: retain (source proposal only).
Target: streams; timing: BEFORE; events: UPDATE; WHEN: none.
Definition SHA-256: 929fb2278239bd93022628c0929e7ac7aeff2d20fb03e76c6eb3f774d79ee8af
Source: artifacts/rahal/lib/rawEvidence/persistence/operationalGuards.node.ts :: OPERATIONAL_PROPOSAL_RECONCILIATION :: 254d30b1387f5d22adf45b645daa82da811a35d743600d9fccbe440a5b413309
Disposition source: artifacts/rahal/lib/rawEvidence/persistence/operationalGuards.node.ts :: OPERATIONAL_PROPOSAL_RECONCILIATION
Invariant: G1: Exact next event identity, contiguous position, typed evidence, reduced image and cost. G7: Fixed repository/profile identity and immutable incarnation; safe exact monotone counters. G8: Immutable first Stream-local Cut, original closed Writer and ordinary high-water. G10: Frozen prefix, final evidence, replay and publication obligations; immutable seal.
Historical evidence: {"acceptedFinalDefinition":false,"decision":"retain","olderPermitDisposition":[],"reason":"Keep fallback for this unresolved mutation; not an enabling operational definition"}
Current authenticated per-definition Owner evidence: NONE VERIFIED.

```sql
CREATE TRIGGER v2_streams_update_guard BEFORE UPDATE ON streams BEGIN SELECT RAISE(ABORT, 'V2_UNRESOLVED_STREAMS_UPDATE'); END
```

- No independently verified current Owner record approves this exact candidate definition and disposition.
- Provide an existing applicable approval record if already approved; otherwise Owner must decide retain/replace/drop for this exact identity.
- G1: Full independently derived BEFORE INSERT validator and event-first initial allocation are missing.
- G7: Trusted V2 initialization and exact admitted deltas are not integrated; CHECK domains do not prove monotonic history.
- G8: Close alternatives and Survivor numbering are unresolved. Do not select Sequence A or B.
- G10: Supported finalization SQL proof and whole-namespace post-seal admission boundary are missing.
- retain: Requires explicit approval of these exact bytes and invariant coverage; does not authorize installation or successful writes.
- replace: Requires a source-linked exact replacement, preserved original, coverage/authority review and explicit approval before any later activation.
- drop: Requires explicit removal approval and documented alternative coverage or accepted gap; never silently removes a production guard.
Required record: OPERATIONAL_PROPOSAL:v2_streams_update_guard; exact definition SHA-256 929fb2278239bd93022628c0929e7ac7aeff2d20fb03e76c6eb3f774d79ee8af; bound source identity; retain/replace/drop; rationale, coverage and supersession/conflict resolution. No operational acceptance implied.

### SQL_DRAFT:v2_invocation_evidence_delete_guard

Status: MISSING_APPROVAL. Proposed disposition: retain (source proposal only).
Target: invocation_evidence; timing: BEFORE; events: DELETE; WHEN: none.
Definition SHA-256: 6b87a991087595c664e03db3236eb539d71117c7a3ce6a8e9ffe9b406df91aea
Source: artifacts/rahal/lib/rawEvidence/persistence/guardCatalog.node.ts :: GUARD_DRAFTS :: 47aa6238a910c52e541997b2a9ae68a95e101e7b8ef0d147af4d3c3a1cd73cf0
Disposition source: artifacts/rahal/lib/rawEvidence/persistence/guardCatalog.node.ts :: RECONCILED_GUARD_DRAFTS
Invariant: Reject every matched Journal row DELETE.
Historical evidence: {"acceptedForOperationalUse":false,"decision":"retain","reason":"Retain explicit DELETE denial; implicit replacement still requires INSERT protection."}
Current authenticated per-definition Owner evidence: NONE VERIFIED.

```sql
CREATE TRIGGER v2_invocation_evidence_delete_guard BEFORE DELETE ON invocation_evidence BEGIN SELECT RAISE(ABORT, 'V2_JOURNAL_DELETE_FORBIDDEN'); END
```

- No independently verified current Owner record approves this exact candidate definition and disposition.
- Provide an existing applicable approval record if already approved; otherwise Owner must decide retain/replace/drop for this exact identity.
- G3: Live private Core-to-SQL writer binding is absent. Persisted rows, actor labels and matching images do not authorize SQL.
- retain: Requires explicit approval of these exact bytes and invariant coverage; does not authorize installation or successful writes.
- replace: Requires a source-linked exact replacement, preserved original, coverage/authority review and explicit approval before any later activation.
- drop: Requires explicit removal approval and documented alternative coverage or accepted gap; never silently removes a production guard.
Required record: SQL_DRAFT:v2_invocation_evidence_delete_guard; exact definition SHA-256 6b87a991087595c664e03db3236eb539d71117c7a3ce6a8e9ffe9b406df91aea; bound source identity; retain/replace/drop; rationale, coverage and supersession/conflict resolution. No operational acceptance implied.

### SQL_DRAFT:v2_invocation_evidence_insert_collision_guard

Status: MISSING_APPROVAL. Proposed disposition: replace (source proposal only).
Target: invocation_evidence; timing: BEFORE; events: INSERT; WHEN: EXISTS (SELECT 1 FROM invocation_evidence AS prior WHERE prior.rowid = NEW.rowid OR prior.event_id = NEW.event_id OR (prior.invocation_id = NEW.invocation_id AND prior.event_no = NEW.event_no)).
Definition SHA-256: 6ba15260981fa9b5258519a0aa2a007bd1bb577ade07385779d3b91ce6b7f087
Source: artifacts/rahal/lib/rawEvidence/persistence/guardCatalog.node.ts :: GUARD_DRAFTS :: 47aa6238a910c52e541997b2a9ae68a95e101e7b8ef0d147af4d3c3a1cd73cf0
Disposition source: artifacts/rahal/lib/rawEvidence/persistence/guardCatalog.node.ts :: RECONCILED_GUARD_DRAFTS
Invariant: Reject an INSERT colliding with rowid, event identity, or Invocation event position before conflict processing.
Historical evidence: {"acceptedForOperationalUse":false,"decision":"replace","reason":"Partial collision coverage, not typed reduction or authority."}
Current authenticated per-definition Owner evidence: NONE VERIFIED.

```sql
CREATE TRIGGER v2_invocation_evidence_insert_collision_guard BEFORE INSERT ON invocation_evidence WHEN EXISTS (SELECT 1 FROM invocation_evidence AS prior WHERE prior.rowid = NEW.rowid OR prior.event_id = NEW.event_id OR (prior.invocation_id = NEW.invocation_id AND prior.event_no = NEW.event_no)) BEGIN SELECT RAISE(ABORT, 'V2_JOURNAL_INSERT_COLLISION'); END
```

- No independently verified current Owner record approves this exact candidate definition and disposition.
- Provide an existing applicable approval record if already approved; otherwise Owner must decide retain/replace/drop for this exact identity.
- G3: Live private Core-to-SQL writer binding is absent. Persisted rows, actor labels and matching images do not authorize SQL.
- retain: Requires explicit approval of these exact bytes and invariant coverage; does not authorize installation or successful writes.
- replace: Requires a source-linked exact replacement, preserved original, coverage/authority review and explicit approval before any later activation.
- drop: Requires explicit removal approval and documented alternative coverage or accepted gap; never silently removes a production guard.
Required record: SQL_DRAFT:v2_invocation_evidence_insert_collision_guard; exact definition SHA-256 6ba15260981fa9b5258519a0aa2a007bd1bb577ade07385779d3b91ce6b7f087; bound source identity; retain/replace/drop; rationale, coverage and supersession/conflict resolution. No operational acceptance implied.

### SQL_DRAFT:v2_invocation_evidence_rowid_domain_guard

Status: MISSING_APPROVAL. Proposed disposition: drop (source proposal only).
Target: invocation_evidence; timing: AFTER; events: INSERT; WHEN: NEW.rowid <= 0.
Definition SHA-256: 4dd281336b363fcf2504ce9c2923b5d4e6182f4f95dbead893e1b869f04d9123
Source: artifacts/rahal/lib/rawEvidence/persistence/guardCatalog.node.ts :: GUARD_DRAFTS :: 47aa6238a910c52e541997b2a9ae68a95e101e7b8ef0d147af4d3c3a1cd73cf0
Disposition source: artifacts/rahal/lib/rawEvidence/persistence/guardCatalog.node.ts :: RECONCILED_GUARD_DRAFTS
Invariant: Persist only positive hidden Journal rowids in this draft design.
Historical evidence: {"acceptedForOperationalUse":false,"decision":"drop","reason":"Unapproved additional positive-rowid domain restriction; do not promote."}
Current authenticated per-definition Owner evidence: NONE VERIFIED.

```sql
CREATE TRIGGER v2_invocation_evidence_rowid_domain_guard AFTER INSERT ON invocation_evidence WHEN NEW.rowid <= 0 BEGIN SELECT RAISE(ABORT, 'V2_JOURNAL_ROWID_NONPOSITIVE'); END
```

- No independently verified current Owner record approves this exact candidate definition and disposition.
- Provide an existing applicable approval record if already approved; otherwise Owner must decide retain/replace/drop for this exact identity.
- G3: Live private Core-to-SQL writer binding is absent. Persisted rows, actor labels and matching images do not authorize SQL.
- retain: Requires explicit approval of these exact bytes and invariant coverage; does not authorize installation or successful writes.
- replace: Requires a source-linked exact replacement, preserved original, coverage/authority review and explicit approval before any later activation.
- drop: Requires explicit removal approval and documented alternative coverage or accepted gap; never silently removes a production guard.
Required record: SQL_DRAFT:v2_invocation_evidence_rowid_domain_guard; exact definition SHA-256 4dd281336b363fcf2504ce9c2923b5d4e6182f4f95dbead893e1b869f04d9123; bound source identity; retain/replace/drop; rationale, coverage and supersession/conflict resolution. No operational acceptance implied.

### SQL_DRAFT:v2_invocation_evidence_update_guard

Status: MISSING_APPROVAL. Proposed disposition: retain (source proposal only).
Target: invocation_evidence; timing: BEFORE; events: UPDATE; WHEN: none.
Definition SHA-256: 61f0e5606331b73d065a90ba71c31dbd7715ac6dcbd0d3043e5c49475c57cefb
Source: artifacts/rahal/lib/rawEvidence/persistence/guardCatalog.node.ts :: GUARD_DRAFTS :: 47aa6238a910c52e541997b2a9ae68a95e101e7b8ef0d147af4d3c3a1cd73cf0
Disposition source: artifacts/rahal/lib/rawEvidence/persistence/guardCatalog.node.ts :: RECONCILED_GUARD_DRAFTS
Invariant: Reject every matched Journal row UPDATE, including a no-op.
Historical evidence: {"acceptedForOperationalUse":false,"decision":"retain","reason":"Retain matched-row UPDATE denial as append-only invariant, not a complete G3 policy."}
Current authenticated per-definition Owner evidence: NONE VERIFIED.

```sql
CREATE TRIGGER v2_invocation_evidence_update_guard BEFORE UPDATE ON invocation_evidence BEGIN SELECT RAISE(ABORT, 'V2_JOURNAL_UPDATE_FORBIDDEN'); END
```

- No independently verified current Owner record approves this exact candidate definition and disposition.
- Provide an existing applicable approval record if already approved; otherwise Owner must decide retain/replace/drop for this exact identity.
- G3: Live private Core-to-SQL writer binding is absent. Persisted rows, actor labels and matching images do not authorize SQL.
- retain: Requires explicit approval of these exact bytes and invariant coverage; does not authorize installation or successful writes.
- replace: Requires a source-linked exact replacement, preserved original, coverage/authority review and explicit approval before any later activation.
- drop: Requires explicit removal approval and documented alternative coverage or accepted gap; never silently removes a production guard.
Required record: SQL_DRAFT:v2_invocation_evidence_update_guard; exact definition SHA-256 61f0e5606331b73d065a90ba71c31dbd7715ac6dcbd0d3043e5c49475c57cefb; bound source identity; retain/replace/drop; rationale, coverage and supersession/conflict resolution. No operational acceptance implied.

### SQL_DRAFT:v2_invocations_delete_guard

Status: MISSING_APPROVAL. Proposed disposition: retain (source proposal only).
Target: invocations; timing: BEFORE; events: DELETE; WHEN: none.
Definition SHA-256: c100865414ef26452a2b1b8ae901f72cc4e25c26565ddf19eef5639b940eb63e
Source: artifacts/rahal/lib/rawEvidence/persistence/guardCatalog.node.ts :: GUARD_DRAFTS :: 47aa6238a910c52e541997b2a9ae68a95e101e7b8ef0d147af4d3c3a1cd73cf0
Disposition source: artifacts/rahal/lib/rawEvidence/persistence/guardCatalog.node.ts :: RECONCILED_GUARD_DRAFTS
Invariant: Reject direct deletion of an existing Ledger row in the admitted workflow.
Historical evidence: {"acceptedForOperationalUse":false,"decision":"retain","reason":"Retain deletion denial; implicit replacement requires insertion protection."}
Current authenticated per-definition Owner evidence: NONE VERIFIED.

```sql
CREATE TRIGGER v2_invocations_delete_guard BEFORE DELETE ON invocations BEGIN SELECT RAISE(ABORT, 'V2_LEDGER_DELETE_FORBIDDEN'); END
```

- No independently verified current Owner record approves this exact candidate definition and disposition.
- Provide an existing applicable approval record if already approved; otherwise Owner must decide retain/replace/drop for this exact identity.
- G3: Live private Core-to-SQL writer binding is absent. Persisted rows, actor labels and matching images do not authorize SQL.
- retain: Requires explicit approval of these exact bytes and invariant coverage; does not authorize installation or successful writes.
- replace: Requires a source-linked exact replacement, preserved original, coverage/authority review and explicit approval before any later activation.
- drop: Requires explicit removal approval and documented alternative coverage or accepted gap; never silently removes a production guard.
Required record: SQL_DRAFT:v2_invocations_delete_guard; exact definition SHA-256 c100865414ef26452a2b1b8ae901f72cc4e25c26565ddf19eef5639b940eb63e; bound source identity; retain/replace/drop; rationale, coverage and supersession/conflict resolution. No operational acceptance implied.

### SQL_DRAFT:v2_invocations_settlement_sticky_guard

Status: MISSING_APPROVAL. Proposed disposition: replace (source proposal only).
Target: invocations; timing: BEFORE; events: UPDATE; WHEN: OLD.settled = 1 AND NEW.settled IS NOT OLD.settled.
Definition SHA-256: b557181ae95e99f5a41346f1901bc3d0eb9b39e86c9d061c4a97b09b898893e5
Source: artifacts/rahal/lib/rawEvidence/persistence/guardCatalog.node.ts :: GUARD_DRAFTS :: 47aa6238a910c52e541997b2a9ae68a95e101e7b8ef0d147af4d3c3a1cd73cf0
Disposition source: artifacts/rahal/lib/rawEvidence/persistence/guardCatalog.node.ts :: RECONCILED_GUARD_DRAFTS
Invariant: An established settlement flag cannot be cleared through UPDATE.
Historical evidence: {"acceptedForOperationalUse":false,"decision":"replace","reason":"Sticky settlement does not prove a charge, conversion, or release."}
Current authenticated per-definition Owner evidence: NONE VERIFIED.

```sql
CREATE TRIGGER v2_invocations_settlement_sticky_guard BEFORE UPDATE ON invocations WHEN OLD.settled = 1 AND NEW.settled IS NOT OLD.settled BEGIN SELECT RAISE(ABORT, 'V2_LEDGER_SETTLEMENT_STICKY'); END
```

- No independently verified current Owner record approves this exact candidate definition and disposition.
- Provide an existing applicable approval record if already approved; otherwise Owner must decide retain/replace/drop for this exact identity.
- G9: Complete exact effect equations, durable authority and atomic release schedule remain unimplemented.
- retain: Requires explicit approval of these exact bytes and invariant coverage; does not authorize installation or successful writes.
- replace: Requires a source-linked exact replacement, preserved original, coverage/authority review and explicit approval before any later activation.
- drop: Requires explicit removal approval and documented alternative coverage or accepted gap; never silently removes a production guard.
Required record: SQL_DRAFT:v2_invocations_settlement_sticky_guard; exact definition SHA-256 b557181ae95e99f5a41346f1901bc3d0eb9b39e86c9d061c4a97b09b898893e5; bound source identity; retain/replace/drop; rationale, coverage and supersession/conflict resolution. No operational acceptance implied.

### SQL_DRAFT:v2_journal_apply_ordinary_failure

Status: MISSING_APPROVAL. Proposed disposition: replace (source proposal only).
Target: invocation_evidence; timing: AFTER; events: INSERT; WHEN: NEW.event_type = 'INVOCATION_FAILURE_OBSERVED' AND NEW.actor_category = 'CORE_WRITER' AND NOT (NEW.failure_stage IS 'CORE_PRE_DISPATCH' AND NEW.failure_code IS 'DISPATCH_PREVENTED') AND NEW.granted_evidence_events = 0 AND NEW.granted_evidence_bytes = 0 AND NEW.secondary_evidence_kind IS NULL AND NEW.affected_permit_id IS NULL AND NEW.evidence_invocation_id IS NULL AND NEW.evidence_event_no IS NULL AND NEW.evidence_record_id IS NULL AND NEW.evidence_commit_id IS NULL.
Definition SHA-256: 9fb05f9737cc2a4aef849c353e3a3a668762e90fb4efdd3e9bc9009060f22f99
Source: artifacts/rahal/lib/rawEvidence/persistence/guardCatalog.node.ts :: GUARD_DRAFTS :: 47aa6238a910c52e541997b2a9ae68a95e101e7b8ef0d147af4d3c3a1cd73cf0
Disposition source: artifacts/rahal/lib/rawEvidence/persistence/guardCatalog.node.ts :: RECONCILED_GUARD_DRAFTS
Invariant: Apply exactly one independently reduced ordinary-failure projection against the previous head, leaving unrelated fields untouched.
Historical evidence: {"acceptedForOperationalUse":false,"decision":"replace","reason":"Narrow AFTER apply depends on missing live authority and general effect schedule."}
Current authenticated per-definition Owner evidence: NONE VERIFIED.

```sql
CREATE TRIGGER v2_journal_apply_ordinary_failure AFTER INSERT ON invocation_evidence WHEN NEW.event_type = 'INVOCATION_FAILURE_OBSERVED' AND NEW.actor_category = 'CORE_WRITER' AND NOT (NEW.failure_stage IS 'CORE_PRE_DISPATCH' AND NEW.failure_code IS 'DISPATCH_PREVENTED') AND NEW.granted_evidence_events = 0 AND NEW.granted_evidence_bytes = 0 AND NEW.secondary_evidence_kind IS NULL AND NEW.affected_permit_id IS NULL AND NEW.evidence_invocation_id IS NULL AND NEW.evidence_event_no IS NULL AND NEW.evidence_record_id IS NULL AND NEW.evidence_commit_id IS NULL BEGIN UPDATE invocations SET head_event_no = NEW.event_no, head_event_id = NEW.event_id, disposition = CASE WHEN invocations.disposition = 'UNKNOWN_INVOCATION_OUTCOME' THEN invocations.disposition ELSE 'KNOWN_INVOCATION_FAILURE' END, failure_observed = 1, failure_kind = CASE WHEN invocations.failure_observed = 0 THEN 'INVOCATION_FAILURE' ELSE invocations.failure_kind END, failure_stage = CASE WHEN invocations.failure_observed = 0 THEN NEW.failure_stage ELSE invocations.failure_stage END, failure_code = CASE WHEN invocations.failure_observed = 0 THEN NEW.failure_code ELSE invocations.failure_code END, reserved_evidence_events = invocations.reserved_evidence_events - 1, reserved_evidence_bytes = invocations.reserved_evidence_bytes - length(CAST(json_object('event_id', NEW.event_id, 'invocation_id', NEW.invocation_id, 'event_no', NEW.event_no, 'event_type', NEW.event_type, 'actor_category', NEW.actor_category, 'scope_key', NEW.scope_key, 'session_id', NEW.session_id, 'stream_id', NEW.stream_id, 'original_writer_epoch', NEW.original_writer_epoch, 'resolution_epoch', NEW.resolution_epoch, 'evidence_kind', NEW.evidence_kind, 'secondary_evidence_kind', NEW.secondary_evidence_kind, 'candidate_record_id', NEW.candidate_record_id, 'candidate_sequence', NEW.candidate_sequence, 'candidate_kind', NEW.candidate_kind, 'candidate_length', NEW.candidate_length, 'candidate_digest', NEW.candidate_digest, 'canonical_permit_id', NEW.canonical_permit_id, 'canonical_record_id', NEW.canonical_record_id, 'comparison_permit_id', NEW.comparison_permit_id, 'comparison_record_id', NEW.comparison_record_id, 'discovered_record_id', NEW.discovered_record_id, 'discovered_owner_permit_id', NEW.discovered_owner_permit_id, 'discovered_commit_id', NEW.discovered_commit_id, 'discovered_ordinal', NEW.discovered_ordinal, 'discovered_length', NEW.discovered_length, 'discovered_publication_counter', NEW.discovered_publication_counter, 'discovered_purged', NEW.discovered_purged, 'evidence_invocation_id', NEW.evidence_invocation_id, 'evidence_event_no', NEW.evidence_event_no, 'evidence_record_id', NEW.evidence_record_id, 'evidence_commit_id', NEW.evidence_commit_id, 'comparison_result', NEW.comparison_result, 'conflict_kind', NEW.conflict_kind, 'block_reason', NEW.block_reason, 'failure_stage', NEW.failure_stage, 'failure_code', NEW.failure_code, 'observed_receipt_record_id', NEW.observed_receipt_record_id, 'observed_receipt_commit_id', NEW.observed_receipt_commit_id, 'observed_receipt_ordinal', NEW.observed_receipt_ordinal, 'observed_receipt_length', NEW.observed_receipt_length, 'affected_permit_id', NEW.affected_permit_id, 'permit_before', NEW.permit_before, 'permit_after', NEW.permit_after, 'granted_evidence_events', NEW.granted_evidence_events, 'granted_evidence_bytes', NEW.granted_evidence_bytes, 'result_projection', (json_object('id', invocations.id, 'scope_key', invocations.scope_key, 'session_id', invocations.session_id, 'stream_id', invocations.stream_id, 'origin', invocations.origin, 'original_writer_epoch', invocations.original_writer_epoch, 'invocation_no', invocations.invocation_no, 'creation_counter', invocations.creation_counter, 'related_invocation_id', invocations.related_invocation_id, 'core_admitted', invocations.core_admitted, 'adapter_capture_admitted', invocations.adapter_capture_admitted, 'candidate_record_id', invocations.candidate_record_id, 'candidate_sequence', invocations.candidate_sequence, 'candidate_kind', invocations.candidate_kind, 'candidate_length', invocations.candidate_length, 'candidate_digest', invocations.candidate_digest, 'canonical_permit_id', invocations.canonical_permit_id, 'canonical_record_id', invocations.canonical_record_id, 'resolution_relationship', invocations.resolution_relationship, 'resolution_invocation_id', invocations.resolution_invocation_id, 'disposition', CASE WHEN invocations.disposition = 'UNKNOWN_INVOCATION_OUTCOME' THEN invocations.disposition ELSE 'KNOWN_INVOCATION_FAILURE' END, 'settled', invocations.settled, 'capture_fact', invocations.capture_fact, 'storage_status', invocations.storage_status, 'failure_observed', 1, 'failure_kind', CASE WHEN invocations.failure_observed = 0 THEN 'INVOCATION_FAILURE' ELSE invocations.failure_kind END, 'failure_stage', CASE WHEN invocations.failure_observed = 0 THEN NEW.failure_stage ELSE invocations.failure_stage END, 'failure_code', CASE WHEN invocations.failure_observed = 0 THEN NEW.failure_code ELSE invocations.failure_code END, 'ack_observed', invocations.ack_observed, 'resolution_epoch', invocations.resolution_epoch, 'reserve_record', 9007199254740991, 'reserve_ride', 9007199254740991, 'reserved_payload_bytes', 9007199254740991, 'reserved_evidence_events', 9007199254740991, 'reserved_evidence_bytes', 9007199254740991, 'receipt_record_id', invocations.receipt_record_id, 'receipt_commit_id', invocations.receipt_commit_id, 'receipt_ordinal', invocations.receipt_ordinal, 'receipt_length', invocations.receipt_length, 'purged_discovery_event_id', invocations.purged_discovery_event_id, 'head_event_no', NEW.event_no, 'head_event_id', NEW.event_id) || '')) AS BLOB)) WHERE invocations.id = NEW.invocation_id AND invocations.scope_key = NEW.scope_key AND invocations.session_id = NEW.session_id AND invocations.stream_id = NEW.stream_id AND invocations.original_writer_epoch = NEW.original_writer_epoch AND invocations.head_event_no + 1 = NEW.event_no; SELECT CASE WHEN changes() <> 1 THEN RAISE(ABORT, 'V2_ORDINARY_FAILURE_APPLY_MISMATCH') END; END
```

- No independently verified current Owner record approves this exact candidate definition and disposition.
- Provide an existing applicable approval record if already approved; otherwise Owner must decide retain/replace/drop for this exact identity.
- G2: General Journal AFTER INSERT creation/apply schedule is missing; narrow ordinary-failure apply is not the general case.
- retain: Requires explicit approval of these exact bytes and invariant coverage; does not authorize installation or successful writes.
- replace: Requires a source-linked exact replacement, preserved original, coverage/authority review and explicit approval before any later activation.
- drop: Requires explicit removal approval and documented alternative coverage or accepted gap; never silently removes a production guard.
Required record: SQL_DRAFT:v2_journal_apply_ordinary_failure; exact definition SHA-256 9fb05f9737cc2a4aef849c353e3a3a668762e90fb4efdd3e9bc9009060f22f99; bound source identity; retain/replace/drop; rationale, coverage and supersession/conflict resolution. No operational acceptance implied.

### SQL_DRAFT:v2_journal_contiguous_head_guard

Status: MISSING_APPROVAL. Proposed disposition: replace (source proposal only).
Target: invocation_evidence; timing: BEFORE; events: INSERT; WHEN: NEW.event_id IS NOT ('raw-invocation-event:v1:' || json_array(NEW.invocation_id, NEW.event_no)) OR CASE WHEN NEW.event_type = 'INVOCATION_ADMITTED' THEN NEW.event_no IS NOT 1 OR EXISTS (SELECT 1 FROM invocations AS i WHERE i.id = NEW.invocation_id) ELSE NOT EXISTS (SELECT 1 FROM invocations AS i JOIN invocation_evidence AS j ON j.invocation_id = i.id AND j.event_no = i.head_event_no AND j.event_id = i.head_event_id AND j.result_projection = i.row_projection COLLATE BINARY WHERE i.id = NEW.invocation_id AND i.scope_key = NEW.scope_key AND i.session_id = NEW.session_id AND i.stream_id = NEW.stream_id AND i.original_writer_epoch = NEW.original_writer_epoch AND j.scope_key = i.scope_key AND j.session_id = i.session_id AND j.stream_id = i.stream_id AND j.original_writer_epoch = i.original_writer_epoch AND NEW.event_no = i.head_event_no + 1 AND NOT EXISTS (SELECT 1 FROM invocation_evidence AS ahead WHERE ahead.invocation_id = i.id AND ahead.event_no > i.head_event_no)) END.
Definition SHA-256: 455550978544138a3f6b372d8abf0ec9516b4005ef758a2343d42bc978de1e79
Source: artifacts/rahal/lib/rawEvidence/persistence/guardCatalog.node.ts :: GUARD_DRAFTS :: 47aa6238a910c52e541997b2a9ae68a95e101e7b8ef0d147af4d3c3a1cd73cf0
Disposition source: artifacts/rahal/lib/rawEvidence/persistence/guardCatalog.node.ts :: RECONCILED_GUARD_DRAFTS
Invariant: Admission alone starts at one; continuation requires the exact current scoped head, BINARY image and next position.
Historical evidence: {"acceptedForOperationalUse":false,"decision":"replace","reason":"Head/position necessary but not independently reduced typed result or authority."}
Current authenticated per-definition Owner evidence: NONE VERIFIED.

```sql
CREATE TRIGGER v2_journal_contiguous_head_guard BEFORE INSERT ON invocation_evidence WHEN NEW.event_id IS NOT ('raw-invocation-event:v1:' || json_array(NEW.invocation_id, NEW.event_no)) OR CASE WHEN NEW.event_type = 'INVOCATION_ADMITTED' THEN NEW.event_no IS NOT 1 OR EXISTS (SELECT 1 FROM invocations AS i WHERE i.id = NEW.invocation_id) ELSE NOT EXISTS (SELECT 1 FROM invocations AS i JOIN invocation_evidence AS j ON j.invocation_id = i.id AND j.event_no = i.head_event_no AND j.event_id = i.head_event_id AND j.result_projection = i.row_projection COLLATE BINARY WHERE i.id = NEW.invocation_id AND i.scope_key = NEW.scope_key AND i.session_id = NEW.session_id AND i.stream_id = NEW.stream_id AND i.original_writer_epoch = NEW.original_writer_epoch AND j.scope_key = i.scope_key AND j.session_id = i.session_id AND j.stream_id = i.stream_id AND j.original_writer_epoch = i.original_writer_epoch AND NEW.event_no = i.head_event_no + 1 AND NOT EXISTS (SELECT 1 FROM invocation_evidence AS ahead WHERE ahead.invocation_id = i.id AND ahead.event_no > i.head_event_no)) END BEGIN SELECT RAISE(ABORT, 'V2_JOURNAL_HEAD_MISMATCH'); END
```

- No independently verified current Owner record approves this exact candidate definition and disposition.
- Provide an existing applicable approval record if already approved; otherwise Owner must decide retain/replace/drop for this exact identity.
- G1: Full independently derived BEFORE INSERT validator and event-first initial allocation are missing.
- retain: Requires explicit approval of these exact bytes and invariant coverage; does not authorize installation or successful writes.
- replace: Requires a source-linked exact replacement, preserved original, coverage/authority review and explicit approval before any later activation.
- drop: Requires explicit removal approval and documented alternative coverage or accepted gap; never silently removes a production guard.
Required record: SQL_DRAFT:v2_journal_contiguous_head_guard; exact definition SHA-256 455550978544138a3f6b372d8abf0ec9516b4005ef758a2343d42bc978de1e79; bound source identity; retain/replace/drop; rationale, coverage and supersession/conflict resolution. No operational acceptance implied.

### SQL_DRAFT:v2_journal_ordinary_failure_image_guard

Status: MISSING_APPROVAL. Proposed disposition: replace (source proposal only).
Target: invocation_evidence; timing: BEFORE; events: INSERT; WHEN: NEW.event_type = 'INVOCATION_FAILURE_OBSERVED' AND NEW.actor_category = 'CORE_WRITER' AND NOT (NEW.failure_stage IS 'CORE_PRE_DISPATCH' AND NEW.failure_code IS 'DISPATCH_PREVENTED') AND NEW.granted_evidence_events = 0 AND NEW.granted_evidence_bytes = 0 AND NEW.secondary_evidence_kind IS NULL AND NEW.affected_permit_id IS NULL AND NEW.evidence_invocation_id IS NULL AND NEW.evidence_event_no IS NULL AND NEW.evidence_record_id IS NULL AND NEW.evidence_commit_id IS NULL AND (NEW.evidence_kind IS NOT 'INVOCATION_FAILURE' OR NEW.comparison_result IS NOT 'NOT_PERFORMED' OR coalesce(length(CAST(NEW.failure_stage AS BLOB)), 0) = 0 OR coalesce(length(CAST(NEW.failure_code AS BLOB)), 0) = 0 OR NEW.resolution_epoch IS NOT NULL OR NEW.secondary_evidence_kind IS NOT NULL OR NEW.candidate_record_id IS NOT NULL OR NEW.candidate_sequence IS NOT NULL OR NEW.candidate_kind IS NOT NULL OR NEW.candidate_length IS NOT NULL OR NEW.candidate_digest IS NOT NULL OR NEW.canonical_permit_id IS NOT NULL OR NEW.canonical_record_id IS NOT NULL OR NEW.comparison_permit_id IS NOT NULL OR NEW.comparison_record_id IS NOT NULL OR NEW.discovered_record_id IS NOT NULL OR NEW.discovered_owner_permit_id IS NOT NULL OR NEW.discovered_commit_id IS NOT NULL OR NEW.discovered_ordinal IS NOT NULL OR NEW.discovered_length IS NOT NULL OR NEW.discovered_publication_counter IS NOT NULL OR NEW.discovered_purged IS NOT NULL OR NEW.evidence_invocation_id IS NOT NULL OR NEW.evidence_event_no IS NOT NULL OR NEW.evidence_record_id IS NOT NULL OR NEW.evidence_commit_id IS NOT NULL OR NEW.conflict_kind IS NOT NULL OR NEW.block_reason IS NOT NULL OR NEW.observed_receipt_record_id IS NOT NULL OR NEW.observed_receipt_commit_id IS NOT NULL OR NEW.observed_receipt_ordinal IS NOT NULL OR NEW.observed_receipt_length IS NOT NULL OR NEW.affected_permit_id IS NOT NULL OR NEW.permit_before IS NOT NULL OR NEW.permit_after IS NOT NULL OR NOT EXISTS (SELECT 1 FROM invocations AS i WHERE i.id = NEW.invocation_id AND i.scope_key = NEW.scope_key AND i.session_id = NEW.session_id AND i.stream_id = NEW.stream_id AND i.original_writer_epoch = NEW.original_writer_epoch AND i.head_event_no + 1 = NEW.event_no AND EXISTS (SELECT 1 FROM streams AS st JOIN sessions AS se ON se.id = st.session_id JOIN scopes AS s ON s.key = se.scope_key WHERE st.id = i.stream_id AND se.id = i.session_id AND s.key = i.scope_key AND s.revoked = 0 AND st.epoch = NEW.original_writer_epoch AND st.claimed = 1 AND st.admission_state = 'OPEN' AND se.state = 'OPEN') AND i.origin <> 'RECOVERY_SURVIVOR' AND i.settled = 0 AND i.disposition <> 'QUARANTINED_INVOCATION' AND i.failure_kind IS NOT 'CORE_DISPATCH_PREVENTED' AND i.reserved_evidence_events >= 1 AND i.reserved_evidence_bytes >= length(CAST(json_object('event_id', NEW.event_id, 'invocation_id', NEW.invocation_id, 'event_no', NEW.event_no, 'event_type', NEW.event_type, 'actor_category', NEW.actor_category, 'scope_key', NEW.scope_key, 'session_id', NEW.session_id, 'stream_id', NEW.stream_id, 'original_writer_epoch', NEW.original_writer_epoch, 'resolution_epoch', NEW.resolution_epoch, 'evidence_kind', NEW.evidence_kind, 'secondary_evidence_kind', NEW.secondary_evidence_kind, 'candidate_record_id', NEW.candidate_record_id, 'candidate_sequence', NEW.candidate_sequence, 'candidate_kind', NEW.candidate_kind, 'candidate_length', NEW.candidate_length, 'candidate_digest', NEW.candidate_digest, 'canonical_permit_id', NEW.canonical_permit_id, 'canonical_record_id', NEW.canonical_record_id, 'comparison_permit_id', NEW.comparison_permit_id, 'comparison_record_id', NEW.comparison_record_id, 'discovered_record_id', NEW.discovered_record_id, 'discovered_owner_permit_id', NEW.discovered_owner_permit_id, 'discovered_commit_id', NEW.discovered_commit_id, 'discovered_ordinal', NEW.discovered_ordinal, 'discovered_length', NEW.discovered_length, 'discovered_publication_counter', NEW.discovered_publication_counter, 'discovered_purged', NEW.discovered_purged, 'evidence_invocation_id', NEW.evidence_invocation_id, 'evidence_event_no', NEW.evidence_event_no, 'evidence_record_id', NEW.evidence_record_id, 'evidence_commit_id', NEW.evidence_commit_id, 'comparison_result', NEW.comparison_result, 'conflict_kind', NEW.conflict_kind, 'block_reason', NEW.block_reason, 'failure_stage', NEW.failure_stage, 'failure_code', NEW.failure_code, 'observed_receipt_record_id', NEW.observed_receipt_record_id, 'observed_receipt_commit_id', NEW.observed_receipt_commit_id, 'observed_receipt_ordinal', NEW.observed_receipt_ordinal, 'observed_receipt_length', NEW.observed_receipt_length, 'affected_permit_id', NEW.affected_permit_id, 'permit_before', NEW.permit_before, 'permit_after', NEW.permit_after, 'granted_evidence_events', NEW.granted_evidence_events, 'granted_evidence_bytes', NEW.granted_evidence_bytes, 'result_projection', (json_object('id', i.id, 'scope_key', i.scope_key, 'session_id', i.session_id, 'stream_id', i.stream_id, 'origin', i.origin, 'original_writer_epoch', i.original_writer_epoch, 'invocation_no', i.invocation_no, 'creation_counter', i.creation_counter, 'related_invocation_id', i.related_invocation_id, 'core_admitted', i.core_admitted, 'adapter_capture_admitted', i.adapter_capture_admitted, 'candidate_record_id', i.candidate_record_id, 'candidate_sequence', i.candidate_sequence, 'candidate_kind', i.candidate_kind, 'candidate_length', i.candidate_length, 'candidate_digest', i.candidate_digest, 'canonical_permit_id', i.canonical_permit_id, 'canonical_record_id', i.canonical_record_id, 'resolution_relationship', i.resolution_relationship, 'resolution_invocation_id', i.resolution_invocation_id, 'disposition', CASE WHEN i.disposition = 'UNKNOWN_INVOCATION_OUTCOME' THEN i.disposition ELSE 'KNOWN_INVOCATION_FAILURE' END, 'settled', i.settled, 'capture_fact', i.capture_fact, 'storage_status', i.storage_status, 'failure_observed', 1, 'failure_kind', CASE WHEN i.failure_observed = 0 THEN 'INVOCATION_FAILURE' ELSE i.failure_kind END, 'failure_stage', CASE WHEN i.failure_observed = 0 THEN NEW.failure_stage ELSE i.failure_stage END, 'failure_code', CASE WHEN i.failure_observed = 0 THEN NEW.failure_code ELSE i.failure_code END, 'ack_observed', i.ack_observed, 'resolution_epoch', i.resolution_epoch, 'reserve_record', 9007199254740991, 'reserve_ride', 9007199254740991, 'reserved_payload_bytes', 9007199254740991, 'reserved_evidence_events', 9007199254740991, 'reserved_evidence_bytes', 9007199254740991, 'receipt_record_id', i.receipt_record_id, 'receipt_commit_id', i.receipt_commit_id, 'receipt_ordinal', i.receipt_ordinal, 'receipt_length', i.receipt_length, 'purged_discovery_event_id', i.purged_discovery_event_id, 'head_event_no', NEW.event_no, 'head_event_id', NEW.event_id) || '')) AS BLOB)) AND json_object('id', i.id, 'scope_key', i.scope_key, 'session_id', i.session_id, 'stream_id', i.stream_id, 'origin', i.origin, 'original_writer_epoch', i.original_writer_epoch, 'invocation_no', i.invocation_no, 'creation_counter', i.creation_counter, 'related_invocation_id', i.related_invocation_id, 'core_admitted', i.core_admitted, 'adapter_capture_admitted', i.adapter_capture_admitted, 'candidate_record_id', i.candidate_record_id, 'candidate_sequence', i.candidate_sequence, 'candidate_kind', i.candidate_kind, 'candidate_length', i.candidate_length, 'candidate_digest', i.candidate_digest, 'canonical_permit_id', i.canonical_permit_id, 'canonical_record_id', i.canonical_record_id, 'resolution_relationship', i.resolution_relationship, 'resolution_invocation_id', i.resolution_invocation_id, 'disposition', CASE WHEN i.disposition = 'UNKNOWN_INVOCATION_OUTCOME' THEN i.disposition ELSE 'KNOWN_INVOCATION_FAILURE' END, 'settled', i.settled, 'capture_fact', i.capture_fact, 'storage_status', i.storage_status, 'failure_observed', 1, 'failure_kind', CASE WHEN i.failure_observed = 0 THEN 'INVOCATION_FAILURE' ELSE i.failure_kind END, 'failure_stage', CASE WHEN i.failure_observed = 0 THEN NEW.failure_stage ELSE i.failure_stage END, 'failure_code', CASE WHEN i.failure_observed = 0 THEN NEW.failure_code ELSE i.failure_code END, 'ack_observed', i.ack_observed, 'resolution_epoch', i.resolution_epoch, 'reserve_record', i.reserve_record, 'reserve_ride', i.reserve_ride, 'reserved_payload_bytes', i.reserved_payload_bytes, 'reserved_evidence_events', i.reserved_evidence_events - 1, 'reserved_evidence_bytes', i.reserved_evidence_bytes - length(CAST(json_object('event_id', NEW.event_id, 'invocation_id', NEW.invocation_id, 'event_no', NEW.event_no, 'event_type', NEW.event_type, 'actor_category', NEW.actor_category, 'scope_key', NEW.scope_key, 'session_id', NEW.session_id, 'stream_id', NEW.stream_id, 'original_writer_epoch', NEW.original_writer_epoch, 'resolution_epoch', NEW.resolution_epoch, 'evidence_kind', NEW.evidence_kind, 'secondary_evidence_kind', NEW.secondary_evidence_kind, 'candidate_record_id', NEW.candidate_record_id, 'candidate_sequence', NEW.candidate_sequence, 'candidate_kind', NEW.candidate_kind, 'candidate_length', NEW.candidate_length, 'candidate_digest', NEW.candidate_digest, 'canonical_permit_id', NEW.canonical_permit_id, 'canonical_record_id', NEW.canonical_record_id, 'comparison_permit_id', NEW.comparison_permit_id, 'comparison_record_id', NEW.comparison_record_id, 'discovered_record_id', NEW.discovered_record_id, 'discovered_owner_permit_id', NEW.discovered_owner_permit_id, 'discovered_commit_id', NEW.discovered_commit_id, 'discovered_ordinal', NEW.discovered_ordinal, 'discovered_length', NEW.discovered_length, 'discovered_publication_counter', NEW.discovered_publication_counter, 'discovered_purged', NEW.discovered_purged, 'evidence_invocation_id', NEW.evidence_invocation_id, 'evidence_event_no', NEW.evidence_event_no, 'evidence_record_id', NEW.evidence_record_id, 'evidence_commit_id', NEW.evidence_commit_id, 'comparison_result', NEW.comparison_result, 'conflict_kind', NEW.conflict_kind, 'block_reason', NEW.block_reason, 'failure_stage', NEW.failure_stage, 'failure_code', NEW.failure_code, 'observed_receipt_record_id', NEW.observed_receipt_record_id, 'observed_receipt_commit_id', NEW.observed_receipt_commit_id, 'observed_receipt_ordinal', NEW.observed_receipt_ordinal, 'observed_receipt_length', NEW.observed_receipt_length, 'affected_permit_id', NEW.affected_permit_id, 'permit_before', NEW.permit_before, 'permit_after', NEW.permit_after, 'granted_evidence_events', NEW.granted_evidence_events, 'granted_evidence_bytes', NEW.granted_evidence_bytes, 'result_projection', (json_object('id', i.id, 'scope_key', i.scope_key, 'session_id', i.session_id, 'stream_id', i.stream_id, 'origin', i.origin, 'original_writer_epoch', i.original_writer_epoch, 'invocation_no', i.invocation_no, 'creation_counter', i.creation_counter, 'related_invocation_id', i.related_invocation_id, 'core_admitted', i.core_admitted, 'adapter_capture_admitted', i.adapter_capture_admitted, 'candidate_record_id', i.candidate_record_id, 'candidate_sequence', i.candidate_sequence, 'candidate_kind', i.candidate_kind, 'candidate_length', i.candidate_length, 'candidate_digest', i.candidate_digest, 'canonical_permit_id', i.canonical_permit_id, 'canonical_record_id', i.canonical_record_id, 'resolution_relationship', i.resolution_relationship, 'resolution_invocation_id', i.resolution_invocation_id, 'disposition', CASE WHEN i.disposition = 'UNKNOWN_INVOCATION_OUTCOME' THEN i.disposition ELSE 'KNOWN_INVOCATION_FAILURE' END, 'settled', i.settled, 'capture_fact', i.capture_fact, 'storage_status', i.storage_status, 'failure_observed', 1, 'failure_kind', CASE WHEN i.failure_observed = 0 THEN 'INVOCATION_FAILURE' ELSE i.failure_kind END, 'failure_stage', CASE WHEN i.failure_observed = 0 THEN NEW.failure_stage ELSE i.failure_stage END, 'failure_code', CASE WHEN i.failure_observed = 0 THEN NEW.failure_code ELSE i.failure_code END, 'ack_observed', i.ack_observed, 'resolution_epoch', i.resolution_epoch, 'reserve_record', 9007199254740991, 'reserve_ride', 9007199254740991, 'reserved_payload_bytes', 9007199254740991, 'reserved_evidence_events', 9007199254740991, 'reserved_evidence_bytes', 9007199254740991, 'receipt_record_id', i.receipt_record_id, 'receipt_commit_id', i.receipt_commit_id, 'receipt_ordinal', i.receipt_ordinal, 'receipt_length', i.receipt_length, 'purged_discovery_event_id', i.purged_discovery_event_id, 'head_event_no', NEW.event_no, 'head_event_id', NEW.event_id) || '')) AS BLOB)), 'receipt_record_id', i.receipt_record_id, 'receipt_commit_id', i.receipt_commit_id, 'receipt_ordinal', i.receipt_ordinal, 'receipt_length', i.receipt_length, 'purged_discovery_event_id', i.purged_discovery_event_id, 'head_event_no', NEW.event_no, 'head_event_id', NEW.event_id) = NEW.result_projection COLLATE BINARY)).
Definition SHA-256: 160791cde4b853fc955ea2028b0fa08894f24e76f89a0f2db334cb96f7599185
Source: artifacts/rahal/lib/rawEvidence/persistence/guardCatalog.node.ts :: GUARD_DRAFTS :: 47aa6238a910c52e541997b2a9ae68a95e101e7b8ef0d147af4d3c3a1cd73cf0
Disposition source: artifacts/rahal/lib/rawEvidence/persistence/guardCatalog.node.ts :: RECONCILED_GUARD_DRAFTS
Invariant: For a reference-free zero-grant ordinary Writer failure, independently derive the full logical image, preserve sticky failure and charge the canonical UTF-8 bytes.
Historical evidence: {"acceptedForOperationalUse":false,"decision":"replace","reason":"Narrow zero-grant reference-free failure only; unsupported lanes cannot fall through."}
Current authenticated per-definition Owner evidence: NONE VERIFIED.

```sql
CREATE TRIGGER v2_journal_ordinary_failure_image_guard BEFORE INSERT ON invocation_evidence WHEN NEW.event_type = 'INVOCATION_FAILURE_OBSERVED' AND NEW.actor_category = 'CORE_WRITER' AND NOT (NEW.failure_stage IS 'CORE_PRE_DISPATCH' AND NEW.failure_code IS 'DISPATCH_PREVENTED') AND NEW.granted_evidence_events = 0 AND NEW.granted_evidence_bytes = 0 AND NEW.secondary_evidence_kind IS NULL AND NEW.affected_permit_id IS NULL AND NEW.evidence_invocation_id IS NULL AND NEW.evidence_event_no IS NULL AND NEW.evidence_record_id IS NULL AND NEW.evidence_commit_id IS NULL AND (NEW.evidence_kind IS NOT 'INVOCATION_FAILURE' OR NEW.comparison_result IS NOT 'NOT_PERFORMED' OR coalesce(length(CAST(NEW.failure_stage AS BLOB)), 0) = 0 OR coalesce(length(CAST(NEW.failure_code AS BLOB)), 0) = 0 OR NEW.resolution_epoch IS NOT NULL OR NEW.secondary_evidence_kind IS NOT NULL OR NEW.candidate_record_id IS NOT NULL OR NEW.candidate_sequence IS NOT NULL OR NEW.candidate_kind IS NOT NULL OR NEW.candidate_length IS NOT NULL OR NEW.candidate_digest IS NOT NULL OR NEW.canonical_permit_id IS NOT NULL OR NEW.canonical_record_id IS NOT NULL OR NEW.comparison_permit_id IS NOT NULL OR NEW.comparison_record_id IS NOT NULL OR NEW.discovered_record_id IS NOT NULL OR NEW.discovered_owner_permit_id IS NOT NULL OR NEW.discovered_commit_id IS NOT NULL OR NEW.discovered_ordinal IS NOT NULL OR NEW.discovered_length IS NOT NULL OR NEW.discovered_publication_counter IS NOT NULL OR NEW.discovered_purged IS NOT NULL OR NEW.evidence_invocation_id IS NOT NULL OR NEW.evidence_event_no IS NOT NULL OR NEW.evidence_record_id IS NOT NULL OR NEW.evidence_commit_id IS NOT NULL OR NEW.conflict_kind IS NOT NULL OR NEW.block_reason IS NOT NULL OR NEW.observed_receipt_record_id IS NOT NULL OR NEW.observed_receipt_commit_id IS NOT NULL OR NEW.observed_receipt_ordinal IS NOT NULL OR NEW.observed_receipt_length IS NOT NULL OR NEW.affected_permit_id IS NOT NULL OR NEW.permit_before IS NOT NULL OR NEW.permit_after IS NOT NULL OR NOT EXISTS (SELECT 1 FROM invocations AS i WHERE i.id = NEW.invocation_id AND i.scope_key = NEW.scope_key AND i.session_id = NEW.session_id AND i.stream_id = NEW.stream_id AND i.original_writer_epoch = NEW.original_writer_epoch AND i.head_event_no + 1 = NEW.event_no AND EXISTS (SELECT 1 FROM streams AS st JOIN sessions AS se ON se.id = st.session_id JOIN scopes AS s ON s.key = se.scope_key WHERE st.id = i.stream_id AND se.id = i.session_id AND s.key = i.scope_key AND s.revoked = 0 AND st.epoch = NEW.original_writer_epoch AND st.claimed = 1 AND st.admission_state = 'OPEN' AND se.state = 'OPEN') AND i.origin <> 'RECOVERY_SURVIVOR' AND i.settled = 0 AND i.disposition <> 'QUARANTINED_INVOCATION' AND i.failure_kind IS NOT 'CORE_DISPATCH_PREVENTED' AND i.reserved_evidence_events >= 1 AND i.reserved_evidence_bytes >= length(CAST(json_object('event_id', NEW.event_id, 'invocation_id', NEW.invocation_id, 'event_no', NEW.event_no, 'event_type', NEW.event_type, 'actor_category', NEW.actor_category, 'scope_key', NEW.scope_key, 'session_id', NEW.session_id, 'stream_id', NEW.stream_id, 'original_writer_epoch', NEW.original_writer_epoch, 'resolution_epoch', NEW.resolution_epoch, 'evidence_kind', NEW.evidence_kind, 'secondary_evidence_kind', NEW.secondary_evidence_kind, 'candidate_record_id', NEW.candidate_record_id, 'candidate_sequence', NEW.candidate_sequence, 'candidate_kind', NEW.candidate_kind, 'candidate_length', NEW.candidate_length, 'candidate_digest', NEW.candidate_digest, 'canonical_permit_id', NEW.canonical_permit_id, 'canonical_record_id', NEW.canonical_record_id, 'comparison_permit_id', NEW.comparison_permit_id, 'comparison_record_id', NEW.comparison_record_id, 'discovered_record_id', NEW.discovered_record_id, 'discovered_owner_permit_id', NEW.discovered_owner_permit_id, 'discovered_commit_id', NEW.discovered_commit_id, 'discovered_ordinal', NEW.discovered_ordinal, 'discovered_length', NEW.discovered_length, 'discovered_publication_counter', NEW.discovered_publication_counter, 'discovered_purged', NEW.discovered_purged, 'evidence_invocation_id', NEW.evidence_invocation_id, 'evidence_event_no', NEW.evidence_event_no, 'evidence_record_id', NEW.evidence_record_id, 'evidence_commit_id', NEW.evidence_commit_id, 'comparison_result', NEW.comparison_result, 'conflict_kind', NEW.conflict_kind, 'block_reason', NEW.block_reason, 'failure_stage', NEW.failure_stage, 'failure_code', NEW.failure_code, 'observed_receipt_record_id', NEW.observed_receipt_record_id, 'observed_receipt_commit_id', NEW.observed_receipt_commit_id, 'observed_receipt_ordinal', NEW.observed_receipt_ordinal, 'observed_receipt_length', NEW.observed_receipt_length, 'affected_permit_id', NEW.affected_permit_id, 'permit_before', NEW.permit_before, 'permit_after', NEW.permit_after, 'granted_evidence_events', NEW.granted_evidence_events, 'granted_evidence_bytes', NEW.granted_evidence_bytes, 'result_projection', (json_object('id', i.id, 'scope_key', i.scope_key, 'session_id', i.session_id, 'stream_id', i.stream_id, 'origin', i.origin, 'original_writer_epoch', i.original_writer_epoch, 'invocation_no', i.invocation_no, 'creation_counter', i.creation_counter, 'related_invocation_id', i.related_invocation_id, 'core_admitted', i.core_admitted, 'adapter_capture_admitted', i.adapter_capture_admitted, 'candidate_record_id', i.candidate_record_id, 'candidate_sequence', i.candidate_sequence, 'candidate_kind', i.candidate_kind, 'candidate_length', i.candidate_length, 'candidate_digest', i.candidate_digest, 'canonical_permit_id', i.canonical_permit_id, 'canonical_record_id', i.canonical_record_id, 'resolution_relationship', i.resolution_relationship, 'resolution_invocation_id', i.resolution_invocation_id, 'disposition', CASE WHEN i.disposition = 'UNKNOWN_INVOCATION_OUTCOME' THEN i.disposition ELSE 'KNOWN_INVOCATION_FAILURE' END, 'settled', i.settled, 'capture_fact', i.capture_fact, 'storage_status', i.storage_status, 'failure_observed', 1, 'failure_kind', CASE WHEN i.failure_observed = 0 THEN 'INVOCATION_FAILURE' ELSE i.failure_kind END, 'failure_stage', CASE WHEN i.failure_observed = 0 THEN NEW.failure_stage ELSE i.failure_stage END, 'failure_code', CASE WHEN i.failure_observed = 0 THEN NEW.failure_code ELSE i.failure_code END, 'ack_observed', i.ack_observed, 'resolution_epoch', i.resolution_epoch, 'reserve_record', 9007199254740991, 'reserve_ride', 9007199254740991, 'reserved_payload_bytes', 9007199254740991, 'reserved_evidence_events', 9007199254740991, 'reserved_evidence_bytes', 9007199254740991, 'receipt_record_id', i.receipt_record_id, 'receipt_commit_id', i.receipt_commit_id, 'receipt_ordinal', i.receipt_ordinal, 'receipt_length', i.receipt_length, 'purged_discovery_event_id', i.purged_discovery_event_id, 'head_event_no', NEW.event_no, 'head_event_id', NEW.event_id) || '')) AS BLOB)) AND json_object('id', i.id, 'scope_key', i.scope_key, 'session_id', i.session_id, 'stream_id', i.stream_id, 'origin', i.origin, 'original_writer_epoch', i.original_writer_epoch, 'invocation_no', i.invocation_no, 'creation_counter', i.creation_counter, 'related_invocation_id', i.related_invocation_id, 'core_admitted', i.core_admitted, 'adapter_capture_admitted', i.adapter_capture_admitted, 'candidate_record_id', i.candidate_record_id, 'candidate_sequence', i.candidate_sequence, 'candidate_kind', i.candidate_kind, 'candidate_length', i.candidate_length, 'candidate_digest', i.candidate_digest, 'canonical_permit_id', i.canonical_permit_id, 'canonical_record_id', i.canonical_record_id, 'resolution_relationship', i.resolution_relationship, 'resolution_invocation_id', i.resolution_invocation_id, 'disposition', CASE WHEN i.disposition = 'UNKNOWN_INVOCATION_OUTCOME' THEN i.disposition ELSE 'KNOWN_INVOCATION_FAILURE' END, 'settled', i.settled, 'capture_fact', i.capture_fact, 'storage_status', i.storage_status, 'failure_observed', 1, 'failure_kind', CASE WHEN i.failure_observed = 0 THEN 'INVOCATION_FAILURE' ELSE i.failure_kind END, 'failure_stage', CASE WHEN i.failure_observed = 0 THEN NEW.failure_stage ELSE i.failure_stage END, 'failure_code', CASE WHEN i.failure_observed = 0 THEN NEW.failure_code ELSE i.failure_code END, 'ack_observed', i.ack_observed, 'resolution_epoch', i.resolution_epoch, 'reserve_record', i.reserve_record, 'reserve_ride', i.reserve_ride, 'reserved_payload_bytes', i.reserved_payload_bytes, 'reserved_evidence_events', i.reserved_evidence_events - 1, 'reserved_evidence_bytes', i.reserved_evidence_bytes - length(CAST(json_object('event_id', NEW.event_id, 'invocation_id', NEW.invocation_id, 'event_no', NEW.event_no, 'event_type', NEW.event_type, 'actor_category', NEW.actor_category, 'scope_key', NEW.scope_key, 'session_id', NEW.session_id, 'stream_id', NEW.stream_id, 'original_writer_epoch', NEW.original_writer_epoch, 'resolution_epoch', NEW.resolution_epoch, 'evidence_kind', NEW.evidence_kind, 'secondary_evidence_kind', NEW.secondary_evidence_kind, 'candidate_record_id', NEW.candidate_record_id, 'candidate_sequence', NEW.candidate_sequence, 'candidate_kind', NEW.candidate_kind, 'candidate_length', NEW.candidate_length, 'candidate_digest', NEW.candidate_digest, 'canonical_permit_id', NEW.canonical_permit_id, 'canonical_record_id', NEW.canonical_record_id, 'comparison_permit_id', NEW.comparison_permit_id, 'comparison_record_id', NEW.comparison_record_id, 'discovered_record_id', NEW.discovered_record_id, 'discovered_owner_permit_id', NEW.discovered_owner_permit_id, 'discovered_commit_id', NEW.discovered_commit_id, 'discovered_ordinal', NEW.discovered_ordinal, 'discovered_length', NEW.discovered_length, 'discovered_publication_counter', NEW.discovered_publication_counter, 'discovered_purged', NEW.discovered_purged, 'evidence_invocation_id', NEW.evidence_invocation_id, 'evidence_event_no', NEW.evidence_event_no, 'evidence_record_id', NEW.evidence_record_id, 'evidence_commit_id', NEW.evidence_commit_id, 'comparison_result', NEW.comparison_result, 'conflict_kind', NEW.conflict_kind, 'block_reason', NEW.block_reason, 'failure_stage', NEW.failure_stage, 'failure_code', NEW.failure_code, 'observed_receipt_record_id', NEW.observed_receipt_record_id, 'observed_receipt_commit_id', NEW.observed_receipt_commit_id, 'observed_receipt_ordinal', NEW.observed_receipt_ordinal, 'observed_receipt_length', NEW.observed_receipt_length, 'affected_permit_id', NEW.affected_permit_id, 'permit_before', NEW.permit_before, 'permit_after', NEW.permit_after, 'granted_evidence_events', NEW.granted_evidence_events, 'granted_evidence_bytes', NEW.granted_evidence_bytes, 'result_projection', (json_object('id', i.id, 'scope_key', i.scope_key, 'session_id', i.session_id, 'stream_id', i.stream_id, 'origin', i.origin, 'original_writer_epoch', i.original_writer_epoch, 'invocation_no', i.invocation_no, 'creation_counter', i.creation_counter, 'related_invocation_id', i.related_invocation_id, 'core_admitted', i.core_admitted, 'adapter_capture_admitted', i.adapter_capture_admitted, 'candidate_record_id', i.candidate_record_id, 'candidate_sequence', i.candidate_sequence, 'candidate_kind', i.candidate_kind, 'candidate_length', i.candidate_length, 'candidate_digest', i.candidate_digest, 'canonical_permit_id', i.canonical_permit_id, 'canonical_record_id', i.canonical_record_id, 'resolution_relationship', i.resolution_relationship, 'resolution_invocation_id', i.resolution_invocation_id, 'disposition', CASE WHEN i.disposition = 'UNKNOWN_INVOCATION_OUTCOME' THEN i.disposition ELSE 'KNOWN_INVOCATION_FAILURE' END, 'settled', i.settled, 'capture_fact', i.capture_fact, 'storage_status', i.storage_status, 'failure_observed', 1, 'failure_kind', CASE WHEN i.failure_observed = 0 THEN 'INVOCATION_FAILURE' ELSE i.failure_kind END, 'failure_stage', CASE WHEN i.failure_observed = 0 THEN NEW.failure_stage ELSE i.failure_stage END, 'failure_code', CASE WHEN i.failure_observed = 0 THEN NEW.failure_code ELSE i.failure_code END, 'ack_observed', i.ack_observed, 'resolution_epoch', i.resolution_epoch, 'reserve_record', 9007199254740991, 'reserve_ride', 9007199254740991, 'reserved_payload_bytes', 9007199254740991, 'reserved_evidence_events', 9007199254740991, 'reserved_evidence_bytes', 9007199254740991, 'receipt_record_id', i.receipt_record_id, 'receipt_commit_id', i.receipt_commit_id, 'receipt_ordinal', i.receipt_ordinal, 'receipt_length', i.receipt_length, 'purged_discovery_event_id', i.purged_discovery_event_id, 'head_event_no', NEW.event_no, 'head_event_id', NEW.event_id) || '')) AS BLOB)), 'receipt_record_id', i.receipt_record_id, 'receipt_commit_id', i.receipt_commit_id, 'receipt_ordinal', i.receipt_ordinal, 'receipt_length', i.receipt_length, 'purged_discovery_event_id', i.purged_discovery_event_id, 'head_event_no', NEW.event_no, 'head_event_id', NEW.event_id) = NEW.result_projection COLLATE BINARY)) BEGIN SELECT RAISE(ABORT, 'V2_ORDINARY_FAILURE_IMAGE_MISMATCH'); END
```

- No independently verified current Owner record approves this exact candidate definition and disposition.
- Provide an existing applicable approval record if already approved; otherwise Owner must decide retain/replace/drop for this exact identity.
- G1: Full independently derived BEFORE INSERT validator and event-first initial allocation are missing.
- retain: Requires explicit approval of these exact bytes and invariant coverage; does not authorize installation or successful writes.
- replace: Requires a source-linked exact replacement, preserved original, coverage/authority review and explicit approval before any later activation.
- drop: Requires explicit removal approval and documented alternative coverage or accepted gap; never silently removes a production guard.
Required record: SQL_DRAFT:v2_journal_ordinary_failure_image_guard; exact definition SHA-256 160791cde4b853fc955ea2028b0fa08894f24e76f89a0f2db334cb96f7599185; bound source identity; retain/replace/drop; rationale, coverage and supersession/conflict resolution. No operational acceptance implied.

### SQL_DRAFT:v2_ledger_advance_guard

Status: MISSING_APPROVAL. Proposed disposition: replace (source proposal only).
Target: invocations; timing: BEFORE; events: UPDATE; WHEN: NEW.rowid IS NOT OLD.rowid OR NEW.id IS NOT OLD.id OR NEW.scope_key IS NOT OLD.scope_key OR NEW.session_id IS NOT OLD.session_id OR NEW.stream_id IS NOT OLD.stream_id OR NEW.original_writer_epoch IS NOT OLD.original_writer_epoch OR NEW.invocation_no IS NOT OLD.invocation_no OR NEW.origin IS NOT OLD.origin OR NEW.creation_counter IS NOT OLD.creation_counter OR NEW.related_invocation_id IS NOT OLD.related_invocation_id OR NEW.head_event_no IS NOT (OLD.head_event_no + 1) OR NOT EXISTS (SELECT 1 FROM invocation_evidence AS j WHERE j.invocation_id = OLD.id AND j.scope_key = OLD.scope_key AND j.session_id = OLD.session_id AND j.stream_id = OLD.stream_id AND j.original_writer_epoch = OLD.original_writer_epoch AND j.event_no = OLD.head_event_no AND j.event_id = OLD.head_event_id AND j.result_projection = OLD.row_projection COLLATE BINARY).
Definition SHA-256: 54ed4c22116e3bee56aba6b4c54ccca5ea26aefa18f6db05383142911f538329
Source: artifacts/rahal/lib/rawEvidence/persistence/guardCatalog.node.ts :: GUARD_DRAFTS :: 47aa6238a910c52e541997b2a9ae68a95e101e7b8ef0d147af4d3c3a1cd73cf0
Disposition source: artifacts/rahal/lib/rawEvidence/persistence/guardCatalog.node.ts :: RECONCILED_GUARD_DRAFTS
Invariant: Advance only from a bound old head and never change original identity, stream position or hidden rowid.
Historical evidence: {"acceptedForOperationalUse":false,"decision":"replace","reason":"Prior head and immutable identity do not authorize head advancement."}
Current authenticated per-definition Owner evidence: NONE VERIFIED.

```sql
CREATE TRIGGER v2_ledger_advance_guard BEFORE UPDATE ON invocations WHEN NEW.rowid IS NOT OLD.rowid OR NEW.id IS NOT OLD.id OR NEW.scope_key IS NOT OLD.scope_key OR NEW.session_id IS NOT OLD.session_id OR NEW.stream_id IS NOT OLD.stream_id OR NEW.original_writer_epoch IS NOT OLD.original_writer_epoch OR NEW.invocation_no IS NOT OLD.invocation_no OR NEW.origin IS NOT OLD.origin OR NEW.creation_counter IS NOT OLD.creation_counter OR NEW.related_invocation_id IS NOT OLD.related_invocation_id OR NEW.head_event_no IS NOT (OLD.head_event_no + 1) OR NOT EXISTS (SELECT 1 FROM invocation_evidence AS j WHERE j.invocation_id = OLD.id AND j.scope_key = OLD.scope_key AND j.session_id = OLD.session_id AND j.stream_id = OLD.stream_id AND j.original_writer_epoch = OLD.original_writer_epoch AND j.event_no = OLD.head_event_no AND j.event_id = OLD.head_event_id AND j.result_projection = OLD.row_projection COLLATE BINARY) BEGIN SELECT RAISE(ABORT, 'V2_LEDGER_ADVANCE_MISMATCH'); END
```

- No independently verified current Owner record approves this exact candidate definition and disposition.
- Provide an existing applicable approval record if already approved; otherwise Owner must decide retain/replace/drop for this exact identity.
- G3: Live private Core-to-SQL writer binding is absent. Persisted rows, actor labels and matching images do not authorize SQL.
- retain: Requires explicit approval of these exact bytes and invariant coverage; does not authorize installation or successful writes.
- replace: Requires a source-linked exact replacement, preserved original, coverage/authority review and explicit approval before any later activation.
- drop: Requires explicit removal approval and documented alternative coverage or accepted gap; never silently removes a production guard.
Required record: SQL_DRAFT:v2_ledger_advance_guard; exact definition SHA-256 54ed4c22116e3bee56aba6b4c54ccca5ea26aefa18f6db05383142911f538329; bound source identity; retain/replace/drop; rationale, coverage and supersession/conflict resolution. No operational acceptance implied.

### SQL_DRAFT:v2_ledger_initial_head_guard

Status: MISSING_APPROVAL. Proposed disposition: replace (source proposal only).
Target: invocations; timing: AFTER; events: INSERT; WHEN: NEW.rowid <= 0 OR NEW.head_event_no IS NOT 1 OR NOT EXISTS (SELECT 1 FROM invocation_evidence AS j WHERE j.invocation_id = NEW.id AND j.scope_key = NEW.scope_key AND j.session_id = NEW.session_id AND j.stream_id = NEW.stream_id AND j.original_writer_epoch = NEW.original_writer_epoch AND j.event_no = NEW.head_event_no AND j.event_id = NEW.head_event_id AND j.result_projection = NEW.row_projection COLLATE BINARY AND j.event_type = 'INVOCATION_ADMITTED').
Definition SHA-256: 4414707fb7d7b229d21655e3c2f1001422dcc91cfb2d580a296805113198a52a
Source: artifacts/rahal/lib/rawEvidence/persistence/guardCatalog.node.ts :: GUARD_DRAFTS :: 47aa6238a910c52e541997b2a9ae68a95e101e7b8ef0d147af4d3c3a1cd73cf0
Disposition source: artifacts/rahal/lib/rawEvidence/persistence/guardCatalog.node.ts :: RECONCILED_GUARD_DRAFTS
Invariant: An inserted Ledger row has a positive rowid and binds its full generated image to scoped admission at position one.
Historical evidence: {"acceptedForOperationalUse":false,"decision":"replace","reason":"Image consistency is not admission/allocation proof."}
Current authenticated per-definition Owner evidence: NONE VERIFIED.

```sql
CREATE TRIGGER v2_ledger_initial_head_guard AFTER INSERT ON invocations WHEN NEW.rowid <= 0 OR NEW.head_event_no IS NOT 1 OR NOT EXISTS (SELECT 1 FROM invocation_evidence AS j WHERE j.invocation_id = NEW.id AND j.scope_key = NEW.scope_key AND j.session_id = NEW.session_id AND j.stream_id = NEW.stream_id AND j.original_writer_epoch = NEW.original_writer_epoch AND j.event_no = NEW.head_event_no AND j.event_id = NEW.head_event_id AND j.result_projection = NEW.row_projection COLLATE BINARY AND j.event_type = 'INVOCATION_ADMITTED') BEGIN SELECT RAISE(ABORT, 'V2_LEDGER_INITIAL_HEAD_MISMATCH'); END
```

- No independently verified current Owner record approves this exact candidate definition and disposition.
- Provide an existing applicable approval record if already approved; otherwise Owner must decide retain/replace/drop for this exact identity.
- G2: General Journal AFTER INSERT creation/apply schedule is missing; narrow ordinary-failure apply is not the general case.
- retain: Requires explicit approval of these exact bytes and invariant coverage; does not authorize installation or successful writes.
- replace: Requires a source-linked exact replacement, preserved original, coverage/authority review and explicit approval before any later activation.
- drop: Requires explicit removal approval and documented alternative coverage or accepted gap; never silently removes a production guard.
Required record: SQL_DRAFT:v2_ledger_initial_head_guard; exact definition SHA-256 4414707fb7d7b229d21655e3c2f1001422dcc91cfb2d580a296805113198a52a; bound source identity; retain/replace/drop; rationale, coverage and supersession/conflict resolution. No operational acceptance implied.

### SQL_DRAFT:v2_ledger_insert_collision_guard

Status: MISSING_APPROVAL. Proposed disposition: replace (source proposal only).
Target: invocations; timing: BEFORE; events: INSERT; WHEN: EXISTS (SELECT 1 FROM invocations AS prior WHERE prior.rowid = NEW.rowid OR prior.id = NEW.id OR (prior.stream_id = NEW.stream_id AND prior.invocation_no = NEW.invocation_no)).
Definition SHA-256: 4a27d3b71119cb9452d8687b7903af68ea33f2e994523f3e696904ec2ed41b6f
Source: artifacts/rahal/lib/rawEvidence/persistence/guardCatalog.node.ts :: GUARD_DRAFTS :: 47aa6238a910c52e541997b2a9ae68a95e101e7b8ef0d147af4d3c3a1cd73cf0
Disposition source: artifacts/rahal/lib/rawEvidence/persistence/guardCatalog.node.ts :: RECONCILED_GUARD_DRAFTS
Invariant: No insert can replace an existing Ledger row at a retained unique key or hidden rowid.
Historical evidence: {"acceptedForOperationalUse":false,"decision":"replace","reason":"Collision-free insertion is not independent initial image authorization."}
Current authenticated per-definition Owner evidence: NONE VERIFIED.

```sql
CREATE TRIGGER v2_ledger_insert_collision_guard BEFORE INSERT ON invocations WHEN EXISTS (SELECT 1 FROM invocations AS prior WHERE prior.rowid = NEW.rowid OR prior.id = NEW.id OR (prior.stream_id = NEW.stream_id AND prior.invocation_no = NEW.invocation_no)) BEGIN SELECT RAISE(ABORT, 'V2_LEDGER_INSERT_COLLISION'); END
```

- No independently verified current Owner record approves this exact candidate definition and disposition.
- Provide an existing applicable approval record if already approved; otherwise Owner must decide retain/replace/drop for this exact identity.
- G3: Live private Core-to-SQL writer binding is absent. Persisted rows, actor labels and matching images do not authorize SQL.
- retain: Requires explicit approval of these exact bytes and invariant coverage; does not authorize installation or successful writes.
- replace: Requires a source-linked exact replacement, preserved original, coverage/authority review and explicit approval before any later activation.
- drop: Requires explicit removal approval and documented alternative coverage or accepted gap; never silently removes a production guard.
Required record: SQL_DRAFT:v2_ledger_insert_collision_guard; exact definition SHA-256 4a27d3b71119cb9452d8687b7903af68ea33f2e994523f3e696904ec2ed41b6f; bound source identity; retain/replace/drop; rationale, coverage and supersession/conflict resolution. No operational acceptance implied.

### SQL_DRAFT:v2_ledger_result_head_guard

Status: MISSING_APPROVAL. Proposed disposition: replace (source proposal only).
Target: invocations; timing: AFTER; events: UPDATE; WHEN: NOT EXISTS (SELECT 1 FROM invocation_evidence AS j WHERE j.invocation_id = NEW.id AND j.scope_key = NEW.scope_key AND j.session_id = NEW.session_id AND j.stream_id = NEW.stream_id AND j.original_writer_epoch = NEW.original_writer_epoch AND j.event_no = NEW.head_event_no AND j.event_id = NEW.head_event_id AND j.result_projection = NEW.row_projection COLLATE BINARY AND j.event_type <> 'INVOCATION_ADMITTED').
Definition SHA-256: 3e1133ff4ee70879bffbbee41e0a5508efa04fbd605442cd60560a01191b82fb
Source: artifacts/rahal/lib/rawEvidence/persistence/guardCatalog.node.ts :: GUARD_DRAFTS :: 47aa6238a910c52e541997b2a9ae68a95e101e7b8ef0d147af4d3c3a1cd73cf0
Disposition source: artifacts/rahal/lib/rawEvidence/persistence/guardCatalog.node.ts :: RECONCILED_GUARD_DRAFTS
Invariant: A new Ledger head binds the full post-update generated image to a scoped non-admission event.
Historical evidence: {"acceptedForOperationalUse":false,"decision":"replace","reason":"Exact image is a postcondition, not validated transition permission."}
Current authenticated per-definition Owner evidence: NONE VERIFIED.

```sql
CREATE TRIGGER v2_ledger_result_head_guard AFTER UPDATE ON invocations WHEN NOT EXISTS (SELECT 1 FROM invocation_evidence AS j WHERE j.invocation_id = NEW.id AND j.scope_key = NEW.scope_key AND j.session_id = NEW.session_id AND j.stream_id = NEW.stream_id AND j.original_writer_epoch = NEW.original_writer_epoch AND j.event_no = NEW.head_event_no AND j.event_id = NEW.head_event_id AND j.result_projection = NEW.row_projection COLLATE BINARY AND j.event_type <> 'INVOCATION_ADMITTED') BEGIN SELECT RAISE(ABORT, 'V2_LEDGER_RESULT_HEAD_MISMATCH'); END
```

- No independently verified current Owner record approves this exact candidate definition and disposition.
- Provide an existing applicable approval record if already approved; otherwise Owner must decide retain/replace/drop for this exact identity.
- G2: General Journal AFTER INSERT creation/apply schedule is missing; narrow ordinary-failure apply is not the general case.
- retain: Requires explicit approval of these exact bytes and invariant coverage; does not authorize installation or successful writes.
- replace: Requires a source-linked exact replacement, preserved original, coverage/authority review and explicit approval before any later activation.
- drop: Requires explicit removal approval and documented alternative coverage or accepted gap; never silently removes a production guard.
Required record: SQL_DRAFT:v2_ledger_result_head_guard; exact definition SHA-256 3e1133ff4ee70879bffbbee41e0a5508efa04fbd605442cd60560a01191b82fb; bound source identity; retain/replace/drop; rationale, coverage and supersession/conflict resolution. No operational acceptance implied.

### SQL_DRAFT:v2_meta_monotonic_identity_guard

Status: MISSING_APPROVAL. Proposed disposition: replace (source proposal only).
Target: meta; timing: BEFORE; events: UPDATE; WHEN: NEW.incarnation IS NOT OLD.incarnation OR NEW.next_namespace < OLD.next_namespace OR NEW.next_publication < OLD.next_publication.
Definition SHA-256: 3dcdcec58dfe50d975cc3191c10fbbde73697d6e5d5b98f5b2145f4b5f33c5a5
Source: artifacts/rahal/lib/rawEvidence/persistence/guardCatalog.node.ts :: GUARD_DRAFTS :: 47aa6238a910c52e541997b2a9ae68a95e101e7b8ef0d147af4d3c3a1cd73cf0
Disposition source: artifacts/rahal/lib/rawEvidence/persistence/guardCatalog.node.ts :: RECONCILED_GUARD_DRAFTS
Invariant: No incarnation change or counter rollback through UPDATE.
Historical evidence: {"acceptedForOperationalUse":false,"decision":"replace","reason":"Does not prove authorized positive deltas, initialization or replacement safety."}
Current authenticated per-definition Owner evidence: NONE VERIFIED.

```sql
CREATE TRIGGER v2_meta_monotonic_identity_guard BEFORE UPDATE ON meta WHEN NEW.incarnation IS NOT OLD.incarnation OR NEW.next_namespace < OLD.next_namespace OR NEW.next_publication < OLD.next_publication BEGIN SELECT RAISE(ABORT, 'V2_META_MONOTONIC_IDENTITY'); END
```

- No independently verified current Owner record approves this exact candidate definition and disposition.
- Provide an existing applicable approval record if already approved; otherwise Owner must decide retain/replace/drop for this exact identity.
- G7: Trusted V2 initialization and exact admitted deltas are not integrated; CHECK domains do not prove monotonic history.
- retain: Requires explicit approval of these exact bytes and invariant coverage; does not authorize installation or successful writes.
- replace: Requires a source-linked exact replacement, preserved original, coverage/authority review and explicit approval before any later activation.
- drop: Requires explicit removal approval and documented alternative coverage or accepted gap; never silently removes a production guard.
Required record: SQL_DRAFT:v2_meta_monotonic_identity_guard; exact definition SHA-256 3dcdcec58dfe50d975cc3191c10fbbde73697d6e5d5b98f5b2145f4b5f33c5a5; bound source identity; retain/replace/drop; rationale, coverage and supersession/conflict resolution. No operational acceptance implied.

### SQL_DRAFT:v2_permits_bound_candidate_immutable_guard

Status: MISSING_APPROVAL. Proposed disposition: replace (source proposal only).
Target: permits; timing: BEFORE; events: UPDATE; WHEN: OLD.record_id IS NOT NULL AND (NEW.record_id IS NOT OLD.record_id OR NEW.sequence IS NOT OLD.sequence OR NEW.kind IS NOT OLD.kind OR NEW.candidate_length IS NOT OLD.candidate_length OR NEW.candidate_digest IS NOT OLD.candidate_digest).
Definition SHA-256: fa1fc24ab43d3dc63aac7d4ffc2291e58ab3835f2c33d60ed2e0eb513f95d88c
Source: artifacts/rahal/lib/rawEvidence/persistence/guardCatalog.node.ts :: GUARD_DRAFTS :: 47aa6238a910c52e541997b2a9ae68a95e101e7b8ef0d147af4d3c3a1cd73cf0
Disposition source: artifacts/rahal/lib/rawEvidence/persistence/guardCatalog.node.ts :: RECONCILED_GUARD_DRAFTS
Invariant: A Permit with a bound Candidate cannot change or clear that Candidate tuple through UPDATE.
Historical evidence: {"acceptedForOperationalUse":false,"decision":"replace","reason":"UPDATE-only bound Candidate preservation; first binding and D8 ownership still need proof."}
Current authenticated per-definition Owner evidence: NONE VERIFIED.

```sql
CREATE TRIGGER v2_permits_bound_candidate_immutable_guard BEFORE UPDATE ON permits WHEN OLD.record_id IS NOT NULL AND (NEW.record_id IS NOT OLD.record_id OR NEW.sequence IS NOT OLD.sequence OR NEW.kind IS NOT OLD.kind OR NEW.candidate_length IS NOT OLD.candidate_length OR NEW.candidate_digest IS NOT OLD.candidate_digest) BEGIN SELECT RAISE(ABORT, 'V2_PERMIT_CANDIDATE_IMMUTABLE'); END
```

- No independently verified current Owner record approves this exact candidate definition and disposition.
- Provide an existing applicable approval record if already approved; otherwise Owner must decide retain/replace/drop for this exact identity.
- G4: Authorized first owner creation and exact event-first Permit/Record ordering remain unresolved.
- retain: Requires explicit approval of these exact bytes and invariant coverage; does not authorize installation or successful writes.
- replace: Requires a source-linked exact replacement, preserved original, coverage/authority review and explicit approval before any later activation.
- drop: Requires explicit removal approval and documented alternative coverage or accepted gap; never silently removes a production guard.
Required record: SQL_DRAFT:v2_permits_bound_candidate_immutable_guard; exact definition SHA-256 fa1fc24ab43d3dc63aac7d4ffc2291e58ab3835f2c33d60ed2e0eb513f95d88c; bound source identity; retain/replace/drop; rationale, coverage and supersession/conflict resolution. No operational acceptance implied.

### SQL_DRAFT:v2_permits_creator_immutable_guard

Status: MISSING_APPROVAL. Proposed disposition: replace (source proposal only).
Target: permits; timing: BEFORE; events: UPDATE; WHEN: NEW.creating_invocation_id IS NOT OLD.creating_invocation_id.
Definition SHA-256: eaf1a98c3ce842b4ce47884064642c47264fca9ffbe05bf3187d0af2be69a14a
Source: artifacts/rahal/lib/rawEvidence/persistence/guardCatalog.node.ts :: GUARD_DRAFTS :: 47aa6238a910c52e541997b2a9ae68a95e101e7b8ef0d147af4d3c3a1cd73cf0
Disposition source: artifacts/rahal/lib/rawEvidence/persistence/guardCatalog.node.ts :: RECONCILED_GUARD_DRAFTS
Invariant: An existing Permit cannot change its creator through UPDATE.
Historical evidence: {"acceptedForOperationalUse":false,"decision":"replace","reason":"UPDATE-only creator preservation; first ownership and replacement remain unresolved."}
Current authenticated per-definition Owner evidence: NONE VERIFIED.

```sql
CREATE TRIGGER v2_permits_creator_immutable_guard BEFORE UPDATE ON permits WHEN NEW.creating_invocation_id IS NOT OLD.creating_invocation_id BEGIN SELECT RAISE(ABORT, 'V2_PERMIT_CREATOR_IMMUTABLE'); END
```

- No independently verified current Owner record approves this exact candidate definition and disposition.
- Provide an existing applicable approval record if already approved; otherwise Owner must decide retain/replace/drop for this exact identity.
- G4: Authorized first owner creation and exact event-first Permit/Record ordering remain unresolved.
- retain: Requires explicit approval of these exact bytes and invariant coverage; does not authorize installation or successful writes.
- replace: Requires a source-linked exact replacement, preserved original, coverage/authority review and explicit approval before any later activation.
- drop: Requires explicit removal approval and documented alternative coverage or accepted gap; never silently removes a production guard.
Required record: SQL_DRAFT:v2_permits_creator_immutable_guard; exact definition SHA-256 eaf1a98c3ce842b4ce47884064642c47264fca9ffbe05bf3187d0af2be69a14a; bound source identity; retain/replace/drop; rationale, coverage and supersession/conflict resolution. No operational acceptance implied.

### SQL_DRAFT:v2_records_published_receipt_immutable_guard

Status: MISSING_APPROVAL. Proposed disposition: replace (source proposal only).
Target: records; timing: BEFORE; events: UPDATE; WHEN: OLD.published = 1 AND (NEW.published IS NOT OLD.published OR NEW.commit_id IS NOT OLD.commit_id OR NEW.ordinal IS NOT OLD.ordinal OR NEW.publication_counter IS NOT OLD.publication_counter).
Definition SHA-256: 63dd9ccf21faa43573362213966e7f81fe323619557738ac7161ad0027ca766b
Source: artifacts/rahal/lib/rawEvidence/persistence/guardCatalog.node.ts :: GUARD_DRAFTS :: 47aa6238a910c52e541997b2a9ae68a95e101e7b8ef0d147af4d3c3a1cd73cf0
Disposition source: artifacts/rahal/lib/rawEvidence/persistence/guardCatalog.node.ts :: RECONCILED_GUARD_DRAFTS
Invariant: Do not unpublish or reassign an established commit, ordinal or publication counter through UPDATE.
Historical evidence: {"acceptedForOperationalUse":false,"decision":"replace","reason":"UPDATE-only preservation, not atomic first allocation or all history rewrites."}
Current authenticated per-definition Owner evidence: NONE VERIFIED.

```sql
CREATE TRIGGER v2_records_published_receipt_immutable_guard BEFORE UPDATE ON records WHEN OLD.published = 1 AND (NEW.published IS NOT OLD.published OR NEW.commit_id IS NOT OLD.commit_id OR NEW.ordinal IS NOT OLD.ordinal OR NEW.publication_counter IS NOT OLD.publication_counter) BEGIN SELECT RAISE(ABORT, 'V2_PUBLISHED_RECEIPT_IMMUTABLE'); END
```

- No independently verified current Owner record approves this exact candidate definition and disposition.
- Provide an existing applicable approval record if already approved; otherwise Owner must decide retain/replace/drop for this exact identity.
- G6: Exact one-time counter/receipt/application schedule is missing; no Prepare-to-Ride-to-Publish activation.
- retain: Requires explicit approval of these exact bytes and invariant coverage; does not authorize installation or successful writes.
- replace: Requires a source-linked exact replacement, preserved original, coverage/authority review and explicit approval before any later activation.
- drop: Requires explicit removal approval and documented alternative coverage or accepted gap; never silently removes a production guard.
Required record: SQL_DRAFT:v2_records_published_receipt_immutable_guard; exact definition SHA-256 63dd9ccf21faa43573362213966e7f81fe323619557738ac7161ad0027ca766b; bound source identity; retain/replace/drop; rationale, coverage and supersession/conflict resolution. No operational acceptance implied.

### SQL_DRAFT:v2_records_quarantine_terminal_guard

Status: MISSING_APPROVAL. Proposed disposition: replace (source proposal only).
Target: records; timing: BEFORE; events: UPDATE; WHEN: OLD.lifecycle_state = 'QUARANTINED' AND NEW.lifecycle_state IS NOT OLD.lifecycle_state.
Definition SHA-256: 2648d87286c4a3602f51c6dd76d92e2a487e189bdade3ea715bc6eb8650068d5
Source: artifacts/rahal/lib/rawEvidence/persistence/guardCatalog.node.ts :: GUARD_DRAFTS :: 47aa6238a910c52e541997b2a9ae68a95e101e7b8ef0d147af4d3c3a1cd73cf0
Disposition source: artifacts/rahal/lib/rawEvidence/persistence/guardCatalog.node.ts :: RECONCILED_GUARD_DRAFTS
Invariant: An existing quarantined Record cannot transition out of quarantine through UPDATE.
Historical evidence: {"acceptedForOperationalUse":false,"decision":"replace","reason":"UPDATE-only terminal quarantine, not exact restoration proof."}
Current authenticated per-definition Owner evidence: NONE VERIFIED.

```sql
CREATE TRIGGER v2_records_quarantine_terminal_guard BEFORE UPDATE ON records WHEN OLD.lifecycle_state = 'QUARANTINED' AND NEW.lifecycle_state IS NOT OLD.lifecycle_state BEGIN SELECT RAISE(ABORT, 'V2_RECORD_QUARANTINE_TERMINAL'); END
```

- No independently verified current Owner record approves this exact candidate definition and disposition.
- Provide an existing applicable approval record if already approved; otherwise Owner must decide retain/replace/drop for this exact identity.
- G5: Supported restoration proof and exact SQL transition deadlines are not established; D9A remains disabled.
- retain: Requires explicit approval of these exact bytes and invariant coverage; does not authorize installation or successful writes.
- replace: Requires a source-linked exact replacement, preserved original, coverage/authority review and explicit approval before any later activation.
- drop: Requires explicit removal approval and documented alternative coverage or accepted gap; never silently removes a production guard.
Required record: SQL_DRAFT:v2_records_quarantine_terminal_guard; exact definition SHA-256 2648d87286c4a3602f51c6dd76d92e2a487e189bdade3ea715bc6eb8650068d5; bound source identity; retain/replace/drop; rationale, coverage and supersession/conflict resolution. No operational acceptance implied.

### SQL_DRAFT:v2_records_source_events_immutable_guard

Status: MISSING_APPROVAL. Proposed disposition: replace (source proposal only).
Target: records; timing: BEFORE; events: UPDATE; WHEN: (OLD.preparation_event_id IS NOT NULL AND (NEW.preparing_invocation_id IS NOT OLD.preparing_invocation_id OR NEW.preparation_event_id IS NOT OLD.preparation_event_id)) OR (OLD.published = 1 AND (NEW.publication_invocation_id IS NOT OLD.publication_invocation_id OR NEW.publication_event_id IS NOT OLD.publication_event_id)).
Definition SHA-256: e5928a3da524e0e5c4841b628fd8a6832e9a4194bcc5990d2879e411f19e8325
Source: artifacts/rahal/lib/rawEvidence/persistence/guardCatalog.node.ts :: GUARD_DRAFTS :: 47aa6238a910c52e541997b2a9ae68a95e101e7b8ef0d147af4d3c3a1cd73cf0
Disposition source: artifacts/rahal/lib/rawEvidence/persistence/guardCatalog.node.ts :: RECONCILED_GUARD_DRAFTS
Invariant: An established preparation source and published event source cannot be reassigned through UPDATE.
Historical evidence: {"acceptedForOperationalUse":false,"decision":"replace","reason":"UPDATE-only ancestry preservation, not original publication or coordinated rewrite protection."}
Current authenticated per-definition Owner evidence: NONE VERIFIED.

```sql
CREATE TRIGGER v2_records_source_events_immutable_guard BEFORE UPDATE ON records WHEN (OLD.preparation_event_id IS NOT NULL AND (NEW.preparing_invocation_id IS NOT OLD.preparing_invocation_id OR NEW.preparation_event_id IS NOT OLD.preparation_event_id)) OR (OLD.published = 1 AND (NEW.publication_invocation_id IS NOT OLD.publication_invocation_id OR NEW.publication_event_id IS NOT OLD.publication_event_id)) BEGIN SELECT RAISE(ABORT, 'V2_RECORD_SOURCE_EVENTS_IMMUTABLE'); END
```

- No independently verified current Owner record approves this exact candidate definition and disposition.
- Provide an existing applicable approval record if already approved; otherwise Owner must decide retain/replace/drop for this exact identity.
- G6: Exact one-time counter/receipt/application schedule is missing; no Prepare-to-Ride-to-Publish activation.
- retain: Requires explicit approval of these exact bytes and invariant coverage; does not authorize installation or successful writes.
- replace: Requires a source-linked exact replacement, preserved original, coverage/authority review and explicit approval before any later activation.
- drop: Requires explicit removal approval and documented alternative coverage or accepted gap; never silently removes a production guard.
Required record: SQL_DRAFT:v2_records_source_events_immutable_guard; exact definition SHA-256 e5928a3da524e0e5c4841b628fd8a6832e9a4194bcc5990d2879e411f19e8325; bound source identity; retain/replace/drop; rationale, coverage and supersession/conflict resolution. No operational acceptance implied.

### SQL_DRAFT:v2_sessions_final_evidence_immutable_guard

Status: MISSING_APPROVAL. Proposed disposition: replace (source proposal only).
Target: sessions; timing: BEFORE; events: UPDATE; WHEN: OLD.state IN ('FINALIZED_COMPLETE', 'FINALIZED_WITH_DECLARED_LOSS', 'FINALIZED_INTERRUPTED_LOSS_UNKNOWN') AND (NEW.state IS NOT OLD.state OR NEW.manifest IS NOT OLD.manifest).
Definition SHA-256: 9e8859273c7395ec405740d287647d8a554434833e9b380f8951b8b65ab86e33
Source: artifacts/rahal/lib/rawEvidence/persistence/guardCatalog.node.ts :: GUARD_DRAFTS :: 47aa6238a910c52e541997b2a9ae68a95e101e7b8ef0d147af4d3c3a1cd73cf0
Disposition source: artifacts/rahal/lib/rawEvidence/persistence/guardCatalog.node.ts :: RECONCILED_GUARD_DRAFTS
Invariant: An established terminal Session state and Manifest cannot change through UPDATE.
Historical evidence: {"acceptedForOperationalUse":false,"decision":"replace","reason":"Protects Session fields on UPDATE, not whole-namespace post-seal writes."}
Current authenticated per-definition Owner evidence: NONE VERIFIED.

```sql
CREATE TRIGGER v2_sessions_final_evidence_immutable_guard BEFORE UPDATE ON sessions WHEN OLD.state IN ('FINALIZED_COMPLETE', 'FINALIZED_WITH_DECLARED_LOSS', 'FINALIZED_INTERRUPTED_LOSS_UNKNOWN') AND (NEW.state IS NOT OLD.state OR NEW.manifest IS NOT OLD.manifest) BEGIN SELECT RAISE(ABORT, 'V2_SESSION_FINAL_EVIDENCE_IMMUTABLE'); END
```

- No independently verified current Owner record approves this exact candidate definition and disposition.
- Provide an existing applicable approval record if already approved; otherwise Owner must decide retain/replace/drop for this exact identity.
- G10: Supported finalization SQL proof and whole-namespace post-seal admission boundary are missing.
- retain: Requires explicit approval of these exact bytes and invariant coverage; does not authorize installation or successful writes.
- replace: Requires a source-linked exact replacement, preserved original, coverage/authority review and explicit approval before any later activation.
- drop: Requires explicit removal approval and documented alternative coverage or accepted gap; never silently removes a production guard.
Required record: SQL_DRAFT:v2_sessions_final_evidence_immutable_guard; exact definition SHA-256 9e8859273c7395ec405740d287647d8a554434833e9b380f8951b8b65ab86e33; bound source identity; retain/replace/drop; rationale, coverage and supersession/conflict resolution. No operational acceptance implied.

### SQL_DRAFT:v2_streams_first_cut_immutable_guard

Status: MISSING_APPROVAL. Proposed disposition: replace (source proposal only).
Target: streams; timing: BEFORE; events: UPDATE; WHEN: OLD.admission_state = 'CLOSED' AND (NEW.admission_state IS NOT OLD.admission_state OR NEW.close_high_water IS NOT OLD.close_high_water OR NEW.closed_writer_epoch IS NOT OLD.closed_writer_epoch OR NEW.gate_close_kind IS NOT OLD.gate_close_kind OR NEW.next_invocation IS NOT OLD.next_invocation).
Definition SHA-256: a9cfec80910feed64b8170bddb8f968e9a9d1b817e3067a32c1703c61eb5cf65
Source: artifacts/rahal/lib/rawEvidence/persistence/guardCatalog.node.ts :: GUARD_DRAFTS :: 47aa6238a910c52e541997b2a9ae68a95e101e7b8ef0d147af4d3c3a1cd73cf0
Disposition source: artifacts/rahal/lib/rawEvidence/persistence/guardCatalog.node.ts :: RECONCILED_GUARD_DRAFTS
Invariant: A closed Stream cannot reopen or rewrite its first Cut, closed Writer, close kind or ordinary counter through UPDATE.
Historical evidence: {"acceptedForOperationalUse":false,"decision":"replace","reason":"Preserves an existing Cut on UPDATE; no first-Cut or Survivor authority."}
Current authenticated per-definition Owner evidence: NONE VERIFIED.

```sql
CREATE TRIGGER v2_streams_first_cut_immutable_guard BEFORE UPDATE ON streams WHEN OLD.admission_state = 'CLOSED' AND (NEW.admission_state IS NOT OLD.admission_state OR NEW.close_high_water IS NOT OLD.close_high_water OR NEW.closed_writer_epoch IS NOT OLD.closed_writer_epoch OR NEW.gate_close_kind IS NOT OLD.gate_close_kind OR NEW.next_invocation IS NOT OLD.next_invocation) BEGIN SELECT RAISE(ABORT, 'V2_STREAM_FIRST_CUT_IMMUTABLE'); END
```

- No independently verified current Owner record approves this exact candidate definition and disposition.
- Provide an existing applicable approval record if already approved; otherwise Owner must decide retain/replace/drop for this exact identity.
- G8: Close alternatives and Survivor numbering are unresolved. Do not select Sequence A or B.
- retain: Requires explicit approval of these exact bytes and invariant coverage; does not authorize installation or successful writes.
- replace: Requires a source-linked exact replacement, preserved original, coverage/authority review and explicit approval before any later activation.
- drop: Requires explicit removal approval and documented alternative coverage or accepted gap; never silently removes a production guard.
Required record: SQL_DRAFT:v2_streams_first_cut_immutable_guard; exact definition SHA-256 a9cfec80910feed64b8170bddb8f968e9a9d1b817e3067a32c1703c61eb5cf65; bound source identity; retain/replace/drop; rationale, coverage and supersession/conflict resolution. No operational acceptance implied.

## Historical editions — raw original bytes, not current SQL grants

### SB:605 — permits_update_guard
Status: MISSING_APPROVAL; source verified: true; historical disposition: drop.
Definition SHA-256: 55479b1a6c97b6aec7c04244ffbf915bb2c42cdc3edbd6b4aa991e7798af1374
Source: attached_assets/0_RAHAL_P2_12_V2_Preceding_Specification_Source_Bundle_1793651342743.md:605-788
References obsolete Permit invocation_no, admitted and ack_observed; cannot enforce retained Ledger authority.
Historical source DROP disposition retained, not independently authenticated current Owner approval.
````text
CREATE TRIGGER permits_update_guard
BEFORE UPDATE ON permits
FOR EACH ROW
BEGIN
    SELECT CASE
        WHEN NEW.id IS NOT OLD.id
          OR NEW.session_id IS NOT OLD.session_id
          OR NEW.stream_id IS NOT OLD.stream_id
          OR NEW.writer_epoch IS NOT OLD.writer_epoch
          OR NEW.invocation_no IS NOT OLD.invocation_no
          OR NEW.origin IS NOT OLD.origin
        THEN RAISE(ABORT, 'PERMIT_IDENTITY_IMMUTABLE')
    END;
    SELECT CASE
        WHEN OLD.record_id IS NOT NULL
         AND (
             NEW.record_id IS NOT OLD.record_id
             OR NEW.sequence IS NOT OLD.sequence
             OR NEW.kind IS NOT OLD.kind
             OR NEW.candidate_length IS NOT OLD.candidate_length
             OR NEW.candidate_digest IS NOT OLD.candidate_digest
         )
        THEN RAISE(ABORT, 'PERMIT_BINDING_IMMUTABLE')
    END;
    SELECT CASE
        WHEN OLD.retained_record_id IS NOT NULL
         AND NEW.retained_record_id IS NOT OLD.retained_record_id
        THEN RAISE(ABORT, 'PERMIT_RETAINED_LINK_IMMUTABLE')
    END;
    SELECT CASE
        WHEN
            CASE NEW.last_confirmed_phase
                WHEN 'RESERVED' THEN 0
                WHEN 'BOUND' THEN 1
                WHEN 'PREPARED' THEN 2
                WHEN 'PUBLISHED' THEN 3
                ELSE -1
            END
            <
            CASE OLD.last_confirmed_phase
                WHEN 'RESERVED' THEN 0
                WHEN 'BOUND' THEN 1
                WHEN 'PREPARED' THEN 2
                WHEN 'PUBLISHED' THEN 3
                ELSE -1
            END
        THEN RAISE(ABORT, 'PERMIT_PHASE_REGRESSION')
    END;
    SELECT CASE
        WHEN OLD.admitted IS NOT NULL
         AND NEW.admitted IS NOT OLD.admitted
        THEN RAISE(ABORT, 'PERMIT_ADMISSION_IMMUTABLE')
    END;
    SELECT CASE
        WHEN OLD.ack_observed = 1
         AND NEW.ack_observed IS NOT OLD.ack_observed
        THEN RAISE(ABORT, 'PERMIT_ACK_IMMUTABLE')
    END;
    SELECT CASE
        WHEN OLD.failure_kind IS NOT NULL
         AND NEW.failure_kind IS NOT OLD.failure_kind
        THEN RAISE(ABORT, 'PERMIT_FAILURE_SUBTYPE_IMMUTABLE')
    END;
    SELECT CASE
        WHEN OLD.failure_kind = 'CONSTRUCTION_NO_CANDIDATE'
         AND (
             NEW.state NOT IN ('KNOWN_FAILURE', 'QUARANTINED')
             OR NEW.last_confirmed_phase <> 'RESERVED'
             OR NEW.record_id IS NOT NULL
             OR NEW.sequence IS NOT NULL
             OR NEW.kind IS NOT NULL
             OR NEW.candidate_length IS NOT NULL
             OR NEW.candidate_digest IS NOT NULL
             OR NEW.retained_record_id IS NOT NULL
         )
        THEN RAISE(ABORT, 'CONSTRUCTION_FAILURE_HAS_NO_CANDIDATE')
    END;
    SELECT CASE
        WHEN OLD.state = 'REFUSED'
         AND NEW.state NOT IN ('REFUSED', 'QUARANTINED')
        THEN RAISE(ABORT, 'REFUSED_IS_NOT_ADMITTED')
    END;
    SELECT CASE
        WHEN OLD.state = 'QUARANTINED'
         AND NOT (
             NEW.id IS OLD.id
             AND NEW.session_id IS OLD.session_id
             AND NEW.stream_id IS OLD.stream_id
             AND NEW.writer_epoch IS OLD.writer_epoch
             AND NEW.invocation_no IS OLD.invocation_no
             AND NEW.origin IS OLD.origin
             AND NEW.state IS OLD.state
             AND NEW.last_confirmed_phase IS OLD.last_confirmed_phase
             AND NEW.admitted IS OLD.admitted
             AND NEW.record_id IS OLD.record_id
             AND NEW.sequence IS OLD.sequence
             AND NEW.kind IS OLD.kind
             AND NEW.candidate_length IS OLD.candidate_length
             AND NEW.candidate_digest IS OLD.candidate_digest
             AND NEW.retained_record_id IS OLD.retained_record_id
             AND NEW.failure_kind IS OLD.failure_kind
             AND NEW.block_reason IS OLD.block_reason
             AND NEW.ack_observed IS OLD.ack_observed
             AND NEW.resolution_epoch IS OLD.resolution_epoch
             AND NEW.reserve_record IS OLD.reserve_record
             AND NEW.reserve_ride IS OLD.reserve_ride
             AND NEW.reserved_payload_bytes IS OLD.reserved_payload_bytes
         )
        THEN RAISE(ABORT, 'PERMIT_QUARANTINE_IMMUTABLE')
    END;
    SELECT CASE
        WHEN NOT (
            (OLD.state = 'RESERVED' AND NEW.state IN (
                'RESERVED', 'BOUND', 'REFUSED', 'KNOWN_FAILURE',
                'INTERRUPTED_UNKNOWN', 'UNRESOLVED', 'QUARANTINED'
            ))
            OR
            (OLD.state = 'BOUND' AND NEW.state IN (
                'BOUND', 'PREPARED', 'PUBLISHED', 'KNOWN_FAILURE',
                'INTERRUPTED_UNKNOWN', 'UNRESOLVED', 'QUARANTINED'
            ))
            OR
            (OLD.state = 'PREPARED' AND NEW.state IN (
                'PREPARED', 'PUBLISHED', 'UNRESOLVED', 'QUARANTINED'
            ))
            OR
            (OLD.state = 'PUBLISHED' AND NEW.state IN (
                'PUBLISHED', 'UNRESOLVED', 'QUARANTINED'
            ))
            OR
            (OLD.state = 'REFUSED' AND NEW.state IN (
                'REFUSED', 'QUARANTINED'
            ))
            OR
            (OLD.state = 'KNOWN_FAILURE' AND NEW.state IN (
                'KNOWN_FAILURE', 'PREPARED', 'PUBLISHED',
                'UNRESOLVED', 'QUARANTINED'
            ))
            OR
            (OLD.state = 'INTERRUPTED_UNKNOWN' AND NEW.state IN (
                'INTERRUPTED_UNKNOWN', 'BOUND', 'KNOWN_FAILURE',
                'UNRESOLVED', 'QUARANTINED'
            ))
            OR
            (OLD.state = 'UNRESOLVED' AND NEW.state IN (
                'RESERVED', 'BOUND', 'PREPARED', 'PUBLISHED',
                'REFUSED', 'KNOWN_FAILURE', 'INTERRUPTED_UNKNOWN',
                'UNRESOLVED', 'QUARANTINED'
            ))
            OR
            (OLD.state = 'QUARANTINED' AND NEW.state = 'QUARANTINED')
        )
        THEN RAISE(ABORT, 'PERMIT_TRANSITION_FORBIDDEN')
    END;
    SELECT CASE
        WHEN OLD.state = 'KNOWN_FAILURE'
         AND NEW.state IN ('PREPARED', 'PUBLISHED')
         AND OLD.failure_kind IS NOT 'CANDIDATE_NOT_RETAINED'
        THEN RAISE(ABORT, 'ONLY_CANDIDATE_ABSENCE_CAN_BE_RESTORED')
    END;
    SELECT CASE
        WHEN (
            (
                NEW.failure_kind = 'CANDIDATE_NOT_RETAINED'
                AND OLD.failure_kind IS NULL
            )
            OR
            (
                OLD.failure_kind = 'CANDIDATE_NOT_RETAINED'
                AND OLD.last_confirmed_phase = 'BOUND'
                AND NEW.last_confirmed_phase IN ('PREPARED', 'PUBLISHED')
            )
        )
        AND NOT EXISTS (
            SELECT 1
            FROM sessions AS s
            WHERE s.id = NEW.session_id
              AND s.state = 'RECOVERING'
              AND NEW.resolution_epoch IS NOT NULL
              AND NEW.resolution_epoch = s.recovery_epoch
        )
        THEN RAISE(ABORT, 'PERMIT_RECOVERY_EPOCH_REQUIRED')
    END;
END;

````

### SB:1086 — permits_insert_guard
Status: MISSING_APPROVAL; source verified: true; historical disposition: drop.
Definition SHA-256: 0e3d6ca0753888e70b25d2542204a9020ccb820fb71f0d28574b87857c4b08f8
Source: attached_assets/0_RAHAL_P2_12_V2_Preceding_Specification_Source_Bundle_1793651342743.md:1086-1183
Initial admission/reservation references obsolete Permit image and invocation number.
Historical source DROP disposition retained, not independently authenticated current Owner approval.
````text
CREATE TRIGGER permits_insert_guard
BEFORE INSERT ON permits
FOR EACH ROW
BEGIN
    SELECT CASE
        WHEN NEW.state IS NOT 'RESERVED'
          OR NEW.last_confirmed_phase IS NOT 'RESERVED'
          OR NEW.admitted IS NOT NULL
          OR NEW.record_id IS NOT NULL
          OR NEW.sequence IS NOT NULL
          OR NEW.kind IS NOT NULL
          OR NEW.candidate_length IS NOT NULL
          OR NEW.candidate_digest IS NOT NULL
          OR NEW.retained_record_id IS NOT NULL
          OR NEW.failure_kind IS NOT NULL
          OR NEW.block_reason IS NOT NULL
          OR NEW.ack_observed IS NOT NULL
        THEN RAISE(ABORT, 'PERMIT_INITIAL_STATE_REQUIRED')
    END;
    SELECT CASE
        WHEN NEW.reserve_record IS NOT 1
          OR NEW.reserve_ride IS NOT 1
          OR NOT EXISTS (
              SELECT 1
              FROM meta AS m
              WHERE m.id = 1
                AND m.version = 2
                AND m.schema_identity =
                    'RAHAL_RAW_EVIDENCE_SQLITE_V2'
                AND typeof(
                    json_extract(m.policy, '$.parser.maxBytes')
                ) = 'integer'
                AND NEW.reserved_payload_bytes =
                    json_extract(m.policy, '$.parser.maxBytes')
          )
        THEN RAISE(ABORT, 'PERMIT_INITIAL_RESERVATION_REQUIRED')
    END;
    SELECT CASE
        WHEN EXISTS (
            SELECT 1
            FROM permits AS p
            WHERE p.id = NEW.id
               OR (
                   p.stream_id = NEW.stream_id
                   AND p.invocation_no = NEW.invocation_no
               )
        )
        THEN RAISE(ABORT, 'PERMIT_INSERT_CANNOT_REPLACE')
    END;
    SELECT CASE
        WHEN NOT EXISTS (
            SELECT 1
            FROM streams AS st
            JOIN sessions AS se ON se.id = st.session_id
            WHERE st.id = NEW.stream_id
              AND st.session_id = NEW.session_id
              AND NEW.writer_epoch = st.epoch
              AND (
                  (
                      NEW.origin IN (
                          'COORDINATOR',
                          'DIRECT_APPEND'
                      )
                      AND se.state = 'OPEN'
                      AND st.admission_state = 'OPEN'
                      AND NEW.resolution_epoch IS NULL
                      AND NEW.invocation_no = st.next_invocation
                      AND (
                          NEW.origin = 'DIRECT_APPEND'
                          OR st.claimed = 1
                      )
                  )
                  OR
                  (
                      NEW.origin = 'RECOVERY_SURVIVOR'
                      AND se.state = 'RECOVERING'
                      AND st.admission_state = 'CLOSED'
                      AND st.close_high_water IS NOT NULL
                      AND NEW.resolution_epoch =
                          se.recovery_epoch
                      AND NEW.invocation_no =
                          max(
                              st.close_high_water,
                              COALESCE(
                                  (
                                      SELECT max(p.invocation_no)
                                      FROM permits AS p
                                      WHERE p.stream_id = st.id
                                  ),
                                  0
                              )
                          ) + 1
                  )
              )
        )
        THEN RAISE(ABORT, 'PERMIT_INITIAL_SCOPE_OR_EPOCH_INVALID')
    END;
END;

````

### SB:2343 — permits_update_guard
Status: MISSING_APPROVAL; source verified: true; historical disposition: drop.
Definition SHA-256: 295ef01f90783ea312eb5823e4e5756249434f71edb75bed90866e2bdfb5b71b
Source: attached_assets/0_RAHAL_P2_12_V2_Preceding_Specification_Source_Bundle_1793651342743.md:2343-2959
Backtick-form replacement proposal targets the obsolete Permit image, not retained Invocation/Journal ownership.
Historical source DROP disposition retained, not independently authenticated current Owner approval.
````text
`CREATE TRIGGER permits_update_guard`

`BEFORE UPDATE ON permits`

`FOR EACH ROW`

`BEGIN`

`SELECT CASE WHEN`

`        NEW.id IS NOT OLD.id`

`OR NEW.session_id IS NOT OLD.session_id`

`OR NEW.stream_id IS NOT OLD.stream_id`

`OR NEW.writer_epoch IS NOT OLD.writer_epoch`

`OR NEW.invocation_no IS NOT OLD.invocation_no`

`OR NEW.origin IS NOT OLD.origin`

`THEN RAISE(ABORT, 'PERMIT_IDENTITY_IMMUTABLE') END;`

`SELECT CASE WHEN`

`(`

`            OLD.state IN ('REFUSED','QUARANTINED')`

`OR (`

`                OLD.state = 'KNOWN_FAILURE'`

`AND OLD.failure_kind = 'CONSTRUCTION_NO_CANDIDATE'`

`)`

`)`

`AND (`

`            NEW.state, NEW.last_confirmed_phase, NEW.admitted,`

`            NEW.record_id, NEW.sequence, NEW.kind,`

`            NEW.candidate_length, NEW.candidate_digest,`

`            NEW.retained_record_id, NEW.failure_kind,`

`            NEW.block_reason, NEW.ack_observed,`

`            NEW.resolution_epoch, NEW.reserve_record,`

`            NEW.reserve_ride, NEW.reserved_payload_bytes`

`) IS NOT (`

`            OLD.state, OLD.last_confirmed_phase, OLD.admitted,`

`            OLD.record_id, OLD.sequence, OLD.kind,`

`            OLD.candidate_length, OLD.candidate_digest,`

`            OLD.retained_record_id, OLD.failure_kind,`

`            OLD.block_reason, OLD.ack_observed,`

`            OLD.resolution_epoch, OLD.reserve_record,`

`            OLD.reserve_ride, OLD.reserved_payload_bytes`

`)`

`THEN RAISE(ABORT, 'PERMIT_TERMINAL_ROW_IMMUTABLE') END;`

`SELECT CASE WHEN NOT (`

`        NEW.state = OLD.state`

`OR (`

`            OLD.state = 'RESERVED'`

`AND NEW.state IN (`

`'BOUND','REFUSED','KNOWN_FAILURE',`

`'INTERRUPTED_UNKNOWN','UNRESOLVED','QUARANTINED'`

`)`

`)`

`OR (`

`            OLD.state = 'BOUND'`

`AND NEW.state IN (`

`'PREPARED','KNOWN_FAILURE',`

`'INTERRUPTED_UNKNOWN','UNRESOLVED','QUARANTINED'`

`)`

`)`

`OR (`

`            OLD.state = 'PREPARED'`

`AND NEW.state IN ('PUBLISHED','UNRESOLVED','QUARANTINED')`

`)`

`OR (`

`            OLD.state = 'PUBLISHED'`

`AND NEW.state IN ('UNRESOLVED','QUARANTINED')`

`)`

`OR (`

`            OLD.state = 'KNOWN_FAILURE'`

`AND OLD.failure_kind = 'CANDIDATE_NOT_RETAINED'`

`AND NEW.state IN ('PREPARED','QUARANTINED')`

`)`

`OR (`

`            OLD.state = 'INTERRUPTED_UNKNOWN'`

`AND NEW.state IN ('BOUND','UNRESOLVED','QUARANTINED')`

`)`

`OR (`

`            OLD.state = 'UNRESOLVED'`

`AND NEW.state IN (`

`'BOUND','PREPARED','PUBLISHED','REFUSED',`

`'KNOWN_FAILURE','INTERRUPTED_UNKNOWN','QUARANTINED'`

`)`

`)`

`)`

`THEN RAISE(ABORT, 'PERMIT_STATE_TRANSITION_FORBIDDEN') END;`

`SELECT CASE WHEN NOT (`

`        NEW.last_confirmed_phase = OLD.last_confirmed_phase`

`OR (`

`            OLD.last_confirmed_phase = 'RESERVED'`

`AND NEW.last_confirmed_phase = 'BOUND'`

`AND OLD.state IN (`

`'RESERVED','INTERRUPTED_UNKNOWN','UNRESOLVED'`

`)`

`AND NEW.state = 'BOUND'`

`AND OLD.failure_kind IS NULL`

`AND NEW.failure_kind IS NULL`

`)`

`OR (`

`            OLD.last_confirmed_phase = 'BOUND'`

`AND NEW.last_confirmed_phase = 'PREPARED'`

`AND (`

`                OLD.state IN ('BOUND','UNRESOLVED')`

`OR (`

`                    OLD.state = 'KNOWN_FAILURE'`

`AND OLD.failure_kind = 'CANDIDATE_NOT_RETAINED'`

`)`

`)`

`AND NEW.state = 'PREPARED'`

`)`

`OR (`

`            OLD.last_confirmed_phase = 'PREPARED'`

`AND NEW.last_confirmed_phase = 'PUBLISHED'`

`AND OLD.state IN ('PREPARED','UNRESOLVED')`

`AND NEW.state = 'PUBLISHED'`

`)`

`)`

`THEN RAISE(ABORT, 'PERMIT_PHASE_STEP_REQUIRED') END;`

`SELECT CASE WHEN OLD.record_id IS NOT NULL AND (`

`        NEW.record_id IS NOT OLD.record_id`

`OR NEW.sequence IS NOT OLD.sequence`

`OR NEW.kind IS NOT OLD.kind`

`OR NEW.candidate_length IS NOT OLD.candidate_length`

`OR NEW.candidate_digest IS NOT OLD.candidate_digest`

`)`

`THEN RAISE(ABORT, 'PERMIT_CANDIDATE_IMMUTABLE') END;`

`SELECT CASE WHEN OLD.retained_record_id IS NOT NULL`

`AND NEW.retained_record_id IS NOT OLD.retained_record_id`

`THEN RAISE(ABORT, 'PERMIT_RETAINED_LINK_IMMUTABLE') END;`

`SELECT CASE WHEN OLD.admitted IS NOT NULL`

`AND NEW.admitted IS NOT OLD.admitted`

`THEN RAISE(ABORT, 'PERMIT_ADMISSION_KNOWLEDGE_IMMUTABLE') END;`

`SELECT CASE WHEN`

`(`

`            OLD.failure_kind IS NOT NULL`

`AND NEW.failure_kind IS NOT OLD.failure_kind`

`)`

`OR (`

`            OLD.failure_kind IS NULL`

`AND NEW.failure_kind IS NOT NULL`

`AND NEW.state <> 'KNOWN_FAILURE'`

`)`

`THEN RAISE(ABORT, 'PERMIT_FAILURE_SUBTYPE_IMMUTABLE') END;`

`SELECT CASE WHEN`

`(OLD.ack_observed IS 1 AND NEW.ack_observed IS NOT 1)`

`OR (OLD.ack_observed IS 0 AND NEW.ack_observed IS NULL)`

`THEN RAISE(ABORT, 'PERMIT_ACK_KNOWLEDGE_REGRESSION') END;`

`SELECT CASE WHEN OLD.resolution_epoch IS NOT NULL AND (`

`        NEW.resolution_epoch IS NULL`

`OR NEW.resolution_epoch < OLD.resolution_epoch`

`)`

`THEN RAISE(ABORT, 'PERMIT_RESOLUTION_EPOCH_REGRESSION') END;`

`SELECT CASE WHEN`

`        NEW.state IN ('UNRESOLVED','QUARANTINED')`

`AND (`

`            NEW.reserve_record IS NOT OLD.reserve_record`

`OR NEW.reserve_ride IS NOT OLD.reserve_ride`

`OR NEW.reserved_payload_bytes IS NOT OLD.reserved_payload_bytes`

`)`

`THEN RAISE(ABORT, 'PERMIT_UNCERTAIN_RESERVATION_PRESERVED') END;`

`SELECT CASE WHEN NEW.record_id IS NOT NULL`

`AND NOT EXISTS (`

`SELECT 1 FROM meta AS m`

`WHERE m.id = 1`

`AND typeof(`

`                  json_extract(m.policy, '$.parser.maxBytes')`

`) = 'integer'`

`AND NEW.candidate_length <=`

`                  json_extract(m.policy, '$.parser.maxBytes')`

`)`

`THEN RAISE(ABORT, 'PERMIT_CANDIDATE_SIZE_INVALID') END;`

`SELECT CASE WHEN`

`        NEW.reserve_record = 1`

`AND NEW.last_confirmed_phase = 'RESERVED'`

`AND NOT EXISTS (`

`SELECT 1 FROM meta AS m`

`WHERE m.id = 1`

`AND typeof(`

`                  json_extract(m.policy, '$.parser.maxBytes')`

`) = 'integer'`

`AND NEW.reserved_payload_bytes =`

`                  json_extract(m.policy, '$.parser.maxBytes')`

`)`

`THEN RAISE(ABORT, 'PERMIT_RESERVED_SIZE_INVALID') END;`

`SELECT CASE WHEN`

`        NEW.last_confirmed_phase IN ('PREPARED','PUBLISHED')`

`AND (`

`            NEW.last_confirmed_phase <> OLD.last_confirmed_phase`

`OR (`

`                OLD.state = 'UNRESOLVED'`

`AND NEW.state IN ('PREPARED','PUBLISHED')`

`)`

`)`

`AND NOT EXISTS (`

`SELECT 1 FROM records AS r`

`WHERE r.id = NEW.retained_record_id`

`AND r.id = NEW.record_id`

`AND r.session_id = NEW.session_id`

`AND r.stream_id = NEW.stream_id`

`AND r.sequence = NEW.sequence`

`AND r.kind = NEW.kind`

`AND r.transport = 'RAHAL_RAW_ENVELOPE_JSON_V1'`

`AND r.length = NEW.candidate_length`

`AND r.digest = NEW.candidate_digest`

`AND r.purged = 0`

`AND r.bytes IS NOT NULL`

`AND length(r.bytes) = NEW.candidate_length`

`)`

`THEN RAISE(ABORT, 'PERMIT_RETAINED_RECORD_REQUIRED') END;`

`SELECT CASE WHEN`

`        NEW.last_confirmed_phase = 'PUBLISHED'`

`AND (`

`            OLD.last_confirmed_phase <> 'PUBLISHED'`

`OR (`

`                OLD.state = 'UNRESOLVED'`

`AND NEW.state = 'PUBLISHED'`

`)`

`)`

`AND NOT EXISTS (`

`SELECT 1 FROM records AS r`

`WHERE r.id = NEW.retained_record_id`

`AND r.session_id = NEW.session_id`

`AND r.stream_id = NEW.stream_id`

`AND r.published = 1`

`AND typeof(r.commit_id) = 'text'`

`AND length(r.commit_id) > length('raw-publication:v1:')`

`AND substr(`

`                  r.commit_id, 1, length('raw-publication:v1:')`

`) = 'raw-publication:v1:'`

`AND typeof(r.ordinal) = 'integer'`

`AND r.ordinal BETWEEN 1 AND 9007199254740991`

`)`

`THEN RAISE(ABORT, 'PERMIT_PUBLICATION_RECEIPT_REQUIRED') END;`

`SELECT CASE WHEN`

`(`

`            NEW.state, NEW.last_confirmed_phase, NEW.admitted,`

`            NEW.record_id, NEW.sequence, NEW.kind,`

`            NEW.candidate_length, NEW.candidate_digest,`

`            NEW.retained_record_id, NEW.failure_kind,`

`            NEW.block_reason, NEW.ack_observed,`

`            NEW.resolution_epoch, NEW.reserve_record,`

`            NEW.reserve_ride, NEW.reserved_payload_bytes`

`) IS NOT (`

`            OLD.state, OLD.last_confirmed_phase, OLD.admitted,`

`            OLD.record_id, OLD.sequence, OLD.kind,`

`            OLD.candidate_length, OLD.candidate_digest,`

`            OLD.retained_record_id, OLD.failure_kind,`

`            OLD.block_reason, OLD.ack_observed,`

`            OLD.resolution_epoch, OLD.reserve_record,`

`            OLD.reserve_ride, OLD.reserved_payload_bytes`

`)`

`AND NOT EXISTS (`

`SELECT 1`

`FROM sessions AS se`

`JOIN streams AS st ON st.session_id = se.id`

`WHERE se.id = NEW.session_id`

`AND st.id = NEW.stream_id`

`AND (`

`(`

`                      se.state IN ('OPEN','CLOSING')`

`AND NEW.origin IN ('COORDINATOR','DIRECT_APPEND')`

`AND st.epoch = NEW.writer_epoch`

`AND NEW.resolution_epoch IS NULL`

`AND OLD.resolution_epoch IS NULL`

`AND OLD.state NOT IN (`

`'INTERRUPTED_UNKNOWN','UNRESOLVED'`

`)`

`AND NOT (`

`                          OLD.state = 'KNOWN_FAILURE'`

`AND OLD.failure_kind = 'CANDIDATE_NOT_RETAINED'`

`)`

`AND NEW.state <> 'INTERRUPTED_UNKNOWN'`

`AND NOT (`

`                          NEW.state = 'KNOWN_FAILURE'`

`AND NEW.failure_kind = 'CANDIDATE_NOT_RETAINED'`

`)`

`AND (`

`(`

`                              se.state = 'OPEN'`

`AND st.admission_state = 'OPEN'`

`)`

`OR`

`(`

`                              st.admission_state = 'CLOSED'`

`AND st.close_high_water IS NOT NULL`

`AND NEW.invocation_no <= st.close_high_water`

`)`

`)`

`)`

`OR`

`(`

`                      se.state = 'RECOVERING'`

`AND st.admission_state = 'CLOSED'`

`AND NEW.resolution_epoch = se.recovery_epoch`

`AND (`

`(`

`                              NEW.origin IN (`

`'COORDINATOR','DIRECT_APPEND'`

`)`

`AND st.epoch > NEW.writer_epoch`

`)`

`OR`

`(`

`                              NEW.origin = 'RECOVERY_SURVIVOR'`

`AND st.epoch >= NEW.writer_epoch`

`)`

`)`

`)`

`)`

`)`

`THEN RAISE(`

`        ABORT,`

`'PERMIT_CURRENT_WRITER_OR_RECOVERY_EPOCH_REQUIRED'`

`) END;`

`END;`

````

