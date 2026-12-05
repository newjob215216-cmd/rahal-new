# RAHAL consolidated development baseline

The existing **Motorcycle Companion frontend** lives in
`motorcycle-competition/artifacts/rahal`. The existing **Development backend**
lives in `rahal-development/artifacts/api-server`.

Both complete exported projects remain here, including their alternate apps,
tests, documentation, assets, native inputs, historical snapshots and export
evidence. They are **two independent pnpm workspaces**, not one recursively
merged workspace. Do not move packages or flatten their lockfiles.

- [Install, configure and run](docs/DEVELOPMENT.md)
- [Preserved components, compatibility changes and remaining work](docs/CONSOLIDATION.md)
- [Basic verification and limitations](docs/VERIFICATION.md)

No new application was built. This is not a claim of complete workflows,
historical archival completeness, gate closure or production readiness.
Health V9 is unchanged; U2 remains OPEN and U3/U4 remain inactive.
