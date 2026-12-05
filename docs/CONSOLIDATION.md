# Consolidation scope and preservation

## Controlling authority

The latest Owner correction **“Revise Task #26”** controls this assignment.
Its complete supplied source has SHA-256
`0f12a733b208951894b4e7d6efb4ac86ec0c9b93cbecd920b630a56503281584`.
It supersedes older broad application-completion, direct-Main and
production-readiness expectations for this consolidation, not protected product
semantics. No older report, proposal or passing build extends this authority.

| Requirement | Authority | Permitted operation / boundary |
|---|---|---|
| Preserve both complete exported projects | Correction required work 1, 8 | Minimal compatibility edits; no flattening, deletion or replacement source |
| Companion UI + Development API | Required work 2–6 | Existing transport/contracts only; no invented endpoints or successful responses |
| Preserve Health/P2.12 | Required work 7 | No semantic/gate changes or qualification |
| Basic development baseline | Required work 9–10 | Scoped installs, builds and smoke checks, not a full testing campaign |
| Isolated work; GitHub-only delivery | Current assignment execution boundary; correction Git rules | Push only `integration/unified-app`; unmerged PR to `integration/complete-source`; no original-project merge |

## Source and runtime identity

- Working repository: `https://github.com/newjob215216-cmd/rahal-new`.
- Working branch: `integration/unified-app`.
- Both live integration refs were rechecked at
  `998f45b2c26f1ebc328793bdc17794b533c5adb1` before cloning.
- Actual command directory:
  `/home/runner/workspace/consolidated-rahal`.
- The platform assigned an isolated task copy, not an original-runtime
  worktree. Runtime identity:
  `e0469e2b-4c13-4b94-ac4c-3e1f92019150:pgd6474z`, distinct from protected
  original `e0469e2b-4c13-4b94-ac4c-3e1f92019150`.
  The inherited clean checkout also had task-copy `main-repl` and
  `subrepl-shared` remotes. Replit's task documentation states background tasks
  run in isolated copies; it does not document the identity-suffix format.
- That inherited checkout still pointed to the old `rahal` repository at
  `ebb02547b711f38f827d9d4b3d219adad399765e`, tree
  `24ebf1f517fbd998bf83204041fc4a97ffab5f27`.
  Its staged, unstaged and untracked inventories were empty at preflight;
  its observed index SHA-256 was
  `49e7cf5503d09919b8f4bedfcef561ceaf9b6dcc7f5475eff78a3a4f35ea8ec9`.
  It was not used as consolidated source or reset/overwritten.
- A fresh clone was made only after isolation and remote refs were established.
  No original Companion workspace was accessed or changed.

## Preserved source inventory

Baseline ancestry and exact subtree identity were verified before effects:

| Export | Ancestor commit | Baseline subtree | Tracked paths |
|---|---|---|---:|
| Development | `6dd1c8626d43bebb8e88803a99409393aff19def` | `8bc55c0903a8e1f6301d1c0177ddeca7a9764771` | 103,091 |
| Companion | `9dcc356295e8f3facba15a8aaf9c834272c9949b` | `ec38cfa7a347591df592bf1db84be1e6b981a0b9` | 2,732 |

These are baseline Git-path counts, not a claim about original external
archives. All existing paths are retained. Only the six specifically listed
source compatibility files below change inside the exports.

Preserved areas include:

- Both full mobile/frontends, contexts, internal services, hooks, navigation,
  localization and media/assets; the Development Control Center and alternate
  Companion API remain as source, but are not the selected pair to run.
- Both API implementations, middleware, auth, provider adapters, API contracts,
  generated clients/validators, database interfaces, schema and migrations.
- Both package/workspace definitions and lockfiles, the existing codegen
  Zod-3 repair step and valid independent Zod/build-tool policies.
- Checked-in Android/iOS/config-plugin source and all prebuild refusal guards.
- Existing tests, unfinished code, documentation, `clean-export/`, historical
  project structure, evidence snapshots and tracked build snapshots.
- Health V9, Health V2, Root Settlement, P2.12 persistence/admission/refusal
  code and evidence, with **no changes** to those protected implementations.
- Both `CURRENT_WORKSPACE_MANIFEST.sha256`, original `SOURCE_MANIFEST.sha256`,
  export/import reports, inventories and exclusion/separate-evidence lists.
  Historical manifests describe their own snapshots, not the edited descendant,
  and are not rewritten.

In particular, Development's
`CURRENT_WORKSPACE_EXPORT_EVIDENCE/SEPARATE_EVIDENCE.json`,
`EXCLUSIONS-*.jsonl.gz` and archive audit remain intact. Large/excluded evidence
was not uploaded or reconstructed. This repository does **not** establish
remote archival completeness for those separately retained originals.

## Demonstrated conflicts and minimal corrections

| Blocker | Correction | Files inside original exports |
|---|---|---|
| Same workspace/package names with distinct version policies make a flattened recursive workspace ambiguous | Keep independent installs and add root command-only orchestration; no renames, dependency-major unification or root workspace | None |
| Companion development resolution preferred a stale workspace domain over an explicit backend URL | Explicit API URL wins; legacy domain fallback remains only when URL absent; invalid explicit URL fails rather than falling back | `motorcycle-competition/artifacts/rahal/lib/runtimeConfig.ts`, adjacent `.test.ts` |
| Clean Companion location-fork build imported undeclared `expo-modules-core` | Declare exact existing Expo-compatible `57.0.18` | `motorcycle-competition/lib/expo-location/package.json`, `motorcycle-competition/pnpm-lock.yaml` |
| Location production-source build inherited a Jest ambient-types requirement, but no test types are used in its included source | Override ambient `types` to `[]`, leaving explicit module types intact | `motorcycle-competition/lib/expo-location/tsconfig.json` |
| Existing API build overwrote tracked exported `dist/` evidence | Add opt-in development output directory; default standalone behavior remains; launcher runs the new output | `rahal-development/artifacts/api-server/build.mjs` |
| Old frontend launch command overwrote API settings with original platform domains; module build could watch forever | Explicit root command with per-workspace cwd, filtered development environment, non-watching compilation, missing-config errors | None |

No package-version inventory entries were added or removed by the lock update.
pnpm also normalized peer snapshots: 44 old snapshots removed, 32 new snapshots
added, with the existing TypeScript 6 peer variant selected for location tooling
and Orval. Root TypeScript 5.9 and frontend TypeScript 6 declarations remain
separate; no generator was run and no generated API output was replaced.
The install, location build and frontend export were checked after this update.
Peer warnings for optional/native/lint tooling remain documented, not upgraded.

New root documentation, scripts, package shortcuts and output-ignore rules are
supporting coexistence changes, not a third application.

## Existing connection and limits

The Companion layout already calls `setBaseUrl(runtimeConfig.apiBaseUrl)` and
supplies `getToken()` through `setAuthTokenGetter`. Its generated services and
manual `customFetch` callers use `/api/...`. The Development app mounts its real
router under `/api` and verifies identity with existing Clerk middleware and
route authorization. No new endpoint, fake response, auth migration, shared
database import into the frontend or server-side behavior was introduced.

The two OpenAPI files contain 163 Companion method/path pairs and 178
Development pairs; no Companion pair is absent from the Development spec.
**Path presence is not behavioral compatibility.** The Development spec adds
consent, deletion-lifecycle and motorcycle-components interfaces and contains
stricter existing mutation/authority requirements. Specs and generated clients
remain independently owned; do not regenerate one from the other wholesale.

Basic existing liveness transport was exercised through the actual full app.
Bootstrap/username/garage/catalog and other existing services now address the
selected backend origin, but successful authenticated/database-backed workflows
were not established here. Health results, native readiness and evidence
authority are not inferred from this connection.

## Remaining disconnected or unfinished behavior

This is an inventory for Owner testing and later decisions, not an expansion
of this assignment:

1. **Account deletion is incompatible.** Companion `app/account.tsx` calls
   legacy `DELETE /api/account`, expects the old success, then calls
   `user.delete()`. Development explicitly disables that legacy cascade (409)
   and requires its confirmed `/api/account/deletion` lifecycle and disclosure.
   The old UI also clears device-local state before calling the server.
   **Do not test account deletion with valuable local data.** Do not bridge it
   by pretending success or calling the lifecycle without its required consent.
   No consent/retention UI was invented here.
2. **Stricter mutations need workflow-specific review.** Garage revisions,
   destructive motorcycle/history operations, mileage authority, canonical
   History/replay and ride persistence have Development-side differences.
   They retain their real refusals; no metadata, evidence or successful
   persistence is fabricated to make the older UI pass.
3. **New Development-only interfaces have no matching Companion UI.**
   Account-deletion recovery/export, smart-scanner consent/upload and
   motorcycle component lifecycle routes were not implemented in the frontend.
4. **Authenticated operation needs real development setup.** The same test
   Clerk tenant, allowed browser/native origins, a correctly prepared local
   Development database and migration readiness are prerequisites.
   No user was provisioned, real sign-in attempted or database migrated.
5. **Optional external features remain configuration-dependent.** Storage,
   maps/navigation, AI/voice/media, workshops/passports/sales and billing
   retain existing implementations and their missing-config/error behavior.
   No provider, R2, live database, subscription or payment operations were run.
6. **Native apps and historical diagnostics remain unqualified.**
   Existing Android/iOS inputs and alternate apps are preserved; no device,
   emulator, native-prebuild, broad type/test/security or historical-evidence
   completion campaign was undertaken.

U2 remains **OPEN**, U3/U4 **inactive**. Existing native materialization refusal
and admission/capacity restrictions remain intact. Nothing here establishes
provider authority, a qualified runtime or production readiness.
