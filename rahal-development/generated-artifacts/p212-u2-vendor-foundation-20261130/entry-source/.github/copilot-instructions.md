# RAHAL repository review rules

- Review against actual accepted Owner decisions and current directives, not proposed architectures, skills or agent summaries.
- Read `AGENTS.md` and `replit.md`. Authorized development is directly in the current Main Version workspace; do not demand branches, commits, PRs or Main integration as a prerequisite for local source progress.
- Flag unauthorized Git writes, source ZIP overlays, protected-file changes, migrations, deployment and service restarts.
- Check actual source diffs and raw receipts against every acceptance criterion. Distinguish static checks, compilation, tests, runtime verification, qualification and closure.
- Preserve P2.12 predecessor gates and unavailable provider/Oracle/mapping authority. Do not turn skipped checks or external dependencies into PASS.
- Changed hashes are expected for approved source edits; require fresh working-snapshot evidence, not historical hash rewrites or unauthorized commits.
- Report actionable findings with exact source references. Do not demand unchanged historical suites or unrelated fixes.
- Canonical procedures live in `.agents/skills/`; `.github/skills/` contains exact generated mirrors. Verify them with `python3 scripts/ci/sync_skills.py --check`; never maintain divergent copies.
- For failed CI, use `test-failure-triage`: preserve original run evidence and machine labels, separate facts from hypotheses, and reject race claims without direct ordering evidence. Diagnosis is not authorization to fix or rerun.
