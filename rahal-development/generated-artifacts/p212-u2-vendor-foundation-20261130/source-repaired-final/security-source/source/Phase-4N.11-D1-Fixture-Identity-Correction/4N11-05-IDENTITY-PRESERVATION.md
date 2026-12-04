FIXTURE-ONLY CORRECTION · NO NATIVE EXECUTION · NO ACTIVATION

# Identity-security preservation

Inspected before modification, preserved byte-for-byte apart from the projection:

| Identity boundary | Preserved behavior |
|---|---|
| Expected database input | Exactly phase4n_qualification |
| Expected private directory | Existing /tmp/phase4n…/data pattern |
| Expected port | Integer greater than zero |
| Actual database | Equals expected database |
| Actual role | Exactly qualification |
| Actual address | Exactly 127.0.0.1 |
| Actual port | Equals expected port |
| Actual data directory | Equals expected private data directory |
| Verified observer capability | Existing positive observer-PID check |

There is no blanket 127/8 acceptance, IPv6 alternative, hostname acceptance, arbitrary CIDR stripping, permissive substring comparison, skipped guard or environment-wide trust.

Supplemental in-memory checks exercised one exact canonical success and rejected 11 returned identity variants: CIDR-suffixed text, another 127/8 host, a non-loopback address, IPv6 loopback, localhost, a suffix-bearing spoof string, null address, wrong database, wrong role, wrong port and wrong data directory.

These checks supply controlled rows to the unmodified verification flow. They validate rejection behavior and the chosen SQL expression, not PostgreSQL execution or real-server authentication. No production test was created or changed.
