# Current RAHAL Development workspace export

## Authority and boundaries

The Owner's current migration directive authorizes a fresh sibling clone,
an exact current-workspace export into `rahal-development/`, one commit with
the requested message, and publication only to
`sync/rahal-development-current-2026-12-04` in
`https://github.com/newjob215216-cmd/rahal-new`.

The Owner additionally approved **Preserve oversized evidence separately**.
No external evidence-storage destination or upload authority was provided.
Separately preserved files remain at their original workspace paths; their
inventory is not a remote backup. The source workspace is never replaced by
an archive or by a previous clone. The repository is public.

| Requirement | Permitted operation | Limit |
|---|---|---|
| Current workspace export | Read original bytes; write only fresh sibling export | No original application/source/config/Git edits |
| Git publication | One ordinary commit and branch push in sibling clone | No force push; no existing branch updates |
| Large evidence | Record path, byte size and SHA-256, retain original | No unsupported external-upload claim |
| Protected product/native areas | Copy current bytes without executing or changing them | U2 remains OPEN; U3/U4 inactive |

## Source and destination identity

- Actual source root: `/home/runner/workspace`.
- Original branch: `chore/dev-workspace-auth-hardening`.
- Original HEAD: `ebb02547b711f38f827d9d4b3d219adad399765e`.
- Original committed tree: `24ebf1f517fbd998bf83204041fc4a97ffab5f27`.
- Original index SHA-256: `49e7cf5503d09919b8f4bedfcef561ceaf9b6dcc7f5475eff78a3a4f35ea8ec9`.
- Original references digest: `e9a11fa829f71f0c792ef4c116f197ad6ace8c70c30015a5c82b296fba57d1e5`.
- Original staged/working diffs and nonignored untracked status: empty.
- Fresh sibling clone: `/home/runner/rahal-development-current-export`.
- Verified integration base: `8fed650ab1b41c67ac333ba6a88064f9b5d34208`.
- Existing Competition subtree: `ab84cfb88c1f3f0873d52b696857733a863870de`.

The snapshot commit is the commit containing this report. Its exact SHA and
authenticated post-push verification are reported separately after publication,
not inserted into this file in a self-referential extra commit.

## File-level results

| Measure | Count |
|---|---:|
| Original filesystem entries inventoried, excluding Git internals | 897,249 |
| Eligible current-workspace files included | 103,028 |
| Included current bytes, before Git compression/deduplication | 5,043,893,885 |
| New current-workspace paths relative to import | 98,117 |
| Changed current-workspace paths relative to import | 0 |
| Byte-identical current paths already imported | 4,911 |
| Old-only imported paths preserved | 2 |
| Separately retained evidence/fixture/quarantine entries | 138 |
| Separately retained bytes | 2,549,255,886 |
| Explicitly excluded entries | 794,083 |
| Explicitly excluded bytes | 9,381,464,220 |

All original entries have exactly one disposition. Ignore status alone is never
an exclusion reason. Native Android/iOS/prebuild directories absent from this
workspace were not invented or silently removed. Present native source inputs,
generated contracts, legitimate source declarations, configuration, assets,
tests, architecture documents and engineering receipts are retained.

`CURRENT_WORKSPACE_MANIFEST.sha256` is UTF-8 JSON Lines. Each record contains
`path`, `size` and `sha256` for one included original regular file, relative to
`rahal-development/`. Paths are JSON-escaped, including non-ASCII names.
It does not recursively include itself, this report, newly generated export
audit metadata, or inherited old-only import metadata.

Manifest SHA-256: **`2660134b0a57bc4d1ae3af11ec593251671d01d56e73ab84c5e448d57ecd07f1`**.

`CURRENT_WORKSPACE_EXPORT_EVIDENCE/CHANGED_NEW_OLD_ONLY.json` lists every new,
changed and old-only path. Final comparison uses NUL-delimited Git paths;
the preliminary audit's quoted-filename artifacts for two Unicode filenames
were corrected without modifying any source bytes.

## Required areas

These are pathname-based inventories, not runtime or qualification results.
Every listed file is bound by the manifest and checked against original bytes.

| Area | Matching current non-generated paths |
|---|---:|
| Health | 1,256 |
| P2.12 | 277 |
| Root Settlement | 5 |
| R39 | 1 |
| Tests, fixtures and qualification support | 1,872 |

Important concrete inputs include:

- `artifacts/rahal/lib/rawEvidence/persistence/rootSettlementCodec.node.ts`
- `artifacts/rahal/lib/rawEvidence/persistence/rootSettlementRecovery.node.ts`
- `docs/authority/ROOT_SETTLEMENT_DESIGN_ADDENDUM_v1.md`
- `scripts/p212/root-settlement.test.ts`
- `scripts/p212/remaining-r39-connections.test.c`
- Present Health source, frozen supporting materials, API/database/persistence
  source, provider abstractions, tests, fixtures, scripts and generated contracts.

Detailed coverage, asset/configuration counts and hidden-input accounting are
in `REQUIRED_AREA_COVERAGE.json` and `SOURCE_ROOT_INVENTORY.json`.

## Exclusions and separate preservation

Every excluded path, size, type and reason is recorded in independent,
losslessly compressed `EXCLUSIONS-*.jsonl.gz` inventory parts.
Excluded categories are installed dependencies/package stores, runtime/SDK
installations, disposable caches, PostgreSQL scratch data directories,
credential/private configuration paths, platform-managed agent/tool/state
files, and the platform asset-library URL index. Credential/database paths
were classified without opening them as databases or using their credentials.
Project-specific `.local/tasks` documents were not discarded with platform tools.

No historical evidence is labeled disposable merely because it is ignored.
Large historical evidence/output files **over 10 MiB** are recorded separately
to avoid adding large generated assets to ordinary Git history. The two known
historical evidence files exceeding GitHub's ordinary 100 MiB limit are among
these entries. The already imported probe archive remains unchanged.

`SEPARATE_EVIDENCE.json` contains each retained path, size, hash and reason.
Historical symlink entries record link-target bytes without dereferencing an
absolute build-source link into another worktree.

| Entries | Separate-preservation reason |
|---|---|
| 57 | large historical evidence/output (>10 MiB); Owner approved separate preservation; original retained, no external upload authorized |
| 34 | database-shaped historical fixture; preserve original without opening a database or exporting private payload |
| 6 | historical fixture/build symlink; retain original target without dereferencing into export |
| 5 | unresolved credential-like scanner finding; not asserted to be a real secret; original retained |
| 2 | nested archive contains an unresolved scanner finding; original retained separately |
| 34 | archive expansion/text scan limit prevented complete nested-content verification; original retained separately |

Files with unresolved credential-like findings were quarantined as **unverified**,
not asserted to contain genuine secrets. Archives whose expansion/text scan
could not be completed were retained separately rather than declared safe.
No source files were scrubbed, rewritten or replaced with historical copies.

## Verification and security evidence

- Original Git identity, branch, index, references, staged entries and diffs
  were compared before/after preparation. All 4,909 tracked file hashes match.
- Every included file was checked against its source hash and export hash.
- All inherited import paths are retained; no deletion is authorized.
- The original root and the entire Competition subtree are outside write scope.
- The pinned existing Gitleaks 8.26.0 scanner ran without project-secret
  environment variables. Its outputs contain metadata, not credential values.
- Current-source scan: 2,689 raw findings, zero unresolved after exact
  file/line/span-bound previous dispositions and narrow source-based review.
- Initial export scan: 34,819 raw findings. Integrity metadata, synthetic
  test literals, non-bearer record IDs, public code identifiers and redaction
  sentinels were reviewed; unresolved paths were removed only from the new
  candidate copy and separately recorded.
- An archive scan's initial 1 GiB expansion attempt stopped at its budget.
  A text-only bounded pass recorded remaining expansion limits. Original
  failure receipts remain preserved; these attempts are not PASS receipts.
- Nested archive text inputs were scanned separately. A detected limit or
  unresolved nested finding prevents that archive from entering the new export.
- Binary/encoded asset contents are not claimed to have exhaustive semantic
  secret verification. Scanner success is not proof of absence of every
  possible secret or of application correctness.

The audit metadata includes raw scanner findings, review dispositions, original
remote references, preservation results and failed-attempt logs.
No scanner policy, application source or existing tests were edited.
No source whitespace was normalized. Any `git diff --check` warnings from
copied historical bytes are recorded separately, not silently repaired.

The staged whitespace check returned **exit 2**, with 27,507,584 bytes of
diagnostic output. This is **not a passing whitespace check**. Exact source
and historical evidence bytes were preserved as instructed. The losslessly
compressed raw output and its checksum are attached in the export audit
directory. Before adding these final audit receipts, all 103,088 staged
Development blobs matched their exported bytes, and all 98,175 staged changes
were additions under `rahal-development/`; no inherited path was changed or
deleted.

## Publication checks

Before committing, verify stage scope is exclusively `rahal-development/`,
there are no deletions or changes to existing imported bytes, and staged Git
blobs exactly match the exported bytes. The sole commit message is:

`Sync complete current RAHAL Development workspace`

Push only `refs/heads/sync/rahal-development-current-2026-12-04`.
Independently compare the authenticated remote tip/tree with the local commit
and verify `main`, both import branches and `integration/full-app` retain
their captured identities. No merge or promotion is authorized.

## Explicit limitations

This is an export of eligible current files with explicit separate-retention
and exclusion inventories, **not a complete remote archival backup of the
17 GB raw workspace**. Separate-retention originals have not been uploaded
elsewhere. Any remaining evidence-storage work needs a destination and
specific upload authorization.

No application tests/builds/startup, Guardian/Owner/Inspector session, SQLite
open, provider/R2/live-database call, migration, deployment, hosted CI dispatch
or native qualification was run. No new runtime, acceptance, PASS, CLOSED or
production-readiness claim is made.
