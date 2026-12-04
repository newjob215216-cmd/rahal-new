# RAHAL P2.12 U2 — F01 bounded source correction

**F01: SOURCE CORRECTED / PURE-STATIC REGRESSIONS PASSED. Not native/provider acceptance.**
**U2 OPEN; U3/U4 INACTIVE; Development publication BLOCKED. All changes unstaged.**

## Authority and baseline
| Requirement | Exact Owner authority | Permitted action | Remaining dependency / consequence |
|---|---|---|---|
| Retain external ceilings separately from local holds | Current directive §§2–4 | Correct only the existing consumer and directly required maintained tests | No new record meaning, capacity or provider authority |
| Direct checks only | Current directive §§5,7 | Pure/static regressions; compile-only; affected TS diagnostics | No actor/SQLite/provider/Node26/U2 acceptance |
| Preserve other findings and Git | Current directive §§1,6,8 | Read-only baseline and complete change evidence | F02/F03/F05 and all seven publication conditions remain unresolved |

Audited package SHA-256 verified: `7edebfe8c0ca483aa3c619879a06bae9d6703d18588e0089f17082e665210b94`.
All eight canonical skills read; complete mirror sets are byte-identical before and after. No skill is missing.

| Identity | Start | End |
|---|---|---|
| branch | `chore/dev-workspace-auth-hardening` | `chore/dev-workspace-auth-hardening` |
| head | `36cd603c75dbfaad1b19e5d3d118af932c2d43db` | `36cd603c75dbfaad1b19e5d3d118af932c2d43db` |
| parent | `3f0161fe49dc011e92eda4d37b83626dc312f458` | `3f0161fe49dc011e92eda4d37b83626dc312f458` |
| tree | `efd851549e44af9c4757562e86046a039ca497bc` | `efd851549e44af9c4757562e86046a039ca497bc` |
| index | `bfe4d4e6512c6aff44e74b742cddf5055dacc4ce8840c239ada8f3f087cb3718` | `bfe4d4e6512c6aff44e74b742cddf5055dacc4ce8840c239ada8f3f087cb3718` |
| flags | `5535c3dca418b50edd2bebae10f35df6730bf9a19ce316ca8f8c53b9613f90cd` | `5535c3dca418b50edd2bebae10f35df6730bf9a19ce316ca8f8c53b9613f90cd` |

Start: clean tree, empty staged diff. End: exactly the three authorized unstaged modifications, no untracked source, staged diff still empty. All local refs byte-identical. No Git write occurred.
The previously audited R4 descendant remains committed at HEAD; it was not recreated as unstaged work. Source identity was not restored from an archive.
GitHub Development `1b6bf883b7704220dec1e290ad1ed99d0e70a72d` and GitHub Main `f53eabb3c6a552b603d9d169a146281a765d2f86` are the prior audit's authenticated observations. No fresh remote call or push occurred in F01; no claim of new remote synchronization is made.
Scoped canonical manifest: 257 files. Supplemental audited-input comparison: all 4,763 files; exactly three changed, all other 4,760 unchanged. Historical evidence remained byte-identical. See preservation.json and scoped Umbrella inputs/fingerprint.

## Exact previous and corrected behavior
Previously, r422_metadata_quantities retained every category's authenticated external ceilings, while r403_bootstrap_provision rejected any nonzero ceiling outside CleanupJournal/Registry/Scratch. Legitimate future capacity was therefore misread as a bootstrap reservation claim.
The correction extracts only the existing quantity predicate into private static-inline r403_bootstrap_quantities and calls it at the same consumer location. It preserves byte/inode/entry minima and both required metadata checks, and removes only the inappropriate future-category-zero restriction. No external ceiling is clipped, discarded or zeroed.
The extraction is connected production code, not a helper-only replacement: the actual r403_bootstrap_provision invokes it and retains the same quarantine branch. It supplies a pure test seam so the real predicate can be tested without physical provisioning. It is not sufficient authority to open anything.
A422, R39, provider protocol/authentication, five-slot allocator, object identities, bootstrap quantities, independent physical verification, Source/namespace identity, release predicates and journal representation were not changed. R403LocalReceipt already carries those external ceilings under the explicit current directive's §3A–C interpretation; no new persisted meaning/layout is introduced.

## Changed paths and exact SHA-256
| Path | Before | After |
|---|---|---|
| `artifacts/rahal/lib/rawEvidence/persistence/bootstrapJournalA403.node.h` | `4e5d6eb534916ee21c17fcf252d742224b16e8683164d735470aff69c2a97487` | `5a3c218fc5e283fc7ecdcd65e5e1b0138943adf224d6c04f75ad2807dded5871` |
| `artifacts/rahal/lib/rawEvidence/persistence/metadataLifecycleWave2.node.test.c` | `d7a1ae217a45b931f68103811f116ad938d26412ee84e07bfaba7f02f928f65d` | `2f39c50d36c41c773dd0f35309b17442a9657cc8fce4553f040ff8d847756672` |
| `artifacts/rahal/lib/rawEvidence/persistence/metadataWiringWave2.node.test.ts` | `ac470057d4527e2deabedef9b3fd5b01724557e1d84940ec2b9de80f73f890a4` | `71a30a801094a4083cf16e00fcb072d8ee8d171803f6a494a54c7db73d13e26e` |

Full production and test diff: complete.diff. Exact before-images: before-images/. Complete current scoped persistence source and eight mirrored skills: source/.

## Complete call and data-flow map
The expanded 23-entry map, including verification, settle and Scratch-bind continuation edges, is in `CALL_AND_DATA_FLOW.md` and `complete-call-and-data-flow.json`.
| Exact source | Current lines | Data / authority meaning |
|---|---|---|
| `artifacts/rahal/lib/rawEvidence/persistence/inspectionGuardianA27.node.c` | 144, 223 | Native callback table binds the existing reserve/verify/consume/settle functions; no new installer. |
| `artifacts/rahal/lib/rawEvidence/persistence/inspectionGuardianA27.node.c` | 222 | engine_admit39 calls bootstrap only after complete policy/root hold; real provider gate remains unavailable. |
| `artifacts/rahal/lib/rawEvidence/persistence/bootstrapJournalA403.node.h` | 323 | Two base journals, two references and one Scratch directory; only three categories have bootstrap requirements. |
| `artifacts/rahal/lib/rawEvidence/persistence/localMetadataA422.node.h` | 138 | Existing native allocator: epoch/namespace/root/source identity plus independent provider readiness. |
| `artifacts/rahal/lib/rawEvidence/persistence/localMetadataA422.node.h` | 48 | RESERVED, verifier, complete R39 policy, unexpired shaped provider body and COW/replication requirements unchanged. |
| `artifacts/rahal/lib/rawEvidence/persistence/localMetadataA422.node.h` | 131 | Pure validation retains every authenticated external ceiling; checked aggregate addition, no local hold. |
| `artifacts/rahal/lib/rawEvidence/persistence/localMetadataA422.node.h` | 104, 169 | Exactly five actual bootstrap R39 holds before all four journal O_CREAT/fallocate operations. |
| `artifacts/rahal/lib/rawEvidence/persistence/localMetadataA422.node.h` | 171 | Objects/IDs/one-inode-one-entry, rounded sizes, Registry subtraction and existing metadata charges unchanged. |
| `artifacts/rahal/lib/rawEvidence/persistence/localMetadataA422.node.h` | 82 | Exact receipt/Guardian/root/epoch/source/volume, held inode/extent identity and aggregate physical budget checks unchanged. |
| `artifacts/rahal/lib/rawEvidence/persistence/bootstrapJournalA403.node.h` | 334 | Corrected consumer checks bootstrap minima and mandatory metadata; future ceilings are not misread as local reservations. |
| `artifacts/rahal/lib/rawEvidence/persistence/bootstrapJournalA403.node.h` | 343 | Borrow already-held native object leases; no new issuer or widening of bootstrap holds. |
| `artifacts/rahal/lib/rawEvidence/persistence/bootstrapJournalA403.node.h` | 361 | Independent authenticated provider/expiry gate, all-category provider upper bounds, and per-FD physical checks remain mandatory. |
| `artifacts/rahal/lib/rawEvidence/persistence/localMetadataA422.node.h` | 231 | Only existing slot4 directory intent can permit Scratch mkdir; no category ceiling is a creation permit. |
| `artifacts/rahal/lib/rawEvidence/persistence/metadataLifecycleWave2.node.h` | 102 | Later objects need exact source/category/dimensions/namespace, real provider/physical metadata checks and per-object intent. |
| `artifacts/rahal/lib/rawEvidence/persistence/metadataLifecycleWave2.node.h` | 150 | Existing R39 commit validates and consumes that intent atomically; absent intent/capacity refuses without ledger mutation. |
| `artifacts/rahal/lib/rawEvidence/persistence/localStorageA40.node.h` | 137 | All typed local file categories reserve canonically, journal intent, then openat. |
| `artifacts/rahal/lib/rawEvidence/persistence/guardianSharedA420.node.h` | 162 | SHM retains its own dimensional plan, hold and durable intent before memfd. |
| `artifacts/rahal/lib/rawEvidence/persistence/markerLifecycleWave3.node.h` | 73 | Source controls retain their own canonical hold and durable intent before physical effects. |

### Why no local bootstrap widening occurred
localMetadataA422.node.h is byte-identical to the audited baseline. Its first loop acquires exactly five existing canonical holds: two A403 journals, two A418 reference journals, and one child Scratch. Each retains one inode/entry. Journal block rounding, CleanupJournal/Registry subtraction and every existing metadata/Scratch amount are unchanged. The subsequent four-file creation loop is unchanged. The correction does not claim those existing amounts equal all external ceilings, nor change how the existing allocator charges them.
The A403 required vector starts at zero. Only CleanupJournal, Registry and Scratch assignments remain; all seven future required categories stay zero. Validating a receipt does not call r39_reserve or change any ledger byte. Actual later file/SHM/Source producers must still pass their independent canonical hold, metadata and first-effect gates. A ceiling is never a permit.

## Focused verification by evidence level
| Evidence level | Command / raw receipt | Result | Claim boundary |
|---|---|---|---|
| PURE C UNIT MODEL | focused-model-build / focused-model-tests | **780/780 assertions passed**: F01 209, other metadata/R39 159, lifecycle 412 | Maintained fixture model, not actor/provider/kernel qualification |
| STATIC SOURCE WIRING | final-static-wiring | **19/19 tests passed** | Actual source ordering/shape; not execution of physical producers |
| COMPILE ONLY | guardian-compile-only | GCC 16.2.0, -std=c11 -O2 -Wall -Wextra -Werror; exit 0 | Guardian object only, never executed |
| TEST COMPILATION | focused-model-build | Same warnings-as-errors; exit 0 | Executable is only the maintained pure model, Guardian main renamed/not invoked |
| SCOPED TYPES | scoped-types | TypeScript noEmit strict, ES2022/ESNext/Bundler with Node22 declarations; exit 0 | Only changed maintained TS test, not API/application suite |
| SOURCE MANIFESTS | before-manifest-verify / after-manifest-verify | Exact scoped matches, exit 0 | Bytes and identity only; not qualification |
| DIFF HYGIENE | diff-check | exit 0 | No whitespace errors |
| NATIVE / PROVIDER ACCEPTANCE | NOT RUN | No claim | No SQLite, actor, real provider/R2 or retained Node26 invocation |

Workspace Node tooling was v22.23.5. Retained Node26 headers were used only as compile input, not as a runtime. No application/Guardian executable was launched; the pure C harness runs calculations and intentionally invalid/test-only authority fixtures. Mocked terminal/release callbacks are never evidence of real provider acceptance.

## Required ten regressions
| # | Requirement | Actual evidence |
|---|---|---|
| 1 | All-ten-category ceilings retained | Pure A422 output memcmp against every external category; actual A403 predicate accepts it without mutation |
| 2 | Future ceilings do not create bootstrap holds | Entire ledger memcmp before/after quantity validation; actual predicate has no issuer/effect calls |
| 3 | Existing bootstrap objects/dimensions preserved | Unchanged allocator SHA; strict actual-source zero-vector/three-category assignments, journal size formula and five-hold-before-four-effects ordering |
| 4 | Ceiling alone cannot allocate later | All ten real R39 reserve attempts without metadata intent refuse atomically in the model |
| 5 | Later producers need own hold before effects | All ten model categories issue one exact 68-unit object hold only after intent; actual file/temp, SHM and Source-control reserve→intent→effect source assertions retained |
| 6 | Insufficient ceilings refuse | Every nonzero bootstrap-required byte/inode/entry dimension tested one below the requirement in A422 and the actual A403 predicate |
| 7 | Missing bootstrap metadata refuses | CleanupJournal and Scratch metadata independently zeroed: both pure predicates reject |
| 8 | Overflow/malformed inputs refuse | Each category UINT64_MAX byte+metadata overflow, null inputs, malformed provider string and existing dimension-overflow assertions |
| 9 | Authentication/expiry preserved | Real pure provider-reserve function rejects a counted rejecting verifier, missing verifier, expired body and malformed shape; production authentication/readiness/physical functions byte-identical |
| 10 | Quarantine/failure preserved | All ten holds remain charged after quarantine and cannot be destroyed; actual A403 failure still calls the byte-identical quarantine function; relevant lifecycle regressions pass |

These are mixed pure/static proofs of the bounded correction. They do not certify every physical producer's complete implementation, whole-engine admission, or real bootstrap/native/provider acceptance.

## Initial failures preserved and classified
1. **Evidence Failure / CONFIRMED:** initial evidence wrapper attempted to save its receipt over before-manifest.json. Exclusive creation refused. The manifest/stdout/stderr remain untouched; original subprocess exit code is explicitly unrecorded. Wrapper receipts now use .receipt.json. Maintained verification of the existing manifest returned exit 0. No manifest recreation or application repair was performed.
2. **Test Defect / CONFIRMED:** first static run passed 18 and failed the new assignment-list assertion, because it counted the required[10] array declaration as a category write. The new assertion was corrected to scan after the declaration and still compare the complete assignment list exactly. No production code was changed for this retry. Final affected suite passed 19/19. Both raw runs and full source-input hashes are included.
The Node MODULE_TYPELESS_PACKAGE_JSON warning is retained; no prohibited package/config change was made to suppress it.
The exact first failed test source is included in `first-failure-inputs/`. Its bytes were independently matched to the input SHA-256 in the first failed run receipt; the live source was not restored or changed to obtain it.

## Remaining blockers and unit status
- **F02 remains unresolved:** marker_present/engine_clear39 and startup/recovery semantics unchanged. Accepted absence/recovery evidence binding is still required.
- **F03 remains unresolved:** complete A10/A20/A21 original records are not reconstructed. Operational Guard Oracle remains unaccepted; LOCKSTEP-U2-R3 and whole-engine resource work remain OPEN.
- **F05 remains unresolved:** no TSEJ, two-phase provider protocol, new record meaning or bypass of RESERVED was introduced. Durable post-release settlement and real provider/terminal authority remain unproved.
- **F04 preserved:** historical checkpoint correction/provenance and Git history unchanged.
- **R4 is not closed. U2 is OPEN. U3/U4 are inactive.** Admission CLOSED; native materialization REFUSED; capacity NOT_RESERVED; accounting incomplete.
- **Development publication BLOCKED.** No staging/commit/push/Actions, no production database/migration/deployment/API restart, no Main promotion, and no remote write.

## Reproduction and package verification
Every actual command, exit code, full source binding and raw stdout/stderr is retained in *.receipt.json / *.stdout / *.stderr. compile receipts identify the exact final generated source-bindings.h path; its inventory/header are included. No compiled production actor was executed.
Rebuild the static inventory with the included maintained allocation-inventory script and a fresh ignored output directory, then use the recorded compiler arguments against that new header. Absolute paths in receipts identify the original local execution context, not portable runtime authority.
SHA256SUMS and SHA256SUMS.json bind package contents except themselves. ZIP CRC and every manifest entry are independently checked after creation; delivery.json reports the ZIP's external SHA-256 and exact byte size.
