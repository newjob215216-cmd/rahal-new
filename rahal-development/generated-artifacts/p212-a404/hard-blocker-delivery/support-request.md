# Platform capability request — not submitted

Submission capability: UNAVAILABLE to this Agent. This document is ready for the Owner's
authenticated support form at https://replit.com/support (official docs:
https://docs.replit.com/help/overview and
https://docs.replit.com/legal-and-security-info/support-policy).
This is a capability/contract request, not a claim of a platform incident or outage.

## Observed context
- Workspace root: /home/runner/workspace.
- Source: b12682fbfbca24a10f042619b8ff128e52578265611e38104e330d27ff90f7b8; branch: chore/dev-workspace-auth-hardening; HEAD: 493375679a32d2786b49e4634e012e9235d9fe33.
- Application writes, deployment, production startup and migrations are not authorized.
- Existing production source has no native metadata reserve/verify callbacks, no external provider
  verifier/client/trust configuration, and no authenticated pre-lease Source-control capability.
- Official storage-contract documentation lookup established no relevant supported endpoint.
  That does NOT prove a private API does not exist.
- Retained owned-process UFFD observation: actor 5653, result -1, errno 1 (EPERM);
  no same-context retry. Retained map_files backing open: EPERM.
- Retained exact-backing discrepancy: file device 0:122 versus VMA device 0:114 with the
  same inode. Neither equal pathname/hash nor a device-ID translation is being accepted as proof.
- Retained kernel description: Replit-Linux 6.18.64. This is historical evidence, not a fresh
  statement that all runtime/permission properties are unchanged.

## Required authoritative answers or supported facilities
1. Is there a supported authenticated per-workspace/volume reservation/query/renew/release
   contract for the actual remote block-backed workspace filesystem? Supply the official
   protocol/schema, authoritative workspace-to-volume binding, version and authentication flow.
   Do not send private credentials in chat; use the platform's approved provisioning mechanism.
2. How are bytes, filesystem metadata, inodes, directory entries, journal overlap, remote
   disk COW/snapshots/replication and retained/crash resources actually reserved before effects?
   Specify quota readback, denial semantics, lifetime and amplification guarantees.
3. Specify canonical signed receipt encoding, trusted public-key provenance/rotation,
   workspace/volume/reservation/lease/generation binding, freshness, replay prevention,
   renewal/idempotency, uncertain outcomes, exact release evidence and physical reclaim semantics.
4. What supported guest-side metadata/extent/inode/directory-entry reservation authority or
   preallocated pool can a private Guardian use? POSIX fallocate alone does not provide this contract.
5. What real native pre-lease Source-control authority is supported, so acquiring the retained
   Source lock/marker cannot cause unreserved effects?
6. Provide an authoritative exact backing-object relationship for pinned FD/statx/mount identity
   versus loaded VMAs, or a supported owned-process exact backing-handle mechanism.
   Do not equate equal inode/path/hash with exact backing identity.
7. Is there a supported Replit-local, Owner-authorized qualification context that supplies the
   required COW observation primitives without privilege escalation or security-policy bypass?
   Identify actual features and permissions; PAGEMAP_SCAN alone is not sufficient.
8. If a facility is unavailable, state that limitation authoritatively. Do not substitute
   a local receipt or claim that local allocation reserves the external block provider.

No ticket has been submitted; no endpoint, key, signature, reservation or release was fabricated.
No host-policy or security change is requested for the Agent to perform.
