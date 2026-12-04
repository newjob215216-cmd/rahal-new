# U2 maintained-source runtime pin reconciliation

## Result and limits

Completed the Owner-authorized source-only correction. No gate is claimed closed.
All 70 prior executable-reference records were individually classified. One
record contains two distinct digest literals: **70 records / 71 literal occurrences**.
The support inventory contains **48 records / 48 literal occurrences**.

**24 existing files changed, exclusively by 26 executable and 10 support
literal corrections. Three files added:** the Owner decision record, pure
regression guard and its existing-tooling-discovery adapter. No comparison,
operator, import, SQL, lock, resource, loader, mapping or COW logic was changed.
`literal-only-change-proof.json` proves every other byte of all 24 files identical.

## Exact identities and baseline

* Node v26.13.0 Linux x64 SHA-256: `0adde40d1b7dfa57c8bc83cbc319758c3ec6ebba21363bb2fa752ea6b267ad1b`.
* GCC 12.2 support SHA-256: `39ee6c3b4cc4ad39b797c561df097360dd4e45b6dfb78fe252910710b810e621`.
* Exact support path: `/nix/store/55byk2fn6548ni8ibgd2dyzpmk4z180w-gcc-12.2.0-lib/lib/libatomic.so.1`.
* SQLite 3.54.0 Source ID: `2026-10-09 15:46:58 be8d059e9a49089ab2dce5ed26dd87aaf598fdc5fbe0b107c0dd758464bcd5e3`.
* Branch: `chore/dev-workspace-auth-hardening`.
* HEAD: `965c5c3d323e53bf4c3f5e74ef2c9e568ad49ef5`; parent: `93d4bd30a5da765a8ca7fa7f8beeae4d4613c056`.
* HEAD tree: `efeff615638cac32668da2efbbe711ac50005cb7`.
* Index SHA-256, unchanged: `0a8190b8283c14aee0e6665dd8373bae0e39ce3180f095de82a3689726161260`.
* Before source manifest SHA-256: `6dbb5e7e97b7b341cd38ff061c731b84318ccbd159d40fe3c627aa1300a1501c`.
* Final source manifest SHA-256: `e59c178deb80ee3aefddc7206942e92a522c1dd41a99d5fa05eab1a089f9b47e`.
* Baseline contains 4,784 entries and exactly equals the prior Development
  publication source baseline. After: 4,787 entries; 4,760 originals unchanged.
* HEAD tree is still the committed baseline, **not** a claim the working tree
  is clean. The 24 edits and three additions are uncommitted and unstaged.

## Full reference classification

`70-reference-classification.md/.csv/.json` contains every original path,
line, text, category, reason and disposition. Categories:

* Active build or packaging input: 14 records.
* Regression test expectation: 12 records.
* Active production/runtime enforcement: 28 records.
* Historical evidence or receipt: 8 records.
* Active CI inventory: 1 records.
* Quoted authority instruction: 6 records.
* Documentation or explanatory record: 1 records.

Actions: 26 executable-literal corrections, 29 already-canonical active records
retained, 15 historical/quoted/explanatory records preserved. Support: ten
corrections, 28 canonical active records retained, ten historical/quoted records
preserved. The complete support table and JSON retain both values in its
two-literal forensic tuple.

In particular, `package-a422.py` compares an old before-image with the original
A422 transformation **in memory**. Its `oldPin`/`newPin` are historical forensic
assertions, not current executable approvals or a live-file rewrite. They are
preserved. `package-a421.py` quotes the former authority conflict.
`build-a418.py` retains its A421-specific `directiveSHA256` report field while
its two actual artifact checks were already canonical. README A33's historical
quotation and the earlier Owner correction record are also preserved.

## Focused verification

* Twelve new pure regression cases passed; all 53 maintained consumer files
  are covered, including already-canonical tooling.
* The same twelve cases also passed through the newly connected **existing**
  `scripts/ci` unittest discovery entry point. This is 12 distinct cases, not
  24. No workflow, Actions definition or dispatcher was changed or invoked.
* Negative controls alter source strings **only in memory**: rotated, unrelated,
  archive-instead-of-executable, empty and invalid fingerprints; removed Store
  and Guardian checks; inverted tracer comparison; new unreviewed consumers;
  edited historical exemptions. No target module is imported or executed.
* TypeScript syntactic/semantic diagnostics passed for all twelve affected
  TypeScript roots. Compiler options/global diagnostics were empty. The same
  compiler context on virtual before-images also had zero diagnostics.
  This is not a whole-application typecheck or native compilation.
* Three affected JavaScript build-source files parsed without diagnostics.
  The single build file with an indentation-only follow-up was parsed again
  against final bytes; unchanged TypeScript roots were not rechecked.
* Eight changed/new Python source files parsed without execution.
* `git diff --check` passed. Added-file whitespace was separately checked.
* Complete unified diff, exact before-images, after-source files, and per-file
  before/after SHA-256 values accompany this report.

The first packaging preservation check correctly rejected two unintended
indentation spaces in `inspectionBuildA24.node.mjs`. They were removed.
This was a **packaging/source-preservation failure**, not a native test or
qualification result. Its exact script, raw failure and intermediate
`after-*` snapshots are retained; **`final-*` snapshots bind delivery**.
The final pure discovery run passed all twelve cases again. There remain only
12 distinct test cases, not 36. No earlier successful application batch ran.

The ordinary Node 22 process used **only** the TypeScript compiler API. The
approved U2 Node executable was **not launched**. No Store, Guardian, Owner,
Worker, production actor, native build, SQLite lifecycle or qualification was
run. Existing workflows were not started, stopped or restarted. No hosted CI,
remote operation, commit, push, merge, deployment or production data access ran.

## Preservation

All existing changes are limited to the 36 authorized literal corrections.
All 4,760 other original source entries, original quoted decisions, historical
reports, approvals, signed manifests, archive checksums, scripts, Health V9/V2,
Task #8 and admission logic remain byte/mode identical within the captured
4,784-entry baseline. Two C sources changed only their executable literal;
neither was compiled. Mapping fixture source changed only its runtime identity
assertion; no mapping rule changed.

The previous read-only report ZIP retains SHA-256
`17427c53a670ec7ee458c2ccc023a9bc18e8e066e1c25779c702cce36ee37ba7`.
`prior-archive-preservation.json` separately compares archived members with
the retained loose evidence. Historical artifacts were read, not regenerated.
No historical receipt is overwritten or reclassified as a new qualification.

Refs, full recorded commit graph, index bytes/entries/flags, staged diff and all
eight canonical skill mirrors match their before-images. The staged diff is
empty. No Git-internal workaround, alternate index or branch change was used.

## Remaining native build and CI prerequisites

| Item | Exact source/evidence boundary | Remaining requirement |
|---|---|---|
| Native CI executor | `scripts/ci/run.py:203-207` | Unconditional native component refusal remains intact. Pin agreement does not provide an executor or acceptance wiring. |
| Current-input native artifacts | `inspectionGuardianA27.node.c`, `runtimeTraceA28.node.c`, build/loader manifests and `inspectionPins.node.ts` artifact fields | No native artifacts were rebuilt. A separately authorized current-input build must regenerate and verify all affected artifact/source bindings; old receipts are not new-source evidence. Artifact digest fields were not guessed. |
| Legacy builder reporting | `scripts/p212/build-a422.py:116-120` | The pre-existing unconditional `APPROVED_ARTIFACTS_NOT_FOUND_IN_RETAINED_APPROVED_LOCATIONS` receipt label remains unchanged under this literal-only correction. It must be reviewed before a future current-input build; it is not a new verified observation. No receipt was emitted here. |
| Approved CI build inputs | `scripts/ci/commands.json` native inventory and approved retained artifact provenance | Same approved Node/support/SQLite identities are now declared. Authenticated distribution, complete native SDK/toolchain/DSO inputs and authorized CI wiring still require evidence. |
| Actual loaded runtime/support | Prior retained runtime evidence; exact support backing-object boundary | No new ELF/DSO load, support backing identity, N-API, ABI or SQLite version qualification occurred. Command-scoped support use remains required; no global setting was changed. |
| Independent acceptance gates | A22, provider reservation, mapping/device identity, COW/kernel, operational Guard authority | Unchanged; no missing evidence or approval is inferred from source checks. |

These are explicit residual dependencies, not new implementation authority or
proposals to run tests/builds. Original failed receipts and CI classifications
remain historical evidence; the earlier native CI refusal was policy refusal,
not an executed native identity failure.

## Gate state and stop

**R3/R4/R5/U2 OPEN. U3/U4 NOT ACTIVATED. Admission CLOSED.
Native materialization REFUSED. Capacity NOT_RESERVED. Accounting incomplete.**

Stopped at the source reconciliation package as directed. Nothing was published.

## Exact changed-file inventory

| Path | State | Before SHA-256 | After SHA-256 |
|---|---|---|---|
|`artifacts/rahal/lib/rawEvidence/persistence/buildA28.node.mjs`|MODIFIED|`4e3a0228bcaf24df453155859fa0eccd98b20f97805f93f66545870f14324c34`|`6304d5187acefe1cfb3b636c3b85357e3cc0948abdd3ffa7644e051d917da107`|
|`artifacts/rahal/lib/rawEvidence/persistence/buildA29.node.mjs`|MODIFIED|`9c704ecf4712ef29d72c2fc1ce5333e27d1f849c816a46c1a295c2666ed5cef5`|`f0aa1e99dfe88bb1fb282f411b573b7d3735e7e577ee4e9df6d34466d0b67079`|
|`artifacts/rahal/lib/rawEvidence/persistence/focusedA30.node.py`|MODIFIED|`4833b568ff216ee7206b5a3f7b65d9889dfb64e7424a5c5448029b22429d43fa`|`d7f1125f13d435fc257ab4f07d24d7be948c2a0a3bdb6d41b24323c206e7a534`|
|`artifacts/rahal/lib/rawEvidence/persistence/inspectionActualA26.node.ts`|MODIFIED|`514917d0679af0ab99b4026f3595e46665ac94d95dd217f8e2510dcc68c2eaef`|`a32f83d0a6e16e38e6b016ddbf2103857bc61a263c484045031d9670a87019a6`|
|`artifacts/rahal/lib/rawEvidence/persistence/inspectionActualA27.node.ts`|MODIFIED|`eb0b8661a12df7ebcc20806c36381e981c947c3723d1b58afb7ada5ccf155d1b`|`2e0708887141a713dd57a63868b78b230ee4bdd3e2d8f8ab690958b5cb42b61d`|
|`artifacts/rahal/lib/rawEvidence/persistence/inspectionBuildA24.node.mjs`|MODIFIED|`511b4a3749dac08446ec305a8ecc605d1f6d132c048afbc6a079bd13091825d4`|`203022b1c449259116639ccf2af18a55e17ec2623804864c72489ee3467281c2`|
|`artifacts/rahal/lib/rawEvidence/persistence/inspectionFocusedA24.node.ts`|MODIFIED|`fb4bc7cb9ffeb2934266b41165058936b38ed12a079ab63e9eab0a5cc62393b3`|`f70b395f9ffda24a7804aa7ff20a79e08a0032fa1190cd6cd967d66853b2c0cf`|
|`artifacts/rahal/lib/rawEvidence/persistence/inspectionFocusedA25.node.ts`|MODIFIED|`67dcadf60f9a8589bba9cc737892d234baa95969b35242d551769bf0f356b913`|`4f35cb131f61f53e518842317f17daac01dc25db02db74a848a729c86406a20c`|
|`artifacts/rahal/lib/rawEvidence/persistence/inspectionGuardianA27.node.c`|MODIFIED|`2a1fd5d88422e38b7bffd0375a6f08e2b1d30ab83f8608c643b6ad491700132c`|`22e428ab7c6d0359dafa09ca9720d136363a608cc3f69dc3f08e7f0fc91d9866`|
|`artifacts/rahal/lib/rawEvidence/persistence/inspectionMappingA25.node.ts`|MODIFIED|`b56e07d6bcde8219ec32d199c0f851399cf99caab00471db1a54997daea4b401`|`83f48ff73ffb1da5b4f8433b938ee143c8d2b173c5a6a1dedca3660b44c3e625`|
|`artifacts/rahal/lib/rawEvidence/persistence/inspectionPins.node.ts`|MODIFIED|`23f86be1525f2e9a9332d65969e1f9e81c164176284f0e8554b92c2dce08acd7`|`d6341399064f3ecf178c7d79f13d8fd77c856638b5437f10da09f8bb5f257500`|
|`artifacts/rahal/lib/rawEvidence/persistence/inspectionRunA26.node.py`|MODIFIED|`ab043c58fc56c50510643d45f1c0b1e9fd347412d3ca5f0515d5ec7b8a3e91d4`|`13568f4d78a4c97efdbd42e1070e68e3ede314aef8c5c565081acc3b91d3fb5f`|
|`artifacts/rahal/lib/rawEvidence/persistence/inspectionRunA27.node.py`|MODIFIED|`115452c0686e8c0027f9017ebdb9229a3aad82251738c6e8eef3f8f1d0cbbfcd`|`6839bee48da7237567d6a1122ee6f32a37ca07f6f3b2ae003c86363426c7c732`|
|`artifacts/rahal/lib/rawEvidence/persistence/inspectionSourceA25.node.ts`|MODIFIED|`028a834e63820512806f05778bf25b41dd4a6423a7a3038d9d5337536584ce11`|`dfa45760189707867c5c3549af55356ed3dffd20278ee545d7cd4b63ff315960`|
|`artifacts/rahal/lib/rawEvidence/persistence/inspectionSupervisor.node.ts`|MODIFIED|`d1f02a38bf38d520ebeb6acc7c687dfa00353d4e7ff14b44c5c7f5465322f96c`|`f9be84427daaf8ff0b6aee2792dbad8d3a2f7b2815e5c8eb68985af2d3571c7d`|
|`artifacts/rahal/lib/rawEvidence/persistence/qualification.node.test.ts`|MODIFIED|`e1f3eda77c741dec3ef994d60f8fc96c0e6b2c36eb01aacb9881fd7ba38525fe`|`bd2727f0a3186160effeccbf11e6ef17d8e0f9af6b470b67524abdaf60093642`|
|`artifacts/rahal/lib/rawEvidence/persistence/runtimeClosureA28.node.ts`|MODIFIED|`9208658cd47b22a0ea8e795ed0b23f07d9404e32d13e4e5c2ae3b785f7d4b93e`|`ae2ce7d5733c6ac1f9d2e9f23fa8dab1ff4bb84daf02e8d3fecd9475ba72bdb6`|
|`artifacts/rahal/lib/rawEvidence/persistence/runtimeScopeA30.node.py`|MODIFIED|`c2b71ead37114dba2e115106cba96c5e1ee07fa366ba56294557eacbf5a794c0`|`0e409c54328d155197ac0965db7aaac5bdd6a9c90c4ee465a1d6603390ccab99`|
|`artifacts/rahal/lib/rawEvidence/persistence/runtimeTraceA28.node.c`|MODIFIED|`c94bcc31bc0beb36b101043a2d204f57f8aabfc7fd71faa7c7e53f567e9908e3`|`734abc6a63858d18623c36e4539e922ef8898b2e6badf26dacdf5622e2ab26ec`|
|`artifacts/rahal/lib/rawEvidence/persistence/scratchCleanupA30.node.py`|MODIFIED|`8ce700a25e95ad9deeedf3ffe6926cef6558e84cbebcb55661df12331c7f1aee`|`06ef2df82df2a56e78ec26d85a97e69562ae5cacf76926abbb3b60e3f0a4d694`|
|`artifacts/rahal/lib/rawEvidence/persistence/sqlite.node.test.ts`|MODIFIED|`ee18a7ab23c7f29eff44874d64be48b39c81f960d467bdae58392895865be16d`|`326a6d2636bc0d2d6d3ae975f415a5a8552c6d519c2f1e67c479908882b325d2`|
|`artifacts/rahal/lib/rawEvidence/persistence/sqlite.node.ts`|MODIFIED|`62168395677887dc721cf7e62fe8e150e107d167f7bd3874fb71ae02eba2cdc4`|`98d3343524ea4daa056b2d8776050367d9116e7d38d88038808dbe829b11c53c`|
|`scripts/ci/commands.json`|MODIFIED|`3fc939846c3f84b93bb89ab658ba73f7ddcc4982d0dc9158d58dba6801b8c175`|`16fc9d85bfd7312c15f1591c3fd2a08e4ed8851f7c6783a5b3c74823299ece71`|
|`scripts/p212/build-a422.py`|MODIFIED|`8e5a32acecc8199d8fdb950224f56c6d4ab8a2e70678eef37772df8d24bdc072`|`5b8b75f1af97eb5245e55c4b26fb97590dd4e35fd5ea96e321effcb6383cef95`|
|`docs/authority/u2-runtime-fingerprint-reconciliation-20261128.md`|ADDED|`ABSENT`|`8c7a55d3e7bdf723effa85ea06d55e2e58f4e1e3e627d163505f80ce5ce7a37b`|
|`scripts/ci/test_runtime_pins.py`|ADDED|`ABSENT`|`1828c5d208ba03e827e82e7590ef8a12ec82d0de71984bdac07a1fd2229492a6`|
|`scripts/p212/runtime-pins.test.py`|ADDED|`ABSENT`|`fde701f460a95f186e51fbc596cc8ff4364104218a5890cd3437f76144b9817b`|
