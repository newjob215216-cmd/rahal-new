# Temporary CloudShell VPC probe-only payload

Preparation is authorized; execution is not. Do not invoke run.sh yet.
No AWS availability, private routing, TLS handshake or RDS compatibility was
verified. If CloudShell VPC is unavailable/unsuitable, stop; do not provision EC2.

## Binding

- Region/location: proposed CloudShell VPC in us-east-2, Linux x86_64.
- Endpoint: rahal-health-v9-qualification.cxc4qqkg8k0l.us-east-2.rds.amazonaws.com
- Explicit port: 5432; initial database: postgres; role: rahal_setup.
- SHA-256 of exact approved official regional CA bundle bytes:
  d46e1bdfda05c8e7644e50930806a19b139a222542bf0348082fb59ece2b5fa5

No credential URL, password or CA PEM is packaged. Later, an approved private
environment must supply RAHAL_QUALIFICATION_DATABASE_URL and
RAHAL_QUALIFICATION_RDS_CA_PEM. Never put values in arguments, evidence or logs.
The launcher verifies exact target/port/database/role/CA before invoking the
unchanged existing probe. That probe uses the existing pure resolver for trusted
CA parsing, hostname/SNI verification, rejectUnauthorized=true, TLS >=1.2 and
PostgreSQL SSL negotiation. No DATABASE_URL/default-target or native-driver fallback.

## Payload, not campaign

The prepared payload contains the official Node 22.22.0 Linux x64 executable,
a bundled copy of the unchanged standalone probe and its pure resolver with the
required pg JavaScript dependency closure, launch.mjs, run.sh and licensing/
byte-provenance files. No tsx, pnpm, compiler, API, shared pool, fixture, migration,
SQL script, campaign launcher or Secrets is required at runtime.
The bundle may contain driver query methods; the unchanged probe invokes only
one client.connect and client.end, never query.

BUILD-INPUTS.json records original source and dependency input-byte hashes.
SHA256SUMS records actual payload bytes, not only package metadata.
Accept the outer archive SHA-256 through the separately approved review channel;
the internal checksum file is integrity evidence, not an approval issuer/signature.
Do not replace a payload and regenerate checksums to bypass review.

## Before any separately authorized invocation

Confirm CloudShell VPC availability, private routing and the existing permitted
security-group source without changing networking. Confirm host glibc/libstdc++
compatibility with the official Node binary and availability of /bin/bash and
/usr/bin/timeout, /usr/bin/sha256sum. Packaging/hashes do not establish
those conditions. Receive separate owner execution authorization for one connection
and bounded client cleanup. No database-resource cleanup is needed: nothing is
created. Preserve sanitized outcome/exit evidence as separately approved.

run.sh requires the explicit argument --execute-separately-authorized-probe and
a nonempty RAHAL_PROBE_EXECUTION_APPROVAL_REF. This reference is a documentary
operator label, NOT authenticated authorization. The artifact cannot verify an
external approval, runner readiness or routing; those remain external preconditions.
Default invocation refuses. No approval or execution capability is issued here.

run.sh checks staged hashes, strips ambient environment and applies GNU timeout
(10 seconds, TERM, KILL after 2 additional seconds). launch.mjs delegates to the
existing CLI with a 9-second child bound, 128-byte stdout cap and discarded stderr.
The original probe retains 5-second connection, 1.5-second cleanup and 8-second
watchdog bounds. Only fixed outcome codes are emitted; cleanup failure is not success.
The explicit flag or successful connection does not close a Health gate or authorize
SQL, migrations, fixture setup, test execution, evidence acceptance or AWS cleanup.

## Offline checks

launch.test.mjs executes only a VM copy of the launcher with a mocked child
process and synthetic inputs. The test's synthetic CA hash substitution is confined
to that VM; the delivered launcher retains the owner-supplied CA digest.
No real child/probe/database is invoked. These checks are not runtime/native
qualification. Protected foundations, original Health tests and the existing
standalone probe/resolver remain unchanged.

run.test.mjs additionally exercises the shell wrapper with a synthetic shell-script
runtime, including environment stripping, checksum refusal, sanitized capture and
an actual external timeout. It never uses the staged Node binary or the probe.
