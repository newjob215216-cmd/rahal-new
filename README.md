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

## Developer handoff

Start with [DEVELOPER_HANDOFF.md](DEVELOPER_HANDOFF.md), then:

1. [Environment requirements](ENVIRONMENT_SETUP.md)
2. [Verified commands and startup prerequisites](STARTUP_GUIDE.md)
3. [Directory map and source classifications](SOURCE_INVENTORY.md)
4. [Known blockers and unverified functionality](REMAINING_WORK.md)
5. [Fresh handoff verification and exact evidence](docs/HANDOFF_VERIFICATION.md)

Handoff branch: `handoff/developer-ready`, based on
`integration/unified-app` at `9dc3d2528491836f2ec71f1d002fb62ec2042126`.
The handoff PR targets `integration/unified-app` and must remain unmerged.
Earlier consolidation documents below retain their historical delivery targets;
they do not authorize changes to those branches or either original workspace.

No new application was built. This is not a claim of complete workflows,
historical archival completeness, gate closure or production readiness.
Health V9 is unchanged; U2 remains OPEN and U3/U4 remain inactive.
