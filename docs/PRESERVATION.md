# Candidate preservation receipt

Baseline: `998f45b2c26f1ebc328793bdc17794b533c5adb1`.

The staged candidate was compared with that baseline using NUL-delimited
`git ls-tree -rz` and `git ls-files -s -z`, comparing Git blob identities and
modes for **every** baseline path under both exported source trees.

- Baseline exported paths: **105,823**.
- Retained paths: **105,823**.
- Unchanged blobs and modes: **105,817**.
- Changed source-export files: **6**, exactly the allowlist below.
- Deleted paths: **0**.
- Mode changes: **0**.
- Protected code, historical manifests, excluded-evidence inventories, native
  inputs and tracked historical build output are outside the allowlist and
  therefore retained byte-for-byte in the candidate.

| Allowed path | Candidate SHA-256 |
|---|---|
| `motorcycle-competition/artifacts/rahal/lib/runtimeConfig.test.ts` | `d8d7c5c1086062bed16d6732f00724f90cc6e6dd4aa9dd79686a250743bacd9b` |
| `motorcycle-competition/artifacts/rahal/lib/runtimeConfig.ts` | `abb646e0c6bdedfc2f003a57eb11259a492d061c6637ba2563ad943b18e16c71` |
| `motorcycle-competition/lib/expo-location/package.json` | `78f28e4cdc05c835419683e65d229472db868031a37006c793cd4fd32ac6370f` |
| `motorcycle-competition/lib/expo-location/tsconfig.json` | `0b1ed4dd79fa3c2c1c3d2916e901c0753254ef3cb796fb546db8a2b9d65f1608` |
| `motorcycle-competition/pnpm-lock.yaml` | `686ef90a563f703ba1b5b1b491df1529f00bfff63118bdf8e72249a7f19ab4b1` |
| `rahal-development/artifacts/api-server/build.mjs` | `01a02ed318e8b6fbad07eecbc8f3ab68a4a0ee209ff5d1ce3bab19567aab2f80` |

The staged `git diff --check` also passed. New root orchestration,
documentation and development notes are additions outside the exports.
This receipt binds the committed candidate, not generated/unstaged local build
output or separately retained external historical evidence.
