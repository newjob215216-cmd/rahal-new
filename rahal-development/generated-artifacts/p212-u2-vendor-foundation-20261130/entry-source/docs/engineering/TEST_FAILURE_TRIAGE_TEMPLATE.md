# Test failure triage — <workflow> / <run> / attempt <n>

Name: `<commit12>-<workflow>-<run>-attempt-<n>.md` in a fresh ignored
engineering evidence directory. Never overwrite a historical report.

## Identity
- Repository / branch:
- Failed source commit / tree:
- Current investigation branch / HEAD / tree / index / working state:
- Workflow / run ID / run attempt / job / step:
- Measured toolchain and relevant non-secret environment:
- Original log / artifact IDs, local paths and SHA-256 references:
- Packet/report format: `rahal-triage-v1`

## Findings
Repeat for each failed or blocked command. Keep successful commands separate.

### <finding ID>
- Stable symptom fingerprint:
- Exact command (redact credential arguments, explicitly note redaction):
- Exit code / duration (UNKNOWN or NOT RUN when absent):
- Observed error/failure signature and exact original location:
- Original machine classification / provisional flag:
- Reviewed classification / confidence-disposition:
- Confirmed facts:
- Proven technical cause (NOT ESTABLISHED if unavailable):
- Provisional hypotheses:
- Missing evidence:
- Relevant source locations:
- Reproducibility (UNVERIFIED without actual authorized repetitions):
- Smallest next diagnostic:
- Owner authorization required before proceeding:

## Passed commands (not triaged)
- Original receipts and scoped results; no implication of gate closure.

## Duplicate symptoms
- Matching fingerprints / original source and run-specific references:
- A match is not proof of the same cause; do not merge away evidence.

## Disposition
- Read-only review / next action / authority boundary:
- No rerun, repair, Git write, acceptance or closure implied.
