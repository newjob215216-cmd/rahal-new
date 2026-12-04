# CREATE → QUALIFY → REVOKE → DESTROY

This is an approval-gated lifecycle specification, not an execution schedule or authorization.

## CREATE

After separate owner approval, verify provider-supported creation, session issuance, revocation and deletion capabilities before creating anything. Create one dedicated development issuer, with the approved user/session ceiling and disposal deadline. No identity/issuer reuse from earlier qualification.

Record non-secret instance/user/session identifiers as permitted, creation acknowledgements, authorized campaign identifier, configuration fingerprints, custodian and approved resource ceiling. Do not record secret or bearer values.

## QUALIFY

Store/inject configuration only into the approved disposable child; preserve the actual middleware and DB identity mapping. Fixture correction, source review and native authorization are separate gates. External setup approval must **not** trigger a database-backed app smoke test: production rate/access middleware itself uses the database.

Only an enumerated later authorization may run qualification. Keep each operation, receipt, lease, caller knowledge, DB truth and disposition independent. Authentication setup cannot close D1, RELEASE or F2.

## REVOKE

Stop admissions to the disposable environment; capture the already-authorized evidence without starting new historical cases. Revoke disposable sessions and dedicated key access through supported provider operations. Capture non-secret acknowledgements and token validity/expiry bounds.

Do not interpret revocation, process termination or teardown as successful transaction rollback, pool release or recovery. UNKNOWN remains UNKNOWN. If disposition evidence is incomplete, preserve it and quarantine the environment pending authorized teardown rather than continuing qualification.

## DESTROY

Destroy the dedicated issuer/environment and disposable user/session resources using approved provider operations. Stop the child and remove ephemeral credential/session stores. Database destruction is separate and requires its own authorization.

Provider deletion support/retention semantics have not been verified. If complete scope disposal cannot be assured, do not create the environment. Deletion acknowledgement is not proof of immediate JWT invalidation or deletion of provider-retained backups.

## Required no-reuse evidence

Maintain a non-secret append-only campaign inventory: unique issuer/instance/user/session IDs, creation and retirement timestamps, disposal acknowledgements, credential-store removal evidence, process shutdown and token expiry bounds. Later campaigns must compare their IDs against all retired entries before admission; any overlap stops the run.

Use a fresh dedicated environment for each separately authorized campaign. Rotating a token or changing a label does not prove non-reuse. Lifecycle evidence must remain available after destruction without preserving credentials. No lifecycle action occurred here.
