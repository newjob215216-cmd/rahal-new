# Manifest budget refusal — retained, no source/tool changes

- Original inputs/commands/exit codes/raw logs: working-manifest.json and
  verify-manifest.json plus their stdout/stderr.
- create exit 3: `ERROR: Total source budget exceeded`.
- Subsequent verify exit 3: no manifest had been created. Verification should
  have been gated on successful creation; this invocation error is preserved.
- Confirmed cause: the canonical tool's documented 256 MiB aggregate source
  ceiling refused the unscoped repository scan. This is a safe tooling refusal,
  not an implementation test failure or source corruption.
- Classification: Configuration Failure / CONFIRMED for the unscoped invocation;
  Evidence Failure / CONFIRMED for attempting verification without a snapshot.
- Do not change the tool, exclusions or budget and do not retry the same scan.
- Authorized correction: create a fresh scoped manifest covering the maintained
  persistence directory, its source-binding generator, and both skill trees;
  verify only after creation succeeds. Broader preservation is independently
  checked against all 4,755 pre-edit source hashes and exact Git state.
- No new Owner permission is needed for this scope-limited evidence operation.
  No application, runtime, database, network, configuration or Git write follows.
