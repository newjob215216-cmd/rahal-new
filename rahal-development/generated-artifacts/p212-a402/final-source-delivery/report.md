# A40.2 source checkpoint — implementation advanced; NOT full A40.2 completion

- Baseline: exact A40 source e70ccfbfec131eea0fab8d8020ec5b5468fe5e7b2f88e84c3d173688652cfffc.
- Branch/HEAD preserved: chore/dev-workspace-auth-hardening / cfe730c0b99377ae420477aabb619b9a4d0f16c5.
- Final source: 1aa2719fb0f196be72d8c732b15e5447405caf7a38c37415c2bdea97655ce964 (262 files).
- Qualification source: 1fcd38602db12cbf6844b289a97829ed548fbc42c3229acef5dbdde9d0d0ab09. Post-check delta: ['scripts/p212/package-a402.py'].
  Only the packaging script changed; all runtime/native/TS/test inputs remained exact. No build was relabeled.
- Changed source files: 23. Full contents and unified diff included.
- All 17 affected-source checks succeeded. No unchanged A39/A40 batch or UFFD retry.
- 839 discovered allocation callsites; 2 fixed-reviewed matches.
- 25 actual compiler-bound production term hashes, 200 term/phase rows; no fabricated finite bound.
- Local journal has before-create intent, identity/range/sync transitions, quarantine-only torn recovery,
  retained-charge local release, and explicit refusal of unauthenticated provider/final release.
- Production Owner create RPC now asks Guardian for an already reserved/materialized FD; the native category,
  source token, epoch, reservation and generation accompany allocation/copy operations. Old preflight remains refused.
- Complete local metadata/inode authority, journal provisioning, root creation migration and the remaining seven
  production category paths are NOT complete. No new production materialization was admitted.
- Native root-capability and actual hook-read regression used only isolated fixture files. It did not establish
  a trusted manifest, native DSO mapping, Worker coverage or loader tamper resistance.
- Kernel query results are retained in native-regression.log. Candidate metadata is not a mount/OFD proof.

## Checks and preservation

Affected Guardian, Tracer, Lease and native source-reader builds; new read-only exit image and targeted
native regressions; new frozen-Node root capability/hook regression; changed-storage TypeScript; syntax
checks and git diff --check. Mandatory integrated acceptance was NOT run because the production source
is incomplete. Full API typecheck, API restart, live database/R2 access, migrations, deployment and Git
history/ref operations were NOT performed. No environment/configuration/dependency file changed.

Protected files: 4256 exact; Health pins: 113 exact;
historical evidence: 8293 exact. Existing running services were not touched.

## Gates

U1=CLOSED; U2=OPEN; U3/U4=NOT_ACTIVATED. applicationAdmission=CLOSED;
nativeMaterialization=REFUSED; capacityStatus=NOT_RESERVED; accounting.complete=false.

This is a truthful partial implementation checkpoint, not a PASS or a claim of exhausted independent work.
Platform contract request is prepared but not submitted; direct ticket submission is unavailable.
