# A39.1 U2 source checkpoint — NOT directive completion

Baseline HEAD `f77792be676b16adffdae9a9ff319212500083e6`; branch `chore/dev-workspace-auth-hardening`.
The A38 archive and descendant source were independently reconciled with no discrepancy.

Current source SHA-256: `0f90f522b614bf5a168efb91639464cae8223c0476e4779b322af7b3612a6620` (236 files).
Changed source/tool files: 19. All changes are confined to persistence and P2.12 tooling.
Protected preservation: {"protected": 4256, "health": 113, "historical": 8293}. Retained generated payloads: 1663.

## Implemented in actual source
- Controlled SOCK_SEQPACKET sender/receiver payload and FD-generation edges, sender-exit wait, bounded native arenas, explicit unsupported-route refusal.
- Mapping pins refuse unknown descriptor origins; nonleader pins use captured causal shared table, not mandatory kcmp; smaps and madvise/msync observations retained.
- Single native Guardian aggregate reservation ledger: all-or-nothing memory/storage category batches, overflow/headroom/instance checks, irreversible quarantine, private destruction.
- Fixed checksummed reservation journal and read-only recovery inventory; torn/retained journals prevent lease release.
- Owner requests native reservation before scratch creation. Missing whole-engine proof is refused; no invented capacity is used.
- Pinned-FD filesystem range allocation/readback wired to the actual allocation-intent path; outer provider claim remains UNKNOWN.
- Catalog expectation is recursively frozen; native reader rechecks limit profile during the cursor.

## Verification
Focused changed-source commands as expected: **True**.
See raw build receipt and per-command stdout/stderr. Retained-input commands were not rerun.
These focused checks are not mandatory unit acceptance and do not prove all-actor/whole-engine coverage.
Tested source identity: `99cd779caf2746ce5d4f50a51e31c143c9792a42b30d5ec36bd098575cb463c6`. Subsequent source delta: `['scripts/p212/package-a39.py']`.
Every tested production/regression/header input remains byte-identical; only this packaging tool changed afterward.

## Remaining blockers
- Whole-engine R3 verified finite policy and pre-allocation coverage do not exist; production pre-scratch request correctly refuses.
- R5 metadata/COW/provider maxima and physical provider reserve/release remain UNKNOWN; 10 categories are native-ledger modeled, not fully physically reserved.
- Initial inherited OFD aliases/upstream edges, interpreter/loader identities, full VMA/COW and every actor are not proven.
- Controlled SCM_RIGHTS subset is implemented; unknown endpoints/concurrent endpoint operations refuse, not full transport closure.
- All-actor real lifecycle/fault/signal/death/recovery/FD/VMA cleanup and all39 FK COMMIT cases remain unqualified.
- Final U2 mandatory acceptance is deferred because production source/coverage is incomplete; U3/U4 have not started.

## Gates
`{"U1": "CLOSED", "U2": "OPEN", "U3": "NOT_ACTIVATED", "U4": "NOT_ACTIVATED", "P2.12": "OPEN", "applicationAdmission": "CLOSED", "nativeMaterialization": "REFUSED", "capacityStatus": "NOT_RESERVED", "accounting.complete": false}`

No Git history/ref state, protected source, historical evidence, configuration, workflow, package installation,
security policy, live database, migration or deployment was changed. No API restart or production startup.
This is a complete source/evidence package for this checkpoint, not UNIT CLOSED or full A39 fulfillment.
