FIXTURE-ONLY CORRECTION · NO NATIVE EXECUTION · NO ACTIVATION

# Root cause of the representation mismatch

The fixture compared an inet-to-text representation containing the native address mask (`127.0.0.1/32`) with an exact host-only identity (`127.0.0.1`).

The mismatch was between the query's representation and the comparison's representation—not evidence of a non-loopback server, bad database role, failed transaction executor or unsafe client release.

PostgreSQL `host(inet)` provides the host portion of an inet value as text, without the mask. Applying it to the server-derived `inet_server_addr()` aligns the query with the existing exact host-only contract.

This is not arbitrary CIDR stripping in application code and does not normalize user-supplied addresses. It does not add accepted alternatives, substring matching, wildcard hosts or environmental trust. Other hosts—including other loopback addresses—still fail the unchanged exact equality.

No native query was run to validate the new projection during this phase. The rationale is the SQL function's host-projection semantics plus the preserved historical witness; native requalification remains outstanding.
