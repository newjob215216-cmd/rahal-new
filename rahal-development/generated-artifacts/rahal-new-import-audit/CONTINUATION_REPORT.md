# RAHAL import review continuation

## Result

Reviewed all **559** previously unresolved import-snapshot findings.
**Zero remain unresolved within that exact finding set.**
This is a source-bound semantic review, not a new scanner run or a guarantee
that every possible secret or personal-data item has been detected.

The original scanner receipt remains exit **1** and is preserved unchanged.
No scanner rule, repository allowlist, application file, fixture, historical
receipt, or imported source byte was modified.

## Finding dispositions

| Disposition | Findings |
| --- | ---: |
| Non-bearer credential record identifiers | 318 |
| Structured executable test-case names | 163 |
| Integrity metadata and documented evidence digests | 58 |
| Natural-language prose | 7 |
| Explicit synthetic test credentials | 5 |
| C assignments or public signing-key/checksum filenames | 4 |
| Redaction-test PEM boundary sentinels without key material | 3 |
| Evidence property name | 1 |
| **Total** | **559** |

### Credential ID versus secret

This distinction was verified against actual application and proof-producing
source, rather than inferred from the UUID format:

- `artifacts/api-server/src/routes/ownership.ts:230-274` generates a separate
  secret, stores its SHA-256, and returns `credentialId` separately.
- The confirmation path at `ownership.ts:408-433` requires both the row ID
  and a supplied secret matching the stored hash.
- `replayPresentationCorrespondence.ts:110-140` records returned credential
  IDs in its correspondence evidence.
- `replayPresentationL3OwnershipEpoch.ts:123-152` explicitly excludes the
  secret from persisted issuance comparison and carries the row ID.
- `replayPresentationCorrespondenceComparison.ts:18-29` records the credential
  ID embedded in the receipt identity, not its bearer secret.

The disposition does not authorize access to the represented accounts or
databases, and no credential was tested against any service.

### Narrow review bindings

`SECRET_FINDING_DISPOSITIONS.json` retains each original finding location,
rule, classification, reason, whole-file SHA-256, line SHA-256, column-selected
slice SHA-256, and relevant source references. It contains no matched values.

`DISPOSITION_VERIFICATION.json` records verification using the repository's
existing `reviewFindings` function with supplemental, exact source-bound
entries. All 559 previously unresolved rows matched a disposition. These
entries were not installed into `scripts/security/reviewed-findings.json`,
and no broader exception was added.

The 2,130 previously classified integrity-metadata findings remain covered
by the original scan evidence; they were not relabeled by this continuation.

## Remaining import decision

The byte-preserving import has **403 pre-existing whitespace diagnostics
across 66 files**. That check still fails.

The original directive requires both exact source preservation and a passing
import diff check. Satisfying both is not possible for the current snapshot
without an explicit adjustment to one of those requirements.

The smallest source-preserving resolution is to accept these exact historical
diagnostics for this import, retain the failure receipt, and preserve all
4,911 files byte-for-byte. This would be an Owner-approved exception, not a
claim that the import whitespace check passed.

Alternatively, the Owner may authorize a reviewed formatting-only patch in
the isolated import copy. That would leave the original workspace untouched
but would change imported bytes, file hashes, and the source manifest.

No cleanup or exception has been applied.

## Preserved status

- Original HEAD:
  `ebb02547b711f38f827d9d4b3d219adad399765e`.
- Branch: `chore/dev-workspace-auth-hardening`.
- Original source and Git state unchanged.
- Original 4,911-file manifest SHA-256:
  `d23511b6492adf449d43127b464359f26ee96e6a3e9e0592dc4eeb8d309d418f`.
- No target initialization, commit, branch creation, push, release, deployment,
  hosted CI, production operation, or qualification was attempted.
- Only ignored audit output was added.

The earlier `IMPORT_REPORT.md` describes the original blocked audit and is
preserved. This continuation supersedes only its count of *unreviewed*
security findings; it does not alter its original scanner receipt or the
remaining whitespace failure.
