# RAHAL developer handoff

## Read this first

This is the existing consolidated source, not a replacement app. Run the
Companion frontend in `motorcycle-competition/artifacts/rahal` against the
Development API in `rahal-development/artifacts/api-server`. Both exported
workspaces and their alternate apps are retained. They have duplicate package
names and distinct dependency policies: install them separately, never flatten
them or introduce a root recursive workspace.

Repository: https://github.com/newjob215216-cmd/rahal-new

Delivery branch: `handoff/developer-ready`

PR base: `integration/unified-app`

Verified implementation base: `9dc3d2528491836f2ec71f1d002fb62ec2042126`

PR #1: https://github.com/newjob215216-cmd/rahal-new/pull/1 (open, unmerged at preflight).

The current Owner authorization, **Proceed with a bounded, isolated
developer-handoff task**, supersedes earlier branch/direct-Main instructions
only for this bounded handoff. The earlier **RAHAL — Developer Handoff
Preparation** remains applicable where not superseded. The completed read-only
PR review controls the compatibility investigation, not older success claims.

| Requirement | Authority | Allowed action / unresolved boundary |
|---|---|---|
| Verify relocated bundle and affected tooling | Latest authorization §1 | Focused isolated checks; not source smoke as startup proof |
| Repair demonstrated compatibility blockers only | Latest §1 | Minimal reversible non-behavioral repair; uncertain changes documented |
| New branch, preserve both exports | Latest §§2–3, earlier §§3–5 | No deletion, cosmetic moves, manifest rewriting, or dependency unification |
| Honest limitations | Latest §§4–5 | No production credentials, providers, migrations or readiness certification |
| GitHub-only delivery | Latest §6 | Only handoff branch; unmerged PR to implementation; no original-project merge |

## What changed in this handoff

One production-file compatibility repair was justified by a reproduced failure:
`rahal-development/artifacts/api-server/build.mjs` now creates a **relative,
generated `node_modules` symlink** only in opt-in development output, pointing
to `artifacts/api-server/node_modules`. Without it, importing the actual
relocated `index.mjs` failed with `ERR_MODULE_NOT_FOUND` for Google Cloud
Storage; the generated entry also statically imports AWS S3 packages.

No dependencies were added, hoisted to the workspace root, upgraded or removed.
Default standalone build behavior is unchanged. To reverse the repair, remove
the development-only symlink block and its `symlink` import; the demonstrated
relocation failure will return. Rebuilding deletes/recreates only the opted-in
development output, never tracked `dist/` evidence.

This link is **not deployable packaging**: it needs the owning API package and
its installed dependencies. Do not copy `.development-output/api` alone to a
server or claim it is self-contained. A production package must retain the
original package dependency hierarchy or have a separately reviewed packaging
strategy. This assignment did not alter deployment.

Root guides, output-ignore rules and test-only probes are the remaining changes.
All tests, native inputs, migrations, assets, alternate apps and historical
evidence stay in place. See [SOURCE_INVENTORY.md](SOURCE_INVENTORY.md).

## Six-file consolidation review summary

These are the six export-tree files changed by PR #1, not six new handoff
edits. Findings are carried from the completed independent read-only review,
with the two designated risks freshly checked here.

| File | Purpose and behavior | Current finding |
|---|---|---|
| `motorcycle-competition/artifacts/rahal/lib/runtimeConfig.ts` | Nonempty explicit development API origin wins over stale ambient domain; malformed explicit values refuse. Preview/production selection unchanged. | Intentional transport-selection change, not authentication or business compatibility. Focused tests pass. |
| Adjacent `runtimeConfig.test.ts` | Tests explicit origin precedence/refusal and existing selection behavior. | Test-only support; retained. |
| `motorcycle-competition/lib/expo-location/package.json` | Declares existing compatible `expo-modules-core` 57.0.18 used by source. | Independent location compilation/web export passed; no new Expo major. |
| `motorcycle-competition/lib/expo-location/tsconfig.json` | `types: []` removes automatic ambient test-type inclusion for source-only compilation; explicit imports remain typed. | Source build passed; does not establish Jest/native tests. |
| `motorcycle-competition/pnpm-lock.yaml` | Adds core edge and normalizes TypeScript peer contexts, including Orval, Expo, ts-jest and TypeDoc to a 6.0.3-labelled snapshot. | Actual runtime resolutions differ by consumer; see fresh tooling evidence. No blanket upgrades applied. |
| `rahal-development/artifacts/api-server/build.mjs` | Adds opt-in relocated output, preserving tracked historical `dist/`. | Reproduced external resolution failure; repaired narrowly as above. Original default mode retained. |

The review independently hashed all six remote files and matched the committed
receipt. This does **not** independently verify every historical preservation
claim. Fresh path/blob preservation comparisons for this handoff are recorded
in [HANDOFF_VERIFICATION](docs/HANDOFF_VERIFICATION.md).

## Continue development

- [STARTUP_GUIDE.md](STARTUP_GUIDE.md): exact commands and what they establish.
- [ENVIRONMENT_SETUP.md](ENVIRONMENT_SETUP.md): safe configuration and missing prerequisites.
- [SOURCE_INVENTORY.md](SOURCE_INVENTORY.md): source, native and evidence map.
- [REMAINING_WORK.md](REMAINING_WORK.md): blockers, exclusions and protected gates.

Health V9 and native qualification remain unchanged. **U2 OPEN; U3/U4 inactive.**
No provider authority, native materialization, reserved capacity, completed
accounting or closed engineering gate follows from these checks.
