# RAHAL GitHub Actions preparation — technical delivery

## Result
Five workflows and shared CI tooling were prepared, not activated. No source
acceptance, runtime qualification or unit closure occurred. U1 CLOSED, U2 OPEN,
U3/U4 NOT ACTIVATED. The manual U2 workflow is explicitly readiness-only and
fails with actual prerequisite gaps, rather than executing an incomplete old
runner or substituting the ordinary Node runtime. A complete runnable U2
acceptance workflow remains blocked.

## Exact design and verified inventory
`docs/engineering/CONTINUOUS_TESTING.md` contains the complete design, command
inventory, environments, isolation, costs, exclusions and activation procedure.
`verified-package-script-inventory.json` records actual current package scripts.
`scripts/ci/commands.json` binds the runnable supported commands and historical
native inventory. Root/package dependencies, lockfiles and runtime configuration
were not changed. All six canonical skills are byte-identical to entry; six
exact generated mirrors were added under the explicitly superseding directive.

## Local verification actually executed
- Canonical mirror check: six exact matches.
- YAML 2.9.0 parsing/custom configuration validation: five workflows, two
  composite actions, thirty command references and existing package-script test
  input paths. This is not GitHub execution or a full actionlint schema check.
- CI tooling regression: seventeen tests passed, including database URL refusal,
  exact mirror drift failure, local-application-execution refusal and original
  nonzero-exit preservation without retry. The intentional recorder fixture
  exit 7 is a tooling assertion, not an application failure.
- All four Python tooling modules syntax-parsed.
- Existing manifest utility/evidence collector: actual source-manifest create,
  verify and sanitized export passed using ordinary Node/pnpm identity. No
  application command was executed by this check.
- `git diff --check` plus all twenty new-file whitespace checks passed.
- Entry/ending branch, HEAD, tree and index hashes match; all existing tracked
  source outside the small Copilot instruction correction has zero diff.

## Remote evidence
Read-only authenticated GitHub calls showed zero workflows and zero runs;
matching remote branch remained at the historical tip recorded in the design.
Official third-party Action v4 refs were resolved to immutable commits; the pnpm
annotated tag was dereferenced; each exact action manifest was inspected. These
receipts do not claim a full audit of bundled third-party code. No workflow was
dispatched, no settings changed, and no commit/push was performed.

## Remaining blockers and limits
- U2 source incomplete; exact approved executable/support/native inputs absent
  on fresh hosted runners; incomplete current acceptance entry point; unresolved
  kernel/provider/mapping trust and Replit-only execution boundary.
- PostgreSQL image is existing major 16, not a newly invented exact patch. Its
  mutable image tag is explicitly documented as a reproducibility limitation.
- No repository-wide formatter exists; ordinary lint covers only the existing
  Expo-location lint command. No checks or dependencies were invented to hide it.
- App tests, dependency installation, lint, full typecheck, generated API rebuild,
  PostgreSQL fixtures and native tests/builds were NOT run locally. Their first
  actual GitHub results may expose existing defects; none were changed here.
- Live/auth/provider/physical-device and protected lab qualification are excluded
  and documented. Scheduled supported regression is not full native coverage.
- No test-failure-triage skill was present. Seven-category initial classifications
  are provisional; raw redacted originals and initial exit codes are retained.
- Manual dispatch/schedules require default-branch workflow presence. No Main
  integration authorization is inferred. A development push would activate all
  three push workflows, with a combined 85-minute timeout ceiling.

## Cost and next operation
Standard Ubuntu-hosted compute at published $0.006/minute: at most approximately
$0.51 for the three push jobs, $0.36 per weekly regression, $0.03 per manual U2
readiness run, before included allowance/storage. These are timeout estimates,
not measurements or billing guarantees. No paid/larger runner/service enabled.
Review the exact diff/outgoing source history and obtain explicit activation and
Git authorization first. No automatic default-branch promotion or push is done.

## Package
Actual changed source, unchanged canonical/manifest inputs, full diff,
before-image/ABSENT records, hashes, raw new validation logs, inspected Action
manifests, package-script inventory, remote receipts, collector/source manifests
and preservation results. No live database, credentials, private records or
application build outputs were included.

## Final source review correction
Mirror verification now rejects extra canonical files as well as mirror drift, so an extra source skill cannot be silently omitted. The current 17-test receipt and final source inventory supersede the earlier 16-test intermediate receipts, which are retained as historical evidence. The final current-input source manifest and collector export were regenerated in a fresh unique output without rewriting prior snapshots.
