# A37.1 U2 checkpoint tooling

These tools operate only in the current Replit project. They do not create an
external workspace, install packages, boot a guest, change security policy,
start the API, open application databases, or activate U3/U4.

## Execution

1. `python3 scripts/p212/checkpoint-a37.py baseline`
2. `python3 scripts/p212/checkpoint-a37.py preflight`
3. `python3 scripts/p212/checkpoint-a37.py research`
4. `python3 scripts/p212/run-a37.py round-<fresh-name>`
5. `python3 scripts/p212/package-a37.py round-<successful-stable-name>`

Existing output names refuse overwrite. The baseline must run before
implementation: it rejects changes to any of the original A361 source entries.
It distinguishes newly added evidence tooling from the historical 206 entries.
Do not rerun that historical comparison after making legitimate source changes
and treat the expected divergence as a lost baseline.

The runner uses the exact approved executable and support library, verified by
two hash implementations before/after. `LD_LIBRARY_PATH` is command-scoped.
Every child has an explicit environment without live database credentials.
Fixtures are fresh mode-0700 `/tmp/rahal-p212-a37-*` directories; each SQLite
target is created exclusively and checked for continuity. No arbitrary DB path
argument exists. Registered fixture files are retained for evidence.

## What changed

- Real Guardian registry persistence handles positive short I/O and at most
  eight EINTR retries. Zero transfer, other errors and failed persistence refuse;
  failed pending files remain available for recovery/quarantine.
- The Scratch creation parent is synced after durable registration.
- An ambiguous Guardian close cannot become a successful in-process retry.
- Restoring a released-root record additionally checks the actual parent,
  released lifecycle and durable root absence.
- Owner descriptor enumeration refuses incomplete observation.
- The actual retained Owner copier removes numeric FDs before close, retains
  invocation uncertainty after error, and disallows staging/lease release.
- Native row bounds are checked before explicit column_text, validation and
  copying. SQLite column_bytes may itself allocate; global R3 remains unproved.

Linker fault wrappers exist only in test executables. They are not compiled into
the production Guardian. They test real helper code and disposable filesystem
objects, not the complete actual Owner/Guardian process lifecycle.

## Interpretation

Successful focused commands do **not** mean SOURCE COMPLETE, TEST VERIFIED, or
UNIT CLOSED. The catalog diagnostic and native boundary tests do not issue
application admission, memory admission, native materialization, or a disk
reservation. Kernel capability exit 77 is preserved as unavailable evidence.

No installed system QEMU and no accessible KVM device were observed at the
initial preflight. The standard installer changes project configuration and
restarts workflows; those operations are prohibited here, so it was not used.
TCG boot compatibility was not tested. This is a limit of the inspected
authorized tool environment, not proof that the platform can never run TCG.

Source-derived R3 unknowns and all ten R5 obligations remain explicit. Guest
filesystem capacity, if later tested, cannot establish physical allocation or
quota of Replit's outer remote backing storage.

Do not run the full unit acceptance suite while source remains incomplete and
then call it accepted with mandatory skips. Preserve U1 CLOSED, U2 OPEN,
U3/U4 NOT_ACTIVATED and all current refusals until exact closure requirements
are met. No historical receipt is rebound to new source.
