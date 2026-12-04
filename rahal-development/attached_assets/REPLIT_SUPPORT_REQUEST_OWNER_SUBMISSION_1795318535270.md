# Replit Support request — RAHAL P2.12 platform capability contract

The A40.4 report prepared this request but did not submit it. Submit through the Owner's authenticated Replit Support channel. Do not include private credentials, keys or secrets in the ticket.

## Workspace context

- Reported workspace root: `/home/runner/workspace`
- Branch: `chore/dev-workspace-auth-hardening`
- Reported HEAD: `493375679a32d2786b49e4634e012e9235d9fe33`
- Source identity: `b12682fbfbca24a10f042619b8ff128e52578265611e38104e330d27ff90f7b8`
- The request concerns supported platform capabilities and contracts. It is not a claim of a service outage.

## Requested authoritative information

1. Is there a supported authenticated per-workspace/per-volume reserve, query, renew and release API for the remote block-backed workspace filesystem? Please provide the official protocol, API/schema version, authentication flow and authoritative workspace-to-volume binding.
2. How are data bytes, filesystem metadata, inodes, directory entries, journal overlap, COW extents, snapshots, replication and retained/crash resources reserved before side effects? What quota readback and denial behavior is guaranteed?
3. What is the canonical provider receipt format? Please specify trusted signing-key provenance and rotation, signature algorithm, workspace/volume/reservation/lease/generation binding, freshness, replay/idempotency, renewal, uncertain outcome handling and exact release/reclaim evidence.
4. Is there a supported local metadata/inode/directory-entry reservation mechanism or preallocated pool contract that a private Guardian can use? Please specify scope and guarantees beyond ordinary `fallocate` data extents.
5. Is there an approved native pre-lease Source-control capability for a workspace process to prove Source lock/marker authority before acquisition effects?
6. Is there a supported API or kernel-backed mechanism to prove the exact backing object of a pinned file descriptor and a loaded VMA when `/proc/<pid>/map_files` is denied? Please document the supported identity semantics for the platform filesystem.
7. Does the supported workspace image expose `/dev/userfaultfd` to ordinary permitted processes? If not, is there an Owner-authorized qualification context with UFFD write-protect/fork observation and mapping identity support, without privilege escalation or host policy changes?
8. If any of these capabilities are not supported, please state that explicitly and identify the supported alternative or the exact boundary.

## Why the answer is needed

RAHAL's accepted U2 contract requires preventive resource and storage admission, exact actor/mapping lineage, safe local metadata reservation, and separate evidence for external provider capacity and release. We will not treat guest `fallocate`, local accounting, a self-signed receipt or a diagnostic VMA record as provider-level proof.

The application remains fail-closed. No production deployment, migration, API restart or live data write is being requested.
